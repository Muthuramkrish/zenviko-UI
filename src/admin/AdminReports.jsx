import React, { useEffect, useState, useMemo } from "react";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Area,
  Legend
} from "recharts";
import {
  BarChart3,
  TrendingUp,
  IndianRupee,
  ShoppingBag,
  RefreshCw,
  AlertTriangle,
  Package,
  Calendar,
  ArrowRight,
  Filter,
  ChevronDown,
  Download,
  Zap,
  Tag
} from "lucide-react";
import { getAllOrders } from "../api/admin.js";
import { createLog } from "../api/logs.js";
import { useToast } from "../context/ToastContext";

const AdminReports = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { error: toastError, success } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  // Raw Data
  const [allOrders, setAllOrders] = useState([]);

  // Filter States
  const [timeRange, setTimeRange] = useState('thisMonth'); // '7d', '30d', 'thisMonth', 'lastMonth', 'thisYear', 'custom'
  const [groupBy, setGroupBy] = useState('day'); // 'day', 'month'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      setError(null);
      const orders = await getAllOrders();
      setAllOrders(Array.isArray(orders) ? orders : []);
    } catch (err) {
      console.error('❌ Error fetching reports:', err);
      setError(err.message || 'Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, []);

  // --- Filtering Logic ---
  const filteredOrders = useMemo(() => {
    if (!allOrders.length) return [];

    const now = new Date();
    let start = new Date(); // Default start
    let end = new Date();   // Default end (now)

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    switch (timeRange) {
      case '7d':
        start.setDate(now.getDate() - 7);
        break;
      case '30d':
        start.setDate(now.getDate() - 30);
        break;
      case 'thisMonth':
        start.setDate(1); // 1st of current month
        break;
      case 'lastMonth':
        start.setMonth(now.getMonth() - 1);
        start.setDate(1);
        end = new Date(now.getFullYear(), now.getMonth(), 0); // Last day of prev month
        end.setHours(23, 59, 59, 999);
        break;
      case 'thisYear':
        start.setMonth(0, 1); // Jan 1st
        break;
      case 'custom':
        if (customStart) start = new Date(customStart);
        if (customEnd) {
          end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
        }
        break;
      default:
        break;
    }

    return allOrders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= start && orderDate <= end;
    });
  }, [allOrders, timeRange, customStart, customEnd]);

  // --- Stats Calculation ---
  const stats = useMemo(() => {
    const delivered = filteredOrders.filter(o => o.status === 'delivered');
    const totalRevenue = delivered.reduce((sum, order) => sum + (order.orderSummary?.total || 0), 0);
    const avgOrder = delivered.length > 0 ? totalRevenue / delivered.length : 0;

    return {
      revenue: totalRevenue,
      totalRevenue: totalRevenue,
      avgOrder: avgOrder,
      totalOrders: filteredOrders.length,
      completedOrders: delivered.length,
      pendingOrders: filteredOrders.filter(o => o.status === 'pending').length,
      returnedOrders: filteredOrders.filter(o => o.status === 'returned').length,
      returnRequestedOrders: filteredOrders.filter(o => o.status === 'return_requested').length,
      cancelledOrders: filteredOrders.filter(o => o.status === 'cancelled').length
    };
  }, [filteredOrders]);

  // --- Chart & Table Data Generation ---
  const { salesData, detailedTableData } = useMemo(() => {
    const delivered = filteredOrders.filter(o => o.status === 'delivered');
    const dataMap = {};

    delivered.forEach(order => {
      const date = new Date(order.createdAt);
      let sortKey, displayKey;

      if (groupBy === 'day') {
        sortKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
        displayKey = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      } else {
        sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
        displayKey = date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
      }

      if (!dataMap[sortKey]) {
        dataMap[sortKey] = {
          sortKey,
          name: displayKey,
          revenue: 0,
          orders: 0,
          avgValue: 0,
          itemsSold: 0
        };
      }

      dataMap[sortKey].revenue += (order.orderSummary?.total || 0);
      dataMap[sortKey].orders += 1;

      // Items Count
      const itemsCount = order.items?.reduce((acc, item) => acc + (item.quantity || 0), 0) || 0;
      dataMap[sortKey].itemsSold += itemsCount;
    });

    const sortedData = Object.values(dataMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    // Calculate Averages
    const finalData = sortedData.map(d => ({
      ...d,
      avgValue: d.orders > 0 ? Math.round(d.revenue / d.orders) : 0
    }));

    return { salesData: finalData, detailedTableData: finalData }; // Reuse same data structure for both for now
  }, [filteredOrders, groupBy]);

  // --- Top Products ---
  const topProducts = useMemo(() => {
    const delivered = filteredOrders.filter(o => o.status === 'delivered');
    const productMap = {};

    delivered.forEach(order => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach(item => {
          const id = item.productId || item.productTitle || item.name; // Fallback to name if ID missing
          if (!productMap[id]) {
            productMap[id] = {
              id,
              name: item.productTitle || item.name || 'Unknown Product',
              image: item.image,
              quantity: 0,
              revenue: 0,
              price: item.price
            };
          }
          productMap[id].quantity += item.quantity || 0;
          productMap[id].revenue += (item.price * (item.quantity || 0));
        });
      }
    });

    return Object.values(productMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);
  }, [filteredOrders]);

  // --- Top Categories ---
  const categoryData = useMemo(() => {
    const delivered = filteredOrders.filter(o => o.status === 'delivered');
    const categoryMap = {};

    delivered.forEach(order => {
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach(item => {
          const category = item.category || 'Other';
          if (!categoryMap[category]) categoryMap[category] = 0;
          categoryMap[category] += item.quantity || 0;
        });
      }
    });

    return Object.entries(categoryMap)
      .map(([category, sales]) => ({ category, sales }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
  }, [filteredOrders]);

  const formatCurrency = (amount) => {
    return `₹${Number(amount).toLocaleString("en-IN")}`;
    return `₹${Number(amount).toLocaleString("en-IN")}`;
  };

  // Export to CSV
  const exportToCSV = async () => {
    try {
      setIsExporting(true);

      if (detailedTableData.length === 0) {
        toastError("No data to export");
        setIsExporting(false);
        return;
      }

      const headers = [
        groupBy === 'day' ? 'Date' : 'Month',
        'Orders',
        'Items Sold',
        'Revenue',
        'Average Order Value'
      ];

      const rows = detailedTableData.map(row => [
        row.name,
        row.orders,
        row.itemsSold,
        row.revenue,
        row.avgValue
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reports_export_${timeRange}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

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
        category: 'reports',
        targetType: 'export',
        targetName: 'Reports Export',
        ipAddress: ipAddress,
        details: {
          file: a.download,
          count: detailedTableData.length,
          filters: {
            timeRange,
            groupBy
          }
        }
      });

      success("Reports exported successfully");
    } catch (err) {
      console.error('Export failed:', err);
      toastError(`Failed to export reports: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-primary-600">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 border-t-4 border-primary-600 border-solid rounded-full animate-spin"></div>
            <div className="absolute inset-2 border-t-4 border-primary-300 border-solid rounded-full animate-spin-reverse"></div>
          </div>
          <p className="text-slate-600 text-lg font-bold animate-pulse">Analyzing sales data...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-screen w-full text-primary-600 flex items-center justify-center p-4">
        <div className="bg-white border border-red-100 rounded-2xl shadow-xl p-6 sm:p-8 w-full max-w-md text-center transform hover:scale-[1.02] transition-transform">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">
            Failed to Load Reports
          </h3>
          <p className="text-slate-500 mb-6 text-sm">{error}</p>
          <button
            onClick={fetchReportsData}
            className="w-full px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all font-bold shadow-lg shadow-red-500/30 active:scale-95 flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Analytics
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full text-primary-600 p-4 sm:p-6 lg:p-8 animate-fade-in relative pb-20">

      {/* Header Section */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">

          {/* Title */}
          <div className="flex items-center justify-between w-full xl:w-auto gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 hidden sm:block">
                <BarChart3 className="w-8 h-8 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Analytics & Reports
                </h1>
                <p className="text-slate-500 text-sm font-medium">
                  Detailed insights into store performance
                </p>
              </div>
            </div>

            {/* Mobile Refresh Button (Matches AdminProducts) */}
            <div className="flex items-center gap-3 sm:hidden">
              <button
                onClick={fetchReportsData}
                className="flex items-center justify-center px-3 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all"
              >
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>

              {/* MOBILE Export */}
              <button
                onClick={exportToCSV}
                disabled={isExporting || detailedTableData.length === 0}
                className="flex items-center justify-center px-3 py-2 bg-white text-slate-600 border border-slate-200 rounded-lg text-sm shadow active:scale-95 transition-all disabled:opacity-50"
              >
                <Download size={18} className={isExporting ? "animate-bounce" : ""} />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 bg-white p-2 rounded-xl border border-slate-200 shadow-sm w-full xl:w-auto overflow-x-auto">

            {/* Time Range Selector */}
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-primary-500 outline-none cursor-pointer hover:bg-slate-100 transition-colors"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="thisMonth">This Month</option>
              <option value="lastMonth">Last Month</option>
              <option value="thisYear">This Year</option>
              <option value="custom">Custom Range</option>
            </select>

            {/* Custom Date Inputs */}
            {timeRange === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm outline-none focus:border-primary-500"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs sm:text-sm outline-none focus:border-primary-500"
                />
              </div>
            )}

            <div className="w-px h-auto bg-slate-200 hidden sm:block mx-1"></div>

            {/* Group By Selector using Buttons */}
            <div className="flex bg-slate-100 p-1 rounded-lg shrink-0">
              <button
                onClick={() => setGroupBy('day')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${groupBy === 'day' ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Day Wise
              </button>
              <button
                onClick={() => setGroupBy('month')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${groupBy === 'month' ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Month Wise
              </button>
            </div>

            <button
              onClick={fetchReportsData}
              className="hidden sm:block p-2 text-slate-400 hover:text-primary-600 transition-colors rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 shrink-0"
              title="Refresh Data"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={exportToCSV}
              disabled={isExporting || detailedTableData.length === 0}
              className="hidden sm:block p-2 text-slate-400 hover:text-primary-600 transition-colors rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 shrink-0 disabled:opacity-50"
              title="Export Report"
            >
              <Download size={18} className={isExporting ? "animate-bounce" : ""} />
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">

        {/* Total Revenue Card */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 p-6 relative overflow-hidden animate-fade-in-up" style={{ animationDelay: '0ms' }}>
          <div className="absolute right-0 top-0 p-4 opacity-10">
            <IndianRupee size={80} className="text-emerald-500 transform rotate-12" />
          </div>
          <div className="relative z-10 box-border">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
                <IndianRupee size={20} />
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Total Revenue</p>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
              {formatCurrency(stats.totalRevenue)}
            </h3>

            <div className="mt-2 flex items-center text-xs font-bold text-emerald-600">
              <TrendingUp size={14} className="mr-1" />
              <span>Revenue for period</span>
            </div>
          </div>
        </div>

        {/* Completed Orders Card */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 p-6 relative overflow-hidden animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          <div className="absolute right-0 top-0 p-4 opacity-10">
            <ShoppingBag size={80} className="text-primary-500 transform rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-primary-100 text-primary-700 rounded-xl">
                <ShoppingBag size={20} />
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Completed Orders</p>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
              {stats.completedOrders.toLocaleString()} <span className="text-sm text-slate-400 font-medium">orders</span>
            </h3>

            <div className="mt-3 flex gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-50 text-amber-600 rounded border border-amber-100">{stats.pendingOrders} Pending</span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-red-50 text-red-600 rounded border border-red-100">{stats.cancelledOrders} Cancelled</span>
            </div>
          </div>
        </div>

        {/* Avg Order Value Card */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 p-6 relative overflow-hidden animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <div className="absolute right-0 top-0 p-4 opacity-10">
            <Tag size={80} className="text-purple-500 transform rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-purple-100 text-purple-700 rounded-xl">
                <TrendingUp size={20} />
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Avg. Order Value</p>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
              {formatCurrency(stats.avgOrder.toFixed(0))}
            </h3>
            <p className="text-xs text-slate-400 mt-2 font-medium">Per completed transaction</p>
          </div>
        </div>

        {/* Returns Card */}
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 p-6 relative overflow-hidden animate-fade-in-up" style={{ animationDelay: '300ms' }}>
          <div className="absolute right-0 top-0 p-4 opacity-10">
            <RefreshCw size={80} className="text-orange-500 transform rotate-12" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-orange-100 text-orange-700 rounded-xl">
                <RefreshCw size={20} />
              </div>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">Returns</p>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
              {stats.returnedOrders.toLocaleString()}
            </h3>
            {stats.returnRequestedOrders > 0 && (
              <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded border border-orange-100 animate-pulse">
                <AlertTriangle size={10} />
                {stats.returnRequestedOrders} Action Required
              </div>
            )}
            {stats.returnRequestedOrders === 0 && (
              <p className="text-xs text-slate-400 mt-2 font-medium">All returns processed</p>
            )}
          </div>
        </div>

      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-8">

        {/* Revenue & Orders Composite Chart */}
        <div className="lg:col-span-2 bg-white shadow-lg shadow-slate-200/40 rounded-2xl p-4 sm:p-6 border border-slate-100 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
                <TrendingUp className="text-primary-500" size={20} /> Sales Performance
              </h3>
              <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-1">Revenue vs. Order Volume ({groupBy})</p>
            </div>
          </div>

          <div className="w-full h-[250px] sm:h-[320px]">
            {salesData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={200}>
                <ComposedChart data={salesData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    dy={10}
                    interval={'preserveStartEnd'}
                  />
                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    stroke="#8b5cf6"
                    fontSize={10}
                    tickFormatter={(val) => `₹${val / 1000}k`}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#f59e0b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    width={30}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: 'none',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      fontSize: '12px'
                    }}
                    formatter={(value, name) => {
                      if (name === 'Revenue') return [formatCurrency(value), name];
                      return [value, name];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                  <Area yAxisId="left" type="monotone" dataKey="revenue" name="Revenue" stroke="#8b5cf6" fill="url(#colorRevenue)" strokeWidth={3} />
                  <Bar yAxisId="right" dataKey="orders" name="Orders" barSize={15} fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <BarChart3 size={48} className="mb-2 opacity-20" />
                <p className="text-sm font-medium">No sales data for selected period.</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Product Categories */}
        <div className="lg:col-span-1 bg-white shadow-lg shadow-slate-200/40 rounded-2xl p-4 sm:p-6 border border-slate-100 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
          <h3 className="text-base sm:text-lg font-bold text-slate-800 mb-4 sm:mb-6 flex items-center gap-2">
            <Package className="text-primary-500" size={20} /> Category Share
          </h3>
          <div className="w-full h-[250px] sm:h-[320px]">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={200}>
                <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="category"
                    type="category"
                    width={80}
                    tick={{ fontSize: 10, fill: '#475569', fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', fontSize: '12px' }}
                  />
                  <Bar dataKey="sales" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} name="Units Sold">
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Package size={40} className="opacity-20 mb-2" />
                <p className="text-sm">No category data.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Top Selling Products List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col hover:shadow-premium transition-all animate-fade-in-up" style={{ animationDelay: '600ms' }}>
          <div className="p-4 sm:p-5 border-b border-gray-100 bg-gray-50/50">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Top Selling Products
            </h3>
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block flex-1 overflow-x-auto p-0 custom-scrollbar">
            <table className="min-w-full divide-y divide-gray-100">
              <thead>
                <tr className="bg-white sticky top-0 z-10 w-full">
                  <th className="px-3 sm:px-4 py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Product Name</th>
                  <th className="px-3 sm:px-4 py-3 text-center text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Sold</th>
                  <th className="px-3 sm:px-4 py-3 text-right text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Revenue</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-50">
                {topProducts.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="px-6 py-12 text-center text-slate-500">
                      <Package size={32} className="mx-auto mb-2 opacity-20" />
                      <p className="text-sm font-medium">No sales data recorded.</p>
                    </td>
                  </tr>
                ) : (
                  topProducts.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <span className={`flex-shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-bold ${idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                            idx === 1 ? 'bg-slate-100 text-slate-700' :
                              idx === 2 ? 'bg-orange-100 text-orange-700' :
                                'bg-slate-50 text-slate-500'
                            }`}>
                            {idx + 1}
                          </span>
                          <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative">
                            {p.image ? (
                              <img
                                src={p.image}
                                alt=""
                                className="w-full h-full object-cover relative z-10"
                                onError={(e) => e.currentTarget.style.display = 'none'}
                              />
                            ) : null}
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-50 z-0">
                              <Package size={14} className="text-slate-300" />
                            </div>
                          </div>
                          <span className="text-xs font-bold text-slate-700 hover:text-primary-600 line-clamp-1 max-w-[100px] sm:max-w-[120px]" title={p.name}>
                            {p.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 sm:px-4 py-3 whitespace-nowrap text-center">
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          {p.quantity}
                        </span>
                      </td>
                      <td className="px-3 sm:px-4 py-3 whitespace-nowrap text-right text-xs font-bold text-slate-900">
                        {formatCurrency(p.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="sm:hidden p-4 space-y-4">
            {topProducts.length === 0 ? (
              <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Package size={32} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">No sales data.</p>
              </div>
            ) : (
              topProducts.map((p, idx) => (
                <div key={idx} className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden">
                  {/* Card Header */}
                  <div className="bg-primary-900 p-4 text-white relative overflow-hidden flex justify-between items-start">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none"></div>

                    <div className="flex gap-4 relative z-10 w-full">
                      {/* Rank Badge */}
                      <div className={`absolute -top-2 -left-2 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-primary-900 z-20 ${idx === 0 ? 'bg-yellow-400 text-yellow-900' :
                        idx === 1 ? 'bg-slate-300 text-slate-800' :
                          idx === 2 ? 'bg-orange-300 text-orange-900' :
                            'bg-slate-700 text-slate-300'
                        }`}>
                        #{idx + 1}
                      </div>

                      <div className="w-16 h-16 rounded-xl bg-white p-0.5 shrink-0 overflow-hidden ml-3 mt-1 relative">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-full h-full object-cover rounded-lg relative z-10"
                            onError={(e) => e.currentTarget.style.display = 'none'}
                          />
                        ) : null}
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 rounded-lg z-0">
                          <Package size={24} className="text-slate-300" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0 mt-1">
                        <h3 className="font-bold text-base leading-tight mb-1 text-white line-clamp-2">
                          {p.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Units Sold</span>
                      <span className="text-lg font-bold text-slate-800 flex items-center gap-1">
                        <ShoppingBag size={16} className="text-blue-500" />
                        {p.quantity}
                      </span>
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Total Revenue</span>
                      <span className="text-lg font-bold text-emerald-600">
                        {formatCurrency(p.revenue)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Detailed Data Table */}
        <div className="bg-white shadow-lg shadow-slate-200/40 rounded-2xl border border-slate-100 overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm sm:text-base">
              <Calendar className="text-blue-500" size={18} /> Detailed Performance
            </h3>
            <div className="text-[10px] sm:text-xs font-semibold text-slate-500">
              {detailedTableData.length} records
            </div>
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block w-full">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="p-3 sm:p-4 border-b border-slate-200">{groupBy === 'day' ? 'Date' : 'Month'}</th>
                  <th className="p-3 sm:p-4 border-b border-slate-200 text-right">Orders</th>
                  <th className="p-3 sm:p-4 border-b border-slate-200 text-right hidden sm:table-cell">Items Sold</th>
                  <th className="p-3 sm:p-4 border-b border-slate-200 text-right">Revenue</th>
                  <th className="p-3 sm:p-4 border-b border-slate-200 text-right hidden sm:table-cell">Avg Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {detailedTableData.length > 0 ? (
                  detailedTableData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
                      <td className="p-3 sm:p-4 font-bold text-slate-700 text-xs sm:text-sm">
                        {row.name}
                      </td>
                      <td className="p-3 sm:p-4 text-right text-slate-600 text-xs sm:text-sm">
                        {row.orders}
                      </td>
                      <td className="p-3 sm:p-4 text-right text-slate-600 hidden sm:table-cell text-xs sm:text-sm">
                        {row.itemsSold}
                      </td>
                      <td className="p-3 sm:p-4 text-right font-bold text-emerald-600 text-xs sm:text-sm">
                        {formatCurrency(row.revenue)}
                      </td>
                      <td className="p-3 sm:p-4 text-right text-slate-500 hidden sm:table-cell text-xs sm:text-sm">
                        {formatCurrency(row.avgValue)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-slate-400">
                      No data available for display.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="sm:hidden p-4 space-y-4">
            {detailedTableData.length === 0 ? (
              <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Calendar size={32} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">No performance data.</p>
              </div>
            ) : (
              detailedTableData.map((row, idx) => (
                <div key={idx} className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden">
                  {/* Card Header (Date) */}
                  <div className="bg-primary-900 h-16 p-4 text-white relative overflow-hidden flex items-center justify-between">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-10 -mt-10 pointer-events-none"></div>
                    <div className="relative z-10 flex items-center gap-3">
                      <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                        <Calendar size={18} className="text-primary-300" />
                      </div>
                      <span className="font-bold text-lg tracking-tight">
                        {row.name}
                      </span>
                    </div>
                    <div className="relative z-10 bg-primary-800 px-3 py-1 rounded-full text-xs font-bold border border-primary-700">
                      {row.orders} orders
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Revenue</p>
                      <p className="text-lg font-bold text-emerald-600">{formatCurrency(row.revenue)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Avg Value</p>
                      <p className="text-base font-bold text-slate-700">{formatCurrency(row.avgValue)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Items Sold</p>
                      <p className="text-base font-bold text-slate-700 flex items-center gap-1">
                        <Package size={14} className="text-blue-400" /> {row.itemsSold}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Conversion</p>
                      <p className="text-base font-bold text-slate-700">--</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div >
  );
};

export default AdminReports;