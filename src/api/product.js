export const API_BASE_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export async function fetchAllProducts() {
  const response = await fetch(`${API_BASE_URL}/api/product?all=true&excludeCollection=users,logs,notifications,returnimages`);
  if (!response.ok) {
    throw new Error(`Failed to fetch all products: ${response.status}`);
  }
  const json = await response.json();
  return Array.isArray(json?.data) ? json.data : [];
}

export async function fetchActiveProducts() {
  const response = await fetch(`${API_BASE_URL}/api/product?all=true&status=active`);
  if (!response.ok) {
    throw new Error(`Failed to fetch active products: ${response.status}`);
  }
  const json = await response.json();
  return Array.isArray(json?.data) ? json.data : [];
}

export async function getProductDetails(productId, collectionName) {
  const queryParam = collectionName ? `?collection=${collectionName}` : '';
  const response = await fetch(`${API_BASE_URL}/api/product/${productId}${queryParam}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch product details: ${response.status}`);
  }
  return response.json();
}

export async function searchProducts(query) {
  if (!query) return { products: [], suggestions: [] };
  const response = await fetch(`${API_BASE_URL}/api/product?all=true&search=${encodeURIComponent(query)}`);
  if (!response.ok) {
    throw new Error(`Failed to search products: ${response.status}`);
  }
  const json = await response.json();
  return {
    products: Array.isArray(json?.data) ? json.data : [],
    suggestions: Array.isArray(json?.suggestions) ? json.suggestions : [],
    categoryCounts: json?.categoryCounts || {}
  };
}

export async function getHandleCharges() {
  const response = await fetch(`${API_BASE_URL}/api/product/handle-charges`);
  if (!response.ok) {
    console.warn(`Failed to fetch handle charges: ${response.status}`);
    return [];
  }
  const json = await response.json();
  return Array.isArray(json?.data) ? json.data : [];
}

// Fetch Pincode Details
export const fetchPincodeDetails = async (pincode) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/product/pincode/${pincode}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    return await response.json();
  } catch (error) {
    console.error("Error fetching pincode details:", error);
    return { success: false, error: error.message };
  }
};