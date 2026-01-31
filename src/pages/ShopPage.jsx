// src/pages/ShopPage.jsx - Enhanced Version
import React, { useState, useMemo } from 'react';
import {
    ShoppingCart,
    Search,
    Package,
    Home,
    Star,
    TrendingUp,
    Sparkles,
    Filter,
} from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import Footer from '../components/Footer';
import CartSidebar from '../components/CartSidebar';

function ShopPage() {
    const {
        products,
        tables,
        cart,
        addToCart,
        loading,
        error,
    } = useAppContext();

    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('default');
    const [showCartSidebar, setShowCartSidebar] = useState(false);

    // ===== THÊM VÀO GIỎ =====
    const handleAddToCart = (product) => {
        addToCart(product);

        const notification = document.createElement('div');
        notification.className =
            'fixed top-20 right-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl shadow-2xl z-50 animate-slide-in backdrop-blur-sm border border-green-400/30';
        notification.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                    ✓
                </div>
                <div>
                    <p class="font-bold text-sm">Đã thêm vào giỏ!</p>
                    <p class="text-xs text-green-100">${product.name}</p>
                </div>
            </div>
        `;
        document.body.appendChild(notification);
        setTimeout(() => {
            notification.style.animation = 'slide-out 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        }, 2500);

        setShowCartSidebar(true);
    };

    // ===== LỌC + SẮP XẾP =====
    const filteredProducts = useMemo(() => {
        let result = products.filter((product) => {
            const matchSearch = product.name
                ?.toLowerCase()
                .includes(searchTerm.toLowerCase());
            return matchSearch;
        });

        if (sortBy === 'price-asc')
            result.sort((a, b) => (a.price || 0) - (b.price || 0));
        else if (sortBy === 'price-desc')
            result.sort((a, b) => (b.price || 0) - (a.price || 0));

        return result;
    }, [products, searchTerm, sortBy]);

    // ===== LỌC BÀN TRỐNG =====
    const freeTables = useMemo(() => {
        return tables.filter((t) => {
            const status = t.status?.toUpperCase();
            return status === 'FREE' || status === 'AVAILABLE' || status === 'EMPTY';
        });
    }, [tables]);

    // ===== THỐNG KÊ =====
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

    // ===== RENDER =====
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
            {/* Header với hiệu ứng gradient động */}
            <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-red-600 py-10 mt-16 shadow-2xl relative overflow-hidden">
                {/* Animated background */}
                <div className="absolute inset-0 opacity-20">
                    <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-yellow-300 rounded-full blur-3xl animate-pulse delay-700"></div>
                </div>

                <div className="container mx-auto px-6 relative z-10">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        {/* Left: Title Section */}
                        <div className="flex items-center gap-4">
                            <div className="bg-white/20 backdrop-blur-sm p-4 rounded-2xl border border-white/30 shadow-xl">
                                <ShoppingCart className="w-10 h-10 text-white" strokeWidth={2.5} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <h1 className="text-4xl font-black text-white tracking-tight">
                                        CỬA HÀNG
                                    </h1>
                                    <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse" />
                                </div>
                                <p className="text-white/90 text-sm font-medium flex items-center gap-2">
                                    <Star className="w-4 h-4 fill-yellow-300 text-yellow-300" />
                                    Khám phá {products.length}+ món ăn & thức uống đặc sắc
                                </p>
                            </div>
                        </div>

                        {/* Right: Action Buttons */}
                        <div className="flex items-center gap-3">
                            {/* Cart Button */}
                            <button
                                onClick={() => setShowCartSidebar(true)}
                                className="relative bg-white hover:bg-gray-50 text-gray-900 px-6 py-3 rounded-xl flex items-center gap-3 font-bold transition-all hover:scale-105 shadow-xl group"
                            >
                                <div className="relative">
                                    <ShoppingCart className="w-5 h-5 group-hover:scale-110 transition-transform" />
                                    {totalItems > 0 && (
                                        <span className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-black rounded-full w-5 h-5 flex items-center justify-center animate-bounce shadow-lg">
                                            {totalItems}
                                        </span>
                                    )}
                                </div>
                                <span className="hidden sm:inline">Giỏ Hàng</span>
                            </button>

                            {/* Home Button */}
                            <button
                                onClick={() => navigate('/')}
                                className="bg-gray-900/50 backdrop-blur-sm hover:bg-gray-900/70 text-white px-6 py-3 rounded-xl flex items-center gap-2 font-bold transition-all hover:scale-105 border border-white/10 shadow-xl"
                            >
                                <Home className="w-5 h-5" />
                                <span className="hidden sm:inline">Trang Chủ</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="pt-12 pb-16">
                <div className="container mx-auto px-6">
                    <div className="max-w-7xl mx-auto">
                        {/* Search & Filter Bar */}
                        <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-6 border border-gray-700/50 shadow-2xl mb-10 backdrop-blur-sm">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Search Box */}
                                <div>
                                    <label className="text-white font-bold mb-3 block flex items-center gap-2">
                                        <Search className="w-4 h-4 text-amber-400" />
                                        Tìm Kiếm
                                    </label>
                                    <div className="relative group">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-amber-400 transition-colors" />
                                        <input
                                            type="text"
                                            placeholder="Tìm kiếm món ăn, thức uống..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full bg-gray-700/50 text-white pl-12 pr-4 py-3.5 rounded-xl border border-gray-600 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all placeholder:text-gray-500"
                                        />
                                        {searchTerm && (
                                            <button
                                                onClick={() => setSearchTerm('')}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                                            >
                                                ✕
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Sort Selector */}
                                <div>
                                    <label className="text-white font-bold mb-3 block flex items-center gap-2">
                                        <Filter className="w-4 h-4 text-amber-400" />
                                        Sắp Xếp Theo
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={sortBy}
                                            onChange={(e) => setSortBy(e.target.value)}
                                            className="w-full bg-gray-700/50 text-white px-4 py-3.5 rounded-xl border border-gray-600 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none appearance-none cursor-pointer transition-all"
                                        >
                                            <option value="default">⭐ Mặc định</option>
                                            <option value="price-asc">💰 Giá: Thấp → Cao</option>
                                            <option value="price-desc">💎 Giá: Cao → Thấp</option>
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Results Count */}
                            {searchTerm && (
                                <div className="mt-4 pt-4 border-t border-gray-700/50">
                                    <p className="text-gray-300 text-sm flex items-center gap-2">
                                        <TrendingUp className="w-4 h-4 text-green-400" />
                                        Tìm thấy <span className="font-bold text-amber-400">{filteredProducts.length}</span> sản phẩm
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Products Grid */}
                        {loading ? (
                            <div className="text-center py-32">
                                <div className="relative inline-block">
                                    <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-amber-500 mb-6"></div>
                                    <div className="absolute inset-0 rounded-full h-20 w-20 border-t-4 border-b-4 border-orange-500 animate-spin-slow"></div>
                                </div>
                                <p className="text-gray-300 text-lg font-semibold animate-pulse">Đang tải sản phẩm...</p>
                            </div>
                        ) : error ? (
                            <div className="bg-gradient-to-br from-red-900/50 to-red-800/50 border border-red-700 text-red-100 p-8 rounded-2xl text-center backdrop-blur-sm">
                                <Package className="w-16 h-16 text-red-400 mx-auto mb-4" />
                                <p className="text-xl font-bold mb-2">Lỗi kết nối</p>
                                <p className="text-red-200">{error}</p>
                            </div>
                        ) : filteredProducts.length === 0 ? (
                            <div className="text-center py-32">
                                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-12 max-w-md mx-auto">
                                    <Package className="w-24 h-24 text-gray-600 mx-auto mb-6" />
                                    <p className="text-gray-300 text-xl font-bold mb-2">Không tìm thấy sản phẩm</p>
                                    <p className="text-gray-500 text-sm">Thử tìm kiếm với từ khóa khác</p>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                                {filteredProducts.map((product, index) => (
                                    <div
                                        key={product.id}
                                        className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl overflow-hidden border border-gray-700/50 hover:border-amber-500/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-amber-500/20"
                                        style={{
                                            animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`
                                        }}
                                    >
                                        {/* Image Container */}
                                        <div className="relative h-48 overflow-hidden bg-gradient-to-br from-gray-700 to-gray-800">
                                            <img
                                                src={product.imageUrl || 'https://via.placeholder.com/400x400/1f2937/9ca3af?text=No+Image'}
                                                alt={product.name}
                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = 'https://via.placeholder.com/400x400/1f2937/9ca3af?text=Error';
                                                }}
                                            />

                                            {/* Overlay on hover */}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                                                <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                                                    <button
                                                        onClick={() => handleAddToCart(product)}
                                                        disabled={!product.stockQuantity}
                                                        className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all hover:shadow-xl"
                                                    >
                                                        <ShoppingCart className="w-5 h-5" />
                                                        {product.stockQuantity > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Category Badge */}
                                            <span className="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-sm border border-white/20">
                                                {product.category?.name || 'Khác'}
                                            </span>

                                            {/* Stock Status Badge */}
                                            {product.stockQuantity <= 5 && product.stockQuantity > 0 && (
                                                <span className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg animate-pulse">
                                                    Sắp hết!
                                                </span>
                                            )}
                                        </div>

                                        {/* Product Info */}
                                        <div className="p-4">
                                            <h3 className="text-white font-bold text-base mb-2 line-clamp-1 group-hover:text-amber-400 transition-colors">
                                                {product.name}
                                            </h3>
                                            <p className="text-gray-400 text-xs mb-3 line-clamp-2 leading-relaxed">
                                                {product.description || 'Món ăn thơm ngon, hấp dẫn'}
                                            </p>

                                            {/* Price & Stock */}
                                            <div className="flex items-center justify-between pt-3 border-t border-gray-700/50">
                                                <div className="flex flex-col">
                                                    <span className="text-amber-400 font-black text-lg">
                                                        {(product.price || 0).toLocaleString('vi-VN')}đ
                                                    </span>
                                                </div>
                                                <div className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${product.stockQuantity > 10
                                                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                                        : product.stockQuantity > 0
                                                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                                                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                                                    }`}>
                                                    {product.stockQuantity > 0 ? `Còn ${product.stockQuantity}` : 'Hết'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Cart Sidebar */}
            {showCartSidebar && (
                <CartSidebar
                    onClose={() => setShowCartSidebar(false)}
                    tables={freeTables}
                />
            )}

            <Footer />

            <style>{`
                @keyframes slide-in {
                    from { 
                        transform: translateX(100%); 
                        opacity: 0; 
                    }
                    to { 
                        transform: translateX(0); 
                        opacity: 1; 
                    }
                }
                
                @keyframes slide-out {
                    from { 
                        transform: translateX(0); 
                        opacity: 1; 
                    }
                    to { 
                        transform: translateX(100%); 
                        opacity: 0; 
                    }
                }
                
                @keyframes fadeInUp {
                    from {
                        opacity: 0;
                        transform: translateY(20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                
                .animate-slide-in {
                    animation: slide-in 0.3s ease-out;
                }
                
                .animate-spin-slow {
                    animation: spin 3s linear infinite;
                }
                
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                
                .delay-700 {
                    animation-delay: 700ms;
                }
            `}</style>
        </div>
    );
}

export default ShopPage;