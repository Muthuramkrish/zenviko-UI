import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  User,
  UserCheck,
  UserX,
  Shield,
  Zap,
  Briefcase,
  Search,
  PlusCircle,
  Pencil,
  AlertTriangle,
  RefreshCw,
  Mail,
  Tag,
  ClipboardCheck,
  Eye,
  EyeOff,
  XCircle,
  ChevronDown,
  Check,
  Download
} from "lucide-react";

import {
  getAllUsers,
  changeUserStatus,
  updateUserRole,
  createUser,
  fetchNextEmployeeId,
} from "../api/admin.js";
import { createLog } from "../api/logs.js";
import { ROLE_PERMISSIONS } from "../utils/permissions.js";
import { sendOTP, verifyOTP, resendOTP } from "../api/otp.js";
import Pagination from "./Pagination.jsx";
import OTPModal from "../components/OTPModal.jsx";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { exportToCSV as downloadCSV } from "../utils/export";

const ALL_ROLES = ["superadmin", "manager", "admin", "staff"];

const AdminUsers = () => {
  const { currentUser } = useAuth();
  const { error: toastError, success, info } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isExporting, setIsExporting] = useState(false);

  const [showUpsertModal, setShowUpsertModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [statusModalUser, setStatusModalUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 500); // Debounce search for 500ms

    return () => clearTimeout(timer);
  }, [roleFilter, statusFilter, search]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      // console.log(' “„ Fetching users with filters...');
      const params = {
        role: roleFilter,
        status: statusFilter,
        search: search
      };

      const res = await getAllUsers(params);
      let list = [];

      if (Array.isArray(res)) list = res;
      else if (Array.isArray(res.users)) list = res.users;
      else if (Array.isArray(res.data)) list = res.data;

      // console.log('âœ… Fetched filtered users:', list.length);
      // Ensure customers are still hidden unless explicitly requested (which they aren't in the UI options now)
      const visibleUsers = list.filter(user => user.role !== 'customer' && user.role !== 'vendor');

      // Sort by Role Priority (Superadmin > Manager > Admin > Staff)
      const rolePriority = { superadmin: 1, manager: 2, admin: 3, staff: 4 };
      visibleUsers.sort((a, b) => {
        const priorityA = rolePriority[a.role] || 99;
        const priorityB = rolePriority[b.role] || 99;
        return priorityA - priorityB;
      });

      setUsers(visibleUsers);
      setCurrentPage(1); // Reset to page 1 on new fetch
    } catch (err) {
      // console.error('âŒ Error fetching users:', err);
      setError(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  // Pagination calculations
  // Note: 'users' now contains only the filtered results from the backend
  const totalPages = Math.ceil(users.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedUsers = users.slice(startIndex, endIndex);

  const updateStatus = async (userId, newStatus) => {
    try {
      if (currentUser?.id === userId || currentUser?._id === userId) {
        toastError("You cannot change your own status.");
        return;
      }

      // Prevent suspending or deactivating the last superadmin
      if (newStatus !== 'active') {
        const userToUpdate = users.find(u => u._id === userId);
        if (userToUpdate && userToUpdate.role === 'superadmin') {
          // We must check global count, but we only have filtered count here.
          // This is a limitation of client-side logic on filtered lists.
          // Ideally backend blocks this (which it does).
          // We'll rely on backend error for strict enforcement, but try a best-effort check if visible.
          const superAdminCount = users.filter(u => u.role === 'superadmin' && u.status === 'active').length;
          // Only block if we are SURE it's the last one (i.e. if we see 1). 
          // If we don't see others because of filters, we let the backend validate.
          if (superAdminCount === 1) {
            // It might be the last one, or others are hidden.
            // We'll let backend handle the strict check to avoid false positives.
          }
        }
      }

      await changeUserStatus(userId, { status: newStatus });

      setUsers((prev) =>
        prev.map((u) =>
          u._id === userId ? { ...u, status: newStatus } : u
        )
      );
      setStatusModalUser(null);

      success(`User status updated to ${newStatus}`);
    } catch (err) {
      const errorMessage = err.message || "Failed to update user status";
      // Handle the strict backend check for superadmin
      if (errorMessage.includes("active Superadmin")) {
        toastError(errorMessage);
      } else {
        toastError("Failed to update user status");
      }
      // console.error("Status update error:", err);
    }
  };

  const saveUser = async (data) => {
    try {
      if (data._id) {
        const originalUser = users.find(u => u._id === data._id);

        // Check if any changes were made (role or permissions)
        const roleChanged = originalUser && originalUser.role !== data.role;
        const permissionsChanged = originalUser && JSON.stringify(originalUser.permissions || {}) !== JSON.stringify(data.permissions || {});

        if (originalUser && !roleChanged && !permissionsChanged) {
          info("No changes detected.");
          setShowUpsertModal(false);
          return;
        }

        if ((currentUser?.id === data._id || currentUser?._id === data._id) && roleChanged) {
          toastError("You cannot change your own role.");
          return;
        }

        // Prevent removing the last superadmin
        if (originalUser && originalUser.role === 'superadmin' && data.role !== 'superadmin') {
          // If the user matches the "active superadmin" criteria, checks if they are the last one.
          if (originalUser.status === 'active') {
            const activeSuperAdminCount = users.filter(u => u.role === 'superadmin' && u.status === 'active').length;
            if (activeSuperAdminCount <= 1) {
              toastError("Action Denied: System must have at least one active Superadmin.");
              return;
            }
          }

          // Fallback: Ensure we don't delete the absolute last superadmin (even if suspended)
          const totalSuperAdmins = users.filter(u => u.role === 'superadmin').length;
          if (totalSuperAdmins <= 1) {
            toastError("Action Denied: At least one Superadmin account must exist.");
            return;
          }
        }

        // Update role and permissions for existing users
        await updateUserRole(data._id, { role: data.role, permissions: data.permissions });
      } else {
        // Create new user
        await createUser(data);
      }
      setShowUpsertModal(false);

      fetchUsers();
      success("User saved successfully");
    } catch (err) {
      toastError(err.message || "User save failed");
    }
  };

  // Export to CSV
  const exportToCSV = async () => {
    try {
      setIsExporting(true);

      if (users.length === 0) {
        toastError("No users to export");
        setIsExporting(false);
        return;
      }

      const userColumns = {
        'employeeId': 'Employee ID',
        'role': 'Role',
        'fullName': 'Full Name',
        'email': 'Email',
        'status': 'Status',
        // Permissions are simpler to just export as raw object or we could process them beforehand. 
        // The utility supports nested access but not complex logical transformation (like joining keys).
        // Since the previous implementation customized permissions heavily (joining keys), 
        // we might want to map the data first or improve the utility.
        // For now, let's map the data locally before passing to export utility to maintain that format.
      };

      // Prepare data with custom formatting for Permissions if needed
      const dataToExport = users.map(u => ({
        ...u,
        permissionString: u.permissions
          ? Object.entries(u.permissions).filter(([k, v]) => v).map(([k]) => k).join('; ')
          : 'Default'
      }));

      // Add the custom column
      const finalColumns = {
        'employeeId': 'Employee ID',
        'role': 'Role',
        'fullName': 'Full Name',
        'email': 'Email',
        'status': 'Status',
        'permissionString': 'Permissions'
      };

      const filename = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
      downloadCSV(dataToExport, filename, finalColumns);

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
        category: 'users',
        targetType: 'export',
        targetName: 'Users Export',
        ipAddress: ipAddress,
        details: {
          file: filename,
          count: users.length,
          filters: {
            role: roleFilter,
            status: statusFilter,
            search: search
          }
        }
      });

      success("Users exported successfully");
    } catch (err) {
      console.error('Export failed:', err);
      toastError(`Failed to export users: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const isAdminRole = (role) => {
    // Dynamic Role Support: Any role that isn't 'customer' is capable of admin actions/status changes
    return role !== 'customer';
  };

  const roleBadge = (role, onClick = null, disabled = false) => {
    const lowerRole = role.toLowerCase();

    const color = {
      staff: "bg-purple-100 text-purple-700",
      manager: "bg-emerald-100 text-emerald-700",
      admin: "bg-blue-100 text-blue-700",
      superadmin: "bg-red-100 text-red-700",
    };

    // Default style for any new dynamic role (Supervisor, Editor, etc.)
    const defaultColor = "bg-indigo-50 text-indigo-700 border border-indigo-100";

    const Icon =
      lowerRole === "manager"
        ? Briefcase
        : lowerRole === "admin"
          ? Shield
          : lowerRole === "superadmin"
            ? Zap
            : lowerRole === "staff"
              ? ClipboardCheck
              : User;

    const baseClasses = `px-2 sm:px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 justify-center ${color[lowerRole] || defaultColor}`;
    const clickableClasses = onClick && !disabled
      ? `${baseClasses} cursor-pointer hover:opacity-80 active:scale-95 transition-all`
      : baseClasses;
    const disabledClasses = disabled ? "opacity-50 cursor-not-allowed" : "";

    return (
      <span
        onClick={onClick && !disabled ? onClick : undefined}
        className={`${clickableClasses} ${disabledClasses}`}
        title={onClick && !disabled ? "Click to edit role" : disabled ? "You cannot edit your own role" : undefined}
      >
        <Icon size={12} />
        <span className="hidden sm:inline">{role.toUpperCase()}</span>
        <span className="sm:hidden">{role.charAt(0).toUpperCase()}</span>
      </span>
    );
  };

  const statusBadge = (status, onClick = null, disabled = false) => {
    let badgeContent;
    if (status === "active") {
      badgeContent = (
        <span className="px-2 sm:px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold whitespace-nowrap">
          ACTIVE
        </span>
      );
    } else if (status === "suspended") {
      badgeContent = (
        <span className="px-2 sm:px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold whitespace-nowrap">
          SUSPENDED
        </span>
      );
    } else {
      badgeContent = (
        <span className="px-2 sm:px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-semibold whitespace-nowrap">
          INACTIVE
        </span>
      );
    }

    if (onClick && !disabled) {
      return (
        <span
          onClick={onClick}
          className="cursor-pointer hover:opacity-80 active:scale-95 transition-all inline-block"
          title="Click to change status"
        >
          {badgeContent}
        </span>
      );
    }

    if (disabled) {
      return (
        <span
          className="opacity-50 cursor-not-allowed inline-block"
          title="You cannot change your own status"
        >
          {badgeContent}
        </span>
      );
    }

    return badgeContent;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-primary-600">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-4" />
          <p className="text-primary-600 text-lg font-medium">Loading users...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen text-primary-600 p-4">
        <div className="bg-white border border-red-100 rounded-2xl p-8 max-w-md w-full shadow-xl text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-primary-900 mb-2">Error Loading Users</h3>
          <p className="text-primary-500 mb-6">{error}</p>
          <button
            onClick={fetchUsers}
            className="w-full px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 font-bold shadow-lg shadow-red-500/30 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <RefreshCw size={18} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-primary-600 text-primary-900 font-sans overflow-x-hidden [&::-webkit-scrollbar]:hidden">
      <div className="p-3 xs:p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">

        {/* Header Section */}
        <div className="mb-8 animate-fade-in-down">
          {/* Wrapper */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">

            {/* LEFT SIDE — Title + Mobile Refresh */}
            <div className="flex flex-wrap items-center justify-between w-full sm:w-auto gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-primary-900 flex items-center gap-2 tracking-tight">
                <div className="p-2 bg-white rounded-2xl shadow-sm border border-primary-100">
                  <User className="w-6 h-6 text-primary-600" />
                </div>
                <span className="hidden sm:inline">User Management</span>
                <span className="sm:hidden text-xl">Users</span>
              </h1>

              <div className="flex items-center gap-2 sm:hidden shrink-0">
                <span className="bg-white text-primary-600 px-2 py-1.5 rounded-lg text-xs font-bold border border-primary-200 shadow-sm">
                  {users.length}
                </span>
                {/* MOBILE Refresh only */}
                <button
                  onClick={fetchUsers}
                  className="flex items-center justify-center px-2 py-2 bg-white text-primary-600 border border-primary-200 rounded-lg text-sm shadow active:scale-95 transition-all"
                >
                  <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                </button>

                {/* MOBILE Export */}
                <button
                  onClick={exportToCSV}
                  disabled={isExporting || users.length === 0}
                  className="flex items-center justify-center px-2 py-2 bg-white text-primary-600 border border-primary-200 rounded-lg text-sm shadow active:scale-95 transition-all disabled:opacity-50"
                >
                  <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                </button>
              </div>
            </div>

            {/* RIGHT SIDE â€” Desktop Buttons */}
            <div className="hidden sm:flex gap-3">
              <button
                onClick={fetchUsers}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-primary-600 hover:text-primary-600 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 group"
              >
                <RefreshCw size={18} className={`group-hover:rotate-180 transition-transform duration-500 ${loading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                onClick={exportToCSV}
                disabled={isExporting || users.length === 0}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-primary-600 hover:text-primary-800 text-sm font-bold rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                <Download size={18} className={isExporting ? "animate-bounce" : ""} />
                <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>

              <button
                onClick={() => {
                  setEditingUser(null);
                  setShowUpsertModal(true);
                }}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-primary-900 text-white text-sm font-bold rounded-xl shadow-lg shadow-primary-500/30 hover:bg-primary-800 hover:shadow-primary-500/50 transition-all active:scale-95"
              >
                <PlusCircle size={18} />
                <span>Add User</span>
              </button>
            </div>

            {/* MOBILE Add User Button (Full-width under title) */}
            <button
              onClick={() => {
                setEditingUser(null);
                setShowUpsertModal(true);
              }}
              className="sm:hidden w-full flex items-center justify-center gap-2 bg-primary-900 text-white rounded-xl px-4 py-3 text-sm font-bold hover:bg-primary-800 active:scale-95 shadow-md transition-all"
            >
              <PlusCircle size={18} />
              Add User
            </button>

          </div>
          <p className="text-primary-500 text-base max-w-2xl ml-1 hidden sm:block">
            Manage system access, user roles, and administrative permissions.
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-2xl shadow-xl shadow-primary-200/40 p-5 mb-8 border border-primary-100 animate-fade-in-up delay-75">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search Input */}
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400 group-focus-within:text-primary-500 transition-colors" size={20} />
              <input
                type="text"
                placeholder="Search users by name, email, or ID..."
                className="w-full pl-12 pr-4 py-3.5 text-sm rounded-xl border border-primary-200 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-primary-600 placeholder:text-primary-400 text-primary-600 focus:bg-white"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Role Filter */}
              <div className="relative min-w-[180px]">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400">
                  <Briefcase size={18} />
                </div>
                <select
                  className="w-full pl-12 pr-10 py-3.5 text-primary-600 focus:bg-white border border-primary-200 rounded-xl text-sm shadow-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none appearance-none cursor-pointer font-bold text-primary-600 transition-all hover:border-primary-300"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">All Roles</option>
                  {ALL_ROLES.map(role => (
                    <option key={role} value={role}>{role.charAt(0).toUpperCase() + role.slice(1)}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-primary-400">
                  <ChevronDown size={14} />
                </div>
              </div>

              {/* Status Filter */}
              <div className="relative min-w-[180px]">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400">
                  {statusFilter === 'active' ? <UserCheck size={18} /> :
                    statusFilter === 'suspended' ? <AlertTriangle size={18} /> :
                      statusFilter === 'inactive' ? <UserX size={18} /> :
                        <Shield size={18} />}
                </div>
                <select
                  className="w-full pl-12 pr-10 py-3.5 text-primary-600 focus:bg-white border border-primary-200 rounded-xl text-sm shadow-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none appearance-none cursor-pointer font-bold text-primary-600 transition-all hover:border-primary-300"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-primary-400">
                  <ChevronDown size={14} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Pagination */}
        <div className="mb-6 flex justify-center">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            className="bg-white/50 backdrop-blur-sm rounded-xl shadow-sm p-2 border border-primary-100"
          />
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block bg-white rounded-2xl shadow-xl shadow-primary-200/50 border border-primary-100 overflow-hidden animate-fade-in-up delay-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-primary-900 text-white text-xs uppercase font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-4 text-left rounded-tl-2xl">Emp ID / Obj ID</th>
                  <th className="px-6 py-4 text-left">Name</th>
                  <th className="px-6 py-4 text-left">Email</th>
                  <th className="px-6 py-4 text-center">Role</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center rounded-tr-2xl">Permissions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-primary-100">
                {paginatedUsers.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:text-primary-600 transition-colors group animate-fade-in-up"
                    style={{ animationDelay: `${paginatedUsers.indexOf(u) * 50}ms` }}
                  >
                    <td className="px-6 py-4 font-mono text-xs text-primary-500">
                      {u.employeeId ? (
                        <span className="bg-primary-100 px-2 py-1 rounded-md border border-primary-200 font-bold text-primary-600">
                          {u.employeeId}
                        </span>
                      ) : (
                        <span className="text-primary-400 opacity-60">
                          {u._id.substring(0, 12)}...
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 font-bold text-primary-800">{u.fullName}</td>

                    <td className="px-6 py-4 text-primary-600 font-medium">
                      {u.email}
                    </td>

                    <td className="px-6 py-4 text-center">
                      {(() => {
                        const isSelf = currentUser?.id === u._id || currentUser?._id === u._id;
                        return roleBadge(u.role, () => {
                          if (!isSelf) {
                            setEditingUser(u);
                            setShowUpsertModal(true);
                          }
                        }, isSelf);
                      })()}
                    </td>

                    <td className="px-6 py-4 text-center">
                      {(() => {
                        const isSelf = currentUser?.id === u._id || currentUser?._id === u._id;
                        // Only disable if it's the current user themselves
                        const isDisabled = isSelf;

                        if (isAdminRole(u.role)) {
                          return statusBadge(u.status, () => !isDisabled && setStatusModalUser(u), isDisabled);
                        } else {
                          return statusBadge(u.status);
                        }
                      })()}
                    </td>

                    <td className="px-6 py-4 text-center">
                      <PermissionSelector
                        user={u}
                        currentUser={currentUser}
                        onUpdate={(userId, newPermissions) => updateUserRole(userId, { permissions: newPermissions })}
                        refreshUsers={fetchUsers}
                      />
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="text-center py-16 text-primary-400"
                    >
                      <div className="text-primary-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 border border-primary-100">
                        <User size={30} className="text-primary-300" />
                      </div>
                      <p className="text-lg font-bold text-primary-500">
                        {search || roleFilter !== 'all' || statusFilter !== 'all' ? "No matching users found." : "No users found."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-5">
          {paginatedUsers.map((u) => (
            <div
              key={u._id}
              className="bg-white rounded-2xl shadow-lg shadow-primary-200/50 border border-primary-100 overflow-hidden animate-fade-in-up"
            >
              {/* Card Header - Premium Dark */}
              <div className="bg-primary-900 p-5 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none"></div>

                <div className="flex justify-between items-start relative z-10 gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg text-white mb-1 truncate">
                      {u.fullName}
                    </h3>
                    <div className="flex items-center gap-2 text-primary-300">
                      <span className="text-xs font-mono bg-white/10 px-2 py-0.5 rounded border border-white/5">
                        {u.employeeId || "ID: " + u._id.substring(0, 8)}
                      </span>
                    </div>
                  </div>

                  {/* Role Badge in Header - Full Text on Mobile */}
                  <div className="flex-shrink-0">
                    {(() => {
                      const colors = {
                        staff: "bg-purple-100 text-purple-700",
                        manager: "bg-emerald-100 text-emerald-700",
                        admin: "bg-primary-100 text-primary-700",
                        superadmin: "bg-red-100 text-red-700",
                      };
                      const roleColor = colors[u.role] || colors.staff;
                      return (
                        <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${roleColor}`}>
                          {u.role}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-5">

                {/* Contact Info */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center border border-primary-100 shrink-0">
                    <Mail size={18} />
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <p className="text-xs font-bold text-primary-400 uppercase tracking-wider mb-1">Email Address</p>
                    <p className="font-medium text-primary-800 text-sm break-all">
                      {u.email}
                    </p>
                  </div>
                </div>

                <div className="h-px bg-primary-100 w-full"></div>

                {/* Status & Permissions Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-primary-400 uppercase tracking-wider mb-2">Status</p>
                    <div>
                      {(() => {
                        const isSelf = currentUser?.id === u._id || currentUser?._id === u._id;
                        const isDisabled = isSelf;

                        if (isAdminRole(u.role)) {
                          return statusBadge(u.status, () => !isDisabled && setStatusModalUser(u), isDisabled);
                        } else {
                          return statusBadge(u.status);
                        }
                      })()}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-primary-400 uppercase tracking-wider mb-2">Permissions</p>
                    <div>
                      <PermissionSelector
                        user={u}
                        currentUser={currentUser}
                        onUpdate={(userId, newPermissions) => updateUserRole(userId, { permissions: newPermissions })}
                        refreshUsers={fetchUsers}
                      />
                    </div>
                  </div>
                </div>

                {/* Edit Button - Full Width */}
                <button
                  onClick={() => {
                    setEditingUser(u);
                    setShowUpsertModal(true);
                  }}
                  className="w-full py-3 bg-white text-primary-600 border border-primary-200 rounded-xl text-sm font-bold shadow-sm hover:text-primary-600 hover:border-primary-300 hover:bg-primary-50 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              </div>
            </div>
          ))}

          {paginatedUsers.length === 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-primary-200 p-12 text-center animate-fade-in-up">
              <div className="text-primary-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-primary-50">
                <User size={30} className="text-primary-400" />
              </div>
              <p className="text-primary-500 font-bold">
                {search ? "No users found matching your search." : "No users found."}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Pagination */}
        <div className="my-8 flex justify-center">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            className="bg-white rounded-xl shadow-sm p-3 border border-primary-100"
          />
        </div>

        {/* Footer Stats */}
        <div className="bg-primary-900 rounded-2xl shadow-xl shadow-primary-900/20 p-5 border border-primary-800 text-primary-400 text-sm hidden sm:block">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-sm">
              Showing <span className="font-bold text-white">{users.length}</span> user{users.length !== 1 ? 's' : ''}
            </span>
            <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-primary-300">
              Page {currentPage} of {totalPages}
            </span>
          </div>
        </div>

        {/* Modals */}
        {showUpsertModal && (
          <UpsertModal
            user={editingUser}
            users={users} // Pass users for validation
            onClose={() => setShowUpsertModal(false)}
            onSave={saveUser}
            onSwitchToEdit={(target) => {
              setShowUpsertModal(false);
              setTimeout(() => {
                setEditingUser(target);
                setShowUpsertModal(true);
              }, 100);
            }}
          />
        )}

        {statusModalUser && (
          <StatusChangeModal
            user={statusModalUser}
            onClose={() => setStatusModalUser(null)}
            onUpdateStatus={updateStatus}
          />
        )}
      </div>
    </div>
  );
};

const UpsertModal = ({ user, users = [], onClose, onSave, onSwitchToEdit }) => {
  const { error: toastError } = useToast();
  const { currentUser } = useAuth();
  const isEdit = !!user;
  const isSelf = currentUser && user && (currentUser.id === user._id || currentUser._id === user._id);

  // 1. Define Validation Constants
  // Strong password regex: min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
  const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const MIN_PASSWORD_LENGTH = 8; // Matches the server-side validation

  const [form, setForm] = useState({
    fullName: user?.fullName || "",
    email: user?.email || "",
    role: user?.role || "staff",
    password: "",
    confirmPassword: "",
  });

  const [permissions, setPermissions] = useState(() => {
    // Basic defaults from role
    const roleDefaults = ROLE_PERMISSIONS[user?.role || "staff"] || ROLE_PERMISSIONS["customer"];
    // Existing user permissions (if any)
    const userPerms = user?.permissions || {};

    // Merge: Use user permission if defined, otherwise fallback to role default
    // We iterate over the roleDefaults keys to ensure all checkboxes are covered
    const initialPerms = { ...roleDefaults };

    // Override with user permissions ONLY if the user object explicitly has them
    // Note: user.permissions might be a partial object or missing new keys
    Object.keys(userPerms).forEach(key => {
      initialPerms[key] = userPerms[key];
    });

    return initialPerms;
  });

  const handlePermissionToggle = (key) => {
    setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const [employeeId, setEmployeeId] = useState(user?.employeeId || "");

  useEffect(() => {
    if (!isEdit) {
      const getNextId = async () => {
        try {
          const res = await fetchNextEmployeeId();
          if (res && res.nextEmployeeId) {
            setEmployeeId(res.nextEmployeeId);
          }
        } catch (error) {
          console.error("Failed to fetch next employee ID", error);
        }
      };
      getNextId();
    }
  }, [isEdit]);

  const [showOTPModal, setShowOTPModal] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // 2. Add formErrors state
  const [formErrors, setFormErrors] = useState({});

  // Dropdown state moved to top level
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [roleSearch, setRoleSearch] = useState(""); // Add search state
  const dropdownRef = React.useRef(null);

  // Close role dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsRoleOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync search with form role
  useEffect(() => {
    setRoleSearch(form.role || "");
  }, [form.role]);

  // Reset form when user prop changes (e.g. switching from Add to Edit)
  useEffect(() => {
    setForm({
      fullName: user?.fullName || "",
      email: user?.email || "",
      role: user?.role || "staff",
      password: "",
      confirmPassword: "",
    });
    const roleDefaults = ROLE_PERMISSIONS[user?.role || "staff"] || ROLE_PERMISSIONS["customer"];
    const userPerms = user?.permissions || {};
    const initialPerms = { ...roleDefaults };
    Object.keys(userPerms).forEach(key => {
      initialPerms[key] = userPerms[key];
    });
    setPermissions(initialPerms);
    setFormErrors({});
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Clear the specific error when the user starts typing
    setFormErrors({ ...formErrors, [name]: null });
    setForm({ ...form, [name]: value });

    if (name === 'role') {
      setPermissions(ROLE_PERMISSIONS[value] || ROLE_PERMISSIONS['customer']);
    }
  };

  const validate = () => {
    const errors = {};
    let isValid = true;

    // A. Required Fields Check
    if (!form.fullName.trim()) {
      errors.fullName = "Full name is required.";
      isValid = false;
    }
    if (!form.email.trim()) {
      errors.email = "Email is required.";
      isValid = false;
    }

    // New user specific checks
    if (!isEdit) {
      if (!isEmailVerified) {
        errors.email = "Email must be verified before creating user.";
        isValid = false;
      }

      if (!form.password.trim()) {
        errors.password = "Password is required for new users.";
        isValid = false;
      }

      if (form.password !== form.confirmPassword) {
        errors.confirmPassword = "Passwords do not match.";
        isValid = false;
      }
    }

    // B. Email Format Check
    if (form.email.trim() && !EMAIL_REGEX.test(form.email)) {
      errors.email = "Invalid email format (e.g., example@domain.com).";
      isValid = false;
    }

    // C. Password Strength Check (Only for Add User)
    if (!isEdit && form.password.trim()) {
      if (form.password.length < MIN_PASSWORD_LENGTH) {
        errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
        isValid = false;
      }
      if (!PASSWORD_REGEX.test(form.password)) {
        errors.password = "Must contain uppercase, lowercase, number, and special character.";
        isValid = false;
      }
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleSendOTP = async () => {
    // Validate email before sending
    if (!form.email.trim() || !EMAIL_REGEX.test(form.email)) {
      setFormErrors({ ...formErrors, email: "Please enter a valid email to verify." });
      return;
    }

    try {
      setOtpLoading(true);
      await sendOTP(form.email);
      setShowOTPModal(true);
    } catch (err) {
      if (err.type === 'email_exists' && onSwitchToEdit) {
        const target = users.find(u => u.email.toLowerCase() === form.email.toLowerCase());
        if (target) {
          if (window.confirm(`User "${target.fullName}" is already registered. Would you like to edit this user instead?`)) {
            onSwitchToEdit(target);
            return;
          }
        }
      }
      toastError(err.message || "Failed to send OTP");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOTP = async (otp) => {
    try {
      await verifyOTP(form.email, otp);
      setIsEmailVerified(true);
      setShowOTPModal(false);
      // Clear any email errors
      setFormErrors(prev => ({ ...prev, email: null }));
    } catch (err) {
      throw err; // OTPModal handles the error display
    }
  };

  const handleResendOTP = async () => {
    try {
      await resendOTP(form.email);
    } catch (err) {
      throw err;
    }
  };

  const submit = (e) => {
    e.preventDefault();

    // Perform client-side validation
    if (!validate()) {
      return;
    }

    onSave({
      _id: user?._id,
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      role: form.role,
      permissions: permissions, // ✅ PASS PERMISSIONS
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-primary-900/60 backdrop-blur-sm flex items-center justify-center p-3 xs:p-4 animate-fade-in">
      <div className="bg-white w-full max-w-3xl max-h-[85vh] xs:max-h-[90vh] rounded-xl shadow-2xl relative animate-scale-up border border-white/20 flex flex-col my-auto">

        {/* Header - Matching OrderDetailsModal */}
        <div className="bg-primary-900 p-3 xs:p-5 text-white rounded-t-xl relative overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
          <div className="flex justify-between items-center gap-3 relative z-10">
            <div className="flex-1 min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                {isEdit ? <Pencil size={24} className="text-amber-400" /> : <PlusCircle size={24} className="text-emerald-400" />}
                {isEdit ? "Edit User Details" : "Add New User"}
              </h2>
              <p className="text-slate-300 text-sm mt-1 truncate">
                {isEdit ? "Update user information and permissions" : "Create a new user account with role access"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors relative z-10"
            >
              <UserX size={26} />
            </button>
          </div>
        </div>

        {/* Scrollable Body - Matching OrderDetailsModal bg-gray-50 and spacing */}
        <div className="p-3 xs:p-5 bg-gray-50 space-y-4 xs:space-y-6 overflow-y-auto flex-1 custom-scrollbar text-slate-600">
          <form id="upsert-user-form" onSubmit={submit} className="space-y-4 xs:space-y-6">

            {/* Section 1: System Info (Card) */}
            <div className="bg-white rounded-lg p-3 xs:p-4 shadow-sm border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                <Tag className="w-5 h-5 text-primary-600" />
                System Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-inner">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Employee ID</label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-700 text-lg">{employeeId || "Generating..."}</span>
                    <div className="animate-pulse w-2 h-2 bg-emerald-500 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Personal Details (Card) */}
            <div className="bg-white rounded-lg p-3 xs:p-4 shadow-sm border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                <User className="w-5 h-5 text-primary-600" />
                Personal Details
              </h4>

              <div className="grid grid-cols-1 gap-4">
                {/* Full Name */}
                <div>
                  <label className="text-sm font-bold text-slate-700 mb-1.5 block">Full Name</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors" size={18} />
                    <input
                      type="text"
                      name="fullName"
                      required
                      disabled={isEdit}
                      placeholder="Enter full name"
                      className={`w-full pl-12 pr-4 py-3 rounded-xl border bg-white focus:ring-2 outline-none transition-all font-medium text-slate-800 ${formErrors.fullName ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-primary-500/20 focus:border-primary-500'}`}
                      value={form.fullName}
                      onChange={handleChange}
                    />
                  </div>
                  {formErrors.fullName && <p className="text-red-500 text-xs mt-1 font-medium ml-1">{formErrors.fullName}</p>}
                </div>

                {/* Email */}
                <div>
                  <label className="text-sm font-bold text-slate-700 mb-1.5 block">Email Address</label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors" size={18} />
                    <input
                      type="email"
                      name="email"
                      required
                      disabled={isEdit}
                      placeholder="name@company.com"
                      className={`w-full pl-12 pr-4 py-3 rounded-xl border bg-white focus:ring-2 outline-none transition-all font-medium text-slate-800 ${formErrors.email ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-primary-500/20 focus:border-primary-500'}`}
                      value={form.email}
                      onChange={handleChange}
                    />
                  </div>
                  {formErrors.email && <p className="text-red-500 text-xs mt-1 font-medium ml-1">{formErrors.email}</p>}

                  {/* Verify Email Button */}
                  {!isEdit && !isEmailVerified && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={handleSendOTP}
                        disabled={!form.email || otpLoading}
                        className="w-full text-sm bg-blue-50 text-blue-700 px-4 py-2.5 rounded-xl hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed font-bold transition-colors flex items-center justify-center gap-2 border border-blue-100"
                      >
                        {otpLoading ? <RefreshCw size={16} className="animate-spin" /> : <Shield size={16} />}
                        {otpLoading ? "Sending Verification..." : "Verify Email Address"}
                      </button>
                    </div>
                  )}

                  {/* Verified Badge */}
                  {!isEdit && isEmailVerified && (
                    <div className="mt-3 flex items-center gap-2 text-emerald-700 bg-emerald-50 px-4 py-2 rounded-xl text-sm font-bold border border-emerald-100">
                      <ClipboardCheck size={18} />
                      Email Verified Successfully
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: Security & Role (Card) */}
            <div className="bg-white rounded-lg p-3 xs:p-4 shadow-sm border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-base">
                <Shield className="w-5 h-5 text-primary-600" />
                Security & Access
              </h4>

              <div className="space-y-4">
                {/* Password Fields */}
                {!isEdit && isEmailVerified && (
                  <div className="space-y-4 animate-fade-in-up">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-bold text-slate-700 mb-1.5 block">Password</label>
                        <div className="relative group">
                          <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors" size={18} />
                          <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            required
                            placeholder={`Min ${MIN_PASSWORD_LENGTH} chars`}
                            className={`w-full pl-12 pr-12 py-3 rounded-xl border bg-white focus:ring-2 outline-none transition-all font-medium text-slate-800 ${formErrors.password ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-primary-500/20 focus:border-primary-500'}`}
                            value={form.password}
                            onChange={handleChange}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded-md hover:bg-slate-100 transition"
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {formErrors.password && <p className="text-red-500 text-xs mt-1 font-medium ml-1">{formErrors.password}</p>}
                      </div>

                      <div>
                        <label className="text-sm font-bold text-slate-700 mb-1.5 block">Confirm Password</label>
                        <div className="relative group">
                          <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary-500 transition-colors" size={18} />
                          <input
                            type={showConfirmPassword ? "text" : "password"}
                            name="confirmPassword"
                            required
                            placeholder="Confirm password"
                            className={`w-full pl-12 pr-12 py-3 rounded-xl border bg-white focus:ring-2 outline-none transition-all font-medium text-slate-800 ${formErrors.confirmPassword ? 'border-red-500 focus:ring-red-500/20' : 'border-slate-200 focus:ring-primary-500/20 focus:border-primary-500'}`}
                            value={form.confirmPassword}
                            onChange={handleChange}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 rounded-md hover:bg-slate-100 transition"
                          >
                            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {formErrors.confirmPassword && <p className="text-red-500 text-xs mt-1 font-medium ml-1">{formErrors.confirmPassword}</p>}
                      </div>
                    </div>
                  </div>
                )}

                {/* Role Selection (Searchable Dropdown) */}
                {/* Role Selection (Searchable Dropdown) */}
                {(() => {
                  // Keep the calculation scope clean
                  const isSuperAdmin = user?.role === 'superadmin';
                  const totalSuperAdminCount = users.filter(u => u.role === 'superadmin').length;
                  const isLastSuperAdmin = isSuperAdmin && totalSuperAdminCount <= 1;
                  const activeSuperAdminCount = users.filter(u => u.role === 'superadmin' && u.status === 'active').length;
                  const isLastActiveSuperAdmin = isSuperAdmin && user?.status === 'active' && activeSuperAdminCount <= 1;
                  const shouldDisableRole = isLastActiveSuperAdmin || isLastSuperAdmin || isSelf;

                  // Calculate all unique roles (default + dynamic roles from DB)
                  const existingRoles = users.map(u => u.role).filter(Boolean);
                  const dynamicRoles = Array.from(new Set([...ALL_ROLES, ...existingRoles]));
                  const filteredRoles = dynamicRoles.filter(r => r.toLowerCase().includes(roleSearch.toLowerCase()));

                  return (
                    <div ref={dropdownRef} className="relative">
                      <label className="text-sm font-bold text-slate-700 mb-1.5 block">Role & Permissions</label>
                      <div className={`relative group ${shouldDisableRole ? 'opacity-70' : ''}`}>
                        <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10" size={18} />

                        {/* Searchable Input */}
                        <input
                          type="text"
                          name="role"
                          value={roleSearch}
                          disabled={shouldDisableRole}
                          onChange={(e) => {
                            setRoleSearch(e.target.value);
                            handleChange(e);
                            setIsRoleOpen(true);
                          }}
                          onFocus={() => !shouldDisableRole && setIsRoleOpen(true)}
                          placeholder="Select or type role..."
                          className={`w-full pl-12 pr-10 py-3 rounded-xl border bg-white focus:outline-none transition-all font-medium text-slate-800 uppercase
                            ${isRoleOpen ? 'ring-2 ring-primary-500/20 border-primary-500' : 'border-slate-200 hover:border-slate-300'}
                            ${shouldDisableRole ? 'bg-slate-100 cursor-not-allowed' : 'focus:border-primary-500'}
                          `}
                        />
                        <ChevronDown size={16} className={`absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-transform pointer-events-none ${isRoleOpen ? 'rotate-180' : ''}`} />
                      </div>

                      {/* Dropdown Options */}
                      {isRoleOpen && !shouldDisableRole && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-fade-in-up">
                          <div className="max-h-60 overflow-y-auto custom-scrollbar p-1.5">
                            {filteredRoles.length > 0 ? (
                              filteredRoles.map((r) => {
                                const isSelected = form.role === r;
                                return (
                                  <div
                                    key={r}
                                    onClick={() => {
                                      handleChange({ target: { name: 'role', value: r } });
                                      // roleSearch will sync via useEffect
                                      setIsRoleOpen(false);
                                    }}
                                    className={`px-4 py-2.5 rounded-lg text-sm font-bold uppercase cursor-pointer flex items-center justify-between transition-colors ${isSelected
                                      ? 'bg-primary-50 text-primary-700'
                                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                      }`}
                                  >
                                    {r}
                                    {isSelected && <Check size={16} className="text-primary-600" />}
                                  </div>
                                );
                              })
                            ) : (
                              <div className="p-3 text-center text-slate-500 text-sm">No roles found</div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Warning Messages */}
                      {shouldDisableRole && (
                        <div className="mt-2 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-100 flex items-start gap-2">
                          <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                          {isSelf
                            ? "You cannot change your own role to prevent lockout."
                            : "System requires at least one active Super Admin."}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Granular Permissions */}
                <div className="mt-4 pt-4 border-t border-slate-100 animate-fade-in-up">
                  <label className="text-sm font-bold text-slate-700 mb-3 block">Granular Permissions</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.keys(ROLE_PERMISSIONS.superadmin).map((key) => (
                      <label key={key} className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-white hover:shadow-sm transition-all">
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${permissions[key] ? 'bg-primary-600 border-primary-600' : 'bg-white border-slate-300'}`}>
                          {permissions[key] && <ClipboardCheck size={14} className="text-white" />}
                        </div>
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={!!permissions[key]}
                          onChange={() => handlePermissionToggle(key)}
                        />
                        <span className="text-sm font-medium text-slate-700">
                          {key.replace(/can/g, '').replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

              </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-100 p-3 xs:p-4 flex gap-3 rounded-b-xl shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors text-sm sm:text-base"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            className="flex-1 py-3 bg-primary-900 text-white rounded-xl font-bold hover:bg-primary-800 shadow-lg shadow-primary-500/30 flex items-center justify-center gap-2 active:scale-95 transition-all text-sm sm:text-base"
          >
            {isEdit ? <UserCheck size={18} /> : <PlusCircle size={18} />}
            {isEdit ? "Save Changes" : "Create Account"}
          </button>
        </div>

      </div>

      {/* OTP Modal */}
      <OTPModal
        isOpen={showOTPModal}
        onClose={() => setShowOTPModal(false)}
        onVerify={handleVerifyOTP}
        email={form.email}
        onResendOTP={handleResendOTP}
      />
    </div>
  );
};


const StatusChangeModal = ({ user, onClose, onUpdateStatus }) => {
  const { currentUser } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState(user.status);
  const isSelf = currentUser && user && currentUser._id === user._id;

  // Dynamic Role Support
  const isAdminRole = user.role !== 'customer';

  const statusOptions = [
    { value: "active", label: "Active", color: "bg-green-100 text-green-700 border-green-200", icon: UserCheck },
    { value: "inactive", label: "Inactive", color: "bg-slate-100 text-slate-600 border-slate-200", icon: UserX },
    { value: "suspended", label: "Suspended", color: "bg-red-100 text-red-700 border-red-200", icon: AlertTriangle },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedStatus === user.status) {
      onClose();
      return;
    }
    onUpdateStatus(user._id, selectedStatus);
  };

  const ModalContainer = ({ children }) => (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-primary-900/60 backdrop-blur-sm flex items-center justify-center p-3 xs:p-4 animate-fade-in">
      <div className="bg-white w-full max-w-3xl max-h-[85vh] xs:max-h-[90vh] rounded-xl shadow-2xl relative animate-scale-up border border-white/20 flex flex-col my-auto">
        {children}
      </div>
    </div>
  );

  if (!isAdminRole) {
    return (
      <ModalContainer>
        <div className="bg-primary-900 p-3 xs:p-5 text-white rounded-t-xl relative overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
          <h2 className="text-xl font-bold relative z-10">Regular User</h2>
        </div>
        <div className="p-3 xs:p-6 text-center bg-gray-50 rounded-b-xl">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-100">
            <User size={32} className="text-blue-500" />
          </div>

          <p className="text-slate-600 mb-6 font-medium">
            This is a regular customer account. Status changes are only applicable to administrative staff.
          </p>
          <button onClick={onClose} className="w-full py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm">
            Close
          </button>
        </div>
      </ModalContainer>
    )
  }

  if (isSelf) {
    return (
      <ModalContainer>
        <div className="bg-primary-900 p-3 xs:p-5 text-white rounded-t-xl relative overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
          <h2 className="text-xl font-bold relative z-10 flex items-center gap-2">
            <Shield size={20} className="text-amber-400" />
            Action Denied
          </h2>
        </div>
        <div className="p-3 xs:p-6 text-center bg-gray-50 rounded-b-xl">
          <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-100">
            <Shield size={32} className="text-amber-500" />
          </div>

          <p className="text-slate-600 mb-6 font-medium">
            You cannot change your own account status. This is a security measure to prevent accidental lockouts.
          </p>
          <button onClick={onClose} className="w-full py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm">
            Understood
          </button>
        </div>
      </ModalContainer>
    )
  }

  return (
    <ModalContainer>
      {/* Header - Matching OrderDetailsModal */}
      <div className="bg-primary-900 p-3 xs:p-5 text-white rounded-t-xl relative overflow-hidden shrink-0">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
        <div className="flex justify-between items-center gap-3 relative z-10">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <RefreshCw size={22} className="text-emerald-400" />
              Update User Status
            </h2>
            <p className="text-slate-300 text-sm mt-1">
              Modify account access and visibility
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 rounded-lg p-2 transition-colors"
          >
            <XCircle size={24} />
          </button>
        </div>
      </div>

      <div className="p-3 xs:p-5 bg-gray-50 space-y-4 xs:space-y-5 overflow-y-auto custom-scrollbar flex-1">
        <form onSubmit={handleSubmit} className="space-y-4 xs:space-y-5">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xs:gap-5">
            {/* User Info Card */}
            <div className="bg-white rounded-lg p-3 xs:p-5 shadow-sm border border-slate-100 h-full">
              <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                Target Account
              </h4>
              <div className="flex items-start gap-3 xs:gap-4 bg-slate-50 p-3 xs:p-4 rounded-xl border border-slate-200">
                <div className="w-12 h-12 xs:w-14 xs:h-14 bg-white rounded-full flex items-center justify-center text-slate-500 shadow-sm border border-slate-100 font-bold text-lg xs:text-xl shrink-0">
                  {user.fullName?.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 text-base xs:text-lg truncate mb-1">{user.fullName}</h3>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs text-slate-500 font-mono bg-white px-2 py-0.5 rounded border border-slate-200 break-all">
                      {user.email}
                    </span>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full inline-block border border-primary-100">
                    {user.role}
                  </span>
                </div>
              </div>

              <div className="mt-5 text-sm text-slate-500 leading-relaxed bg-slate-50/50 p-3 rounded-lg border border-slate-100 dashed">
                <p>Changing the status will affect the user's ability to log in and perform actions within the system immediately.</p>
              </div>
            </div>

            {/* Status Selection Card */}
            <div className="bg-white rounded-lg p-3 xs:p-5 shadow-sm border border-slate-100 h-full flex flex-col">
              <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
                Select New Status
              </h4>
              <div className="space-y-3 flex-1">
                {statusOptions.map((option) => {
                  const Icon = option.icon;
                  const isSelected = selectedStatus === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`flex items-center gap-3 xs:gap-4 p-3 xs:p-4 border rounded-xl cursor-pointer transition-all ${isSelected
                        ? "border-primary-500 bg-primary-50 ring-1 ring-primary-500"
                        : "border-slate-200 hover:border-slate-300 hover:text-primary-600 bg-white"
                        }`}
                    >
                      <input
                        type="radio"
                        name="status"
                        value={option.value}
                        checked={isSelected}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        className="w-5 h-5 text-primary-600 border-gray-300 focus:ring-primary-500"
                      />
                      <div className={`p-2 rounded-lg ${isSelected ? 'bg-white shadow-sm' : 'bg-slate-100'}`}>
                        <Icon size={20} className={isSelected ? 'text-primary-600' : 'text-slate-500'} />
                      </div>
                      <div>
                        <span className={`block font-bold text-sm ${isSelected ? 'text-slate-900' : 'text-slate-600'}`}>{option.label}</span>
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Warning Messages */}
              {selectedStatus === "suspended" && (
                <div className="mt-4 bg-red-50 border border-red-100 rounded-xl p-3 flex gap-3 items-start animate-fade-in">
                  <AlertTriangle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
                  <p className="text-xs text-red-700 font-medium leading-relaxed">
                    Suspending this user will immediately revoke access.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-slate-700 bg-white border border-slate-200 font-bold hover:bg-slate-50 rounded-xl transition-colors shadow-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-primary-900 text-white font-bold rounded-xl hover:bg-primary-800 shadow-lg shadow-primary-500/30 transition-all active:scale-95"
            >
              Update Status
            </button>
          </div>
        </form>
      </div>
    </ModalContainer>
  );
};

// Helper Component for Permission Selection
const PermissionSelector = ({ user, currentUser, onUpdate, refreshUsers }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { success, error: toastError } = useToast();

  // Merge permissions
  const [permissions, setPermissions] = useState(() => {
    const roleDefaults = ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS["customer"];
    const userPerms = user.permissions || {};
    return { ...roleDefaults, ...userPerms };
  });

  // Sync state when user prop changes
  useEffect(() => {
    const roleDefaults = ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS["customer"];
    const userPerms = user.permissions || {};
    setPermissions({ ...roleDefaults, ...userPerms });
  }, [user]);

  const handleToggle = (key) => {
    setPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApply = async () => {
    try {
      await onUpdate(user._id, permissions);
      success("Permissions updated successfully");
      setIsOpen(false);
      if (refreshUsers) refreshUsers();
    } catch (err) {
      toastError(err.message || "Failed to update permissions");
    }
  };

  // Calculate active permission count for badge
  const activeCount = Object.values(permissions).filter(Boolean).length;
  const isSelf = currentUser?.id === user._id || currentUser?._id === user._id;
  const isDisabled = isSelf;

  return (
    <>
      <button
        type="button"
        onClick={() => !isDisabled && setIsOpen(true)}
        disabled={isDisabled}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${isDisabled
          ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
          : isOpen
            ? 'bg-primary-50 text-primary-700 border-primary-200 ring-2 ring-primary-500/20'
            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          }`}
      >
        <Shield size={12} className={activeCount > 0 ? "text-primary-500" : "text-slate-400"} />
        <span>{activeCount} Perms</span>
        <ChevronDown size={12} className="opacity-50" />
      </button>

      {isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-scale-in" onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="bg-primary-900 px-5 py-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">Manage Permissions</h4>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-white">
                    {user.fullName?.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs text-primary-200 truncate max-w-[150px]">{user.fullName}</span>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/60 hover:text-white transition-colors bg-white/5 p-1.5 rounded-lg hover:bg-white/10"
              >
                <XCircle size={18} />
              </button>
            </div>

            {/* Permissions List */}
            <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2 custom-scrollbar bg-slate-50/50">
              {Object.keys(ROLE_PERMISSIONS.superadmin).map((key) => {
                const isChecked = !!permissions[key];
                return (
                  <label
                    key={key}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isChecked
                      ? 'bg-primary-50 border-primary-200 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <div className="relative flex items-center mt-0.5">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={isChecked}
                        onChange={() => handleToggle(key)}
                      />
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${isChecked
                        ? 'bg-primary-600 border-primary-600'
                        : 'bg-white border-slate-300'
                        }`}>
                        {isChecked && <Check size={12} className="text-white" strokeWidth={3} />}
                      </div>
                    </div>
                    <div className="flex-1">
                      <span className={`block text-xs font-bold uppercase tracking-wide mb-0.5 ${isChecked ? 'text-primary-800' : 'text-slate-700'
                        }`}>
                        {key.replace(/can/g, '').replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <span className="text-[10px] text-slate-500 leading-tight block">
                        Allow user to {key.replace(/can/g, '').replace(/([A-Z])/g, ' $1').trim().toLowerCase()}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-4 bg-white border-t border-slate-100 flex gap-3">
              <button
                onClick={() => setIsOpen(false)}
                className="flex-1 py-2.5 text-slate-700 font-bold text-sm bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                className="flex-1 py-2.5 bg-primary-900 text-white font-bold text-sm rounded-xl hover:bg-primary-800 shadow-lg shadow-primary-900/20 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <UserCheck size={16} />
                Save Changes
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
export default AdminUsers;
