export const COLLECTION_TAX_RATES = {
    // Add category-specific overrides here if needed
    // e.g. cables: 12,
};

// --- Weight Helpers ---
// --- Weight Helpers ---
const convertToKg = (value, unit) => {
    if (!value) return 0;

    // Detect unit if embedded in value string (e.g. "500g", "1.5 kg")
    let valStr = String(value).trim().toLowerCase();
    let u = (unit || '').toLowerCase().trim();

    // If unit is missing, try to extract from value string
    if (!u) {
        if (valStr.endsWith('kg') || valStr.endsWith('kgs')) u = 'kg';
        else if (valStr.endsWith('g') || valStr.endsWith('gms') || valStr.endsWith('gram') || valStr.endsWith('grams')) u = 'g';
        else if (valStr.endsWith('lb') || valStr.endsWith('lbs')) u = 'lb';
        else if (valStr.endsWith('oz')) u = 'oz';
    }

    // Extract numeric part safely
    // Remove all non-numeric characters except dot (and potentially minus, though weight shouldn't be negative)
    const numericPart = valStr.replace(/[^\d.]/g, '');
    const val = parseFloat(numericPart);

    if (isNaN(val)) return 0;

    if (u === 'g' || u === 'gms' || u === 'grams' || u === 'gram') return val / 1000;
    if (u === 'lb' || u === 'lbs' || u === 'pound') return val * 0.453592;
    if (u === 'oz' || u === 'ounce') return val * 0.0283495;

    // Default to kg if unit is kg or unknown (assuming most raw numbers are kg)
    return val;
};

export const calculateTotalWeight = (items) => {
    return items.reduce((sum, item) => {
        const raw = item.product || item.raw || item;
        let weightObj = raw?.characteristics?.weight;
        let source = 'characteristics.weight';

        // Check if specifications has weight
        const specs = raw?.characteristics?.specifications;
        let specWeightObj = null;

        if (Array.isArray(specs)) {
            const weightSpec = specs.find(s => s.name && s.name.toLowerCase().includes('weight'));
            if (weightSpec) {
                specWeightObj = { value: weightSpec.value, unit: weightSpec.unit };
            }
        }

        // Priority logic:
        // 1. If we found a weight in specifications, use it (as cleaner CSV import often lands there)
        // 2. Fallback to existing characteristics.weight
        if (specWeightObj && specWeightObj.value) {
            weightObj = specWeightObj;
            source = 'specifications';
        }

        if (!weightObj || !weightObj.value) {
            // console.warn(`Item '${raw?.characteristics?.title}' has NO weight found in specs or characteristics.`);
        }

        const itemWeight = convertToKg(weightObj?.value, weightObj?.unit);
        const qty = Number(item.quantity) || 1;

        return sum + (itemWeight * qty);
    }, 0);
};



// --- Distance Helper ---
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 0;

    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
};

const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
};

// --- Cost Calculators ---

export const getEffectivePrice = (item) => {
    // Legacy support wrapper
    return getProductDisplayData(item).price;
};

// --- Product Display Helpers ---
export const getProductDisplayData = (item) => {
    // 0. Special Handling: Bulk Discount Applied on Cart Item
    // If the cart item says a bulk discount is applied, use its calculated price
    // instead of re-calculating from raw/base data, as raw data doesn't know about cart quantity context.
    if (item['bulk-discount-applied'] && item['new-price']) {
        const storedPrice = parseFloat(item['new-price']);
        const storedOldPrice = parseFloat(item['old-price']) || 0;
        const storedDiscount = item['discount-percentage'] || 0;

        // If raw is available, we might want to ensure oldPrice is the base price
        const raw = item.product || item.raw || item;
        const base = raw?.pricing?.basePrice ? Number(raw.pricing.basePrice) : storedOldPrice;

        return {
            price: storedPrice,
            oldPrice: base > storedPrice ? base : (storedOldPrice > storedPrice ? storedOldPrice : 0),
            discountPercent: storedDiscount,
            promotionText: item['promotion-text'] || raw?.marketing?.promotionText,
        };
    }

    // 1. Try to use populated backend data first for freshest info
    const raw = item.product || item.raw || item;
    const pricing = raw?.pricing;

    if (pricing && typeof pricing === 'object') {
        const base = Number(pricing.basePrice) || 0;
        const discounts = Array.isArray(pricing.discounts) ? pricing.discounts : [];
        const activeDiscount = discounts.find(d => d.type === 'percentage' && d.isActive);

        if (activeDiscount && activeDiscount.value > 0) {
            return {
                price: Math.round(base * (1 - activeDiscount.value / 100)),
                oldPrice: base,
                discountPercent: activeDiscount.value,
                promotionText: raw?.marketing?.promotionText,
            };
        }

        // No discount - check for compare price (standard logic)
        const compare = Number(pricing.comparePrice) || 0;
        return {
            price: base,
            oldPrice: compare > base ? compare : 0,
            discountPercent: 0,
            promotionText: raw?.marketing?.promotionText,
        };
    }

    // 2. Fallback to frontend stored properties
    const storedPrice = parseFloat(item['new-price']) || 0;
    const storedOldPrice = parseFloat(item['old-price']) || 0;
    const storedDiscount = item['discount-percentage'] || 0;

    return {
        price: storedPrice,
        oldPrice: storedOldPrice,
        discountPercent: storedDiscount,
        promotionText: item['promotion-text'] || item['product']?.['promotion-text'],
    };
};

export const calculateItemTotal = (item) => {
    const { price } = getProductDisplayData(item);
    return price * (Number(item.quantity) || 0);
};

export const calculateSubtotal = (items) => {
    return items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
};

/**
 * Calculates shipping cost based on:
 * 1. Order Value (Free > ₹50,000)
 * 2. Location (Tamil Nadu vs Rest of India)
 * 3. Weight (Base charge + per kg charge)
 * 
 * @param {number} subtotal 
 * @param {Array} items 
 * @param {string} state - Destination state
 */
export const calculateShipping = (subtotal, items, state = 'Tamil Nadu') => {
    // RULE 1: Free Shipping for High Value Orders
    if (subtotal > 50000) {
        return 0;
    }

    // Calculate Total Weight
    const totalWeightKg = calculateTotalWeight(items);

    // Normalize State
    const isTN = (state || '').toLowerCase() === 'tamil nadu' || (state || '').toLowerCase() === 'tn';

    // RULE 2 & 3: Location & Weight Based Rates

    // Tamil Nadu Rates
    if (isTN) {
        // Base: ₹60 for first 1kg
        // Extra: ₹30 per additional kg
        const baseRate = 60;
        const perKgRate = 30;

        if (totalWeightKg <= 1) return baseRate;
        return baseRate + Math.ceil((totalWeightKg - 1) * perKgRate);
    }

    // Rest of India Rates
    else {
        // Base: ₹120 for first 1kg
        // Extra: ₹50 per additional kg
        const baseRate = 120;
        const perKgRate = 50;

        if (totalWeightKg <= 1) return baseRate;
        return baseRate + Math.ceil((totalWeightKg - 1) * perKgRate);
    }
};

export const getItemTaxRatePercent = (item) => {
    const explicitRate = item?.raw?.pricing?.taxRate ?? item?.pricing?.taxRate;
    if (explicitRate != null && !isNaN(Number(explicitRate))) return Number(explicitRate);

    const subcategory = (item?.raw?.anchor?.subcategory || item?.anchor?.subcategory || '').toString().toLowerCase();
    const category = (item?.raw?.anchor?.category || item?.anchor?.category || '').toString().toLowerCase();

    const byCollection = COLLECTION_TAX_RATES[subcategory] ?? COLLECTION_TAX_RATES[category];

    if (byCollection != null && !isNaN(Number(byCollection))) return Number(byCollection);

    // Fallback
    return 18;
};

export const calculateTax = (items) => {
    return items.reduce((sum, item) => {
        const linePrice = calculateItemTotal(item);
        const ratePercent = getItemTaxRatePercent(item);
        return sum + (linePrice * (ratePercent / 100));
    }, 0);
};

export const calculateDynamicHandleCharge = (items, handleCharges = []) => {
    if (!Array.isArray(handleCharges) || handleCharges.length === 0) return 0;

    return items.reduce((total, item) => {
        const qty = Number(item.quantity) || 1;
        const raw = item.product || item.raw || item;
        // Normalize product type for comparison
        const productType = (raw?.anchor?.productType || raw?.anchor_productType || '').trim().toLowerCase();

        if (!productType) return total;

        const match = handleCharges.find(charge =>
            (charge.anchor_productType || '').trim().toLowerCase() === productType
        );

        if (match) {
            const chargeAmount = parseFloat(match.handling_charge) || 0;
            return total + (chargeAmount * qty);
        }
        return total;
    }, 0);
};

export const calculateOrderSummary = (items, destinationState = 'Tamil Nadu', handleCharges = []) => {
    const subtotal = calculateSubtotal(items);

    // Weight & Location based shipping
    // const weightBasedShipping = calculateShipping(subtotal, items, destinationState);

    // Dynamic Handle Charge based on product type
    const dynamicHandleCharge = calculateDynamicHandleCharge(items, handleCharges);

    // Total "Handle Charge" (displayed as such in UI)
    // shipping now ONLY includes the dynamic handle charge as per user request to remove base shipping
    const shipping = dynamicHandleCharge;

    const tax = calculateTax(items);
    const total = subtotal + shipping + tax;
    const roundedTotal = Math.round(total);
    const roundOff = roundedTotal - total;

    return {
        subtotal,
        shipping,
        tax,
        roundOff,
        total: roundedTotal
    };
};
