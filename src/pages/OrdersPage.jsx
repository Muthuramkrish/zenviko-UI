import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Ban,
  Undo2,
  MapPin,
  Building2,
  Info,
  User,
  MessageSquarePlus
} from "lucide-react";
import {
  getUserOrders,
  getOrderById,
  cancelOrder,
  returnOrder,
  isAuthenticated,
  updateOrderInstructions,
} from "../api/user.js";
import { getProductDetails } from "../api/product.js";
import { useToast } from "../context/ToastContext";
import Pagination from "../admin/Pagination.jsx";
import ReviewFormModal from "../components/ReviewFormModal";
import * as reviewApi from "../api/reviewApi";
import { getVendors } from "../api/vendor";
import { useAuth } from "../context/AuthContext";

const OrdersPage = ({ onBack, allProducts = [], onOpenDetails }) => {
  const { success, error: toastError } = useToast();
  const [orders, setOrders] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);

  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [returnType, setReturnType] = useState("replacement"); // 'replacement' only now


  const [returningOrderId, setReturningOrderId] = useState(null);

  const [orderForReturn, setOrderForReturn] = useState(null); // New state for return context
  const [isReturning, setIsReturning] = useState(false);

  // Advanced Return State
  const [selectedReturnItems, setSelectedReturnItems] = useState({});
  const [itemsWithImages, setItemsWithImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);

  // Delivery Instructions State
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [deliveryInstructions, setDeliveryInstructions] = useState("");

  const [isSavingInstructions, setIsSavingInstructions] = useState(false);
  // Cancel Order State
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelOrderId, setCancelOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState(""); // This will double as "Additional Comments"
  const [selectedCancelReason, setSelectedCancelReason] = useState(""); // Dropdown selection
  const [isCancelling, setIsCancelling] = useState(false);
  const [showContactPopup, setShowContactPopup] = useState(false); // Contact Admin Popup State
  const { currentUser } = useAuth();
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedProductForReview, setSelectedProductForReview] = useState(null);

  // Product Selection for Review (when multiple items in order)
  const [showProductSelectModal, setShowProductSelectModal] = useState(false);
  const [orderForReviewSelection, setOrderForReviewSelection] = useState(null);
  const [vendorMap, setVendorMap] = useState({});

  const handleReviewClick = (item) => {
    setSelectedProductForReview({
      id: item.productId,
      orderId: selectedOrder?.orderId || orderForReviewSelection?.orderId || item.orderId, // Ensure orderId is captured
      title: item.productTitle || item.productName || "Product",
      image: item.imageUrl
    });
    setIsReviewModalOpen(true);
    setShowProductSelectModal(false); // Close selection modal if open
  };

  const handleOrderReviewClick = (order, e) => {
    e.stopPropagation(); // Prevent navigating to details
    if (order.items.length === 1) {
      // Pass orderId implicitly through the item if we attach it, or use the order context
      handleReviewClick({ ...order.items[0], orderId: order.orderId });
    } else {
      setOrderForReviewSelection(order);
      setShowProductSelectModal(true);
    }
  };

  const handleProductClick = async (productId) => {
    if (!onOpenDetails) return;

    // First try to find in allProducts
    if (allProducts && allProducts.length > 0) {
      const product = allProducts.find(p =>
        p['product-id'] === productId ||
        p.id === productId ||
        p._id === productId ||
        p.raw?.identifiers?.productId === productId
      );

      if (product) {
        onOpenDetails(product);
        return;
      }
    }

    // If not found locally, fetch it
    try {
      // Show a loading indicator if needed, but for now just fetch
      const product = await getProductDetails(productId);
      if (product) {
        onOpenDetails(product);
      } else {
        toastError("Product details not found");
      }
    } catch (err) {
      console.error("Failed to fetch product details", err);
      toastError("Product details not available");
    }
  };




  const handleReviewSubmit = async (data) => {
    // Only allow verified email submission
    await reviewApi.addReview({
      ...data,
      name: currentUser.fullName, // Force name
      email: currentUser.email, // Force email
      orderId: selectedProductForReview?.orderId || orderForReviewSelection?.orderId // Pass orderId
    });
    success("Review submitted successfully!");
    setIsReviewModalOpen(false);
  };

  // Lock Body Scroll when any modal is open
  useEffect(() => {
    if (showCancelModal || showReturnModal || showInstructionsModal || showTrackingModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showCancelModal, showReturnModal, showInstructionsModal, showTrackingModal]);

  const indianStates = useMemo(
    () => [
      "Andhra Pradesh",
      "Arunachal Pradesh",
      "Assam",
      "Bihar",
      "Chhattisgarh",
      "Goa",
      "Gujarat",
      "Haryana",
      "Himachal Pradesh",
      "Jharkhand",
      "Karnataka",
      "Kerala",
      "Madhya Pradesh",
      "Maharashtra",
      "Manipur",
      "Meghalaya",
      "Mizoram",
      "Nagaland",
      "Odisha",
      "Punjab",
      "Rajasthan",
      "Sikkim",
      "Tamil Nadu",
      "Telangana",
      "Tripura",
      "Uttar Pradesh",
      "Uttarakhand",
      "West Bengal",
      "Andaman and Nicobar Islands",
      "Chandigarh",
      "Dadra and Nagar Haveli and Daman and Diu",
      "Delhi",
      "Jammu and Kashmir",
      "Ladakh",
      "Lakshadweep",
      "Puducherry",
    ],
    []
  );

  // Scroll to top when viewing order details
  useEffect(() => {
    if (showOrderDetails && selectedOrder) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [showOrderDetails, selectedOrder]);

  useEffect(() => {
    if (!isAuthenticated()) {
      setError("Please log in to view your orders.");
      setLoading(false);
      return;
    }

    const loadOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await getUserOrders();

        if (response.success) {
          // Normalize orders to ensure shippingAddress is available (handle API variation)
          const normalizedOrders = (response.orders || []).map(o => {
            const shippingAddr = o.shippingAddress || o.shippingInfo || {};
            // Ensure fullName is always available - construct from firstName/lastName if needed
            if (!shippingAddr.fullName && (shippingAddr.firstName || shippingAddr.lastName)) {
              shippingAddr.fullName = `${shippingAddr.firstName || ''} ${shippingAddr.lastName || ''}`.trim();
            }
            // Ensure zipCode is available (map from pincode if needed)
            if (!shippingAddr.zipCode && shippingAddr.pincode) {
              shippingAddr.zipCode = shippingAddr.pincode;
            }
            // Normalize billing address if present
            if (o.billingAddress) {
              if (!o.billingAddress.zipCode && o.billingAddress.pincode) {
                o.billingAddress.zipCode = o.billingAddress.pincode;
              }
            }
            return {
              ...o,
              shippingAddress: shippingAddr
            };
          }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          setOrders(normalizedOrders);
        } else {
          setError(response.message || "Failed to fetch orders");
        }
      } catch (error) {
        // console.error("Error loading orders:", error);
        setError(error.message || "Failed to load orders");
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  // Fetch Vendor Info for Products
  useEffect(() => {
    let isMounted = true;
    const fetchVendorInfo = async () => {
      try {
        const vendors = await getVendors();
        if (isMounted && vendors) {
          const map = {};
          vendors.forEach(v => {
            if (v.products) {
              v.products.forEach(p => {
                // Map product name to vendor name
                // Note: If multiple vendors sell same product, this will overwrite (last one wins)
                // This is a best-effort approach since historical vendor data isn't in order items
                if (p.name) {
                  map[p.name] = v.storeName || v.name;
                }
              });
            }
          });
          setVendorMap(map);
        }
      } catch (err) {
        console.error("Failed to fetch vendor info for orders", err);
      }
    };
    fetchVendorInfo();
    return () => { isMounted = false; };
  }, []);

  // Handle deep linking to specific order from notifications
  useEffect(() => {
    const checkDeepLink = () => {
      if (orders.length > 0) {
        const hash = window.location.hash;
        if (hash.includes('?id=')) {
          const orderId = hash.split('?id=')[1]?.split('&')[0];
          if (orderId) {
            const order = orders.find(o => o.orderId === orderId);
            if (order) {
              setSelectedOrder(order);
              setShowOrderDetails(true);
              // Clean up the hash while staying on the same page
              window.location.hash = hash.split('?')[0];
            }
          }
        }
      }
    };

    checkDeepLink();
    window.addEventListener('hashchange', checkDeepLink);
    return () => window.removeEventListener('hashchange', checkDeepLink);
  }, [orders]);


  // Image fetching effect for returns
  useEffect(() => {
    if (showReturnModal && orderForReturn) {
      const fetchImages = async () => {
        setLoadingImages(true);
        if (!orderForReturn.items || orderForReturn.items.length === 0) {
          setItemsWithImages([]);
          setLoadingImages(false);
          return;
        }

        try {
          const itemsWithData = await Promise.all(
            orderForReturn.items.map(async (item) => {
              try {
                let productDetails = null;
                // Try fetching with category first
                try {
                  productDetails = await getProductDetails(
                    item.productId,
                    item.category?.toLowerCase() || ""
                  );
                } catch {
                  // Fallback without category
                  try {
                    productDetails = await getProductDetails(item.productId, "");
                  } catch { }
                }

                let imageUrl = null;
                if (productDetails) {
                  const productData = productDetails.product || productDetails;
                  imageUrl =
                    productData?.characteristics?.images?.primary?.[0] ||
                    productData?.characteristics?.["image-url"] ||
                    productData?.characteristics?.imageUrl ||
                    productData?.identifiers?.["image-url"] ||
                    productData?.identifiers?.imageUrl ||
                    productData?.imageUrl ||
                    item.imageUrl ||
                    null;
                } else {
                  imageUrl = item.imageUrl || null;
                }

                return { ...item, imageUrl };
              } catch {
                return { ...item, imageUrl: item.imageUrl || null };
              }
            })
          );
          setItemsWithImages(itemsWithData);
        } catch (err) {
          console.error("Error fetching images:", err);
          setItemsWithImages(orderForReturn.items.map(i => ({ ...i, imageUrl: null })));
        } finally {
          setLoadingImages(false);
        }
      };

      fetchImages();
    } else {
      setItemsWithImages([]);
    }
  }, [showReturnModal, orderForReturn]);

  // Return Item handlers
  const handleItemSelection = (item, checked) => {
    setSelectedReturnItems(prev => ({
      ...prev,
      [item.productId]: {
        ...prev[item.productId],
        selected: checked,
        productId: item.productId,
        productName: item.productTitle || item.productName, // Handle generic item structure
        quantity: checked ? 1 : 0,
        maxQuantity: item.quantity,
        proofImages: prev[item.productId]?.proofImages || []
      }
    }));
  };

  const handleQuantityChange = (productId, newQuantity) => {
    setSelectedReturnItems(prev => {
      const item = prev[productId];
      if (!item) return prev;

      const quantity = Math.max(1, Math.min(newQuantity, item.maxQuantity));
      return {
        ...prev,
        [productId]: { ...item, quantity }
      };
    });
  };

  const handleImageUpload = (productId, files) => {
    setSelectedReturnItems(prev => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        proofImages: [...(prev[productId]?.proofImages || []), ...Array.from(files)]
      }
    }));
  };

  const handleRemoveImage = (productId, imageIndex) => {
    setSelectedReturnItems(prev => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        proofImages: prev[productId].proofImages.filter((_, i) => i !== imageIndex)
      }
    }));
  };

  // Utility Functions


  const canReturnOrder = (order) => {
    if (order?.status === "return_eligible") return true;
    if (order?.status === "replaced") return false; // One-time replacement policy
    if (order?.status !== "delivered") return false;

    // Check if delivered more than 7 days ago
    // Use updatedAt as a fallback for delivery time if a specific deliveredAt field isn't available
    const deliveryDate = new Date(order.updatedAt);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return deliveryDate > sevenDaysAgo;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" />;
      case "confirmed":
        return <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />;
      case "processing":
        return <Package className="w-4 h-4 sm:w-5 sm:h-5 text-primary-500" />;
      case "shipped":
      case "replacement_shipped":
        return <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />;
      case "delivered":
        return <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />;
      case "out_for_delivery":
      case "replacement_out_for_delivery":
        return <Package className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />;
      case "cancelled":
      case "rejected":
        return <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />;
      case "returned":
        return <Undo2 className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />;
      case "return_requested":
        return <Undo2 className="w-4 h-4 sm:w-5 sm:h-5 text-pink-500" />;
      case "return_approved":
        return <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-primary-600" />;
      case "refunded":
      case "replaced":
        return <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />;
      case "return_eligible":
        return <Info className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />;
      default:
        return <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    const s = status?.toLowerCase() || "pending";
    const colors = {
      pending: "bg-yellow-100 text-yellow-700 border border-yellow-300",
      confirmed: "bg-primary-100 text-primary-700 border border-primary-300",
      processing: "bg-purple-100 text-purple-700 border border-purple-300",
      shipped: "bg-primary-100 text-primary-700 border border-indigo-300",
      replacement_shipped: "bg-primary-100 text-primary-700 border border-indigo-300",
      out_for_delivery: "bg-primary-100 text-primary-700 border border-blue-400 font-bold",
      replacement_out_for_delivery: "bg-primary-100 text-primary-700 border border-blue-400 font-bold",
      delivered: "bg-green-100 text-green-700 border border-green-300",
      replaced: "bg-green-100 text-green-700 border border-green-300",
      cancelled: "bg-red-100 text-red-700 border border-red-300",
      returned: "bg-gray-100 text-gray-700 border border-gray-300",
      return_requested: "bg-orange-100 text-orange-700 border border-orange-300 animate-pulse",
      return_approved: "bg-primary-100 text-primary-700 border border-primary-300",
      return_rejected: "bg-red-50 text-red-600 border border-red-200",
      return_eligible: "bg-blue-50 text-blue-600 border border-blue-200",
      refunded: "bg-green-100 text-green-700 border border-green-300",
    };

    return colors[s] || "bg-gray-100 text-gray-700 border border-gray-300";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateOnly = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatStatus = (status) => {
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const handleViewOrder = async (orderId) => {
    try {
      const response = await getOrderById(orderId);
      if (response.success) {
        // Normalize order to ensure shippingAddress is available
        const shippingAddr = response.order.shippingAddress || response.order.shippingInfo || {};
        // Ensure fullName is always available - construct from firstName/lastName if needed
        if (!shippingAddr.fullName && (shippingAddr.firstName || shippingAddr.lastName)) {
          shippingAddr.fullName = `${shippingAddr.firstName || ''} ${shippingAddr.lastName || ''}`.trim();
        }
        // Ensure zipCode is available (map from pincode if needed)
        if (!shippingAddr.zipCode && shippingAddr.pincode) {
          shippingAddr.zipCode = shippingAddr.pincode;
        }
        // Ensure billingAddress fullName is available
        if (response.order.billingAddress && !response.order.billingAddress.fullName) {
          const billingAddr = response.order.billingAddress;
          if (billingAddr.firstName || billingAddr.lastName) {
            response.order.billingAddress.fullName = `${billingAddr.firstName || ''} ${billingAddr.lastName || ''}`.trim();
          }
        }
        // Ensure billingAddress zipCode is available
        if (response.order.billingAddress && !response.order.billingAddress.zipCode && response.order.billingAddress.pincode) {
          response.order.billingAddress.zipCode = response.order.billingAddress.pincode;
        }
        const normalizedOrder = {
          ...response.order,
          shippingAddress: shippingAddr
        };
        setSelectedOrder(normalizedOrder);
        setShowOrderDetails(true);
      } else {
        toastError("Failed to load order details");
      }
    } catch (error) {
      // console.error("Error fetching order details:", error);
      toastError("Failed to load order details");
    }
  };




  // Return Order Handlers
  const handleReturnClick = (orderId) => {
    const order = orders.find(o => o.orderId === orderId) || selectedOrder;
    setReturningOrderId(orderId);
    setOrderForReturn(order);
    setReturnReason("");
    setReturnType("replacement");
    setSelectedReturnItems({});
    setShowReturnModal(true);
  };

  const handleReturnOrder = async () => {
    // Validate reason
    if (!returnReason.trim()) {
      toastError("Please provide a reason for the return/replacement.");
      return;
    }

    // Get selected items
    const selectedItems = Object.entries(selectedReturnItems)
      .filter(([_, data]) => data.selected);

    // Validate at least one item selected
    if (selectedItems.length === 0) {
      toastError("Please select at least one item to return/replace.");
      return;
    }

    // Validate quantities
    for (const [_, item] of selectedItems) {
      if (!item.quantity || item.quantity < 1) {
        toastError(`Please specify a valid quantity for ${item.productName}`);
        return;
      }
    }

    // Validate proof images for replacements
    if (returnType === 'replacement') {
      const itemsWithoutProof = selectedItems.filter(
        ([_, item]) => !item.proofImages || item.proofImages.length === 0
      );
      if (itemsWithoutProof.length > 0) {
        if (itemsWithoutProof.length > 0) {
          toastError("Please upload proof images for all items you want to replace (required for damaged/defective items).");
          return;
        }
        return;
      }
    }

    try {
      setIsReturning(true);

      const formData = new FormData();
      formData.append('returnType', returnType);

      // Construct detailed reason with item breakdown
      const itemsSummary = selectedItems.map(([_, i]) =>
        `${i.productName} (Qty: ${i.quantity})`
      ).join(', ');



      const detailedReason = `${returnReason}\n\n[Selected Items: ${itemsSummary}]`;
      formData.append('returnReason', detailedReason);

      // Append all photos from all items to the 'photos' field
      let hasPhotos = false;
      selectedItems.forEach(([_, item]) => {
        if (item.proofImages && item.proofImages.length > 0) {
          item.proofImages.forEach(file => {
            formData.append('photos', file);
          });
          hasPhotos = true;
        }
      });

      const response = await returnOrder(returningOrderId, formData);

      if (response.success) {
        // Update local state
        setOrders((prev) =>
          prev.map((order) =>
            order.orderId === returningOrderId
              ? {
                ...order,
                status: "return_requested",
                returnedReason: detailedReason, // Update with detailed reason
                returnType: returnType,
                returnedAt: new Date(),
              }
              : order
          )
        );

        if (
          selectedOrder &&
          selectedOrder.orderId === returningOrderId
        ) {
          setSelectedOrder((prev) => ({
            ...prev,
            status: "return_requested",
            returnedReason: detailedReason,
            returnedAt: new Date(),
          }));
        }

        success("Return request submitted successfully. We will review it shortly.");
        setShowReturnModal(false);
        setReturningOrderId(null);
        setOrderForReturn(null);
        setReturnReason("");
        setSelectedReturnItems({});
      } else {
        toastError(response.message || "Failed to return order");
      }
    } catch (error) {
      console.error("Error returning order:", error);
      toastError(error.message || "Failed to return order");
    } finally {
      setIsReturning(false);
    }
  };

  // Delivery Instructions Handlers
  const handleInstructionsClick = () => {
    setDeliveryInstructions(selectedOrder.deliveryInstructions || "");
    setShowInstructionsModal(true);
  };

  const handleSaveInstructions = async () => {
    try {
      setIsSavingInstructions(true);
      const response = await updateOrderInstructions(selectedOrder.orderId, deliveryInstructions);

      if (response.success) {
        setSelectedOrder(prev => ({
          ...prev,
          deliveryInstructions: deliveryInstructions
        }));
        setOrders(prev => prev.map(o =>
          o.orderId === selectedOrder.orderId
            ? { ...o, deliveryInstructions: deliveryInstructions }
            : o
        ));
        success("Delivery instructions updated successfully");
        setShowInstructionsModal(false);
        setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
      } else {
        toastError(response.message || "Failed to update instructions");
      }
    } catch (error) {
      toastError(error.message || "Failed to connect to server");
    } finally {
      setIsSavingInstructions(false);
    }
  };



  const handleCancelOrder = (orderId) => {
    setCancelOrderId(orderId);
    setCancelReason("");
    setSelectedCancelReason("");
    setShowCancelModal(true);
  };

  const confirmCancelOrder = async () => {
    if (!cancelOrderId) return;
    if (!selectedCancelReason) {
      toastError("Please select a reason for cancellation.");
      return;
    }

    try {
      setIsCancelling(true);
      const finalReason = selectedCancelReason === "Other"
        ? cancelReason
        : `${selectedCancelReason}${cancelReason ? ` - ${cancelReason}` : ''}`;

      const response = await cancelOrder(cancelOrderId, finalReason || "Cancelled by user");

      if (response.success) {
        // Update local state
        setOrders(prev => prev.map(o =>
          o.orderId === cancelOrderId
            ? { ...o, status: 'cancelled', cancellationReason: finalReason || "Cancelled by user", cancelledAt: new Date() }
            : o
        ));

        if (selectedOrder && selectedOrder.orderId === cancelOrderId) {
          setSelectedOrder(prev => ({
            ...prev,
            status: 'cancelled',
            cancellationReason: finalReason || "Cancelled by user",
            cancelledAt: new Date()
          }));
        }

        success("Order cancelled successfully");
        setShowCancelModal(false);
      } else {
        toastError(response.message || "Failed to cancel order");
      }
    } catch (error) {
      toastError(error.message || "Failed to cancel order");
    } finally {
      setIsCancelling(false);
    }
  };


  // Modals



  const ReturnModal = React.useMemo(() => {
    if (!showReturnModal || !orderForReturn) return null;

    const orderItems = itemsWithImages.length > 0 ? itemsWithImages : (orderForReturn.items || []);

    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowReturnModal(false)}>
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
          <div className="bg-primary-600 px-6 py-4 flex items-center justify-between shrink-0">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Undo2 className="w-6 h-6" />
              Return / Exchange Order
            </h3>
            <button onClick={() => setShowReturnModal(false)} className="text-white/80 hover:text-white">
              <XCircle className="w-6 h-6" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1">
            <p className="text-gray-600 mb-6 text-sm">
              Request a return/exchange for Order <span className="font-semibold text-primary-700">#{returningOrderId}</span>.
              Please select the items you wish to return.
            </p>

            {/* Return Type Selection */}
            <div className="space-y-4 mb-6">
              <label className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${returnType === 'replacement' ? 'border-primary-600 bg-primary-50' : 'border-gray-200 hover:border-primary-200'}`}>
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="returnType"
                    value="replacement"
                    checked={returnType === 'replacement'}
                    onChange={() => setReturnType('replacement')}
                    className="mt-1 w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <span className="font-bold text-gray-900 block mb-1">Return / Exchange Order</span>
                    <p className="text-xs text-gray-500">
                      Request a replacement for damaged or defective items, or initiate a return.
                      <br /><span className="font-semibold text-primary-700 mt-1 block">Proof images required.</span>
                    </p>
                  </div>
                </div>
              </label>


            </div>

            {/* Items Selection */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Select Items to {returnType === 'replacement' ? 'Replace' : 'Return'} <span className="text-red-500">*</span></h4>
              <div className="border rounded-lg divide-y max-h-96 overflow-y-auto">
                {orderItems.map((item) => {
                  const isSelected = selectedReturnItems[item.productId]?.selected || false;
                  const selectedData = selectedReturnItems[item.productId] || {};

                  return (
                    <div key={item.productId} className={`p-4 transition-colors ${isSelected ? 'bg-primary-50' : 'bg-white hover:bg-gray-50'}`}>
                      <div className="flex gap-4">
                        {/* Checkbox */}
                        <div className="flex items-start pt-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleItemSelection(item, e.target.checked)}
                            className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
                          />
                        </div>

                        {/* Item Image */}
                        <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.productTitle || item.productName} className="w-full h-full object-contain" />
                          ) : (
                            <Package className="w-8 h-8 text-gray-400" />
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="flex-1 min-w-0">
                          <h5 className="font-medium text-gray-900 text-sm truncate">{item.productTitle || item.productName}</h5>
                          <p className="text-xs text-gray-500 mt-1">Category: {item.category || 'General'}</p>
                          <p className="text-xs text-gray-600 mt-1">Ordered Quantity: {item.quantity}</p>

                          {/* Quantity Selector (when selected) */}
                          {isSelected && (
                            <div className="mt-3 space-y-3">
                              <div className="flex items-center gap-2">
                                <label className="text-xs font-medium text-gray-700 whitespace-nowrap">
                                  Quantity to {returnType === 'replacement' ? 'Replace' : 'Return'}:
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleQuantityChange(item.productId, selectedData.quantity - 1)}
                                    className="w-7 h-7 rounded border border-gray-300 hover:bg-gray-100 flex items-center justify-center text-gray-600 font-bold"
                                    disabled={selectedData.quantity <= 1}
                                  >
                                    -
                                  </button>
                                  <input
                                    type="number"
                                    min="1"
                                    max={item.quantity}
                                    value={selectedData.quantity || 1}
                                    onChange={(e) => handleQuantityChange(item.productId, parseInt(e.target.value) || 1)}
                                    className="w-16 px-2 py-1 text-center border border-gray-300 rounded text-sm"
                                  />
                                  <button
                                    onClick={() => handleQuantityChange(item.productId, selectedData.quantity + 1)}
                                    className="w-7 h-7 rounded border border-gray-300 hover:bg-gray-100 flex items-center justify-center text-gray-600 font-bold"
                                    disabled={selectedData.quantity >= item.quantity}
                                  >
                                    +
                                  </button>
                                  <span className="text-xs text-gray-500">of {item.quantity}</span>
                                </div>
                              </div>

                              {/* Image Upload */}
                              <div>
                                <label className="text-xs font-medium text-gray-700 block mb-2">
                                  Proof Images {returnType === 'replacement' && <span className="text-red-500">*</span>}
                                </label>
                                <div className="flex flex-wrap gap-2">
                                  {/* Uploaded Images Preview */}
                                  {selectedData.proofImages?.map((file, idx) => (
                                    <div key={idx} className="relative group">
                                      <img
                                        src={URL.createObjectURL(file)}
                                        alt={`Proof ${idx + 1}`}
                                        className="w-16 h-16 object-cover rounded border"
                                      />
                                      <button
                                        onClick={() => handleRemoveImage(item.productId, idx)}
                                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                  {/* Upload Button */}
                                  <label className="w-16 h-16 border-2 border-dashed border-gray-300 rounded flex items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-primary-50 transition-colors">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      multiple
                                      onChange={(e) => handleImageUpload(item.productId, e.target.files)}
                                      className="hidden"
                                    />
                                    <span className="text-2xl text-gray-400">+</span>
                                  </label>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Return Reason */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Return/Replacement <span className="text-red-500">*</span>
              </label>
              <textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Please describe the issue in detail (e.g., Damaged package, Wrong item sent)..."
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-indigo-500 min-h-[100px] text-sm resize-none"
              ></textarea>
            </div>
          </div>

          <div className="p-4 border-t bg-gray-50 shrink-0 flex justify-end gap-3 transition-all">
            <button
              onClick={() => setShowReturnModal(false)}
              disabled={isReturning}
              className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
            >
              Cancel
            </button>

            <button
              onClick={handleReturnOrder}
              disabled={
                isReturning ||
                !returnReason.trim() ||
                Object.values(selectedReturnItems).filter(i => i.selected).length === 0
              }
              className="px-5 py-2.5 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm hover:shadow-md"
            >
              {isReturning ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Submitting...
                </>
              ) : (
                'Submit Request'
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }, [showReturnModal, orderForReturn, itemsWithImages, returnType, selectedReturnItems, returnReason, isReturning, returningOrderId]);

  const InstructionsModal = () => (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 transform transition-all duration-300">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Add Delivery Instructions</h3>
        <p className="text-gray-600 mb-4 text-sm">
          Do we need a security code or call box number to access this building?
        </p>

        <textarea
          value={deliveryInstructions}
          onChange={(e) => setDeliveryInstructions(e.target.value)}
          placeholder="e.g. Leave at front door, code is 1234"
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[120px] mb-6"
        />

        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowInstructionsModal(false)}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveInstructions}
            disabled={isSavingInstructions}
            className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-gray-900 rounded-lg font-medium shadow-sm flex items-center gap-2"
          >
            {isSavingInstructions ? "Saving..." : "Save Instructions"}
          </button>
        </div>
      </div>
    </div>
  );

  const TrackingModal = () => {
    // Construct timeline dynamically
    const timeline = [];
    if (selectedOrder.createdAt) timeline.push({ status: 'Ordered', date: selectedOrder.createdAt, detail: 'Order placed successfully' });

    // Processing / Confirmed
    if (['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'returned'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Confirmed', date: null, detail: 'Order confirmed' });
    }

    if (['shipped', 'out_for_delivery', 'delivered', 'returned'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Shipped', date: selectedOrder.status === 'shipped' ? selectedOrder.updatedAt : null, detail: selectedOrder.trackingCarrier ? `Shipped via ${selectedOrder.trackingCarrier}` : 'Package has been shipped' });
    }

    if (['out_for_delivery', 'delivered', 'returned'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Out for Delivery', date: selectedOrder.status === 'out_for_delivery' ? selectedOrder.updatedAt : null, detail: 'Out for delivery' });
    }

    if (['delivered', 'returned', 'replaced'].includes(selectedOrder.status)) {
      timeline.push({
        status: selectedOrder.status === 'replaced' ? 'Replaced' : 'Delivered',
        date: ['delivered', 'replaced'].includes(selectedOrder.status) ? selectedOrder.updatedAt : null,
        detail: selectedOrder.status === 'replaced' ? 'Replacement delivered' : 'Package delivered'
      });
    }

    if (selectedOrder.status === 'cancelled') {
      timeline.push({ status: 'Cancelled', date: selectedOrder.cancelledAt, detail: selectedOrder.cancellationReason || 'Order cancelled' });
    }

    if (selectedOrder.returnedAt || ['return_requested', 'return_approved', 'returned'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Return Requested', date: selectedOrder.returnedAt, detail: selectedOrder.returnedReason || 'Return requested' });
    }

    if (['return_approved', 'returned', 'replacement_shipped', 'replacement_out_for_delivery', 'replaced'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Return Approved', date: selectedOrder.updatedAt, detail: 'Return request approved' });
    }

    if (['returned', 'replacement_shipped', 'replacement_out_for_delivery', 'replaced'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Returned', date: selectedOrder.status === 'returned' ? selectedOrder.updatedAt : null, detail: 'Return process completed' });
    }

    // Replacement Steps
    if (['replacement_shipped', 'replacement_out_for_delivery', 'replaced'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Replacement Shipped', date: selectedOrder.status === 'replacement_shipped' ? selectedOrder.updatedAt : null, detail: 'Replacement item shipped' });
    }

    if (['replacement_out_for_delivery', 'replaced'].includes(selectedOrder.status)) {
      timeline.push({ status: 'Rep. Out for Delay', date: selectedOrder.status === 'out_for_delivery' ? selectedOrder.updatedAt : null, detail: 'Replacement is out for delivery' });
    }

    // Sort by checking implicit order (Ordered -> Confirmed -> Shipped... etc). 
    // Since we pushed in order, array is already sorted logically.

    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowTrackingModal(false)}>
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden transform transition-all duration-300 flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
          {/* HEADER - Unified Blue Style Matching Admin Panel */}
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 p-5 text-white flex justify-between items-center shrink-0">
            <div className="flex-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-bold">Tracking Updates</h3>
              <p className="text-indigo-100 text-sm truncate">
                Order ID: {selectedOrder.orderId}
              </p>
            </div>
            <button onClick={() => setShowTrackingModal(false)} className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors">
              <XCircle className="w-6 h-6" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto bg-gray-50">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="relative border-l-2 border-indigo-100 ml-3 space-y-8">
                {timeline.map((event, index) => (
                  <div key={index} className="relative pl-8 group">
                    {/* Dot */}
                    <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 transition-all duration-300 ${index === timeline.length - 1 ? 'bg-primary-600 border-primary-600 ring-4 ring-indigo-100 scale-110' : 'bg-white border-primary-200 group-hover:border-indigo-400'}`}></div>

                    <div className="flex flex-col">
                      <span className={`font-bold text-lg ${index === timeline.length - 1 ? 'text-primary-700' : 'text-gray-900'}`}>{event.status}</span>
                      <span className="text-sm text-gray-600 mt-1 bg-gray-50 p-2 rounded-lg border border-gray-100 inline-block">{event.detail}</span>
                      {event.date && (
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-400 font-medium">
                          <Clock className="w-3 h-3" />
                          <span>{formatDate(event.date)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 border-t bg-gray-50 shrink-0 flex justify-end">
            <button onClick={() => setShowTrackingModal(false)} className="px-6 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors shadow-sm">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderHeader = (title) => (
    <div className="bg-white shadow-sm border-b sticky top-0 z-40">
      <div className="max-w-7xl 2xl:max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 md:h-16 gap-2">
          <button
            onClick={() => {
              if (showOrderDetails) {
                setShowOrderDetails(false);
                setSelectedOrder(null);
              } else {
                onBack();
              }
            }}
            className="flex items-center justify-center sm:justify-start text-gray-600 hover:text-gray-900 transition-all duration-500 text-sm md:text-base hover:scale-105 group bg-white/50 backdrop-blur-sm rounded-xl px-2 py-2 sm:px-4 hover:bg-white/80 hover:shadow-lg border border-gray-200/50 hover:border-gray-300 min-w-[40px] sm:min-w-fit"
          >
            <ArrowLeft className="w-5 h-5 sm:mr-2 group-hover:-translate-x-1 group-hover:scale-110 transition-all duration-300" />
            <span className="hidden sm:inline font-medium">Back</span>
          </button>

          <h1 className="text-sm xs:text-base md:text-lg font-semibold text-gray-900 text-center truncate px-2 flex-1">
            {title}
          </h1>

          <div className="w-10 sm:w-24"></div>
        </div>
      </div>
    </div>
  );

  // Main Render Logic
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        {renderHeader("My Orders")}
        <motion.div
          className="flex justify-center items-center h-64"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </motion.div>
      </div>
    );
  }

  if (showOrderDetails && selectedOrder) {
    return (
      <motion.div
        className="min-h-screen bg-gray-50"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ duration: 0.3 }}
      >

        {/* Review Form Modal - Details View Context */}
        <ReviewFormModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          onSubmit={handleReviewSubmit}
          productId={selectedProductForReview?.id}
          productTitle={selectedProductForReview?.title}
          initialData={{ name: currentUser?.fullName, email: currentUser?.email }}
          readOnlyUserInfo={true}
        />

        {showCancelModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden animate-slideUp">
              {/* Header */}
              <div className="bg-primary-600 px-6 py-4 flex items-center justify-between shrink-0">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Ban className="w-6 h-6" />
                  Cancel Order
                </h3>
                <button
                  onClick={() => !isCancelling && setShowCancelModal(false)}
                  className="text-white/80 hover:text-white transition-colors"
                  disabled={isCancelling}
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5">
                <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-4">
                  <div className="bg-white p-2 rounded-full shadow-sm shrink-0 text-red-500">
                    <Info className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-red-900 text-sm mb-1">Confirmation Required</h4>
                    <p className="text-sm text-red-700 leading-relaxed">
                      Are you sure you want to cancel Order <span className="font-bold font-mono text-red-900">#{cancelOrderId}</span>? This action is irreversible and the refund process will be initiated immediately.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Reason for Cancellation <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedCancelReason}
                      onChange={(e) => setSelectedCancelReason(e.target.value)}
                      className="w-full p-3 pl-4 pr-10 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all appearance-none cursor-pointer text-sm font-medium text-gray-700"
                      disabled={isCancelling}
                    >
                      <option value="" disabled>Select a reason...</option>
                      <option value="Changed my mind">Changed my mind</option>
                      <option value="Found a better price elsewhere">Found a better price elsewhere</option>
                      <option value="Ordered by mistake">Ordered by mistake</option>
                      <option value="Shipping cost is too high">Shipping cost is too high</option>
                      <option value="Delivery time is too long">Delivery time is too long</option>
                      <option value="Item not arrived on time">Item not arrived on time</option>
                      <option value="Other">Other</option>
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-gray-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Additional Comments (Optional)
                  </label>
                  <textarea
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Tell us more about why you're cancelling..."
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all resize-none h-28 text-sm placeholder:text-gray-400"
                    disabled={isCancelling}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 bg-gray-50 border-t flex justify-end gap-3">
                <button
                  onClick={() => setShowCancelModal(false)}
                  disabled={isCancelling}
                  className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors disabled:opacity-50"
                >
                  Close
                </button>
                <button
                  onClick={confirmCancelOrder}
                  disabled={isCancelling}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {isCancelling ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Cancelling...
                    </>
                  ) : (
                    <>
                      <Ban className="w-4 h-4" />
                      Confirm Cancellation
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
        {ReturnModal}
        {showInstructionsModal && <InstructionsModal />}
        {showTrackingModal && <TrackingModal />}
        {renderHeader("Order Details")}
        <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6 mb-6">
            {/* Amazon-style Layout */}

            {/* 1. Header & Estimated Delivery */}
            <div className="mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <h2 className={`text-xl sm:text-2xl font-bold ${['cancelled', 'rejected', 'return_rejected'].includes(selectedOrder.status) ? 'text-red-600' :
                  ['delivered', 'replaced'].includes(selectedOrder.status) ? 'text-green-700' :
                    'text-teal-700'
                  }`}>
                  {selectedOrder.status === 'delivered'
                    ? `Delivered ${selectedOrder.deliveredAt ? formatDateOnly(selectedOrder.deliveredAt) : ''}`
                    : selectedOrder.status === 'replaced'
                      ? `Replaced ${selectedOrder.updatedAt ? formatDateOnly(selectedOrder.updatedAt) : ''}`
                      : ['cancelled', 'rejected'].includes(selectedOrder.status)
                        ? `Cancelled ${selectedOrder.cancelledAt ? formatDateOnly(selectedOrder.cancelledAt) : ''}`
                        : selectedOrder.status === 'return_approved'
                          ? "Return Approved"
                          : selectedOrder.status === 'returned'
                            ? "Return Received"
                            : selectedOrder.status === 'return_requested'
                              ? "Return Requested"
                              : `Arriving ${selectedOrder.estimatedDelivery ? formatDateOnly(selectedOrder.estimatedDelivery) : "soon"}`
                  }
                </h2>
                {/* Business Badge */}
                {(selectedOrder.orderType === 'bulk' || selectedOrder.orderType === 'business_bulk' || selectedOrder.shippingAddress?.companyName || selectedOrder.shippingAddress?.gstNumber) && (
                  <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold bg-slate-800 text-white border border-slate-600 shadow-sm self-start sm:self-auto uppercase tracking-wide">
                    <Building2 className="w-3 h-3 mr-1.5" />
                    Business Order
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Order #{selectedOrder.orderId}
              </p>
            </div>

            {/* 2. Primary Item Preview (First item) */}
            {selectedOrder.items && selectedOrder.items.length > 0 && (
              <div className="flex items-center gap-4 mb-8">
                <img
                  src={selectedOrder.items[0].imageUrl}
                  alt={selectedOrder.items[0].productTitle}
                  className="w-24 h-24 object-contain"
                  onError={(e) => {
                    e.target.src = "https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=100";
                  }}
                />
                <div className="flex-1">
                  <h3
                    className="font-semibold text-gray-900 cursor-pointer hover:text-primary-600 transition-colors"
                    onClick={() => handleProductClick(selectedOrder.items[0].productId)}
                  >
                    {selectedOrder.items[0].productTitle}
                  </h3>
                  {vendorMap[selectedOrder.items[0].productTitle] && (
                    <p className="text-sm text-gray-500 mt-1">
                      Sold by: <span className="font-bold text-primary-700">{vendorMap[selectedOrder.items[0].productTitle]}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* 3. Status Progress Bar */}
            <div className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {formatStatus(selectedOrder.status)}
              </h3>
              <p className="text-gray-600 text-sm mb-6">
                {selectedOrder.status === 'delivered'
                  ? "Package was delivered."
                  : selectedOrder.status === 'replaced'
                    ? "Your replacement item has been delivered."
                    : selectedOrder.status === 'out_for_delivery'
                      ? "Your package is out for delivery."
                      : selectedOrder.status === 'shipped'
                        ? "Package is in transit."
                        : selectedOrder.status === 'confirmed' || selectedOrder.status === 'processing'
                          ? "We are preparing your package."
                          : selectedOrder.status === 'return_approved'
                            ? "Return request approved. Please prepare item for pickup."
                            : selectedOrder.status === 'returned'
                              ? "Return received. Replacement process started."
                              : selectedOrder.status === 'return_requested'
                                ? "Return requested. Waiting for approval."
                                : "Order placed and confirmed."}
              </p>

              <div className="relative">
                {(() => {
                  let steps = [];
                  const s = selectedOrder.status;

                  // 1. Replacement Delivery Flow
                  if (['replacement_shipped', 'replacement_out_for_delivery', 'replaced'].includes(s)) {
                    steps = [
                      { label: 'Replacement Shipped', completed: true },
                      { label: 'Out for Delivery', completed: ['replacement_out_for_delivery', 'replaced'].includes(s) },
                      { label: 'Replaced', completed: s === 'replaced' }
                    ];
                  }
                  // 2. Return/Refund Flow
                  else if (['return_requested', 'return_approved', 'return_rejected', 'returned', 'refunded'].includes(s)) {
                    const isRejected = s === 'return_rejected';
                    steps = [
                      { label: 'Return Requested', completed: true },
                      {
                        label: isRejected ? 'Return Rejected' : 'Return Approved',
                        completed: ['return_approved', 'returned', 'refunded'].includes(s) || isRejected,
                        isError: isRejected
                      },
                      { label: 'Returned', completed: ['returned', 'refunded'].includes(s) },
                      {
                        label: selectedOrder.returnType === 'refund' ? 'Refunded' : 'Replacement Accepted',
                        completed: ['refunded', 'replaced'].includes(s) || (selectedOrder.returnType !== 'refund' && s === 'returned')
                      }
                    ];
                  }
                  // 3. Standard Delivery Flow
                  else {
                    steps = [
                      { label: 'Ordered', completed: true },
                      { label: 'Shipped', completed: ['shipped', 'out_for_delivery', 'delivered'].includes(s) },
                      { label: 'Out for Delivery', completed: ['out_for_delivery', 'delivered'].includes(s) },
                      { label: 'Delivered', completed: s === 'delivered' }
                    ];
                  }

                  // Calculate Progress
                  const totalSteps = steps.length;
                  const completedIndex = steps.reduce((acc, step, i) => step.completed ? i : acc, 0);
                  const progressPercentage = (completedIndex / (totalSteps - 1)) * 100;

                  return (
                    <>
                      {/* Progress Line Background */}
                      <div className="absolute top-3 left-0 w-full h-1 bg-gray-200 rounded-full"></div>

                      {/* Progress Line Active */}
                      <div
                        className={`absolute top-3 left-0 h-1 rounded-full transition-all duration-500 ${selectedOrder.status === 'return_rejected' || selectedOrder.status === 'cancelled' ? 'bg-red-500' : 'bg-green-600'}`}
                        style={{ width: `${progressPercentage}%` }}
                      ></div>

                      {/* Steps */}
                      <div className="flex justify-between relative z-10">
                        {steps.map((step, i) => (
                          <div key={i} className="flex flex-col items-center flex-1">
                            <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center border-4 border-white shadow-sm transition-all duration-300
                               ${step.completed
                                ? (step.isError ? 'bg-red-500' : 'bg-green-600')
                                : 'bg-gray-200'
                              }`}
                            >
                              {step.completed && (
                                step.isError ? <XCircle className="w-3 h-3 sm:w-4 sm:h-4 text-white" /> : <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                              )}
                            </div>
                            <span className={`text-[10px] sm:text-xs mt-1 sm:mt-2 font-medium text-center ${step.completed ? (step.isError ? 'text-red-600' : 'text-gray-900') : 'text-gray-400'}`}>
                              {step.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* 4. Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-8 pb-8 border-b">
              {!['delivered', 'cancelled', 'returned', 'return_approved'].includes(selectedOrder.status) && (
                <button
                  onClick={handleInstructionsClick}
                  className="px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 flex-1 sm:flex-none"
                >
                  Update delivery instructions
                </button>
              )}
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`Tracking ID: ${selectedOrder.trackingId || 'N/A'}`);
                  success("Tracking ID copied to clipboard");
                }}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 flex-1 sm:flex-none"
              >
                Share tracking
              </button>
            </div>

            {/* 5. Tracking Information */}
            <div className="mb-8 border-b pb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                Shipped with {selectedOrder.trackingCarrier || "Partner Carrier"}
              </h3>
              <p className="text-sm text-gray-600">
                Tracking ID: {selectedOrder.trackingId || "Pending"}
              </p>
              <button onClick={() => setShowTrackingModal(true)} className="text-sm text-teal-600 hover:underline mt-1 font-medium">
                See all updates
              </button>
            </div>


            {/* Company Details Section */}
            {(selectedOrder.orderType === 'bulk' || selectedOrder.orderType === 'business_bulk' || selectedOrder.shippingAddress?.companyName) && (
              <div className="mb-6 border-t pt-4">
                <div className="flex items-center gap-2 mb-4">
                  <Building2 className="w-5 h-5 text-gray-600" />
                  <h3 className="text-lg font-bold text-gray-900">
                    Company Details
                  </h3>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base">
                  <div>
                    <p className="text-gray-500 text-sm">Company Name</p>
                    <p className="font-bold text-gray-900 text-base">
                      {selectedOrder.shippingAddress?.companyName || selectedOrder.companyProfile?.companyName || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">GST Number</p>
                    <p className="font-medium text-gray-900 font-mono">
                      {selectedOrder.shippingAddress?.gstNumber || selectedOrder.companyProfile?.gstNumber || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Shipping Address Section */}
            <div className="mb-6 border-t pt-4">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">
                  Shipping Address
                </h3>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base">
                {selectedOrder.shippingAddress ? (
                  <>
                    <div className="break-words">
                      <p className="font-medium text-gray-900">
                        {selectedOrder.shippingAddress.fullName}
                      </p>
                      <p className="text-gray-600 break-all">
                        {selectedOrder.shippingAddress.phone}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">
                        {selectedOrder.shippingAddress.address}
                        <br />
                        {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.district}
                        <br />
                        {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.zipCode || selectedOrder.shippingAddress.pincode}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-gray-600 italic">
                    Shipping address details are unavailable for this order.
                  </p>
                )}
              </div>
            </div>



            {/* Billing Address Section */}
            {selectedOrder.billingAddress && (
              <div className="mb-6 border-t pt-4">
                <div className="flex items-center gap-2 mb-4">
                  <Building2 className="w-5 h-5 text-gray-600" />
                  <h3 className="text-lg font-semibold text-gray-900">
                    Billing Address
                  </h3>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base">
                  <div className="break-words">
                    {selectedOrder.billingAddress.companyName && (
                      <p className="font-bold text-gray-900 text-base mb-1">
                        {selectedOrder.billingAddress.companyName}
                      </p>
                    )}
                    <p className="font-medium text-gray-900">
                      {selectedOrder.billingAddress.fullName}
                    </p>
                    <p className="text-gray-600 break-all">
                      {selectedOrder.billingAddress.phone}
                    </p>
                    {selectedOrder.billingAddress.gstNumber && (
                      <p className="text-sm text-gray-500 mt-1">
                        GST: <span className="font-mono">{selectedOrder.billingAddress.gstNumber}</span>
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray-600">
                      {selectedOrder.billingAddress.address}
                      <br />
                      {selectedOrder.billingAddress.city}, {selectedOrder.billingAddress.district}
                      <br />
                      {selectedOrder.billingAddress.state} - {selectedOrder.billingAddress.zipCode}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Information */}
            <div className="mb-6 border-t pt-4">
              <div className="flex items-center gap-2 mb-4">
                <div className={`p-2 rounded-full ${selectedOrder.paymentMethod === 'cod' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'}`}>
                  {selectedOrder.paymentMethod === 'cod' ? '💵' : '💳'}
                </div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Payment Details
                </h3>
              </div>
              <div className="bg-white border rounded-xl p-4 sm:p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Payment Method</p>
                    <p className="font-semibold text-gray-900 text-lg flex items-center gap-2">
                      {selectedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                      <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                        {selectedOrder.paymentMethod.toUpperCase()}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Payment Status</p>
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border ${selectedOrder.paymentMethod === 'cod' && selectedOrder.status !== 'delivered'
                      ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                      : 'bg-green-50 text-green-700 border-green-200'
                      }`}>
                      {selectedOrder.paymentMethod === 'cod' && selectedOrder.status !== 'delivered' ? (
                        <>
                          <Clock className="w-4 h-4" />
                          Pending
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Paid
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Instructions Display */}
            {selectedOrder.deliveryInstructions && (
              <div className="mb-6 border-t pt-4">
                <div className="flex items-center gap-2 mb-4">
                  <Info className="w-5 h-5 text-gray-600" />
                  <h3 className="text-lg font-semibold text-gray-900">
                    Delivery Instructions
                  </h3>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-gray-700 text-sm whitespace-pre-wrap">
                    {selectedOrder.deliveryInstructions}
                  </p>
                </div>
              </div>
            )}

            {/* Order Items */}
            <div className="mb-6 border-t pt-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Items ({selectedOrder.items.length})
              </h3>
              <div className="space-y-4">
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex p-3 sm:p-4 bg-gray-50 rounded-lg items-start gap-4"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.productTitle}
                      className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg flex-shrink-0 border border-gray-200"
                      onError={(e) => {
                        e.target.src =
                          "https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=100";
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <h4
                        className="font-medium text-gray-900 text-sm sm:text-base break-words cursor-pointer hover:text-primary-600 transition-colors"
                        onClick={() => handleProductClick(item.productId)}
                      >
                        {item.productTitle}
                      </h4>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">
                        Product ID: {item.productId}
                      </p>
                      {vendorMap[item.productTitle || item.productName] && (
                        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                          Sold by: <span className="font-bold text-primary-700">{vendorMap[item.productTitle || item.productName]}</span>
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
                        <p className="text-sm font-semibold text-gray-700">
                          Qty: {item.quantity.toLocaleString()}
                        </p>
                        <p className="font-bold text-gray-900 text-sm sm:text-base">
                          ₹
                          {(
                            item.quantity * (item.price || item.unitPrice || 0)
                          ).toLocaleString()}
                        </p>
                      </div>

                      {selectedOrder.status === 'delivered' && (
                        item.hasReviewed ? (
                          <div className="mt-3 text-sm font-medium text-green-600 flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4" />
                            Reviewed
                          </div>
                        ) : (
                          <button
                            onClick={() => handleReviewClick(item)}
                            className="mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 transition-colors"
                          >
                            <MessageSquarePlus className="w-4 h-4" />
                            Write a Review
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Summary */}
            <div className="border-t pt-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Payment Summary
              </h3>
              <div className="space-y-2 text-sm sm:text-base">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>
                    ₹{selectedOrder.orderSummary.subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>
                    ₹{selectedOrder.orderSummary.shipping.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax</span>
                  <span>
                    ₹{selectedOrder.orderSummary.tax.toLocaleString()}
                  </span>
                </div>
                {selectedOrder.orderSummary.discount > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Discount</span>
                    <span>
                      - ₹
                      {selectedOrder.orderSummary.discount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg sm:text-xl text-gray-900 border-t pt-2">
                  <span>Total Paid</span>
                  <span>
                    ₹{selectedOrder.orderSummary.total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Tracking/Cancellation/Return Info */}
            {selectedOrder.trackingId &&
              selectedOrder.status !== "delivered" &&
              selectedOrder.status !== "cancelled" && (
                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200 text-sm sm:text-base mb-6">
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">
                    Tracking Information
                  </h3>
                  <p className="text-blue-800 break-all">
                    Tracking ID:{" "}
                    <span className="font-mono font-semibold">
                      {selectedOrder.trackingId}
                    </span>
                  </p>
                  <p className="text-blue-800 mt-1">
                    Carrier: {selectedOrder.trackingCarrier || "N/A"}
                  </p>
                </div>
              )}

            {selectedOrder.cancellationReason && (
              <div className="mt-6 p-4 bg-red-50 rounded-lg border border-red-200 text-sm sm:text-base">
                <h3 className="text-lg font-semibold text-red-900 mb-2">
                  Order Cancelled
                </h3>
                <p className="text-red-800">
                  Reason: {selectedOrder.cancellationReason}
                </p>
                <p className="text-sm text-red-600 mt-1">
                  Cancelled on: {formatDate(selectedOrder.cancelledAt)}
                </p>
              </div>
            )}

            {/* Return / Replacement Status Box */}
            {[
              'returned',
              'return_approved',
              'return_rejected',
              'replaced',
              'replacement_shipped',
              'replacement_out_for_delivery'
            ].includes(selectedOrder.status) && (
                <div
                  className={`mb-6 p-4 rounded-lg border ${['replaced', 'replacement_shipped', 'replacement_out_for_delivery'].includes(selectedOrder.status)
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : selectedOrder.status === 'return_rejected'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-orange-50 border-orange-200 text-orange-800'
                    }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-lg">
                      Return Status: {formatStatus(selectedOrder.status)}
                    </h4>

                    <button
                      onClick={() => setShowTrackingModal(true)}
                      className="text-sm font-medium hover:underline transition-colors"
                    >
                      See all updates
                    </button>
                  </div>

                  {selectedOrder.returnedReason && (
                    <div className="text-sm mt-1">
                      <span className="font-semibold">Reason:</span>{" "}
                      {selectedOrder.returnedReason}
                    </div>
                  )}

                  {selectedOrder.returnType && (
                    <div className="text-sm mt-1 capitalize">
                      <span className="font-semibold">Type:</span>{" "}
                      {selectedOrder.returnType}
                    </div>
                  )}

                  {selectedOrder.returnedAt && (
                    <div className="text-sm mt-1 opacity-90">
                      <span className="font-semibold">Requested on:</span>{" "}
                      {new Date(selectedOrder.returnedAt).toLocaleString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                </div>
              )}

            {/* Contact Admin Box (Danger) for Replaced Orders - Show only if returns < 3 */}
            {['replaced', 'replacement_shipped', 'replacement_out_for_delivery'].includes(selectedOrder.status) && (Number(selectedOrder.returnCount) || 0) < 3 && (
              <div className="mb-6 p-4 rounded-lg border bg-red-50 border-red-200 text-red-800 flex items-start gap-3">
                <div className="mt-0.5"><Info className="w-5 h-5 text-red-600" /></div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base mb-1">Issue with Replacement?</h4>
                  <p className="text-sm">
                    If you have any issues with your replacement item, please contact our support team immediately for assistance.
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}

            {/* Cancel Button - Only for Pending/Confirmed */}
            {['pending', 'confirmed'].includes(selectedOrder.status) && (
              <div className="mt-8">
                <div className="p-4 sm:p-5 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h4 className="font-semibold text-amber-900 mb-1">
                      Need to cancel this order?
                    </h4>
                    <p className="text-sm text-amber-700">
                      You can cancel this order before it is processed for shipping.
                    </p>
                  </div>

                  <button
                    onClick={() => handleCancelOrder(selectedOrder.orderId)}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl 
                     hover:from-red-700 hover:to-red-800 transition-all duration-500 font-bold 
                     hover:scale-105 hover:shadow-xl group relative overflow-hidden w-full md:w-auto text-sm sm:text-base"
                  >
                    <Ban className="w-5 h-5 group-hover:animate-bounce" />
                    <span className="relative z-10">Cancel Order</span>
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                  </button>
                </div>
              </div>
            )}


            {canReturnOrder(selectedOrder) && (
              <div className="mt-8">
                <div className="p-4 sm:p-5 bg-primary-50 border border-primary-200 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h4 className="font-semibold text-indigo-900 mb-1">
                      Need to return or replace items?
                    </h4>
                    <p className="text-sm text-primary-700">
                      Check our policy for damaged items or full returns.
                    </p>
                  </div>

                  <button
                    onClick={() => handleReturnClick(selectedOrder.orderId)}
                    className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl 
                      hover:from-indigo-700 hover:to-blue-700 transition-all duration-500 font-bold 
                      hover:scale-105 hover:shadow-xl group relative overflow-hidden w-full md:w-auto text-sm sm:text-base"
                  >
                    <Undo2 className="w-5 h-5" />
                    <span className="relative z-10">Return / Replace</span>
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                  </button>
                </div>
              </div>
            )}

            {selectedOrder.notes && (
              <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200 text-sm sm:text-base">
                <h3 className="text-lg font-semibold text-yellow-900 mb-2">
                  Order Notes
                </h3>
                <p className="text-yellow-800">{selectedOrder.notes}</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }
  // List View Render
  const ordersPerPage = 5;
  const totalPages = Math.ceil(orders.length / ordersPerPage);
  const indexOfLastOrder = currentPage * ordersPerPage;
  const indexOfFirstOrder = indexOfLastOrder - ordersPerPage;
  const currentOrders = orders.slice(indexOfFirstOrder, indexOfLastOrder);

  return (
    <div className="min-h-screen bg-gray-50">

      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden animate-slideUp">
            {/* Header */}
            <div className="bg-primary-600 px-6 py-4 flex items-center justify-between shrink-0">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Ban className="w-6 h-6" />
                Cancel Order
              </h3>
              <button
                onClick={() => !isCancelling && setShowCancelModal(false)}
                className="text-white/80 hover:text-white transition-colors"
                disabled={isCancelling}
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-4">
                <div className="bg-white p-2 rounded-full shadow-sm shrink-0 text-red-500">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-red-900 text-sm mb-1">Confirmation Required</h4>
                  <p className="text-sm text-red-700 leading-relaxed">
                    Are you sure you want to cancel Order <span className="font-bold font-mono text-red-900">#{cancelOrderId}</span>? This action is irreversible and the refund process will be initiated immediately.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Reason for Cancellation <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={selectedCancelReason}
                    onChange={(e) => setSelectedCancelReason(e.target.value)}
                    className="w-full p-3 pl-4 pr-10 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all appearance-none cursor-pointer text-sm font-medium text-gray-700"
                    disabled={isCancelling}
                  >
                    <option value="" disabled>Select a reason...</option>
                    <option value="Changed my mind">Changed my mind</option>
                    <option value="Found a better price elsewhere">Found a better price elsewhere</option>
                    <option value="Ordered by mistake">Ordered by mistake</option>
                    <option value="Shipping cost is too high">Shipping cost is too high</option>
                    <option value="Delivery time is too long">Delivery time is too long</option>
                    <option value="Item not arrived on time">Item not arrived on time</option>
                    <option value="Other">Other</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-gray-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Additional Comments (Optional)
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Tell us more about why you're cancelling..."
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all resize-none h-28 text-sm placeholder:text-gray-400"
                  disabled={isCancelling}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t flex justify-end gap-3">
              <button
                onClick={() => setShowCancelModal(false)}
                disabled={isCancelling}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors disabled:opacity-50"
              >
                Close
              </button>
              <button
                onClick={confirmCancelOrder}
                disabled={isCancelling}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
              >
                {isCancelling ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <Ban className="w-4 h-4" />
                    Confirm Cancellation
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {ReturnModal}

      {/* Product Selection Modal */}
      {showProductSelectModal && orderForReviewSelection && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowProductSelectModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-900">Select Product to Review</h3>
              <button onClick={() => setShowProductSelectModal(false)}><XCircle className="w-5 h-5 text-gray-400 hover:text-gray-600" /></button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2">
              {orderForReviewSelection.items.filter(item => !item.hasReviewed).map((item) => (
                <button
                  key={item.productId}
                  onClick={() => handleReviewClick(item)}
                  className="w-full flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl border border-transparent hover:border-gray-200 transition-all text-left group"
                >
                  <img src={item.imageUrl} alt="" className="w-12 h-12 object-cover rounded-lg bg-gray-100" />
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 line-clamp-1 group-hover:text-primary-600 transition-colors">{item.productTitle || item.productName}</h4>
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <MessageSquarePlus className="w-5 h-5 text-gray-300 group-hover:text-primary-500" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Review Form Modal */}
      <ReviewFormModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onSubmit={handleReviewSubmit}
        productId={selectedProductForReview?.id}
        productTitle={selectedProductForReview?.title}
        initialData={{ name: currentUser?.fullName, email: currentUser?.email }}
        readOnlyUserInfo={true}
      />

      {/* Contact Admin Popup Overlay */}
      {showContactPopup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowContactPopup(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="bg-red-600 p-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Info className="w-5 h-5" />
                Contact Support
              </h3>
              <button
                onClick={() => setShowContactPopup(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-gray-600 text-sm mb-4">
                We are sorry to hear you are having issues with your replacement. Please contact our support team directly.
              </p>

              <div className="space-y-3">
                <div className="p-3 bg-gray-50 rounded-lg flex items-start gap-3 border border-gray-100">
                  <div className="bg-white p-2 rounded-full shadow-sm text-blue-600">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">Email Support</p>
                    <a href="mailto:support@ecommerce.com" className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                      support@ecommerce.com
                    </a>
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Responds within 24 hours
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg flex items-start gap-3 border border-gray-100">
                  <div className="bg-white p-2 rounded-full shadow-sm text-green-600">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">Phone Support</p>
                    <a href="tel:+1234567890" className="font-semibold text-gray-900 hover:text-green-600 transition-colors">
                      +1 (234) 567-890
                    </a>
                    <p className="text-xs text-gray-500 mt-1">
                      Mon-Fri, 9am - 6pm EST
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t flex justify-end">
              <button
                onClick={() => setShowContactPopup(false)}
                className="px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300 transition-colors text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}


      {renderHeader("My Orders")}

      <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-8">
        {error ? (
          <motion.div
            className="text-center py-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="max-w-md mx-auto">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-4 flex items-start gap-3">
                <Info className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xl font-semibold text-amber-900 mb-2">
                    {error.includes("log in")
                      ? "Authentication Required"
                      : "Notice"}
                  </h2>
                  <p className="text-amber-800 text-sm sm:text-base">
                    {error}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ) : orders.length === 0 ? (
          <motion.div
            className="text-center py-12"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Package className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No Orders Found
            </h2>
            <p className="text-gray-600 mb-6 px-4">
              It looks like you haven't placed any orders yet.
            </p>
          </motion.div>
        ) : (
          <motion.div
            className="space-y-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ staggerChildren: 0.1 }}
          >
            {/* Top Pagination */}
            {totalPages > 1 && (
              <div className="mb-6 flex justify-center border-b pb-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}

            {currentOrders.map((order, index) => (
              <motion.div
                key={order.orderId}
                onClick={() => handleViewOrder(order.orderId)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="bg-white rounded-xl shadow-lg p-4 sm:p-6 cursor-pointer hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 block"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                  {/* Order Info & Status - Left Column on Desktop */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between sm:justify-start gap-2 mb-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                          Order #{order.orderId}
                        </h3>
                        {(order.orderType === 'bulk' || order.orderType === 'business_bulk' || order.shippingAddress?.companyName || order.shippingAddress?.gstNumber) && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 uppercase tracking-wide">
                            <Building2 className="w-3 h-3 mr-1" />
                            Business
                          </span>
                        )}
                      </div>
                      <div
                        className={`px-3 py-1 rounded-full border flex items-center gap-1 ${getStatusColor(
                          order.status
                        )}`}
                      >
                        {getStatusIcon(order.status)}
                        <span className="font-medium text-xs sm:text-sm">
                          {formatStatus(order.status)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-gray-600 mb-2">
                      {formatStatus(order.status) === 'REPLACEMENT_SHIPPED' ? 'Replacement Shipped' :
                        formatStatus(order.status) === 'REPLACEMENT_OUT_FOR_DELIVERY' ? 'Out for Delivery' :
                          `Placed on ${formatDate(order.createdAt)}`}
                    </p>

                    {/* Customer & Payment Info */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm text-gray-700 mb-2">
                      <div className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span className="truncate max-w-[150px]" title={order.shippingAddress?.fullName}>
                          {order.shippingAddress?.fullName || "Guest"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className={`w-2 h-2 rounded-full ${order.paymentMethod === 'cod' ? 'bg-yellow-400' : 'bg-green-500'}`}></span>
                        <span className="font-medium">
                          {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid Online'}
                          {order.paymentMethod !== 'cod' && order.paymentMethod !== 'online' && ` (${order.paymentMethod.toUpperCase()})`}
                        </span>
                      </div>
                    </div>

                    <p className="text-lg sm:text-xl font-bold text-gray-900">
                      ₹{order.orderSummary.total.toLocaleString()}
                    </p>
                  </div>

                  {/* Actions - Right Column on Desktop, Stacked on Mobile */}
                  <div className="flex flex-col xs:flex-row gap-2 w-full sm:w-auto mt-2 sm:mt-0">

                    {/* Cancel Button - List View */}
                    {['pending', 'confirmed'].includes(order.status) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelOrder(order.orderId);
                        }}
                        className="w-full xs:flex-1 sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white px-3 py-2 rounded-xl hover:from-red-700 hover:to-red-800 transition-all duration-500 font-bold hover:scale-105 hover:shadow-xl group relative overflow-hidden text-sm"
                      >
                        <Ban className="w-4 h-4 group-hover:animate-bounce" />
                        <span className="relative z-10">Cancel</span>
                        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                      </button>
                    )}

                    {/* Review Button - Only Delivered and Not All Reviewed */}
                    {(order.status === 'delivered' || order.status === 'replaced') && order.items.some(item => !item.hasReviewed) && (
                      <button
                        onClick={(e) => handleOrderReviewClick(order, e)}
                        className="w-full xs:flex-1 sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-3 py-2 rounded-xl hover:from-indigo-700 hover:to-violet-700 transition-all duration-500 font-bold hover:scale-105 hover:shadow-xl group relative overflow-hidden text-sm"
                      >
                        <MessageSquarePlus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        <span className="relative z-10">Review Items</span>
                        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
                      </button>
                    )}
                  </div>
                </div>

                {/* Order Items Preview */}
                <div className="flex gap-3 overflow-x-auto pt-3 border-t">
                  {order.items.slice(0, 5).map((item, index) => (
                    <div
                      key={index}
                      className="flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 relative"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.productTitle}
                        className="w-full h-full object-cover rounded-lg border border-gray-200"
                        onError={(e) => {
                          e.target.src =
                            "https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=100";
                        }}
                      />
                      <div className="absolute bottom-0 right-0 bg-blue-600 text-white text-[10px] font-bold rounded-tl-lg px-1 py-0.5">
                        {item.quantity}
                      </div>
                    </div>
                  ))}
                  {order.items.length > 5 && (
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600 text-xs font-medium flex-shrink-0 border border-gray-200">
                      +{order.items.length - 5}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            {/* Pagination Control */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div >
  );
};

export default OrdersPage;