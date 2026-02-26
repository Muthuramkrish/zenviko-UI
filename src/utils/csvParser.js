
// Helper functions for CSV Parsing (Adapted from Backend)

const cleanString = (v) => {
    if (typeof v !== "string") return v;
    return v.trim().replace(/^'+|'+$/g, "").replace(/,+$/, "");
};

const toNumber = (v) => {
    if (v === undefined || v === null || v === "") return undefined;
    const cleaned = cleanString(String(v));
    const withoutCommas = cleaned.replace(/,/g, '');
    const num = Number(withoutCommas);
    return isNaN(num) ? undefined : num;
};

const toBool = (v) => {
    if (v === undefined || v === null || v === "") return undefined;
    const str = cleanString(String(v)).toLowerCase();
    return str === "true" || str === "1" || str === "yes";
};

const splitUrls = (raw) =>
    (raw || "")
        .split(/\r?\n/g)
        .map((s) => cleanString(s))
        .filter(Boolean);

const splitMulti = (raw) =>
    (raw || "")
        .split(/\r?\n/g)
        .map((s) => cleanString(s))
        .filter(Boolean);

const parseKeyValueArray = (raw) => {
    if (!raw) return [];
    const lines = String(raw)
        .split(/\r?\n/g)
        .map((l) => cleanString(l))
        .filter(Boolean);

    const result = [];
    let currentObj = {};
    const rx = /^'?([^':\s]+)'?\s*:\s*'?(.*?)'?$/;

    for (const line of lines) {
        const m = line.match(rx);
        if (!m) continue;
        const key = cleanString(m[1]);
        let val = cleanString(m[2]);

        if (!isNaN(val) && val !== "" && !/[a-zA-Z]/.test(val)) val = Number(val);
        else if (["true", "false"].includes(String(val).toLowerCase())) val = String(val).toLowerCase() === "true";

        const lowerKey = key.toLowerCase();
        if (lowerKey === "group") {
            if (Object.keys(currentObj).length > 0) result.push(currentObj);
            currentObj = { group: val };
        } else if (lowerKey === "name") currentObj.name = val;
        else if (lowerKey === "value") currentObj.value = val;
        else if (lowerKey === "unit") currentObj.unit = val;
        else {
            if (lowerKey === "images") {
                if (!currentObj.images) currentObj.images = [];
                currentObj.images.push(val);
                continue;
            }
            if (currentObj[key] !== undefined) {
                result.push(currentObj);
                currentObj = {};
            }
            currentObj[key] = val;
        }
    }
    if (Object.keys(currentObj).length > 0) result.push(currentObj);
    return result;
};

// Map Friendly Headers (Exported CSV) to Internal Schema Keys (Import Logic)
const HEADER_MAP = {
    'ID': '_id',
    'Product ID': 'identifiers_productId',
    'SKU': 'identifiers_sku',
    'Slug': 'identifiers_slug',
    'Barcode': 'identifiers_barcode',
    'MPN': 'identifiers_mpn',
    'Title': 'characteristics_title',
    'Description': 'characteristics_description',
    'Primary Images': 'characteristics_images_primary',
    'Offer Images': 'characteristics_images_offers',
    'Specifications': 'characteristics_specifications',
    'Weight Value': 'characteristics_weight_value',
    'Weight Unit': 'characteristics_weight_unit',
    'Length': 'characteristics_dimensions_length',
    'Width': 'characteristics_dimensions_width',
    'Height': 'characteristics_dimensions_height',
    'Dimensions Unit': 'characteristics_dimensions_unit',
    'Category': 'anchor_category',
    'Subcategory': 'anchor_subcategory',
    'Sub-Subcategory': 'anchor_subSubcategory',
    'Brand': 'anchor_brand',
    'Manufacturer': 'anchor_manufacturer',
    'Product Type': 'anchor_productType',
    'Material': 'classification_attributes_material',
    'Certification': 'classification_attributes_certification',
    'Warranty Period': 'classification_attributes_warrantyPeriod',
    'Country of Origin': 'classification_attributes_countryOfOrigin',
    'Base Price': 'pricing_basePrice',
    'Cost Price': 'pricing_costPrice',
    'Currency': 'pricing_currency',
    'Tax Rate': 'pricing_taxRate',
    'Discounts': 'pricing_discounts',
    'Total Quantity': 'inventory_totalQuantity',
    'Available Quantity': 'inventory_availableQuantity',
    'Reserved Quantity': 'inventory_reservedQuantity',
    'Low Stock Threshold': 'inventory_lowStockThreshold',
    'Bulk Tiers': 'inventory_bulkQuantityTiers',
    'Tags': 'marketing_tags',
    'Meta Title': 'marketing_metaTitle',
    'Meta Description': 'marketing_metaDescription',
    'Keywords': 'marketing_keywords',
    'Is Featured': 'marketing_isFeatured',
    'Is Bestseller': 'marketing_isBestseller',
    'Featured Order': 'marketing_featuredOrder',
    'Promotion Text': 'marketing_promotionText',
    'Status': 'status',
    'Collection': 'collection'
};

const normalizeItemMap = (item) => {
    const newItem = { ...item };
    Object.keys(HEADER_MAP).forEach(friendly => {
        const internal = HEADER_MAP[friendly];
        // If friendly key exists and internal key doesn't, copy it over
        if (item[friendly] !== undefined && newItem[internal] === undefined) {
            newItem[internal] = item[friendly];
        }
    });
    return newItem;
}

export const mapRowToDoc = (rawItem) => {
    const item = normalizeItemMap(rawItem);
    const doc = {};
    if (item.status) doc.status = cleanString(item.status).replace(/\s+/g, '').toLowerCase();

    doc.identifiers = {};
    if (item.identifiers_mpn) doc.identifiers.mpn = cleanString(item.identifiers_mpn);
    if (item.identifiers_productId) doc.identifiers.productId = cleanString(item.identifiers_productId);
    if (item.identifiers_slug) doc.identifiers.slug = cleanString(item.identifiers_slug);
    if (item.identifiers_barcode) doc.identifiers.barcode = cleanString(item.identifiers_barcode);

    doc.characteristics = {};
    if (item.characteristics_title) doc.characteristics.title = cleanString(item.characteristics_title);
    if (item.characteristics_description) doc.characteristics.description = cleanString(item.characteristics_description);

    doc.characteristics.images = {};
    if (item.characteristics_images_primary) doc.characteristics.images.primary = splitUrls(item.characteristics_images_primary);
    if (item.characteristics_images_offers) doc.characteristics.images.offers = splitUrls(item.characteristics_images_offers);

    if (item.characteristics_specifications) doc.characteristics.specifications = parseKeyValueArray(item.characteristics_specifications);

    doc.anchor = {};
    if (item.anchor_category) doc.anchor.category = cleanString(item.anchor_category);
    if (item.anchor_subcategory) doc.anchor.subcategory = cleanString(item.anchor_subcategory);
    if (item.anchor_subSubcategory) doc.anchor.subSubcategory = cleanString(item.anchor_subSubcategory);
    if (item.anchor_brand) doc.anchor.brand = cleanString(item.anchor_brand);
    if (item.anchor_manufacturer) doc.anchor.manufacturer = cleanString(item.anchor_manufacturer);
    if (item.anchor_productType) doc.anchor.productType = cleanString(item.anchor_productType);

    doc.classification = {};
    doc.classification.attributes = {};
    if (item.classification_attributes_material) doc.classification.attributes.material = cleanString(item.classification_attributes_material);

    if (item.classification_attributes_certification) {
        try {
            const parsed = JSON.parse(item.classification_attributes_certification);
            if (typeof parsed === 'object' && !Array.isArray(parsed)) doc.classification.attributes.certification = parsed;
            else doc.classification.attributes.certification = splitMulti(item.classification_attributes_certification);
        } catch {
            doc.classification.attributes.certification = splitMulti(item.classification_attributes_certification);
        }
    }

    if (item.classification_attributes_warrantyPeriod) doc.classification.attributes.warrantyPeriod = cleanString(item.classification_attributes_warrantyPeriod);
    if (item.classification_attributes_countryOfOrigin) doc.classification.attributes.countryOfOrigin = cleanString(item.classification_attributes_countryOfOrigin);

    doc.pricing = {};
    if (item.pricing_basePrice) doc.pricing.basePrice = toNumber(item.pricing_basePrice);
    if (item.pricing_costPrice) doc.pricing.costPrice = toNumber(item.pricing_costPrice);
    doc.pricing.currency = item.pricing_currency ? cleanString(item.pricing_currency) : "INR";
    if (item.pricing_taxRate) doc.pricing.taxRate = toNumber(item.pricing_taxRate);
    if (item.pricing_discounts) doc.pricing.discounts = parseKeyValueArray(item.pricing_discounts);

    doc.inventory = {};
    if (item.inventory_totalQuantity) doc.inventory.totalQuantity = toNumber(item.inventory_totalQuantity);
    if (item.inventory_availableQuantity) doc.inventory.availableQuantity = toNumber(item.inventory_availableQuantity);
    if (item.inventory_lowStockThreshold) doc.inventory.lowStockThreshold = toNumber(item.inventory_lowStockThreshold);
    if (item.inventory_bulkQuantityTiers) doc.inventory.bulkQuantityTiers = parseKeyValueArray(item.inventory_bulkQuantityTiers);

    doc.marketing = {};
    if (item.marketing_tags) doc.marketing.tags = splitMulti(item.marketing_tags);
    if (item.marketing_metaTitle) doc.marketing.metaTitle = cleanString(item.marketing_metaTitle);
    if (item.marketing_metaDescription) doc.marketing.metaDescription = cleanString(item.marketing_metaDescription);
    if (item.marketing_keywords) doc.marketing.keywords = splitMulti(item.marketing_keywords);
    if (item.marketing_isBestseller) doc.marketing.isBestseller = toBool(item.marketing_isBestseller);
    if (item.marketing_featuredOrder) doc.marketing.featuredOrder = toNumber(item.marketing_featuredOrder);
    if (item.marketing_promotionText) doc.marketing.promotionText = cleanString(item.marketing_promotionText);

    doc.payment = {};
    if (item.payment_isCOD !== undefined) doc.payment.isCOD = toBool(item.payment_isCOD);
    if (item.payment_isOnline !== undefined) doc.payment.isOnline = toBool(item.payment_isOnline);

    if (item.payment_isOnline !== undefined) doc.payment.isOnline = toBool(item.payment_isOnline);

    // Clean up empty objects
    Object.keys(doc).forEach(key => {
        if (doc[key] && typeof doc[key] === 'object' && !Array.isArray(doc[key])) {
            // Remove empty nested objects
            Object.keys(doc[key]).forEach(nestedKey => {
                if (doc[key][nestedKey] && typeof doc[key][nestedKey] === 'object' && !Array.isArray(doc[key][nestedKey])) {
                    if (Object.keys(doc[key][nestedKey]).length === 0) {
                        delete doc[key][nestedKey];
                    }
                }
            });
            // If parent object is now empty, remove it
            if (Object.keys(doc[key]).length === 0) {
                delete doc[key];
            }
        }
    });

    return doc;
};

export const parseCSV = (text) => {
    // Simple CSV parser respecting quotes
    const rows = [];
    let currentRow = [];
    let currentCell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];

        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                currentCell += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            currentRow.push(currentCell.trim());
            currentCell = '';
        } else if ((char === '\r' || char === '\n') && !inQuotes) {
            if (currentCell || currentRow.length > 0) currentRow.push(currentCell.trim());
            if (currentRow.length > 0) rows.push(currentRow);
            currentRow = [];
            currentCell = '';
            if (char === '\r' && nextChar === '\n') i++;
        } else {
            currentCell += char;
        }
    }
    if (currentCell || currentRow.length > 0) currentRow.push(currentCell.trim());
    if (currentRow.length > 0) rows.push(currentRow);

    // Convert to Object array (first row is headers)
    const headers = rows[0];
    const data = rows.slice(1).map(row => {
        const obj = {};
        headers.forEach((header, index) => {
            // Map header names to match mapRowToDoc expectation (replace . with _)
            // Actually mapRowToDoc expects snake_case-ish or dot notation?
            // The backend mapRowToDoc uses `identifiers_mpn` (underscore)
            // But CSV headers usually are `identifiers.mpn` or similar.
            // Let's normalize headers to match backend expectation.
            const key = header.replace(/\./g, '_');
            obj[key] = row[index];
        });
        return obj;
    });

    return data;
};
