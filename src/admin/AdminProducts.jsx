import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  PlusCircle,
  Pencil,
  CheckCircle,
  XCircle,
  PackageSearch,
  Search,
  AlertTriangle,
  Zap,
  Upload,
  RefreshCw,
  Download,
  Filter,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Package,
  Edit,
  Banknote,
  CreditCard
} from "lucide-react";
import {
  getAllProducts,
  importProductsFromCSV,
  createProduct,
  updateProduct,
  getPreviewIds,
  bulkGenerateIds,
  bulkUpdateAttributes,
} from "../api/admin.js";
import { exportToCSV as downloadCSV } from "../utils/export";
import { createLog } from "../api/logs.js";
import Pagination from "./Pagination.jsx";
import { useToast } from "../context/ToastContext";
import Fuse from "fuse.js";
import { parseCSV, mapRowToDoc } from "../utils/csvParser";

// Admin Products Component
const AdminProducts = () => {
  const { success, error, info } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCollection, setFilterCollection] = useState("all");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({});
  const [initialFormData, setInitialFormData] = useState({});
  const [showCollectionDropdown, setShowCollectionDropdown] = useState(false);
  const [useSpecBuilder, setUseSpecBuilder] = useState(true);
  const [specRows, setSpecRows] = useState([]); // { group, name, value, unit }
  const [dimensionVisibility, setDimensionVisibility] = useState({ length: true, width: true, height: true });
  const [dimensionLabels, setDimensionLabels] = useState({ length: "L", width: "W", height: "H" });
  const [certificationRows, setCertificationRows] = useState([]); // { name, link }
  const [useVariantBuilder, setUseVariantBuilder] = useState(true);
  const [variantRows, setVariantRows] = useState([]);
  const [variantSearchTerm, setVariantSearchTerm] = useState("");
  const [showVariantSearch, setShowVariantSearch] = useState(false);
  const [suggestedVariantTypes, setSuggestedVariantTypes] = useState([]);

  // Update specRows when formData.specifications changes (external change or initial load)
  useEffect(() => {
    try {
      if (formData.specifications) {
        const parsed = JSON.parse(formData.specifications);
        if (Array.isArray(parsed)) {
          setSpecRows(parsed);
        }
      }
    } catch (e) {
      // If invalid JSON, fallback to raw mode
      setUseSpecBuilder(false);
    }
  }, [formData.specifications, showModal]);

  // Variant Builder Effect
  useEffect(() => {
    try {
      if (formData.variants) {
        const parsed = JSON.parse(formData.variants);
        if (Array.isArray(parsed)) setVariantRows(parsed);
      }
    } catch (e) {
      setUseVariantBuilder(false);
    }
  }, [formData.variants, showModal]);

  // Sync specRows back to formData
  const updateSpecsFromRows = (newRows) => {
    setSpecRows(newRows);
    setFormData(prev => ({
      ...prev,
      specifications: JSON.stringify(newRows, null, 2)
    }));
  };

  const updateVariantsFromRows = (newRows) => {
    setVariantRows(newRows);
    setFormData(prev => ({
      ...prev,
      variants: JSON.stringify(newRows, null, 2)
    }));
  };

  const updateCertifications = (newRows) => {
    setCertificationRows(newRows);
    setFormData(prev => ({
      ...prev,
      certification: JSON.stringify(newRows)
    }));
  };

  const addVariantProduct = (product) => {
    const newVariant = {
      productId: product.identifiers?.productId || "",
      type: "Color", // Default
      name: "",
      // Metadata for display only (won't be saved if we strip before save, but harmless in JSON usually)
      _title: product.characteristics?.title,
      _image: product.characteristics?.images?.primary?.[0]
    };

    updateVariantsFromRows([...variantRows, newVariant]);
    setVariantSearchTerm("");
    setShowVariantSearch(false);
  };

  // Filter products for variant search
  const variantSearchResults = useMemo(() => {
    if (!variantSearchTerm.trim()) return [];
    const lowerTerm = variantSearchTerm.toLowerCase();

    return products.filter(p => {
      // Filter by current hierarchy path to ensure suitability
      if (formData.category && p.anchor?.category !== formData.category) return false;
      if (formData.subcategory && p.anchor?.subcategory !== formData.subcategory) return false;
      // if (formData.subSubcategory && p.anchor?.subSubcategory !== formData.subSubcategory) return false; // Relaxed for subsub

      return (p.characteristics?.title?.toLowerCase().includes(lowerTerm) || "")
      //p.identifiers?.sku?.toLowerCase().includes(lowerTerm)) &&
      p._id !== editingProduct?._id // Exclude self
    }).slice(0, 10);
  }, [products, variantSearchTerm, editingProduct, formData.category, formData.subcategory]);

  // CSV Import States
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadingCSV, setUploadingCSV] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvResults, setCsvResults] = useState(null);
  const [csvError, setCsvError] = useState(null);
  const [collectionName, setCollectionName] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const PRODUCTS_PER_PAGE = 10;
  const LOW_STOCK_THRESHOLD = 20;

  // Fetch products on component mount
  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await getAllProducts();
      // Filter out users collection on frontend
      const filteredProducts = (response.data || []).filter(
        (product) => product.collection !== "users"
      );
      // ✅ Sort by creation date (newest first)
      filteredProducts.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      setProducts(filteredProducts);
    } catch (err) {
      // console.error("Failed to load products:", error);
      error("Failed to load products from database: " + err.message);
    } finally {
      setLoading(false);
    }
  };
  // ✅ Auto-generate Product ID
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const previewTimerRef = useRef(null);

  useEffect(() => {
    // Only auto-generate for NEW products, not when editing
    if (editingProduct || !showModal) return;

    // Don't trigger if minimum requirements aren't met
    if (!formData.category && !formData.subcategory && !formData.title && !formData.brand) return;

    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);

    previewTimerRef.current = setTimeout(async () => {
      try {
        setIsPreviewLoading(true);

        // Prepare data for preview (similar structure to mapRowToDoc on server)
        const previewPayload = {
          anchor: {
            category: formData.category || "",
            subcategory: formData.subcategory || "",
            subSubcategory: formData.subSubcategory || "",
            brand: formData.brand || ""
          },
          characteristics: {
            dimensions: {
              length: formData.dimensionsLength,
              width: formData.dimensionsWidth,
              height: formData.dimensionsHeight,
              unit: formData.dimensionsUnit
            },
            specifications: JSON.parse(formData.specifications || "[]")
          },
          classification: {
            variants: JSON.parse(formData.variants || "[]")
          }
        };

        const response = await getPreviewIds(previewPayload);
        if (response.success && response.data) {
          setFormData(prev => ({
            ...prev,
            productId: response.data.productId
          }));
        }
      } catch (err) {
        console.warn("Failed to preview IDs:", err.message);
      } finally {
        setIsPreviewLoading(false);
      }
    }, 800); // 800ms debounce

    return () => {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    };
  }, [
    formData.category,
    formData.subcategory,
    formData.subSubcategory,
    formData.brand,
    formData.dimensionsLength,
    formData.dimensionsWidth,
    formData.dimensionsHeight,
    formData.dimensionsUnit,
    formData.specifications,
    formData.variants,
    showModal,
    editingProduct
  ]);

  // Get unique collections from products
  const availableCollections = useMemo(() => {
    const collections = [...new Set(products.map((p) => p.collection))].filter(
      Boolean
    );
    return collections.sort();
  }, [products]);

  // Derived filters for Autocomplete Fields
  const uniqueCategories = useMemo(() => [...new Set(products.map(p => p.anchor?.category).filter(Boolean))].sort(), [products]);
  const uniqueSubcategories = useMemo(() => [...new Set(products.map(p => p.anchor?.subcategory).filter(Boolean))].sort(), [products]);
  const uniqueSubSubcategories = useMemo(() => [...new Set(products.map(p => p.anchor?.subSubcategory).filter(Boolean))].sort(), [products]);
  const uniqueBrands = useMemo(() => [...new Set(products.map(p => p.anchor?.brand).filter(Boolean))].sort(), [products]);
  const uniqueManufacturers = useMemo(() => [...new Set(products.map(p => p.anchor?.manufacturer).filter(Boolean))].sort(), [products]);
  const uniqueProductTypes = useMemo(() => [...new Set(products.map(p => p.anchor?.productType).filter(Boolean))].sort(), [products]);
  const uniqueMaterials = useMemo(() => [...new Set(products.map(p => p.classification?.attributes?.material).filter(Boolean))].sort(), [products]);
  const uniqueWarrantyPeriods = useMemo(() => [...new Set(products.map(p => p.classification?.attributes?.warrantyPeriod).filter(Boolean))].sort(), [products]);
  const uniqueCountries = useMemo(() => [...new Set(products.map(p => p.classification?.attributes?.countryOfOrigin).filter(Boolean))].sort(), [products]);

  // Dynamic Dependent Options
  const availableSubcategories = useMemo(() => {
    if (!formData.category) return [];
    return [...new Set(
      products
        .filter(p => p.anchor?.category === formData.category)
        .map(p => p.anchor?.subcategory)
        .filter(Boolean)
    )].sort();
  }, [products, formData.category]);

  const availableSubSubcategories = useMemo(() => {
    if (!formData.subcategory) return [];
    const relevantProducts = products.filter(p =>
      (!formData.category || p.anchor?.category === formData.category) &&
      p.anchor?.subcategory === formData.subcategory
    );
    return [...new Set(relevantProducts.map(p => p.anchor?.subSubcategory).filter(Boolean))].sort();
  }, [products, formData.category, formData.subcategory]);

  // For Brand, Manufacturer, ProductType - filter based on currently selected hierarchy
  const hierarchyFilteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchCat = !formData.category || p.anchor?.category === formData.category;
      const matchSub = !formData.subcategory || p.anchor?.subcategory === formData.subcategory;
      const matchSubSub = !formData.subSubcategory || p.anchor?.subSubcategory === formData.subSubcategory;
      return matchCat && matchSub && matchSubSub;
    });
  }, [products, formData.category, formData.subcategory, formData.subSubcategory]);

  const availableBrands = useMemo(() =>
    [...new Set(hierarchyFilteredProducts.map(p => p.anchor?.brand).filter(Boolean))].sort()
    , [hierarchyFilteredProducts]);

  const availableManufacturers = useMemo(() =>
    [...new Set(hierarchyFilteredProducts.map(p => p.anchor?.manufacturer).filter(Boolean))].sort()
    , [hierarchyFilteredProducts]);

  const availableProductTypes = useMemo(() =>
    [...new Set(hierarchyFilteredProducts.map(p => p.anchor?.productType).filter(Boolean))].sort()
    , [hierarchyFilteredProducts]);

  const availableMaterials = useMemo(() =>
    [...new Set(hierarchyFilteredProducts.map(p => p.classification?.attributes?.material).filter(Boolean))].sort()
    , [hierarchyFilteredProducts]);

  const availableWarrantyPeriods = useMemo(() =>
    [...new Set(hierarchyFilteredProducts.map(p => p.classification?.attributes?.warrantyPeriod).filter(Boolean))].sort()
    , [hierarchyFilteredProducts]);

  const availableCountries = useMemo(() =>
    [...new Set(hierarchyFilteredProducts.map(p => p.classification?.attributes?.countryOfOrigin).filter(Boolean))].sort()
    , [hierarchyFilteredProducts]);

  const availableWeightUnits = useMemo(() => {
    const units = hierarchyFilteredProducts.map(p => p.characteristics?.weight?.unit).filter(Boolean);
    return [...new Set([...units, "grams", "kg", "lbs", "oz"])].sort();
  }, [hierarchyFilteredProducts]);

  const availableDimensionUnits = useMemo(() => {
    const units = hierarchyFilteredProducts.map(p => p.characteristics?.dimensions?.unit).filter(Boolean);
    return [...new Set([...units, "mm", "cm", "m", "in", "ft"])].sort();
  }, [hierarchyFilteredProducts]);

  // Helper to find most frequent value in an array
  const getMostCommon = (arr) => {
    if (!arr || arr.length === 0) return null;
    const modeMap = {};
    let maxEl = arr[0], maxCount = 1;
    for (let i = 0; i < arr.length; i++) {
      let el = arr[i];
      if (modeMap[el] == null) modeMap[el] = 1;
      else modeMap[el]++;
      if (modeMap[el] > maxCount) {
        maxEl = el;
        maxCount = modeMap[el];
      }
    }
    return maxEl;
  };

  const getSuggestedDefaults = (category, subcategory, subSubcategory) => {
    const relevant = products.filter(p => {
      const matchCat = !category || p.anchor?.category === category;
      const matchSub = !subcategory || p.anchor?.subcategory === subcategory;
      const matchSubSub = !subSubcategory || p.anchor?.subSubcategory === subSubcategory;
      return matchCat && matchSub && matchSubSub;
    });

    const wUnits = relevant.map(p => p.characteristics?.weight?.unit).filter(Boolean);
    const dUnits = relevant.map(p => p.characteristics?.dimensions?.unit).filter(Boolean);
    const taxes = relevant.map(p => p.pricing?.taxRate).filter(t => t !== undefined && t !== null);
    const collections = relevant.map(p => p.collection).filter(Boolean);

    // Analyze specifications to find common keys
    const specKeysCounts = {};
    relevant.forEach(p => {
      if (p.characteristics?.specifications && Array.isArray(p.characteristics.specifications)) {
        p.characteristics.specifications.forEach(spec => {
          if (spec.name) {
            const key = JSON.stringify({ name: spec.name, group: spec.group || "General", unit: spec.unit || "" });
            specKeysCounts[key] = (specKeysCounts[key] || 0) + 1;
          }
        });
      }
    });

    const topSpecs = Object.entries(specKeysCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([key]) => JSON.parse(key));

    // Analyze Dimension Usage (L/W/H)
    const totalCount = relevant.length;
    const lCount = relevant.filter(p => p.characteristics?.dimensions?.length).length;
    const wCount = relevant.filter(p => p.characteristics?.dimensions?.width).length;
    const hCount = relevant.filter(p => p.characteristics?.dimensions?.height).length;

    // Threshold: Show if used in > 10% of products (or if no products exist yet, show all)
    const showL = totalCount === 0 || lCount / totalCount > 0.1;
    const showW = totalCount === 0 || wCount / totalCount > 0.1;
    const showH = totalCount === 0 || hCount / totalCount > 0.1;

    // Default to showing all if none appear used (e.g. new category)
    let useL = totalCount > 0 ? showL : true;
    let useW = totalCount > 0 ? showW : true;
    let useH = totalCount > 0 ? showH : true;

    // Heuristics for cold start (if no data) and Labels
    let labels = { length: "L", width: "W", height: "H" };
    let forcedUnit = null;

    if (subcategory || subSubcategory) {
      const lowerSub = (subcategory || "").toLowerCase();
      const lowerSubSub = (subSubcategory || "").toLowerCase();
      // Combine for keyword check
      const keywords = lowerSub + " " + lowerSubSub;

      // Cable logic
      if (keywords.includes("cable") || keywords.includes("wire") || keywords.includes("hose") || keywords.includes("rope")) {
        useL = true;
        useW = false;
        useH = false;
        labels = { length: "Length", width: "", height: "" };
        forcedUnit = "m";
      }

      // Switch / Socket logic (WxHxD)
      if (lowerSub.includes("switch") || lowerSub.includes("socket") || lowerSub.includes("plate") || lowerSub.includes("mcb") || lowerSub.includes("box")) {
        labels = { length: "Depth", width: "Width", height: "Height" };
        forcedUnit = "mm";
      }

      // Fan Logic (Sweep Size)
      if (lowerSub.includes("fan")) {
        useL = true;
        useW = false;
        useH = false;
        labels = { length: "Sweep Size (Dia)", width: "", height: "" };
        forcedUnit = "mm";
      }

      // Lighting Logic
      // Lighting Logic
      if (lowerSub.includes("bulb") || lowerSub.includes("lamp")) {
        useL = true; // Height
        useW = true; // Diameter
        useH = false;
        labels = { length: "Height", width: "Diameter", height: "" };
        forcedUnit = "mm";
      }
      if (lowerSub.includes("tube") || lowerSub.includes("batten")) {
        useL = true;
        useW = true; // Diameter
        useH = false;
        labels = { length: "Length", width: "Diameter", height: "" };
        forcedUnit = "mm"; // Default mm as per request, user can switch to ft
      }
      if (lowerSub.includes("panel")) {
        useL = true;
        useW = true;
        useH = true; // Thickness
        labels = { length: "Length", width: "Width", height: "Thickness" };
        forcedUnit = "mm";
      }
      if (lowerSub.includes("downlight")) {
        useL = false;
        useW = true; // Diameter
        useH = true; // Depth
        labels = { length: "", width: "Diameter", height: "Depth" };
        forcedUnit = "mm";
      }
      if (lowerSub.includes("fixture")) {
        useL = true;
        useW = true;
        useH = true;
        labels = { length: "Length", width: "Width", height: "Height" };
        forcedUnit = "mm";
      }

      // Heater Logic
      if (lowerSub.includes("heater") || lowerSub.includes("geyser")) {
        useL = true; useW = true; useH = true;
        labels = { length: "Length", width: "Width", height: "Height" };
        forcedUnit = "mm";
      }
    }

    // Analyze Common Variant Types
    const variantTypeCounts = {};
    relevant.forEach(p => {
      if (p.classification?.variants && Array.isArray(p.classification.variants)) {
        p.classification.variants.forEach(v => {
          if (v.type) variantTypeCounts[v.type] = (variantTypeCounts[v.type] || 0) + 1;
        });
      }
    }); // Fixed generic iteration
    const topVariantTypes = Object.entries(variantTypeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(e => e[0]);

    // Suggest Specs Heuristics (if no data)
    let heuristicSpecs = [];
    if (subcategory && totalCount === 0) {
      const lowerSub = subcategory.toLowerCase();
      if (lowerSub.includes("bulb") || lowerSub.includes("lamp")) {
        heuristicSpecs = [{ group: "General", name: "Base Type", unit: "" }];
      }
      if (lowerSub.includes("panel")) {
        heuristicSpecs = [{ group: "Installation", name: "Cut-out Size", unit: "mm" }];
      }
      if (lowerSub.includes("downlight")) {
        heuristicSpecs = [{ group: "Installation", name: "Cut-out Diameter", unit: "mm" }];
      }
      if (lowerSub.includes("fixture")) {
        heuristicSpecs = [{ group: "Installation", name: "Mounting Type", unit: "" }];
      }
      if (lowerSub.includes("fan")) {
        heuristicSpecs = [{ group: "Technical", name: "Air Delivery", unit: "CMM" }, { group: "Technical", name: "Speed", unit: "RPM" }];
      }
      if (lowerSub.includes("cable") || lowerSub.includes("wire")) {
        heuristicSpecs = [{ group: "Technical", name: "Conductor Size", unit: "sq.mm" }, { group: "Technical", name: "No. of Cores", unit: "" }];
      }
    }

    // Weight Unit Heuristic
    let heuristicWeightUnit = null;
    if (subcategory) {
      const lowerSub = subcategory.toLowerCase();
      if (lowerSub.includes("bulb") || lowerSub.includes("lamp") || lowerSub.includes("switch") || lowerSub.includes("socket")) {
        heuristicWeightUnit = "grams";
      }
    }

    return {
      weightUnit: heuristicWeightUnit || getMostCommon(wUnits) || "grams",
      dimensionsUnit: forcedUnit || getMostCommon(dUnits) || "mm",
      taxRate: getMostCommon(taxes) || 18,
      collection: getMostCommon(collections) || "",
      suggestedSpecs: topSpecs.length > 0 ? topSpecs : heuristicSpecs,
      relevantDimensions: { length: useL, width: useW, height: useH },
      relevantDimensionLabels: labels,
      suggestedVariantTypes: topVariantTypes
    };
  };

  const filteredProducts = useMemo(() => {
    let result = products;

    // 1. Apply Status & Collection filters first
    result = products.filter((p) => {
      let matchesStatus = true;
      if (filterStatus === "active") {
        matchesStatus = p.status === "active";
      } else if (filterStatus === "draft") {
        matchesStatus = p.status === "draft";
      } else if (filterStatus === "discontinued") {
        matchesStatus = p.status === "discontinued";
      } else if (filterStatus === "inactive") {
        matchesStatus = p.status === "inactive";
      } else if (filterStatus === "low_stock") {
        matchesStatus =
          (p.inventory?.availableQuantity || 0) < LOW_STOCK_THRESHOLD &&
          (p.inventory?.availableQuantity || 0) > 0 &&
          p.status !== "discontinued";
      } else if (filterStatus === "out_of_stock") {
        matchesStatus =
          p.status === "out_of_stock" || (p.inventory?.availableQuantity || 0) <= 0;
      }

      let matchesCollection = true;
      if (filterCollection !== "all") {
        matchesCollection = p.collection === filterCollection;
      }

      return matchesStatus && matchesCollection;
    });

    // 2. Apply Search filter on already filtered results
    if (searchTerm && searchTerm.trim()) {
      const trimmedSearch = searchTerm.trim();
      const fuse = new Fuse(result, {
        keys: [
          "characteristics.title",
          "identifiers.name",
          //"identifiers.sku",
          "identifiers.productId",
          "anchor.category",
          "anchor.subcategory",
          "anchor.brand",
          "anchor.manufacturer",
          "collection",
          "identifiers.barcode",
          "identifiers.mpn",
          "characteristics.description"
        ],
        threshold: 0.4,
        ignoreLocation: true,
        minMatchCharLength: 1,
        useExtendedSearch: false,
        includeScore: false
      });

      const searchResults = fuse.search(trimmedSearch);
      result = searchResults.map(result => result.item);
    }

    return result;
  }, [products, searchTerm, filterStatus, filterCollection]);
  // pagination calculations
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const startIndex = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const endIndex = startIndex + PRODUCTS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus, filterCollection]);

  const [statusConfirmation, setStatusConfirmation] = useState(null);

  const handleStatusChange = (product, newStatus) => {
    if (product.status === newStatus) return; // No change needed
    setStatusConfirmation({ product, newStatus });
  };

  const confirmStatusChange = async () => {
    const { product, newStatus } = statusConfirmation;
    try {
      await updateProduct(
        product._id,
        { status: newStatus },
        product.collection
      );

      // Update local state
      setProducts(products.map(p =>
        p._id === product._id
          ? { ...p, status: newStatus }
          : p
      ));

      success(`Product status updated to ${newStatus} successfully!`);
      setStatusConfirmation(null);
    } catch (error) {
      error("Failed to update product status: " + error.message);
      setStatusConfirmation(null);
    }
  };
  // Export to CSV
  const exportToCSV = async () => {
    try {
      setIsExporting(true);

      if (filteredProducts.length === 0) {
        error("No products to export");
        setIsExporting(false);
        return;
      }

      // 0. Define Columns (This could be moved to a config file if preferred)
      const productColumns = {
        // Identifiers
        '_id': 'ID',
        'identifiers.productId': 'Product ID',
        'identifiers.sku': 'SKU',
        'identifiers.slug': 'Slug',
        'identifiers.barcode': 'Barcode',
        'identifiers.mpn': 'MPN',

        // Characteristics
        'characteristics.title': 'Title',
        'characteristics.description': 'Description',
        'characteristics.images.primary': 'Primary Images',
        'characteristics.images.offers': 'Offer Images',
        'characteristics.specifications': 'Specifications',
        'characteristics.weight.value': 'Weight Value',
        'characteristics.weight.unit': 'Weight Unit',
        'characteristics.dimensions.length': 'Length',
        'characteristics.dimensions.width': 'Width',
        'characteristics.dimensions.height': 'Height',
        'characteristics.dimensions.unit': 'Dimensions Unit',

        // Anchor
        'anchor.category': 'Category',
        'anchor.subcategory': 'Subcategory',
        'anchor.subSubcategory': 'Sub-Subcategory',
        'anchor.brand': 'Brand',
        'anchor.manufacturer': 'Manufacturer',
        'anchor.productType': 'Product Type',

        // Classification
        'classification.attributes.material': 'Material',
        'classification.attributes.certification': 'Certification',
        'classification.attributes.warrantyPeriod': 'Warranty Period',
        'classification.attributes.countryOfOrigin': 'Country of Origin',

        // Pricing
        'pricing.basePrice': 'Base Price',
        'pricing.comparePrice': 'Compare Price',
        'pricing.costPrice': 'Cost Price',
        'pricing.currency': 'Currency',
        'pricing.taxRate': 'Tax Rate',
        'pricing.discounts': 'Discounts',

        // Inventory
        'inventory.totalQuantity': 'Total Quantity',
        'inventory.availableQuantity': 'Available Quantity',
        'inventory.reservedQuantity': 'Reserved Quantity',
        'inventory.lowStockThreshold': 'Low Stock Threshold',
        'inventory.trackInventory': 'Track Inventory',
        'inventory.allowBackorder': 'Allow Backorder',
        'inventory.bulkQuantityTiers': 'Bulk Tiers',

        // Marketing
        'marketing.tags': 'Tags',
        'marketing.metaTitle': 'Meta Title',
        'marketing.metaDescription': 'Meta Description',
        'marketing.keywords': 'Keywords',
        'marketing.isFeatured': 'Is Featured',
        'marketing.isBestseller': 'Is Bestseller',
        'marketing.featuredOrder': 'Featured Order',
        'marketing.promotionText': 'Promotion Text',

        // System
        'status': 'Status',
        'collection': 'Collection',
        'createdAt': 'Created At',
        'updatedAt': 'Updated At'
      };

      // 1. Generate and Download CSV using Utility
      const filename = `products_export_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(filteredProducts, filename, productColumns);

      // 2. Log Action
      // Fetch public IP for logging
      let ipAddress = '';
      try {
        const ipRes = await fetch('https://api.ipify.org?format=json');
        const ipData = await ipRes.json();
        ipAddress = ipData.ip;
      } catch (e) {
        console.warn('Could not fetch public IP', e);
      }

      // Log the export action
      await createLog({
        action: 'files_downloaded',
        category: 'products',
        targetType: 'export',
        targetName: 'Products Export',
        ipAddress: ipAddress,
        details: {
          file: filename,
          count: filteredProducts.length,
          filters: {
            status: filterStatus,
            collection: filterCollection,
            search: searchTerm
          }
        }
      });

      success("Products exported successfully");
    } catch (err) {
      console.error('Export failed:', err);
      error(`Failed to export products: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);

    // Initialize Certification Rows (Handle Legacy Array vs New Object)
    const certData = product.classification?.attributes?.certification;
    let initialCertRows = [];
    if (Array.isArray(certData)) {
      // Legacy: Array of strings -> map to { name, link: "" }

      initialCertRows = certData.map(c => {
        // Case 0: Already valid object
        if (typeof c === 'object' && c !== null) {
          return { name: c.name || "", link: c.link || "" };
        }
        // Case 1: Malformed CSV import format: "BIS': 'url" or "'BIS': 'url'"
        if (typeof c === 'string' && c.includes("': '")) {
          const parts = c.split("': '");
          if (parts.length >= 2) {
            // Remove leading/trailing quotes if present
            const name = parts[0].replace(/^['"]/, '');
            const link = parts[1].replace(/['"]$/, '');
            return { name, link };
          }
        }
        // Case 2: Plain string
        return { name: c, link: "" };
      });
    } else if (certData && typeof certData === 'object') {
      // New: Object { ISO: "link" } -> map to { name: "ISO", link: "link" }
      initialCertRows = Object.entries(certData).map(([key, value]) => ({ name: key, link: value }));
    }
    setCertificationRows(initialCertRows);

    // --- SMART EXTRACTION START: Pull Weight/Dimensions from Specifications if missing ---
    let weightVal = product.characteristics?.weight?.value;
    let weightUnit = product.characteristics?.weight?.unit || "grams";
    let dimL = product.characteristics?.dimensions?.length;
    let dimW = product.characteristics?.dimensions?.width;
    let dimH = product.characteristics?.dimensions?.height;
    let dimUnit = product.characteristics?.dimensions?.unit || "mm";

    const specs = product.characteristics?.specifications || [];

    if ((!weightVal || !dimL) && Array.isArray(specs)) {
      const findSpecValue = (keys) => {
        const lowerKeys = keys.map(k => k.toLowerCase());
        for (const s of specs) {
          // Handle { "Weight": "10kg" } format
          for (const [k, v] of Object.entries(s)) {
            if (['name', 'value', 'unit', 'group'].includes(k)) continue;
            if (lowerKeys.includes(k.toLowerCase())) return v;
          }
          // Handle { name: "Weight", value: "10" } format
          if (s.name && lowerKeys.includes(s.name.toLowerCase())) {
            return s.value + (s.unit ? " " + s.unit : "");
          }
        }
        return null;
      };

      // Extract Weight
      if (weightVal === undefined || weightVal === "" || weightVal === null) {
        const rawWeight = findSpecValue(['Weight', 'Product Weight', 'Net Weight', 'Item Weight']);
        if (rawWeight) {
          const match = String(rawWeight).match(/^([\d.]+)\s*([a-zA-Z]*)$/);
          if (match) {
            weightVal = match[1];
            if (match[2]) weightUnit = match[2];
          }
        }
      }

      // Extract Dimensions
      if (!dimL && !dimW && !dimH) {
        const rawDim = findSpecValue(['Dimensions', 'Product Dimensions', 'Size', 'Item Dimensions']);
        if (rawDim) {
          // 10x10x10 variants
          const match = String(rawDim).match(/(\d+(?:\.\d+)?)\s*[xX*]\s*(\d+(?:\.\d+)?)\s*[xX*]\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?/);
          if (match) {
            dimL = match[1];
            dimW = match[2];
            dimH = match[3];
            if (match[4]) dimUnit = match[4];
          }
        }
      }
    }
    // --- SMART EXTRACTION END ---

    const initialData = {
      status: product.status || "active",
      // Identifiers
      productId: product.identifiers?.productId || "",
      //sku: product.identifiers?.sku || "",
      slug: product.identifiers?.slug || "",
      barcode: product.identifiers?.barcode || "",
      mpn: product.identifiers?.mpn || "",
      // Characteristics
      title: product.characteristics?.title || "",
      description: product.characteristics?.description || "",
      imagesPrimary:
        product.characteristics?.images?.primary?.join("\n") || "",
      imagesOffers: product.characteristics?.images?.offers?.join("\n") || "",
      specifications: JSON.stringify(
        product.characteristics?.specifications || [],
        null,
        2
      ),
      weightValue: weightVal || "",
      weightUnit: weightUnit,
      dimensionsLength: dimL || "",
      dimensionsWidth: dimW || "",
      dimensionsHeight: dimH || "",
      dimensionsUnit: dimUnit,

      // Anchor
      category: product.anchor?.category || "",
      subcategory: product.anchor?.subcategory || "",
      subSubcategory: product.anchor?.subSubcategory || "",
      brand: product.anchor?.brand || "",
      manufacturer: product.anchor?.manufacturer || "",
      productType: product.anchor?.productType || "",

      // Classification
      variants: JSON.stringify(
        product.classification?.variants || [],
        null,
        2
      ),
      material: product.classification?.attributes?.material || "",
      certification: JSON.stringify(initialCertRows), // Sync for change detection
      warrantyPeriod:
        product.classification?.attributes?.warrantyPeriod || "",
      countryOfOrigin:
        product.classification?.attributes?.countryOfOrigin || "",

      // Pricing
      basePrice: product.pricing?.basePrice || "",
      comparePrice: product.pricing?.comparePrice || "",
      costPrice: product.pricing?.costPrice || "",
      currency: product.pricing?.currency || "INR",
      taxRate: product.pricing?.taxRate || "",
      discounts: JSON.stringify(product.pricing?.discounts || [], null, 2),

      // Inventory
      totalQuantity: product.inventory?.totalQuantity || "",
      availableQuantity: product.inventory?.availableQuantity || "",
      reservedQuantity: product.inventory?.reservedQuantity || 0,
      lowStockThreshold: product.inventory?.lowStockThreshold || 20,
      bulkQuantityTiers: JSON.stringify(
        product.inventory?.bulkQuantityTiers || [],
        null,
        2
      ),

      // Payment
      payment_isCOD: product.payment?.isCOD !== false ? "true" : "false",
      payment_isOnline: product.payment?.isOnline !== false ? "true" : "false",

      // Marketing
      tags: product.marketing?.tags?.join(", ") || "",
      metaTitle: product.marketing?.metaTitle || "",
      metaDescription: product.marketing?.metaDescription || "",
      keywords: product.marketing?.keywords?.join("\n") || "",
      isFeatured: product.marketing?.isFeatured ? "true" : "false",
      isBestseller: product.marketing?.isBestseller ? "true" : "false",
      featuredOrder: product.marketing?.featuredOrder || 0,
      promotionText: product.marketing?.promotionText || "",

      // Collection
      collection: product.collection || "",
      slugIsManuallyEdited: false, // Allow auto-update on edit as requested
    };

    // Verify change detection works by including initial cert data
    initialData.certification = JSON.stringify(initialCertRows);
    setFormData(initialData);
    setInitialFormData(initialData);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setFormData({
      status: "active",
      // Identifiers
      productId: "",
      //sku: "",
      slug: "",
      barcode: "",


      // Characteristics
      title: "",
      description: "",
      imagesPrimary: "",
      imagesOffers: "",
      specifications: "[]",
      weightValue: "",
      weightUnit: "grams",
      dimensionsLength: "",
      dimensionsWidth: "",
      dimensionsHeight: "",
      dimensionsUnit: "mm",

      // Anchor
      category: "",
      subcategory: "",
      subSubcategory: "",
      brand: "",
      manufacturer: "",
      productType: "",

      // Classification
      variants: "[]",
      material: "",
      certification: "[]",
      warrantyPeriod: "",
      countryOfOrigin: "",

      // Pricing
      basePrice: "",
      comparePrice: "",
      costPrice: "",
      currency: "INR",
      taxRate: 18,
      discounts: "[]",

      // Inventory
      totalQuantity: "",
      availableQuantity: "",
      reservedQuantity: 0,
      lowStockThreshold: 20,
      bulkQuantityTiers: "[]",

      // Payment
      payment_isCOD: "true",
      payment_isOnline: "true",

      // Marketing
      tags: "",
      metaTitle: "",
      metaDescription: "",
      keywords: "",
      isFeatured: "false",
      isBestseller: "false",
      featuredOrder: 0,
      promotionText: "",

      // Collection
      collection: "",
      slugIsManuallyEdited: false,
    });
    setCertificationRows([]); // Reset certifications
    setInitialFormData({}); // Reset initial data for new product
    setShowModal(true);
  };

  const handleImportClick = () => {
    setShowImportModal(true);
    setCsvResults(null);
    setCsvError(null);
    setCollectionName("");
    setSelectedFiles([]);
  };
  // ✅ Bulk Update Attributes Handler (Safe to Auto-Run on User Request)
  const handleBulkUpdateAttributes = async () => {
    if (!window.confirm("Are you sure you want to scan ALL products and extract missing Weight/Dimension data from Specifications? This will update products directly in the database.")) return;

    try {
      setLoading(true);
      const response = await bulkUpdateAttributes();
      if (response.success) {
        success(`Bulk attribute update complete! Processed: ${response.processed}, Updated: ${response.updated}`);
        if (response.errors) {
          console.warn("Bulk update errors:", response.errors);
          info("Some errors occurred. Check console.");
        }
        await loadProducts();
      } else {
        error("Bulk update failed: " + response.error);
      }
    } catch (err) {
      error("Bulk update error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Bulk Generate IDs Handler (Existing)
  const handleBulkGenerateIds = async () => {
    if (!window.confirm("Are you sure you want to auto-generate missing Product IDs and Slugs for ALL products? This may take a while.")) return;

    try {
      setLoading(true); // Or show a specific loading state
      const response = await bulkGenerateIds();
      if (response.success) {
        success(`Bulk generation complete! Processed: ${response.processed}, Updated: ${response.updated}`);
        if (response.errors) {
          console.warn("Bulk generation errors:", response.errors);
          info("Some errors occurred. Check console for details.");
        }
        await loadProducts(); // Refresh list
      } else {
        error("Bulk generation failed: " + response.error);
      }
    } catch (err) {
      error("Bulk generation error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(files);
    setCsvError(null);
    setCsvResults(null);
  };

  const handleCSVUpload = async () => {
    if (selectedFiles.length === 0) {
      setCsvError("Please select at least one CSV file");
      return;
    }

    setUploadingCSV(true);
    setCsvError(null);
    setCsvResults(null);
    try {
      let totalProcessed = 0;
      let totalUpdated = 0;
      let totalCreated = 0;
      let errors = [];

      for (const file of selectedFiles) {
        const text = await file.text();
        const rows = parseCSV(text); // Use our client-side parser

        if (rows.length === 0) {
          errors.push({ file: file.name, error: "Empty CSV or no data rows" });
          continue;
        }

        for (const row of rows) {
          try {
            // Map row to data structure
            // Convert header keys with dots to underscores if needed, or rely on parseCSV doing it
            const doc = mapRowToDoc(row);

            // Check for MPN match globally in existing products
            // We use 'products' state which contains ALL products
            const mpn = doc.identifiers?.mpn;

            // Priority Check: Product ID -> MPN -> Slug
            let existingProduct = null;

            if (doc.identifiers?.productId) {
              existingProduct = products.find(p => p.identifiers?.productId === doc.identifiers.productId);
            }

            if (!existingProduct && mpn) {
              existingProduct = products.find(p => p.identifiers?.mpn === mpn);
            }

            if (!existingProduct && doc.identifiers?.slug) {
              existingProduct = products.find(p => p.identifiers?.slug === doc.identifiers.slug);
            }


            if (existingProduct) {
              // UPDATE EXISTING
              // Use existing product's ID and Collection

              // 1. Preserve Identifiers & Merge
              doc.identifiers = {
                ...(existingProduct.identifiers || {}),
                ...(doc.identifiers || {}),
                productId: existingProduct.identifiers?.productId, // Force preserve
                id: existingProduct.identifiers?.id,
                slug: existingProduct.identifiers?.slug            // Force preserve
              };

              await updateProduct(
                existingProduct._id,
                doc,
                existingProduct.collection
              );
              totalUpdated++;
            } else {
              // CREATE NEW
              // Determine collection: explicit prop > file name > fallback
              const targetCollection = collectionName ||
                file.name.replace(".csv", "").replace(/[^a-zA-Z0-9-_]/g, "-");

              await createProduct(doc, targetCollection);
              totalCreated++;
            }
            totalProcessed++;

          } catch (rowErr) {
            console.error("Row error:", rowErr);
            // Continue with next row
          }
        }
      }

      // Reload products
      await loadProducts();

      const successMsg = `Import Complete!\nProcessed: ${totalProcessed}\nCreated: ${totalCreated}\nUpdated: ${totalUpdated}`;
      if (errors.length > 0) {
        setCsvError(errors.map(e => `${e.file}: ${e.error}`).join("\n"));
        info(successMsg + "\nWith some file errors.");
      } else {
        success(successMsg);
      }

    } catch (err) {
      console.error("Upload error:", err);
      const errorMsg = err.message || "Upload failed.";
      setCsvError(errorMsg);
      error(`Upload failed: ${errorMsg}`);
    } finally {
      setUploadingCSV(false);
    }
  };

  const handleFormChange = (field, value) => {
    setFormData((prev) => {
      const newData = { ...prev, [field]: value };

      // Auto-generate slug from title
      if (field === "title" && !prev.slugIsManuallyEdited) {
        newData.slug = value
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, "") // Remove special chars
          .replace(/\s+/g, "-");        // Replace spaces with -
      }

      // Mark slug as manually edited if user types in slug field
      if (field === "slug") {
        newData.slugIsManuallyEdited = false;
      }

      return newData;
    });
  };

  const handleCategoryChange = (val) => {
    // Check if current subcategory is valid for the new category
    // Valid only if Current Subcategory exists within New Category. 
    // If New Category is empty, we must clear dependents (strict hierarchy).
    const isSubCompatible = val && formData.subcategory && products.some(p => p.anchor?.category === val && p.anchor?.subcategory === formData.subcategory);

    const nextSub = isSubCompatible ? formData.subcategory : "";
    const nextSubSub = isSubCompatible ? formData.subSubcategory : "";

    // We only reset brand/manufacturer if the subcategory context is lost/changed.
    // If subcategory is kept, we likely want to keep brand too if it's compatible. 
    // For simplicity, if subcategory changes, we clear deep dependents.
    const resetProps = isSubCompatible ? {} : {
      subcategory: "",
      subSubcategory: "",
      brand: "",
      manufacturer: "",
      productType: "",
      material: "",
      warrantyPeriod: "",
      countryOfOrigin: ""
    };

    const defaults = getSuggestedDefaults(val, nextSub, nextSubSub);

    setFormData(prev => ({
      ...prev,
      category: val,
      ...resetProps,
      weightUnit: defaults.weightUnit,
      dimensionsUnit: defaults.dimensionsUnit,
      taxRate: defaults.taxRate,
      collection: defaults.collection || prev.collection
    }));
    setDimensionVisibility(defaults.relevantDimensions);
    setDimensionLabels(defaults.relevantDimensionLabels);
    setSuggestedVariantTypes(defaults.suggestedVariantTypes);

    // Auto-populate specs if empty
    if (useSpecBuilder && (!specRows || specRows.length === 0) && defaults.suggestedSpecs.length > 0) {
      const newRows = defaults.suggestedSpecs.map(s => ({
        group: s.group,
        name: s.name,
        value: "",
        unit: s.unit
      }));
      updateSpecsFromRows(newRows);
    }
  };

  const handleSubcategoryChange = (val) => {
    let inferredCategory = formData.category;

    // Auto-select Category if unique to this Subcategory
    // Only if category is not already set or we want to force-correct it? 
    // Safest is to only set if empty.
    if (val && !inferredCategory) {
      const relevantProducts = products.filter(p => p.anchor?.subcategory === val);
      const categories = [...new Set(relevantProducts.map(p => p.anchor?.category).filter(Boolean))];
      if (categories.length === 1) {
        inferredCategory = categories[0];
        // optional: notify user?
      }
    }

    const resetProps = {
      subcategory: val,
      subSubcategory: "", // Always clear sub-sub when sub changes
    };

    const defaults = getSuggestedDefaults(inferredCategory, val, "");

    setFormData(prev => ({
      ...prev,
      category: inferredCategory,
      ...resetProps,
      weightUnit: defaults.weightUnit,
      dimensionsUnit: defaults.dimensionsUnit,
      taxRate: defaults.taxRate,
      collection: defaults.collection || prev.collection
    }));
    setDimensionVisibility(defaults.relevantDimensions);
    setDimensionLabels(defaults.relevantDimensionLabels);
    setSuggestedVariantTypes(defaults.suggestedVariantTypes);

    if (useSpecBuilder && defaults.suggestedSpecs.length > 0) {
      if (!specRows || specRows.length === 0 || (specRows.length < 3 && specRows.every(r => r.value === ""))) {
        const newRows = defaults.suggestedSpecs.map(s => ({
          group: s.group,
          name: s.name,
          value: "",
          unit: s.unit
        }));
        updateSpecsFromRows(newRows);
      }
    }
  };

  const handleSubSubcategoryChange = (val) => {
    let inferredCategory = formData.category;
    let inferredSubcategory = formData.subcategory;

    // Auto-select Parent Hierarchy if unique
    if (val && (!inferredCategory || !inferredSubcategory)) {
      const relevantProducts = products.filter(p => p.anchor?.subSubcategory === val);

      if (!inferredSubcategory) {
        const subcategories = [...new Set(relevantProducts.map(p => p.anchor?.subcategory).filter(Boolean))];
        if (subcategories.length === 1) inferredSubcategory = subcategories[0];
      }

      // Refine based on new or existing subcategory
      const currentSub = inferredSubcategory || formData.subcategory;
      if (!inferredCategory) {
        const refinedProducts = currentSub
          ? relevantProducts.filter(p => p.anchor?.subcategory === currentSub)
          : relevantProducts;
        const categories = [...new Set(refinedProducts.map(p => p.anchor?.category).filter(Boolean))];
        if (categories.length === 1) inferredCategory = categories[0];
      }
    }

    setFormData(prev => ({
      ...prev,
      subSubcategory: val,
      category: inferredCategory || prev.category,
      subcategory: inferredSubcategory || prev.subcategory
    }));

    const defaults = getSuggestedDefaults(inferredCategory || formData.category, inferredSubcategory || formData.subcategory, val);

    setFormData(prev => ({
      ...prev,
      weightUnit: defaults.weightUnit,
      dimensionsUnit: defaults.dimensionsUnit,
      taxRate: defaults.taxRate,
      collection: defaults.collection || prev.collection
    }));
    setDimensionVisibility(defaults.relevantDimensions);
    setDimensionLabels(defaults.relevantDimensionLabels);

    if (defaults.suggestedVariantTypes && defaults.suggestedVariantTypes.length > 0) {
      setSuggestedVariantTypes(defaults.suggestedVariantTypes);
    }
  };

  const handleSave = async () => {
    // 1. Form Validation
    const requiredFields = [
      { key: "title", label: "Product Title" },
      { key: "category", label: "Category" },
      { key: "basePrice", label: "Base Price" },
      { key: "totalQuantity", label: "Total Quantity" },
      { key: "availableQuantity", label: "Available Quantity" },
      { key: "collection", label: "Collection Name" },
      { key: "description", label: "Description" },
      { key: "slug", label: "Slug" },
      { key: "imagesPrimary", label: "Primary Images URLs" },
    ];

    for (const field of requiredFields) {
      const val = formData[field.key];
      if (val === undefined || val === null || val === "" || (typeof val === "string" && !val.trim())) {
        error(`${field.label} is required.`);
        return;
      }
    }

    try {
      // Parse JSON fields
      let specifications = [];
      let variants = [];
      let discounts = [];
      let bulkQuantityTiers = [];

      try {
        specifications = JSON.parse(formData.specifications || "[]");
        variants = JSON.parse(formData.variants || "[]");
        discounts = JSON.parse(formData.discounts || "[]");
        bulkQuantityTiers = JSON.parse(formData.bulkQuantityTiers || "[]");
      } catch (parseError) {
        error(
          "Error parsing JSON fields. Please check your specifications, variants, discounts, or bulk tiers format."
        );
        return;
      }

      const productData = {
        status: formData.status || "active",
        identifiers: {
          productId: formData.productId.trim(),
          slug:
            (formData.slug || "").trim() ||
            (formData.title || "").toLowerCase().replace(/\s+/g, "-"),
          barcode: (formData.barcode || "").trim(),
          mpn: formData.mpn ? formData.mpn.trim() : "",
        },
        characteristics: {
          title: formData.title.trim(),
          description: formData.description.trim(),
          images: {
            primary: (formData.imagesPrimary || "")
              .split("\n")
              .map((url) => url.trim())
              .filter(Boolean),
            offers: (formData.imagesOffers || "")
              .split("\n")
              .map((url) => url.trim())
              .filter(Boolean),
          },
          specifications: specifications,
          weight: {
            value: parseFloat(formData.weightValue) || undefined,
            unit: formData.weightUnit,
          },
          dimensions: {
            length: parseFloat(formData.dimensionsLength) || undefined,
            width: parseFloat(formData.dimensionsWidth) || undefined,
            height: parseFloat(formData.dimensionsHeight) || undefined,
            unit: formData.dimensionsUnit,
          },
        },
        anchor: {
          category: (formData.category || "").trim(),
          subcategory: (formData.subcategory || "").trim(),
          subSubcategory: (formData.subSubcategory || "").trim(),
          brand: (formData.brand || "").trim(),
          manufacturer: (formData.manufacturer || "").trim(),
          productType: (formData.productType || "").trim(),
        },
        classification: {
          variants: variants,
          attributes: {
            material: (formData.material || "").trim(),
            certification: certificationRows.reduce((acc, row) => {
              if (row.name && row.name.trim()) {
                acc[row.name.trim()] = row.link ? row.link.trim() : "";
              }
              return acc;
            }, {}),
            warrantyPeriod: formData.warrantyPeriod.trim(),
            countryOfOrigin: formData.countryOfOrigin.trim(),
          },
        },
        pricing: {
          basePrice: parseFloat(formData.basePrice),
          comparePrice: formData.comparePrice
            ? parseFloat(formData.comparePrice)
            : undefined,
          costPrice: formData.costPrice
            ? parseFloat(formData.costPrice)
            : undefined,
          currency: formData.currency,
          taxRate: formData.taxRate ? parseFloat(formData.taxRate) : undefined,
          discounts: discounts,
        },
        inventory: {
          totalQuantity: parseInt(formData.totalQuantity),
          availableQuantity: parseInt(formData.availableQuantity),
          reservedQuantity: parseInt(formData.reservedQuantity) || 0,
          lowStockThreshold: parseInt(formData.lowStockThreshold) || 20,
          bulkQuantityTiers: bulkQuantityTiers,
        },
        payment: {
          isCOD: formData.payment_isCOD === "true",
          isOnline: formData.payment_isOnline === "true",
        },
        marketing: {
          tags: formData.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          metaTitle: formData.metaTitle.trim(),
          metaDescription: formData.metaDescription.trim(),
          keywords: formData.keywords
            .split("\n")
            .map((k) => k.trim())
            .filter(Boolean),
          isFeatured: formData.isFeatured === "true",
          isBestseller: formData.isBestseller === "true",
          featuredOrder: parseInt(formData.featuredOrder) || 0,
          promotionText: formData.promotionText.trim(),
        },
      };

      if (editingProduct) {
        // Check for changes before updating
        const isUnchanged = JSON.stringify(formData) === JSON.stringify(initialFormData);
        if (isUnchanged) {
          info("No changes detected.");
          setShowModal(false);
          return;
        }

        // Update existing product
        await updateProduct(
          editingProduct._id,
          productData,
          formData.collection
        );
        success("Product updated successfully!");
      } else {
        // Create new product
        await createProduct(productData, formData.collection);
        success("Product created successfully!");
      }

      setShowModal(false);
      await loadProducts();
    } catch (err) {
      // console.error("Save error:", error);
      error("Failed to save product: " + err.message);
    }
  };

  const getStatusDropdown = (product) => {
    // ✅ Use status field directly, default to "active" if not set
    const currentStatus = product.status || "active";

    return (
      <select
        value={currentStatus}
        onChange={(e) => handleStatusChange(product, e.target.value)}
        className={`w-full px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border-2 transition cursor-pointer focus:ring-2 focus:ring-primary-500 focus:outline-none
        ${currentStatus === "active" ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100" : ""}
        ${currentStatus === "draft" ? "bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100" : ""}
        ${currentStatus === "inactive" ? "bg-orange-100 border-orange-200 text-orange-800 hover:bg-orange-200" : ""}
        ${currentStatus === "discontinued" ? "bg-red-50 border-red-200 text-red-700 hover:bg-red-100" : ""}
      `}
      >
        <option value="active">Active</option>
        <option value="draft">Draft</option>
        <option value="inactive">Inactive</option>
        <option value="discontinued">Discontinued</option>
      </select>
    );
  };

  const getStockDisplay = (stock) => {
    if (stock < 5) {
      return (
        <span className="text-red-600 font-bold flex items-center text-xs sm:text-sm">
          <AlertTriangle size={14} className="mr-1" /> {stock}
        </span>
      );
    }
    if (stock < LOW_STOCK_THRESHOLD) {
      return (
        <span className="text-orange-500 font-semibold flex items-center text-xs sm:text-sm">
          <Zap size={14} className="mr-1" /> {stock}
        </span>
      );
    }
    return (
      <span className="text-green-600 font-medium text-xs sm:text-sm">
        {stock}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-primary-600">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 animate-spin text-primary-600 mx-auto mb-4" />
          <p className="text-slate-600 text-lg font-medium">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-primary-600 text-slate-900 font-sans overflow-x-hidden [&::-webkit-scrollbar]:hidden">
      <div className="p-3 xs:p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">

        {/* Header Section */}
        <div className="mb-8 animate-fade-in-down">
          {/* Wrapper */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">

            {/* LEFT SIDE — Title + Mobile Refresh */}
            <div className="flex flex-wrap items-center justify-between w-full sm:w-auto gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2 tracking-tight">
                <div className="p-2 bg-white rounded-2xl shadow-sm border border-slate-100">
                  <Package className="w-6 h-6 text-primary-600" />
                </div>
                <span className="hidden sm:inline">Product Catalog</span>
                <span className="sm:hidden text-xl">Products</span>
              </h1>

              <div className="flex items-center gap-2 sm:hidden shrink-0">
                <span className="bg-white text-slate-600 px-2 py-1.5 rounded-lg text-xs font-bold border border-slate-200 shadow-sm">
                  {products.length}
                </span>
                {/* MOBILE Refresh only */}
                <button
                  onClick={loadProducts}
                  className="flex items-center justify-center px-2 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all"
                >
                  <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                </button>
                {/* MOBILE Export */}
                <button
                  onClick={exportToCSV}
                  disabled={isExporting || products.length === 0}
                  className="flex items-center justify-center px-2 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all disabled:opacity-50"
                >
                  <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                </button>
              </div>
            </div>

            {/* RIGHT SIDE — Desktop Buttons */}
            <div className="hidden sm:flex flex-wrap gap-2">
              <button
                onClick={loadProducts}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-primary-600 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 group"
              >
                <RefreshCw size={16} className={`group-hover:rotate-180 transition-transform duration-500 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                onClick={exportToCSV}
                disabled={isExporting || products.length === 0}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-primary-800 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                <Download size={16} className={isExporting ? "animate-bounce" : ""} />
                <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>
              <button
                onClick={handleImportClick}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-primary-600 hover:bg-primary-50 text-sm font-bold rounded-xl border border-primary-200 shadow-sm hover:shadow-md transition-all active:scale-95"
              >
                <Upload size={16} />
                <span>Import CSV</span>
              </button>
              <button
                onClick={handleAddNew}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-600 text-white hover:bg-primary-700 text-sm font-bold rounded-xl shadow-lg shadow-primary-500/30 transition-all active:scale-95"
              >
                <PlusCircle size={18} />
                <span>Add Product</span>
              </button>
            </div>

            {/* MOBILE Action Buttons (Stacked Row) */}
            <div className="sm:hidden grid grid-cols-2 gap-2 mt-2">
              <button
                onClick={handleImportClick}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white text-primary-600 hover:bg-primary-50 text-sm font-bold rounded-xl border border-primary-200 shadow-sm transition-all active:scale-95"
              >
                <Upload size={16} />
                <span>Import</span>
              </button>
              <button
                onClick={handleAddNew}
                className="flex items-center justify-center gap-2 px-3 py-2.5 bg-primary-600 text-white hover:bg-primary-700 text-sm font-bold rounded-xl shadow-lg shadow-primary-500/30 transition-all active:scale-95"
              >
                <PlusCircle size={16} />
                <span>Add New</span>
              </button>
            </div>

          </div>

          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <p className="text-slate-500 text-base max-w-2xl ml-1 hidden sm:block">
                Manage your product inventory, pricing, and specifications.
              </p>
              <button
                onClick={handleBulkGenerateIds}
                className="text-xs font-medium text-slate-500 hover:text-primary-600 underline"
              >
                Bulk Generate IDs
              </button>
              <span className="text-slate-300">|</span>
              <button
                onClick={handleBulkUpdateAttributes}
                className="text-xs font-medium text-slate-500 hover:text-primary-600 underline"
              >
                Bulk Update Attributes
              </button>
            </div>
            <p className="hidden sm:block text-sm font-medium text-slate-500 bg-white px-3 py-1 rounded-full shadow-sm border border-slate-100 ml-auto sm:ml-0">
              Total: <span className="font-bold text-slate-900">{products.length}</span>
            </p>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-white shadow-xl shadow-slate-200/40 rounded-2xl p-5 mb-8 border border-slate-100 animate-fade-in-up delay-75">
          {/* Search Bar */}
          <div className="relative mb-4 group">
            <Search
              size={20}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors"
            />
            <input
              type="text"
              placeholder="Search products by Name, Category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-slate-600 placeholder:text-slate-400 text-primary-600 focus:bg-white"
            />
          </div>

          {/* Mobile Filter Toggle */}
          <button
            onClick={() => setShowMobileFilters(!showMobileFilters)}
            className="lg:hidden w-full flex items-center justify-between px-4 py-3 text-primary-600 rounded-xl text-sm font-bold text-slate-700 mb-2 border border-slate-200"
          >
            <span className="flex items-center gap-2">
              <Filter size={16} />
              Filters
            </span>
            {showMobileFilters ? <X size={16} /> : <ChevronRight size={16} />}
          </button>

          {/* Filter Dropdowns */}
          <div className={`${showMobileFilters ? 'block' : 'hidden'} lg:block`}>
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              {/* Status Dropdown */}
              <div className="relative">
                <label className="text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide block ml-1">
                  Status
                </label>
                <div className="relative">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 appearance-none bg-white cursor-pointer font-bold text-slate-700 transition-all hover:border-primary-300"
                  >
                    {["all", "active", "draft", "discontinued", "inactive", "low_stock", "out_of_stock"].map((status) => (
                      <option key={status} value={status}>
                        {status
                          .replace(/_/g, " ")
                          .split(" ")
                          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                          .join(" ")}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Collection Dropdown */}
              {availableCollections.length > 0 && (
                <div className="relative">
                  <label className="text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide block ml-1">
                    Collection
                  </label>
                  <div className="relative">
                    <select
                      value={filterCollection}
                      onChange={(e) => setFilterCollection(e.target.value)}
                      className="w-full pl-4 pr-10 py-3 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 appearance-none bg-white cursor-pointer font-bold text-slate-700 transition-all hover:border-primary-300"
                    >
                      <option value="all">All Collections</option>
                      {availableCollections.map((collection) => (
                        <option key={collection} value={collection}>
                          {collection}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top Pagination */}
        <div className="mb-6 flex justify-center">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            className="bg-white/50 backdrop-blur-sm rounded-xl shadow-sm p-2 border border-slate-100"
          />
        </div>


        {/* Products Table - Desktop */}
        <div className="hidden lg:block bg-white shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-100 overflow-hidden animate-fade-in-up delay-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-primary-900 text-white uppercase text-xs font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-4 rounded-tl-2xl">Image</th>
                  <th className="px-6 py-4">Product Name</th>
                  {/* <th className="px-6 py-4">SKU</th> */}
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Collection</th>
                  <th className="px-6 py-4 text-right">Price</th>
                  <th className="px-6 py-4 text-center">Stock</th>
                  <th className="px-6 py-4 rounded-tr-2xl text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.length > 0 ? (
                  paginatedProducts.map((p, index) => (
                    <tr
                      key={p._id || index}
                      className="hover:text-primary-600 transition-colors group animate-fade-in-up"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <td className="px-6 py-4">
                        <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                          <img
                            src={
                              p.characteristics?.images?.primary?.[0] ||
                              p.characteristics?.images?.[0] ||
                              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3E%3Crect width='150' height='150' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' font-family='sans-serif' font-size='14' fill='%239ca3af' text-anchor='middle' dy='.3em'%3ENo Image%3C/text%3E%3C/svg%3E"
                            }
                            alt={p.identifiers?.name || p.characteristics?.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p
                          className="font-bold text-slate-800 hover:text-primary-600 cursor-pointer transition-colors text-base line-clamp-2"
                          onClick={() => handleEdit(p)}
                          title="Click to edit product"
                        >
                          {p.identifiers?.name || p.characteristics?.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          {p.isFeatured && <span className="text-[10px] font-bold px-1.5 py-0.5 bg-yellow-100 text-yellow-700 rounded border border-yellow-200 uppercase">Featured</span>}
                          {p.isBestseller && <span className="text-[10px] font-bold px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded border border-purple-200 uppercase">Bestseller</span>}
                        </div>
                      </td>
                      {/* <td className="px-6 py-4 font-mono text-xs text-slate-500">{p.identifiers?.sku}</td> */}
                      <td className="px-6 py-4 text-slate-600 font-medium">{p.anchor?.category}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                          {p.collection || "None"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-900">
                        ₹{p.pricing?.basePrice?.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {getStockDisplay(p.inventory?.availableQuantity || 0)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {getStatusDropdown(p)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="text-center py-16 text-slate-400">
                      <div className="text-primary-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
                        <PackageSearch className="w-10 h-10 text-slate-300" />
                      </div>
                      <p className="text-lg font-bold text-slate-500">No products found.</p>
                      <p className="text-sm">Try adjusting your filters.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile/Tablet Card View */}
        <div className="lg:hidden space-y-5">
          {paginatedProducts.length > 0 ? (
            paginatedProducts.map((p) => (
              <div
                key={p._id}
                onClick={() => handleEdit(p)}
                className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden animate-fade-in-up cursor-pointer active:scale-[0.98] transition-all"
              >
                {/* Card Header */}
                <div className="bg-primary-900 p-3 sm:p-4 text-white relative overflow-hidden flex justify-between items-start">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none"></div>

                  <div className="flex gap-3 sm:gap-4 relative z-10 w-full">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white p-0.5 shrink-0 overflow-hidden">
                      <img
                        src={
                          p.characteristics?.images?.primary?.[0] ||
                          p.characteristics?.images?.[0] ||
                          "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3E%3Crect width='150' height='150' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='50%25' font-family='sans-serif' font-size='14' fill='%239ca3af' text-anchor='middle' dy='.3em'%3ENo Image%3C/text%3E%3C/svg%3E"
                        }
                        alt={p.identifiers?.name || p.characteristics?.title}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm sm:text-base leading-tight mb-1 text-white line-clamp-2 break-words">
                        {p.identifiers?.name || p.characteristics?.title}
                      </h3>
                      {/* <p className="text-xs text-slate-400 font-mono mb-2">{p.identifiers?.sku}</p> */}
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">

                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="text-primary-600 p-2 sm:p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Price</p>
                      <p className="font-bold text-slate-900 text-base sm:text-lg">₹{p.pricing?.basePrice?.toLocaleString()}</p>
                    </div>
                    <div className="text-primary-600 p-2 sm:p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Stock</p>
                      <div className="flex items-center text-sm">
                        {getStockDisplay(p.inventory?.availableQuantity || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600">
                    <span className="font-bold">Category:</span> <span className="truncate max-w-[100px]">{p.anchor?.category}</span>
                    <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                    <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold border border-blue-100 truncate max-w-[100px]">
                      {p.collection || "No Coll."}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">Status</label>
                      {getStatusDropdown(p)}
                    </div>
                  </div>

                </div>


              </div>
            ))
          ) : (
            <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-10 text-center animate-fade-in-up">
              <PackageSearch className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-bold">No products match your filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Pagination */}
      <div className="my-8 flex justify-center">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          className="bg-white rounded-xl shadow-sm p-3 border border-slate-100"
        />
      </div>

      {/* Footer Stats */}
      <div className="bg-primary-900 rounded-2xl shadow-xl shadow-slate-900/20 p-5 border border-slate-800 text-slate-400 text-sm hidden sm:block">
        <div className="flex text-center sm:text-left flex-col sm:flex-row justify-between items-center gap-2">
          <span>
            Showing <span className="font-bold text-white">{filteredProducts.length}</span> of{" "}
            <span className="font-bold text-white">{products.length}</span> products
            {filterCollection !== "all" && (
              <span className="ml-1 opacity-75">
                (Collection: <span className="text-primary-300">{filterCollection}</span>)
              </span>
            )}
          </span>
          <span className="text-xs bg-white/10 px-3 py-1 rounded-full">
            Page {currentPage} of {totalPages}
          </span>
        </div>
      </div>

      {/* CSV Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl relative max-h-[90vh] flex flex-col border border-white/20 overflow-hidden animate-fade-in-up">
            {/* Fixed Header */}
            <div className="p-6 bg-primary-900 text-white flex-shrink-0 flex justify-between items-center relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl pointer-events-none"></div>
              <h3 className="text-xl font-bold flex items-center gap-3 relative z-10">
                <div className="p-2 bg-white/10 rounded-lg">
                  <Upload size={20} className="text-primary-400" />
                </div>
                Import Products from CSV
              </h3>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors relative z-10">
                <XCircle size={24} />
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 overflow-y-auto flex-1">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select CSV File(s):
                </label>
                <input
                  type="file"
                  accept=".csv"
                  multiple
                  onChange={handleFileChange}
                  className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-primary-500 text-sm"
                />
                {selectedFiles.length > 0 && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm font-semibold text-blue-900 mb-2">
                      Selected files ({selectedFiles.length}):
                    </p>
                    <ul className="text-sm text-blue-800 space-y-1">
                      {selectedFiles.map((file, index) => (
                        <li key={index} className="flex items-center">
                          <Download size={14} className="mr-2" />
                          {file.name} ({(file.size / 1024).toFixed(2)} KB)
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Collection Name (Optional):
                </label>
                <input
                  type="text"
                  value={collectionName}
                  onChange={(e) => setCollectionName(e.target.value)}
                  placeholder="Leave empty to use filename"
                  className="w-full border border-gray-300 px-3 sm:px-4 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  If empty, collection name will be derived from the filename
                </p>
              </div>

              {csvError && (
                <div className="p-3 sm:p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 font-semibold text-sm">Error:</p>
                  <p className="text-red-700 text-xs sm:text-sm">{csvError}</p>
                </div>
              )}

              {csvResults && (
                <div
                  className={`p-3 sm:p-4 rounded-lg border ${csvResults.success
                    ? "bg-green-50 border-green-200"
                    : "bg-yellow-50 border-yellow-200"
                    }`}
                >
                  <p className="font-semibold mb-2 text-sm">Import Results:</p>
                  <p className="text-xs sm:text-sm">
                    Files Processed: {csvResults.totalFilesProcessed}
                  </p>

                  {csvResults.results && csvResults.results.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs sm:text-sm font-semibold mb-1">
                        Successfully Processed:
                      </p>
                      <ul className="text-xs sm:text-sm space-y-1">
                        {csvResults.results.map((result, index) => (
                          <li key={index} className="ml-4">
                            • {result.file} → Collection: {result.collection}
                            <br />
                            <span className="ml-4 text-xs">
                              Rows: {result.rowsProcessed}, Upserted:{" "}
                              {result.upserted}, Updated: {result.updated}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {csvResults.errors && csvResults.errors.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs sm:text-sm font-semibold mb-1 text-red-700">
                        Errors:
                      </p>
                      <ul className="text-xs sm:text-sm space-y-1 text-red-600">
                        {csvResults.errors.map((err, index) => (
                          <li key={index} className="ml-4">
                            • {err.file}: {err.error}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Fixed Footer with Action Buttons */}
            <div className="p-4 sm:p-6 border-t flex-shrink-0">
              <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setCsvResults(null);
                    setCsvError(null);
                    setSelectedFiles([]);
                  }}
                  className="w-full sm:w-auto px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300 transition font-medium text-sm"
                >
                  Close
                </button>
                <button
                  onClick={handleCSVUpload}
                  disabled={uploadingCSV || selectedFiles.length === 0}
                  className={`w-full sm:w-auto px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg transition font-medium shadow-lg flex items-center justify-center text-sm ${uploadingCSV || selectedFiles.length === 0
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-primary-600 hover:bg-primary-700 text-white"
                    }`}
                >
                  {uploadingCSV ? (
                    <>
                      <RefreshCw size={16} className="animate-spin mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload size={16} className="mr-2" />
                      Upload and Import
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Product Edit/Create Modal - Premium */}
      {showModal && (
        <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-6xl rounded-2xl shadow-2xl relative my-4 sm:my-8 max-h-[95vh] flex flex-col border border-white/20 animate-fade-in-up">
            {/* Fixed Header */}
            <div className="p-5 bg-primary-900 text-white flex-shrink-0 flex justify-between items-center relative overflow-hidden rounded-t-2xl">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
              <h3 className="text-xl font-bold flex items-center gap-3 relative z-10 text-white">
                <div className="p-2 bg-white/10 rounded-xl">
                  {editingProduct ? <Pencil size={22} className="text-white-400" /> : <PlusCircle size={22} className="text-emerald-400" />}
                </div>
                {editingProduct ? "Edit Product Details" : "Add New Product"}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors relative z-10">
                <XCircle size={24} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto flex-1 p-4 sm:p-6">
              <div className="space-y-6 sm:space-y-8">
                {/* SECTION 1: Identifiers */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">1</span>
                    Product Identifiers
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Product ID</label>
                      <input
                        value={formData.productId || ""}
                        disabled
                        placeholder="Auto generated"
                        className="w-full bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg text-sm text-gray-500 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Slug</label>
                      <input
                        value={formData.slug || ""}
                        disabled
                        placeholder="Auto-generated from title"
                        className="w-full bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg text-sm text-gray-500 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Barcode (EAN/UPC)</label>
                      <input
                        value={formData.barcode || ""}
                        onChange={(e) => handleFormChange("barcode", e.target.value)}
                        placeholder="Ex: 3606480440474"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm transition-shadow"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">MPN</label>
                      <input
                        value={formData.mpn || ""}
                        onChange={(e) => handleFormChange("mpn", e.target.value)}
                        placeholder="Ex: A9F74116"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm transition-shadow"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: Basic Information */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">2</span>
                    Basic Information
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Product Title <span className="text-red-500">*</span></label>
                      <input
                        value={formData.title || ""}
                        onChange={(e) => handleFormChange("title", e.target.value)}
                        placeholder="Ex: Schneider Electric Acti9 iC60N Miniature Circuit Breaker"
                        className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm shadow-sm transition-shadow"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description <span className="text-red-500">*</span></label>
                      <textarea
                        rows="4"
                        value={formData.description || ""}
                        onChange={(e) => handleFormChange("description", e.target.value)}
                        placeholder="Detailed product description..."
                        className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm shadow-sm transition-shadow"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Primary Images (One URL per line)</label>
                        <textarea
                          rows="3"
                          value={formData.imagesPrimary || ""}
                          onChange={(e) => handleFormChange("imagesPrimary", e.target.value)}
                          placeholder="https://example.com/image1.jpg"
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Offer Images (One URL per line)</label>
                        <textarea
                          rows="3"
                          value={formData.imagesOffers || ""}
                          onChange={(e) => handleFormChange("imagesOffers", e.target.value)}
                          placeholder="https://example.com/offer1.jpg"
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: Classification */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">3</span>
                    Category & Classification
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Category <span className="text-red-500">*</span></label>
                      <Combobox
                        value={formData.category}
                        onChange={handleCategoryChange}
                        options={uniqueCategories}
                        placeholder="Select Category"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory</label>
                      <Combobox
                        value={formData.subcategory}
                        onChange={handleSubcategoryChange}
                        options={availableSubcategories}
                        placeholder="Select Subcategory"
                        disabled={!formData.category}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Sub-Subcategory</label>
                      <Combobox
                        value={formData.subSubcategory}
                        onChange={handleSubSubcategoryChange}
                        options={availableSubSubcategories}
                        placeholder="Select Sub-Subcategory"
                        disabled={!formData.subcategory}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
                      <Combobox
                        value={formData.brand}
                        onChange={(val) => handleFormChange("brand", val)}
                        options={availableBrands}
                        placeholder="Select Brand"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer</label>
                      <Combobox
                        value={formData.manufacturer}
                        onChange={(val) => handleFormChange("manufacturer", val)}
                        options={availableManufacturers}
                        placeholder="Select Manufacturer"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Product Type</label>
                      <Combobox
                        value={formData.productType}
                        onChange={(val) => handleFormChange("productType", val)}
                        options={availableProductTypes}
                        placeholder="Select Type"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Collection</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={formData.collection || ""}
                          onChange={(e) => {
                            handleFormChange("collection", e.target.value);
                            setShowCollectionDropdown(true);
                          }}
                          onFocus={() => setShowCollectionDropdown(true)}
                          onBlur={() => setTimeout(() => setShowCollectionDropdown(false), 200)}
                          placeholder="Collection Name"
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm pr-8"
                          autoComplete="off"
                        />
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
                          <ChevronRight size={14} className={`transform transition-transform ${showCollectionDropdown ? "rotate-90" : ""}`} />
                        </div>
                        {showCollectionDropdown && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                            {availableCollections.filter(c => c.toLowerCase().includes((formData.collection || "").toLowerCase())).length > 0 ? (
                              <ul className="py-1">
                                {availableCollections
                                  .filter(c => c.toLowerCase().includes((formData.collection || "").toLowerCase()))
                                  .map((col) => (
                                    <li
                                      key={col}
                                      className="px-4 py-2 hover:bg-primary-50 cursor-pointer text-sm text-gray-700 flex items-center justify-between group"
                                      onMouseDown={(e) => {
                                        e.preventDefault();
                                        handleFormChange("collection", col);
                                        setShowCollectionDropdown(false);
                                      }}
                                    >
                                      <span>{col}</span>
                                      {formData.collection === col && <CheckCircle size={14} className="text-primary-600" />}
                                    </li>
                                  ))}
                              </ul>
                            ) : (
                              <div className="px-4 py-3 text-sm text-gray-500 italic bg-gray-50">
                                Press Enter to create "<span className="font-semibold text-gray-800">{formData.collection}</span>"
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                      <select
                        value={formData.status || "active"}
                        onChange={(e) => handleFormChange("status", e.target.value)}
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="inactive">Inactive</option>
                        <option value="discontinued">Discontinued</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">4</span>
                    Physical Attributes <span className="text-red-500 ml-1">*</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Material</label>
                      <Combobox
                        value={formData.material}
                        onChange={(val) => handleFormChange("material", val)}
                        options={availableMaterials}
                        placeholder="Select or enter material..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Certifications (Name & Link)
                      </label>
                      <div className="space-y-2">
                        {certificationRows.map((row, idx) => (
                          <div key={idx} className="flex gap-2 items-center">
                            <input
                              placeholder="Name (e.g. ISO 9001)"
                              value={row.name || ""}
                              onChange={(e) => {
                                const newRows = [...certificationRows];
                                newRows[idx].name = e.target.value;
                                updateCertifications(newRows);
                              }}
                              className="flex-1 min-w-0 border border-gray-300 px-2 py-1.5 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                            />
                            <input
                              placeholder="Link (Optional)"
                              value={row.link || ""}
                              onChange={(e) => {
                                const newRows = [...certificationRows];
                                newRows[idx].link = e.target.value;
                                updateCertifications(newRows);
                              }}
                              className="flex-1 min-w-0 border border-gray-300 px-2 py-1.5 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                            />
                            <button
                              onClick={() => {
                                const newRows = certificationRows.filter((_, i) => i !== idx);
                                updateCertifications(newRows);
                              }}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                              title="Remove Certification"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => updateCertifications([...certificationRows, { name: "", link: "" }])}
                          className="text-xs font-bold text-primary-600 hover:text-primary-800 flex items-center gap-1 mt-1"
                        >
                          <PlusCircle size={14} /> Add Certification
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Warranty Period</label>
                      <Combobox
                        value={formData.warrantyPeriod}
                        onChange={(val) => handleFormChange("warrantyPeriod", val)}
                        options={availableWarrantyPeriods}
                        placeholder="Select or enter warranty period..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Country of Origin</label>
                      <Combobox
                        value={formData.countryOfOrigin}
                        onChange={(val) => handleFormChange("countryOfOrigin", val)}
                        options={availableCountries}
                        placeholder="Select or enter country..."
                      />
                    </div>
                  </div>

                  {/* Specifications Builder (Moved from Advanced) */}
                  <div className="mt-6 pt-6 border-t border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-medium text-gray-700">
                        Additional Specifications
                      </label>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={useSpecBuilder} onChange={(e) => setUseSpecBuilder(e.target.checked)} />
                        <div className="w-8 h-4 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary-600"></div>
                        <span className="ml-2 text-xs font-medium text-gray-500">Visual Editor</span>
                      </label>
                    </div>

                    {useSpecBuilder ? (
                      <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                        {specRows.length > 0 ? (
                          <div className="space-y-2">
                            {specRows.map((row, idx) => (
                              <div key={idx} className="flex flex-col sm:flex-row gap-2 items-start sm:items-center bg-white p-2 rounded border border-gray-200 shadow-sm group">
                                <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 flex-1 w-full items-center">                                  <input
                                  placeholder="Group (e.g. Technical)"
                                  value={row.group || ""}
                                  onChange={(e) => {
                                    const newRows = [...specRows];
                                    newRows[idx].group = e.target.value;
                                    updateSpecsFromRows(newRows);
                                  }}
                                  className="text-xs p-1.5 border rounded focus:ring-1 focus:ring-primary-500"
                                />
                                  <input
                                    placeholder="Name (e.g. Color)"
                                    value={row.name || ""}
                                    onChange={(e) => {
                                      const newRows = [...specRows];
                                      newRows[idx].name = e.target.value;
                                      updateSpecsFromRows(newRows);
                                    }}
                                    className="font-medium text-xs p-1.5 border rounded focus:ring-1 focus:ring-primary-500"
                                  />
                                  <input
                                    placeholder="Value (e.g. Red)"
                                    value={row.value || ""}
                                    onChange={(e) => {
                                      const newRows = [...specRows];
                                      newRows[idx].value = e.target.value;
                                      updateSpecsFromRows(newRows);
                                    }}
                                    className="text-xs p-1.5 border rounded focus:ring-1 focus:ring-primary-500"
                                  />
                                  <input
                                    placeholder="Unit (Optional)"
                                    value={row.unit || ""}
                                    onChange={(e) => {
                                      const newRows = [...specRows];
                                      newRows[idx].unit = e.target.value;
                                      updateSpecsFromRows(newRows);
                                    }}
                                    className="text-xs p-1.5 border rounded focus:ring-1 focus:ring-primary-500"
                                  />
                                </div>
                                <button
                                  onClick={() => {
                                    const newRows = specRows.filter((_, i) => i !== idx);
                                    updateSpecsFromRows(newRows);
                                  }}
                                  className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors self-end sm:self-center"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-6 text-gray-400 text-sm">
                            No specifications added yet. Select a category to auto-populate or add manually.
                          </div>
                        )}
                        <button
                          onClick={() => updateSpecsFromRows([...specRows, { group: "General", name: "", value: "", unit: "" }])}
                          className="mt-3 text-xs font-bold text-primary-600 hover:text-primary-800 flex items-center gap-1"
                        >
                          <PlusCircle size={14} /> Add Specification Field
                        </button>
                      </div>
                    ) : (
                      <textarea
                        rows="6"
                        value={formData.specifications || ""}
                        onChange={(e) => handleFormChange("specifications", e.target.value)}
                        placeholder='[
  {"group": "Connector", "name": "Connector Type", "value": "HDMI Type-A (Standard)", "unit": ""},
  {"group": "Technical", "name": "HDMI Version", "value": 2, "unit": ""}
]'
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 font-mono text-sm"
                      />
                    )}
                  </div>
                </div>

                {/* SECTION 5: Pricing */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">5</span>
                    Pricing <span className="text-red-500 ml-1">*</span>
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Base Price</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.basePrice || ""}
                        onChange={(e) => handleFormChange("basePrice", e.target.value)}
                        placeholder="Ex: 450.00"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.costPrice || ""}
                        onChange={(e) => handleFormChange("costPrice", e.target.value)}
                        placeholder="Ex: 310.00"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                      <select
                        value={formData.currency || "INR"}
                        onChange={(e) => handleFormChange("currency", e.target.value)}
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      >
                        <option value="INR">INR (₹)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tax Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={formData.taxRate || ""}
                        onChange={(e) => handleFormChange("taxRate", e.target.value)}
                        placeholder="18"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 6: Inventory */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">6</span>
                    Inventory Management <span className="text-red-500 ml-1">*</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Total Quantity</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.totalQuantity || ""}
                        onChange={(e) => handleFormChange("totalQuantity", e.target.value)}
                        placeholder="Ex: 100"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Available Quantity</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.availableQuantity || ""}
                        onChange={(e) => handleFormChange("availableQuantity", e.target.value)}
                        placeholder="Ex: 95"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Min Order Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.minOrderQuantity || 1}
                        onChange={(e) => handleFormChange("minOrderQuantity", e.target.value)}
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                      />
                    </div>
                  </div>
                </div>
                {/* SECTION 7: Payment Options */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">7</span>
                    Payment Options <span className="text-red-500 ml-1">*</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div
                      onClick={() => handleFormChange("payment_isCOD", formData.payment_isCOD === "true" ? "false" : "true")}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between group ${formData.payment_isCOD === "true"
                        ? "border-primary-600 bg-primary-50"
                        : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${formData.payment_isCOD === "true" ? "bg-primary-100 text-primary-600" : "bg-gray-100 text-gray-400 group-hover:bg-gray-200"
                          }`}>
                          <Banknote size={20} />
                        </div>
                        <div>
                          <h5 className="font-bold text-sm text-gray-800">Cash On Delivery (COD)</h5>
                          <p className="text-[11px] text-gray-500">Enable payment during delivery</p>
                        </div>
                      </div>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${formData.payment_isCOD === "true"
                        ? "border-primary-600 bg-primary-600 text-white"
                        : "border-gray-300 bg-transparent"
                        }`}>
                        {formData.payment_isCOD === "true" && <CheckCircle size={14} />}
                      </div>
                    </div>

                    <div
                      onClick={() => handleFormChange("payment_isOnline", formData.payment_isOnline === "true" ? "false" : "true")}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between group ${formData.payment_isOnline === "true"
                        ? "border-primary-600 bg-primary-50"
                        : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${formData.payment_isOnline === "true" ? "bg-primary-100 text-primary-600" : "bg-gray-100 text-gray-400 group-hover:bg-gray-200"
                          }`}>
                          <CreditCard size={20} />
                        </div>
                        <div>
                          <h5 className="font-bold text-sm text-gray-800">Online Payment</h5>
                          <p className="text-[11px] text-gray-500">Enable UPI, Cards & Net Banking</p>
                        </div>
                      </div>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${formData.payment_isOnline === "true"
                        ? "border-primary-600 bg-primary-600 text-white"
                        : "border-gray-300 bg-transparent"
                        }`}>
                        {formData.payment_isOnline === "true" && <CheckCircle size={14} />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION 8: Marketing */}
                <div className="border-b pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">8</span>
                    Marketing & SEO
                  </h4>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Bestseller</label>
                        <select
                          value={formData.isBestseller || "false"}
                          onChange={(e) => handleFormChange("isBestseller", e.target.value)}
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                        >
                          <option value="false">No</option>
                          <option value="true">Yes</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Featured Order</label>
                        <input
                          type="number"
                          min="0"
                          value={formData.featuredOrder || ""}
                          onChange={(e) => handleFormChange("featuredOrder", e.target.value)}
                          placeholder="0"
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
                        <input
                          value={formData.tags || ""}
                          onChange={(e) => handleFormChange("tags", e.target.value)}
                          placeholder="Ex: Acti9, iC60N, 16A, C-Curve, Single Pole, MCB, Protection"
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Promotion Text</label>
                        <input
                          value={formData.promotionText || ""}
                          onChange={(e) => handleFormChange("promotionText", e.target.value)}
                          placeholder="Ex: Flat 20% Off for Bulk Orders > 50 units"
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Meta Title</label>
                      <input
                        value={formData.metaTitle || ""}
                        onChange={(e) => handleFormChange("metaTitle", e.target.value)}
                        placeholder="Ex: Buy Schneider Acti9 iC60N 16A SP MCB Online | Official Retailer"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Meta Description</label>
                      <textarea
                        rows="2"
                        value={formData.metaDescription || ""}
                        onChange={(e) => handleFormChange("metaDescription", e.target.value)}
                        placeholder="Ex: Genuine Schneider Electric Acti9 iC60N Miniature Circuit Breaker 16 Amp, Single Pole, C-Curve. IEC/EN 60898-1 standards. Fast shipping."
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Keywords (one per line)</label>
                      <textarea
                        rows="2"
                        value={formData.keywords || ""}
                        onChange={(e) => handleFormChange("keywords", e.target.value)}
                        placeholder="Ex: schneider acti9 mcb\nic60n 16a price\nsingle pole circuit breaker"
                        className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 9: Product Variants */}
                <div className="pb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <span className="bg-primary-100 text-primary-700 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">9</span>
                    Product Variants
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Variants (Product Linking)
                      </label>
                      <div className="flex items-center gap-2 mb-2">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" checked={useVariantBuilder} onChange={(e) => setUseVariantBuilder(e.target.checked)} />
                          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-600"></div>
                          <span className="ml-2 text-xs font-medium text-gray-700">Use Search & Pick</span>
                        </label>
                      </div>

                      {useVariantBuilder ? (
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 space-y-3">

                          {/* Search Box */}
                          <div className="relative">
                            <div className="relative">
                              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                              <input
                                type="text"
                                value={variantSearchTerm}
                                onChange={(e) => {
                                  setVariantSearchTerm(e.target.value);
                                  setShowVariantSearch(true);
                                }}
                                onFocus={() => setShowVariantSearch(true)}
                                placeholder="Search products by Name"
                                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
                              />
                            </div>

                            {/* Search Results Dropdown */}
                            {showVariantSearch && variantSearchTerm && (
                              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                                {variantSearchResults.length > 0 ? (
                                  variantSearchResults.map(p => (
                                    <div
                                      key={p._id}
                                      onClick={() => addVariantProduct(p)}
                                      className="px-3 py-2 hover:bg-primary-50 cursor-pointer flex items-center gap-3 border-b border-gray-50 last:border-0"
                                    >
                                      <div className="w-10 h-10 bg-gray-100 rounded flex-shrink-0 overflow-hidden border border-gray-200">
                                        <img
                                          src={p.characteristics?.images?.primary?.[0] || "https://via.placeholder.com/40"}
                                          alt=""
                                          className="w-full h-full object-cover"
                                        />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-xs font-bold text-gray-800 line-clamp-1">{p.characteristics?.title}</p>
                                        {/* <p className="text-[10px] text-gray-500 font-mono">{p.identifiers?.sku}</p> */}
                                      </div>
                                      <PlusCircle size={16} className="text-primary-600" />
                                    </div>
                                  ))
                                ) : (
                                  <div className="p-3 text-xs text-center text-gray-500">No products found.</div>
                                )}
                              </div>
                            )}
                            {showVariantSearch && variantSearchTerm && (
                              <div className="fixed inset-0 z-10" onClick={() => setShowVariantSearch(false)}></div>
                            )}
                          </div>

                          {/* Added Variants List */}
                          {variantRows.length > 0 ? (
                            <div className="space-y-2">
                              {variantRows.map((row, idx) => (
                                <div key={idx} className="bg-white p-2 rounded border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                                  {/* Product Info (Read Only) */}
                                  <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <div className="w-8 h-8 bg-gray-100 rounded overflow-hidden border border-gray-200 flex-shrink-0">
                                      {row._image ? (
                                        <img src={row._image} alt="" className="w-full h-full object-cover" />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">?</div>
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-gray-800 line-clamp-1">{row._title}</p>
                                      <p className="text-[10px] text-gray-500 font-mono">ID: {row.productId}</p>
                                    </div>
                                  </div>

                                  {/* Editable Fields */}
                                  <div className="flex gap-2 w-full sm:w-auto">
                                    <div className="flex-1 sm:w-24">
                                      <label className="block text-[10px] text-gray-500 mb-0.5">Type</label>
                                      <input
                                        value={row.type}
                                        onChange={(e) => {
                                          const newRows = [...variantRows];
                                          newRows[idx].type = e.target.value;
                                          updateVariantsFromRows(newRows);
                                        }}
                                        list={`variant-types-${idx}`}
                                        className="w-full text-xs p-1.5 border rounded"
                                        placeholder="e.g Color"
                                      />
                                      <datalist id={`variant-types-${idx}`}>
                                        {suggestedVariantTypes.map(t => <option key={t} value={t} />)}
                                      </datalist>
                                    </div>
                                    <div className="flex-1 sm:w-24">
                                      <label className="block text-[10px] text-gray-500 mb-0.5">Value</label>
                                      <input
                                        value={row.name}
                                        onChange={(e) => {
                                          const newRows = [...variantRows];
                                          newRows[idx].name = e.target.value;
                                          updateVariantsFromRows(newRows);
                                        }}
                                        className="w-full text-xs p-1.5 border rounded"
                                        placeholder="e.g Red"
                                      />
                                    </div>
                                  </div>

                                  <button
                                    onClick={() => {
                                      const newRows = variantRows.filter((_, i) => i !== idx);
                                      updateVariantsFromRows(newRows);
                                    }}
                                    className="text-red-500 p-1 hover:bg-red-50 rounded self-end sm:self-center"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-xs text-gray-400">
                              No variants linked. Search above to add.
                            </div>
                          )}
                        </div>
                      ) : (
                        <textarea
                          rows="6"
                          value={formData.variants || ""}
                          onChange={(e) => handleFormChange("variants", e.target.value)}
                          placeholder='[
  {"sku": "CBL-HDMI-TYPEA-4K-1M", "type": "length", "name": "1 Meter", "productId": "VK-ELEC-CBL-001"}
]'
                          className="w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 font-mono text-sm"
                        />
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Fixed Footer */}
            <div className="p-5 border-t border-gray-100 flex-shrink-0 bg-gray-50 rounded-b-2xl">
              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-6 py-3 rounded-xl border border-gray-200 text-slate-600 font-bold hover:bg-white transition-all shadow-sm active:scale-95"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-6 py-3 rounded-xl bg-primary-900 text-white font-bold hover:bg-primary-800 transition-all shadow-lg shadow-primary-500/30 flex items-center justify-center gap-2 active:scale-95"
                >
                  {editingProduct ? <Pencil size={18} /> : <PlusCircle size={18} />}
                  {editingProduct ? "Update Product" : "Create Product"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Status Confirmation Modal */}
      {
        statusConfirmation && (
          <StatusConfirmationModal
            isOpen={!!statusConfirmation}
            onClose={() => setStatusConfirmation(null)}
            onConfirm={confirmStatusChange}
            oldStatus={statusConfirmation.product.status || 'active'}
            newStatus={statusConfirmation.newStatus}
            productName={statusConfirmation.product.identifiers?.name || statusConfirmation.product.characteristics?.title}
          />
        )
      }
    </div >

  );
};

const StatusConfirmationModal = ({ isOpen, onClose, onConfirm, oldStatus, newStatus, productName }) => {
  if (!isOpen) return null;

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700 border-green-200';
      case 'inactive': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'draft': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'discontinued': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="fixed inset-0 bg-primary-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-white/20 overflow-hidden">

        <div className="bg-primary-900 p-5 text-white flex justify-between items-center">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <RefreshCw size={20} className="text-primary-400" />
            Confirm Status Change
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <XCircle size={20} />
          </button>
        </div>

        <div className="p-6 text-center">
          <p className="text-slate-600 mb-6 leading-relaxed">
            Are you sure you want to change the status of <span className="font-bold text-slate-900 block mt-1">"{productName}"</span>?
          </p>

          <div className="flex items-center justify-center gap-3 mb-6 text-primary-600 p-4 rounded-2xl border border-slate-100">
            <span className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase border shadow-sm ${getStatusColor(oldStatus)}`}>
              {oldStatus}
            </span>
            <div className="text-slate-400">
              <ChevronRight size={16} />
            </div>
            <span className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase border shadow-sm ${getStatusColor(newStatus)}`}>
              {newStatus}
            </span>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-white border border-gray-200 text-slate-600 rounded-xl font-bold hover:text-primary-600 active:scale-95 transition-all shadow-sm"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 active:scale-95 transition-all shadow-lg shadow-primary-500/30"
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const Combobox = ({ value, onChange, options, placeholder, disabled }) => {
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <div className={`relative ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}>
      <input
        type="text"
        value={value || ""}
        onChange={(e) => {
          if (!disabled) {
            onChange(e.target.value);
            setShowDropdown(true);
          }
        }}
        onFocus={() => !disabled && setShowDropdown(true)}
        onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full border border-gray-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm pr-10 ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-400" : "bg-white"}`}
        autoComplete="off"
      />
      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
        <ChevronRight size={16} className={`transform transition-transform ${showDropdown ? "rotate-90" : ""}`} />
      </div>

      {showDropdown && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {options.filter(opt => opt.toLowerCase().includes((value || "").toLowerCase())).length > 0 ? (
            <ul className="py-1">
              {options
                .filter(opt => opt.toLowerCase().includes((value || "").toLowerCase()))
                .map((opt) => (
                  <li
                    key={opt}
                    className="px-4 py-2 hover:bg-primary-50 cursor-pointer text-sm text-gray-700 flex items-center justify-between group"
                    onMouseDown={(e) => {
                      e.preventDefault(); // Prevent blur
                      onChange(opt);
                      setShowDropdown(false);
                    }}
                  >
                    <span>{opt}</span>
                    {value === opt && <CheckCircle size={14} className="text-primary-600" />}
                  </li>
                ))}
            </ul>
          ) : (
            <div className="px-4 py-3 text-sm text-gray-500 italic bg-gray-50">
              Press Enter to create "<span className="font-semibold text-gray-800">{value}</span>"
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminProducts;