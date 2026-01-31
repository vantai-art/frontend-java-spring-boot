import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Package, ShoppingBag, Users, DollarSign, TrendingUp, TrendingDown, Loader2, AlertCircle, Calendar, BarChart3, RefreshCw } from 'lucide-react';
import { useAppContext } from '../../contexts/AppContext';

function AdminDashboard() {
    const { axiosInstance } = useAppContext();
    const [stats, setStats] = useState({
        totalProducts: 0,
        totalOrders: 0,
        totalCustomers: 0,
        totalRevenue: 0,
        productChange: 0,
        orderChange: 0,
        customerChange: 0,
        revenueChange: 0
    });
    const [chartData, setChartData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [timeRange, setTimeRange] = useState('today');
    const [currentDateTime, setCurrentDateTime] = useState(new Date());

    // Update current time every second
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentDateTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    // Format current date and time
    const formattedDateTime = useMemo(() => {
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        };
        return currentDateTime.toLocaleDateString('vi-VN', options);
    }, [currentDateTime]);

    const getToken = () => localStorage.getItem("admin_token") || localStorage.getItem("staff_token");

    // Generate chart data for orders and revenue
    const generateChartData = useCallback((orders, bills, days) => {
        const data = [];
        const today = new Date();

        // If viewing today, show hourly data
        if (days === 1) {
            const currentHour = today.getHours();

            for (let hour = 0; hour <= currentHour; hour++) {
                const startTime = new Date(today);
                startTime.setHours(hour, 0, 0, 0);

                const endTime = new Date(today);
                endTime.setHours(hour, 59, 59, 999);

                // Count orders for this hour
                const hourOrders = orders.filter(order => {
                    const orderDate = new Date(order.createdAt);
                    return orderDate >= startTime && orderDate <= endTime;
                }).length;

                // Calculate revenue for this hour
                const hourRevenue = bills
                    .filter(bill => {
                        if (bill.paymentStatus !== 'PAID') return false;
                        const billDate = new Date(bill.issuedAt || bill.createdAt);
                        return billDate >= startTime && billDate <= endTime;
                    })
                    .reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);

                data.push({
                    date: `${hour}:00`,
                    fullDate: `${hour}:00 - ${hour}:59`,
                    orders: hourOrders,
                    revenue: hourRevenue
                });
            }
        } else {
            // Daily data for other ranges
            for (let i = days - 1; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];

                // Count orders for this day
                const dayOrders = orders.filter(order => {
                    const orderDate = new Date(order.createdAt);
                    return orderDate.toISOString().split('T')[0] === dateStr;
                }).length;

                // Calculate revenue for this day
                const dayRevenue = bills
                    .filter(bill => {
                        if (bill.paymentStatus !== 'PAID') return false;
                        const billDate = new Date(bill.issuedAt || bill.createdAt);
                        return billDate.toISOString().split('T')[0] === dateStr;
                    })
                    .reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);

                data.push({
                    date: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
                    fullDate: dateStr,
                    orders: dayOrders,
                    revenue: dayRevenue
                });
            }
        }

        setChartData(data);
    }, []);

    // Fetch Dashboard Statistics
    const fetchDashboardStats = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const token = getToken();
            if (!token) {
                throw new Error("Không tìm thấy token xác thực");
            }

            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            };

            // Fetch all data in parallel
            const [productsRes, ordersRes, billsRes, usersRes] = await Promise.all([
                axiosInstance.get('/products', { headers }),
                axiosInstance.get('/orders', { headers }),
                axiosInstance.get('/bills', { headers }),
                axiosInstance.get('/users', { headers }).catch(() => ({ data: { data: [] } }))
            ]);

            // Process Products
            const products = productsRes.data?.data || productsRes.data || [];
            const totalProducts = Array.isArray(products) ? products.length : 0;

            // Process Orders
            const orders = ordersRes.data?.data || ordersRes.data || [];
            const totalOrders = Array.isArray(orders) ? orders.length : 0;

            // Process Bills (Revenue)
            const bills = billsRes.data?.data || billsRes.data || [];
            const totalRevenue = Array.isArray(bills)
                ? bills
                    .filter(bill => bill.paymentStatus === 'PAID')
                    .reduce((sum, bill) => sum + (bill.totalAmount || 0), 0)
                : 0;

            // Process Users - CHỈ ĐẾM KHÁCH HÀNG (role = USER)
            const users = usersRes.data?.data || usersRes.data || [];
            const customers = Array.isArray(users)
                ? users.filter(user => user.role === 'USER' || !user.role)
                : [];
            const totalCustomers = customers.length;

            // Calculate changes based on time range
            const daysAgo = timeRange === 'today' ? 1 : timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : 90;
            const compareDate = new Date();

            if (timeRange === 'today') {
                // Set to start of today
                compareDate.setHours(0, 0, 0, 0);
            } else {
                compareDate.setDate(compareDate.getDate() - daysAgo);
            }

            // Count new orders
            const newOrders = orders.filter(order => {
                const orderDate = new Date(order.createdAt);
                return orderDate >= compareDate;
            }).length;
            const orderChange = totalOrders > 0 ? ((newOrders / totalOrders) * 100).toFixed(0) : 0;

            // Count new customers
            const newCustomers = customers.filter(user => {
                const userDate = new Date(user.createdAt || user.created_at);
                return userDate >= compareDate;
            }).length;
            const customerChange = totalCustomers > 0 ? ((newCustomers / totalCustomers) * 100).toFixed(0) : 0;

            // Calculate revenue change
            const recentRevenue = bills
                .filter(bill => {
                    const billDate = new Date(bill.issuedAt || bill.createdAt);
                    return bill.paymentStatus === 'PAID' && billDate >= compareDate;
                })
                .reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);

            const previousDate = new Date();
            if (timeRange === 'today') {
                // Compare with yesterday
                previousDate.setDate(previousDate.getDate() - 1);
                previousDate.setHours(0, 0, 0, 0);
            } else {
                previousDate.setDate(previousDate.getDate() - (daysAgo * 2));
            }

            const previousEndDate = new Date(compareDate);

            const previousRevenue = bills
                .filter(bill => {
                    const billDate = new Date(bill.issuedAt || bill.createdAt);
                    return bill.paymentStatus === 'PAID' && billDate >= previousDate && billDate < previousEndDate;
                })
                .reduce((sum, bill) => sum + (bill.totalAmount || 0), 0);

            const revenueChange = previousRevenue > 0
                ? (((recentRevenue - previousRevenue) / previousRevenue) * 100).toFixed(0)
                : recentRevenue > 0 ? 100 : 0;

            setStats({
                totalProducts,
                totalOrders,
                totalCustomers,
                totalRevenue,
                productChange: 0,
                orderChange,
                customerChange,
                revenueChange
            });

            // Generate chart data
            generateChartData(orders, bills, daysAgo);

        } catch (err) {
            console.error("❌ Lỗi tải dashboard:", err);
            setError(err.response?.data?.message || err.message || "Không thể tải dữ liệu dashboard");
        } finally {
            setIsLoading(false);
        }
    }, [timeRange, generateChartData, axiosInstance]);

    useEffect(() => {
        fetchDashboardStats();
    }, [fetchDashboardStats]);

    // Format currency
    const formatCurrency = (amount) => {
        if (amount >= 1000000000) {
            return (amount / 1000000000).toFixed(1) + 'B';
        } else if (amount >= 1000000) {
            return (amount / 1000000).toFixed(1) + 'M';
        } else if (amount >= 1000) {
            return (amount / 1000).toFixed(1) + 'K';
        }
        return amount.toLocaleString('vi-VN');
    };

    const dashboardStats = useMemo(() => [
        {
            title: 'Tổng Sản Phẩm',
            value: stats.totalProducts.toLocaleString('vi-VN'),
            icon: <Package className="w-8 h-8" />,
            color: 'bg-blue-500',
            colorLight: 'bg-blue-500/10',
            borderColor: 'border-blue-500/50',
            change: stats.productChange,
            description: 'Sản phẩm trong kho'
        },
        {
            title: 'Đơn Hàng',
            value: stats.totalOrders.toLocaleString('vi-VN'),
            icon: <ShoppingBag className="w-8 h-8" />,
            color: 'bg-green-500',
            colorLight: 'bg-green-500/10',
            borderColor: 'border-green-500/50',
            change: stats.orderChange,
            description: `+${stats.orderChange}% so với kỳ trước`
        },
        {
            title: 'Khách Hàng',
            value: stats.totalCustomers.toLocaleString('vi-VN'),
            icon: <Users className="w-8 h-8" />,
            color: 'bg-purple-500',
            colorLight: 'bg-purple-500/10',
            borderColor: 'border-purple-500/50',
            change: stats.customerChange,
            description: `+${stats.customerChange}% khách hàng mới`
        },
        {
            title: 'Doanh Thu',
            value: formatCurrency(stats.totalRevenue) + 'đ',
            icon: <DollarSign className="w-8 h-8" />,
            color: 'bg-amber-500',
            colorLight: 'bg-amber-500/10',
            borderColor: 'border-amber-500/50',
            change: stats.revenueChange,
            description: `${stats.revenueChange >= 0 ? '+' : ''}${stats.revenueChange}% thay đổi`
        }
    ], [stats]);

    if (isLoading) {
        return (
            <div className="p-6 flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <Loader2 className="w-16 h-16 text-amber-500 animate-spin mx-auto mb-4" />
                    <p className="text-gray-400 text-lg">Đang tải dữ liệu dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-6">
                <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-6 flex items-start gap-4 backdrop-blur-sm">
                    <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
                    <div className="flex-1">
                        <h3 className="text-red-400 font-semibold mb-2 text-lg">Không thể tải dữ liệu</h3>
                        <p className="text-gray-300 mb-4">{error}</p>
                        <button
                            onClick={fetchDashboardStats}
                            className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-all duration-200 font-medium flex items-center gap-2"
                        >
                            <RefreshCw className="w-4 h-4" />
                            Thử lại
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Calculate max values for chart scaling
    const maxOrders = Math.max(...chartData.map(d => d.orders), 1);
    const maxRevenue = Math.max(...chartData.map(d => d.revenue), 1);

    return (
        <div className="p-6 min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
            {/* Header Section with Date/Time */}
            <div className="mb-8">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2 bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
                            Bảng Điều Khiển
                        </h1>
                        <p className="text-gray-400 text-lg">Chào mừng trở lại! Đây là tổng quan hệ thống của bạn.</p>

                        {/* Current Date and Time */}
                        <div className="mt-4 flex items-center gap-2 text-gray-300">
                            <Calendar className="w-5 h-5 text-amber-500" />
                            <span className="font-medium">{formattedDateTime}</span>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <select
                            value={timeRange}
                            onChange={(e) => setTimeRange(e.target.value)}
                            className="bg-gray-800 text-white px-4 py-2.5 rounded-lg border border-gray-600 focus:border-amber-500 outline-none transition-all duration-200 hover:bg-gray-700 cursor-pointer"
                        >
                            <option value="today">📅 Hôm nay</option>
                            <option value="7days">📅 7 ngày</option>
                            <option value="30days">📅 30 ngày</option>
                            <option value="90days">📅 90 ngày</option>
                        </select>
                        <button
                            onClick={fetchDashboardStats}
                            disabled={isLoading}
                            className="bg-amber-600 hover:bg-amber-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg transition-all duration-200 flex items-center gap-2 font-medium shadow-lg hover:shadow-amber-500/20"
                        >
                            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                            Làm mới
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {dashboardStats.map((stat, index) => (
                    <div
                        key={index}
                        className={`bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border ${stat.borderColor} hover:border-opacity-100 transition-all duration-300 hover:scale-105 hover:shadow-xl group`}
                        style={{ animationDelay: `${index * 100}ms` }}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className={`${stat.colorLight} ${stat.color} bg-opacity-20 p-3 rounded-xl text-white transition-transform duration-300 group-hover:scale-110`}>
                                {stat.icon}
                            </div>
                            <div className={`flex items-center gap-1 ${parseFloat(stat.change) >= 0 ? 'text-green-400' : 'text-red-400'
                                } font-semibold text-sm`}>
                                {parseFloat(stat.change) >= 0 ? (
                                    <TrendingUp className="w-4 h-4" />
                                ) : (
                                    <TrendingDown className="w-4 h-4" />
                                )}
                                {Math.abs(stat.change)}%
                            </div>
                        </div>
                        <div className="text-gray-400 text-sm mb-2 font-medium">{stat.title}</div>
                        <div className="text-white text-3xl font-bold mb-2">{stat.value}</div>
                        <div className="text-gray-500 text-xs">{stat.description}</div>
                    </div>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Orders Chart */}
                <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 hover:border-green-500/50 transition-all duration-300">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <div className="bg-green-500/20 p-2 rounded-lg">
                                <ShoppingBag className="w-5 h-5 text-green-500" />
                            </div>
                            Đơn hàng theo {timeRange === 'today' ? 'giờ' : 'ngày'}
                        </h2>
                        <BarChart3 className="w-5 h-5 text-gray-400" />
                    </div>
                    <div className="h-64 flex items-end justify-between gap-2">
                        {chartData.map((data, index) => (
                            <div key={index} className="flex-1 flex flex-col items-center gap-2">
                                <div className="relative group flex-1 w-full flex items-end">
                                    <div
                                        className="w-full bg-gradient-to-t from-green-600 to-green-400 rounded-t-lg transition-all duration-500 hover:from-green-500 hover:to-green-300 cursor-pointer shadow-lg hover:shadow-green-500/50"
                                        style={{
                                            height: `${(data.orders / maxOrders) * 100}%`,
                                            minHeight: data.orders > 0 ? '8px' : '0px'
                                        }}
                                    >
                                        {/* Tooltip */}
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-10">
                                            <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-xl border border-gray-700">
                                                <div className="font-semibold">{data.orders} đơn hàng</div>
                                                <div className="text-gray-400">{data.fullDate}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <span className="text-gray-400 text-xs font-medium">{data.date}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Revenue Chart */}
                <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 hover:border-amber-500/50 transition-all duration-300">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <div className="bg-amber-500/20 p-2 rounded-lg">
                                <DollarSign className="w-5 h-5 text-amber-500" />
                            </div>
                            Doanh thu theo {timeRange === 'today' ? 'giờ' : 'ngày'}
                        </h2>
                        <Calendar className="w-5 h-5 text-gray-400" />
                    </div>
                    <div className="h-64 relative">
                        {/* Y-axis labels */}
                        <div className="absolute left-0 top-0 bottom-8 flex flex-col justify-between text-gray-400 text-xs font-medium">
                            <span>{formatCurrency(maxRevenue)}đ</span>
                            <span>{formatCurrency(maxRevenue * 0.5)}đ</span>
                            <span>0đ</span>
                        </div>

                        {/* Chart area */}
                        <div className="ml-16 h-full flex items-end justify-between gap-1">
                            {chartData.map((data, index) => {
                                const height = (data.revenue / maxRevenue) * 100;
                                const prevHeight = index > 0 ? (chartData[index - 1].revenue / maxRevenue) * 100 : height;

                                return (
                                    <div key={index} className="flex-1 relative h-full flex flex-col">
                                        {/* Line point */}
                                        <div className="flex-1 relative">
                                            <div
                                                className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-amber-500 rounded-full group cursor-pointer shadow-lg hover:shadow-amber-500/50 hover:scale-150 transition-all duration-200 border-2 border-gray-800"
                                                style={{ bottom: `${height}%` }}
                                            >
                                                {/* Tooltip */}
                                                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 hidden group-hover:block z-10">
                                                    <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-xl border border-gray-700">
                                                        <div className="font-semibold text-amber-400">{formatCurrency(data.revenue)}đ</div>
                                                        <div className="text-gray-400">{data.fullDate}</div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Line segment */}
                                            {index > 0 && (
                                                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                                                    <defs>
                                                        <linearGradient id={`gradient-${index}`} x1="0%" y1="0%" x2="100%" y2="0%">
                                                            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.5" />
                                                            <stop offset="100%" stopColor="#F59E0B" stopOpacity="1" />
                                                        </linearGradient>
                                                    </defs>
                                                    <line
                                                        x1="0"
                                                        y1={`${100 - prevHeight}%`}
                                                        x2="100%"
                                                        y2={`${100 - height}%`}
                                                        stroke={`url(#gradient-${index})`}
                                                        strokeWidth="3"
                                                        strokeLinecap="round"
                                                    />
                                                </svg>
                                            )}
                                        </div>

                                        {/* Date label */}
                                        <span className="text-gray-400 text-xs text-center mt-2 font-medium">
                                            {data.date}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Additional Info */}
            <div className="bg-gradient-to-r from-amber-900/20 to-amber-800/20 rounded-xl p-6 border border-amber-500/30 backdrop-blur-sm">
                <div className="flex items-start gap-4">
                    <div className="bg-amber-500/20 p-3 rounded-xl">
                        <TrendingUp className="w-6 h-6 text-amber-500" />
                    </div>
                    <div className="flex-1">
                        <p className="text-white font-semibold mb-2 text-lg">📊 Thống kê chi tiết</p>
                        <div className="text-gray-300 text-sm space-y-1">
                            <p>👥 <span className="font-medium">Khách hàng:</span> Chỉ tính người dùng có role USER đã đăng ký</p>
                            <p>💰 <span className="font-medium">Doanh thu:</span> Chỉ tính hóa đơn đã thanh toán (PAID)</p>
                            <p>📈 <span className="font-medium">% thay đổi:</span> So với khoảng thời gian tương ứng trước đó</p>
                            <p>🔄 <span className="font-medium">Biểu đồ:</span> Cập nhật theo khoảng thời gian đã chọn ({timeRange === 'today' ? 'Hôm nay' : timeRange === '7days' ? '7 ngày' : timeRange === '30days' ? '30 ngày' : '90 ngày'})</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;