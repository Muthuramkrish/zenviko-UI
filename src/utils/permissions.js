export const isAdminUser = (user) => {
  if (!user || !user.role) return false;
  // Dynamic Role Support: Any role that isn't 'customer' is considered an admin user
  return user.role !== 'customer';
};

// Role-based default permissions (fallback only)
export const ROLE_PERMISSIONS = {
  superadmin: {
    canViewDashboard: true,
    canManageOrders: true,
    canManageProducts: true,
    canManageVendors: true,
    canManageUsers: true,
    canViewReports: true,
    canViewLogs: true,
    canManageDiscounts: true,
    canManageReviews: true,
    canManageCustomers: true,
    canManageGallery: true,
  },
  manager: {
    canViewDashboard: true,
    canManageOrders: true,
    canManageProducts: true,
    canManageVendors: true,
    canManageUsers: false,
    canViewReports: true,
    canViewLogs: true,
    canManageDiscounts: true,
    canManageReviews: true,
    canManageCustomers: true,
    canManageGallery: true,
  },
  admin: {
    canViewDashboard: false,
    canManageOrders: true,
    canManageProducts: true,
    canManageVendors: true,
    canManageUsers: false,
    canViewReports: false,
    canViewLogs: false,
    canManageDiscounts: false,
    canManageReviews: false,
    canManageCustomers: false,
    canManageGallery: false,
  },
  vendor: {
    canViewDashboard: false,
    canManageOrders: false,
    canManageProducts: false,
    canManageVendors: false,
    canManageUsers: false,
    canViewReports: false,
    canViewLogs: false,
    canManageDiscounts: false,
    canManageReviews: false,
    canManageCustomers: false,
    canManageGallery: false,
  },
  staff: {
    canViewDashboard: false,
    canManageOrders: true,
    canManageProducts: false,
    canManageVendors: false,
    canManageUsers: false,
    canViewReports: false,
    canViewLogs: false,
    canManageDiscounts: false,
    canManageReviews: false,
    canManageCustomers: false,
    canManageGallery: false,
  },
  customer: {
    canViewDashboard: false,
    canManageOrders: false,
    canManageProducts: false,
    canManageVendors: false,
    canManageUsers: false,
    canViewReports: false,
    canViewLogs: false,
    canManageDiscounts: false,
    canManageReviews: false,
    canManageCustomers: false,
    canManageGallery: false,
  },
};

// Check if user has specific permission
export const hasPermission = (user, permission) => {
  if (!user) return false;

  // Check custom permissions object (for dynamic roles)
  if (user.permissions && typeof user.permissions[permission] !== 'undefined') {
    return user.permissions[permission] === true;
  }

  // Fallback to role-based default permissions
  if (user.role === 'customer') {
    return false; // Customers have no admin permissions
  }

  // For unknown roles (dynamic custom roles), default to staff permissions as fallback
  const defaultPermissions = ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS['staff'];
  return defaultPermissions[permission] === true;
};

// Get user's role display name
export const getUserRoleDisplay = (role) => {
  const roleMap = {
    superadmin: 'Super Administrator',
    manager: 'Manager',
    admin: 'Administrator',
    staff: 'Staff Member',
    customer: 'Customer'
  };
  // Return mapped name or capitalized role for dynamic roles
  return roleMap[role] || (role ? role.charAt(0).toUpperCase() + role.slice(1) : 'Unknown');
};

// Get available admin pages based on permissions
export const getAvailableAdminPages = (user) => {
  if (!user || !isAdminUser(user)) return [];

  const pages = [];

  // Dashboard
  if (hasPermission(user, 'canViewDashboard')) {
    pages.push({ id: 'dashboard', label: 'Dashboard', icon: 'dashboard' });
  }

  // Orders management
  if (hasPermission(user, 'canManageOrders')) {
    pages.push({ id: 'orders', label: 'Orders', icon: 'orders' });
  }

  // Products management
  if (hasPermission(user, 'canManageProducts')) {
    pages.push({ id: 'products', label: 'Products', icon: 'products' });
  }

  // Vendors Management
  if (hasPermission(user, 'canManageVendors')) {
    pages.push({ id: 'vendors', label: 'Vendors', icon: 'vendors' });
  }

  // Gallery Management
  if (hasPermission(user, 'canManageGallery')) {
    pages.push({ id: 'gallery', label: 'Gallery', icon: 'image' });
  }

  // Discount Page
  if (hasPermission(user, 'canManageDiscounts')) {
    pages.push({ id: 'discounts', label: 'Discounts', icon: 'discounts' });
  }

  // Reviews Page
  if (hasPermission(user, 'canManageReviews')) {
    pages.push({ id: 'reviews', label: 'Reviews', icon: 'reviews' });
  }

  // Customers Page
  if (hasPermission(user, 'canManageCustomers')) {
    pages.push({ id: 'customers', label: 'Customers', icon: 'users' });
  }

  // Users management
  if (hasPermission(user, 'canManageUsers')) {
    pages.push({ id: 'users', label: 'Users', icon: 'users' });
  }

  // Reports
  if (hasPermission(user, 'canViewReports')) {
    pages.push({ id: 'reports', label: 'Reports', icon: 'reports' });
  }

  // Logs
  if (hasPermission(user, 'canViewLogs')) {
    pages.push({ id: 'logs', label: 'Activity Logs', icon: 'logs' });
  }

  return pages;
};

// Helper to get first available admin page for redirect
export const getFirstAvailableAdminPage = (user) => {
  const pages = getAvailableAdminPages(user);
  return pages.length > 0 ? pages[0] : null;
};