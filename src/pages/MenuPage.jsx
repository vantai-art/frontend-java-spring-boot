// pages/MenuPage.jsx - Enhanced Version
import React, { useState, useEffect } from 'react';
import {
    ShoppingCart,
    Star,
    Filter,
    Package,
    Sparkles,
    ChevronRight,
    Grid3x3,
    List,
    Eye,
    TrendingUp
} from 'lucide-react';
import { useAppContext } from '../contexts/AppContext';
import Footer from '../components/Footer';

function MenuPage() {
    const { products, addToCart, loading, error } = useAppContext();
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [showFilters, setShowFilters] = useState(true);
    const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'

    // Lấy danh mục từ API
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await fetch('http://localhost:8080/api/categories');
                if (res.ok) {
                    const data = await res.json();
                    console.log('Danh mục từ API:', data);
                    setCategories(data);
                }
            } catch (err) {
                console.error('Lỗi tải danh mục:', err);
            }
        };
        fetchCategories();
    }, []);

    // Lọc sản phẩm theo danh mục
    const filteredProducts = () => {
        if (selectedCategory === null) {
            return [];
        } else if (selectedCategory === 'all') {
            return products;
        } else {
            return products.filter(p => p.category?.name === selectedCategory);
        }
    };

    const displayProducts = filteredProducts();

    // Xử lý thêm giỏ hàng
    const handleAddToCart = (product) => {
        addToCart(product);

        const notification = document.createElement('div');
        notification.className = 'fixed top-20 right-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl shadow-2xl z-50 animate-slide-in backdrop-blur-sm border border-green-400/30';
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
    };

    // Đếm sản phẩm theo category
    const getCategoryCount = (categoryName) => {
        if (categoryName === 'all') return products.length;
        return products.filter(p => p.category?.name === categoryName).length;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
            {/* Hero Section - Improved */}
            <div
                className="relative h-96 flex items-center justify-center text-white mb-12 overflow-hidden"
                style={{
                    backgroundImage: 'url(https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&h=600&fit=crop)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                }}
            >
                {/* Animated Overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80"></div>

                {/* Floating Elements */}
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute top-20 left-10 w-2 h-2 bg-amber-400 rounded-full animate-ping"></div>
                    <div className="absolute top-40 right-20 w-3 h-3 bg-orange-400 rounded-full animate-pulse"></div>
                    <div className="absolute bottom-32 left-1/4 w-2 h-2 bg-yellow-300 rounded-full animate-ping delay-300"></div>
                </div>

                {/* Content */}
                <div className="relative text-center z-10 px-4 animate-fade-in-up">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div className="w-16 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent"></div>
                        <Sparkles className="w-8 h-8 text-amber-400 animate-pulse" />
                        <div className="w-16 h-1 bg-gradient-to-r from-transparent via-amber-500 to-transparent"></div>
                    </div>
                    <h1 className="text-6xl md:text-7xl font-black mb-4 bg-gradient-to-r from-amber-400 via-orange-400 to-amber-400 bg-clip-text text-transparent">
                        THỰC ĐƠN
                    </h1>
                    <p className="text-xl md:text-2xl text-amber-100 font-medium flex items-center justify-center gap-2">
                        <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                        Khám phá {products.length}+ món ăn & thức uống đặc sắc
                    </p>
                </div>

                {/* Bottom Wave */}
                <div className="absolute bottom-0 left-0 right-0">
                    <svg className="w-full h-16 fill-gray-900" viewBox="0 0 1200 120" preserveAspectRatio="none">
                        <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z"></path>
                    </svg>
                </div>
            </div>

            {/* Main Content */}
            <div className="container mx-auto px-4 py-8">
                {/* Control Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
                    {/* Filter Toggle */}
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all hover:scale-105 shadow-xl"
                    >
                        <Filter className="w-5 h-5" />
                        {showFilters ? 'Ẩn Danh Mục' : 'Hiện Danh Mục'}
                    </button>

                    {/* View Mode Toggle */}
                    <div className="flex items-center gap-2 bg-gray-800 p-1.5 rounded-xl border border-gray-700">
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'grid'
                                    ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            <Grid3x3 className="w-4 h-4" />
                            <span className="hidden sm:inline font-semibold">Lưới</span>
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${viewMode === 'list'
                                    ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg'
                                    : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            <List className="w-4 h-4" />
                            <span className="hidden sm:inline font-semibold">Danh Sách</span>
                        </button>
                    </div>
                </div>

                {/* Categories Section */}
                {showFilters && (
                    <div className="mb-12 animate-fade-in">
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-black text-white mb-2 flex items-center justify-center gap-3">
                                <div className="w-12 h-1 bg-gradient-to-r from-transparent to-amber-500"></div>
                                DANH MỤC SẢN PHẨM
                                <div className="w-12 h-1 bg-gradient-to-r from-amber-500 to-transparent"></div>
                            </h2>
                            <p className="text-gray-400">Chọn danh mục để xem sản phẩm</p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                            {/* Nút Tất Cả */}
                            <button
                                onClick={() => setSelectedCategory('all')}
                                className={`group relative overflow-hidden rounded-2xl transition-all duration-300 transform hover:scale-105 ${selectedCategory === 'all'
                                        ? 'ring-4 ring-amber-500 shadow-2xl shadow-amber-500/50'
                                        : 'hover:ring-2 hover:ring-amber-400/50 hover:shadow-xl'
                                    }`}
                            >
                                <div className="h-36 flex items-center justify-center bg-gradient-to-br from-amber-600 via-orange-600 to-red-600 relative overflow-hidden">
                                    {/* Animated Background */}
                                    <div className="absolute inset-0 bg-white/10 transform group-hover:scale-110 transition-transform duration-500"></div>
                                    <Package className="w-14 h-14 text-white relative z-10 group-hover:rotate-12 transition-transform" />
                                </div>
                                <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-4 text-center border-t border-gray-700/50">
                                    <span className="text-white font-bold block mb-1">Tất Cả</span>
                                    <span className="text-amber-400 text-xs font-semibold">
                                        {products.length} món
                                    </span>
                                </div>
                                {selectedCategory === 'all' && (
                                    <div className="absolute top-2 right-2 bg-amber-500 text-white p-1.5 rounded-full shadow-lg">
                                        <Eye className="w-4 h-4" />
                                    </div>
                                )}
                            </button>

                            {/* Các danh mục từ API */}
                            {categories && categories.map((cat, index) => (
                                <button
                                    key={cat.id}
                                    onClick={() => setSelectedCategory(cat.name)}
                                    className={`group relative overflow-hidden rounded-2xl transition-all duration-300 transform hover:scale-105 ${selectedCategory === cat.name
                                            ? 'ring-4 ring-amber-500 shadow-2xl shadow-amber-500/50'
                                            : 'hover:ring-2 hover:ring-amber-400/50 hover:shadow-xl'
                                        }`}
                                    style={{
                                        animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`
                                    }}
                                >
                                    <div
                                        className="h-36 flex items-center justify-center relative overflow-hidden"
                                        style={{
                                            background: cat.color
                                                ? `linear-gradient(135deg, ${cat.color}, ${cat.color}dd)`
                                                : 'linear-gradient(135deg, #374151, #1f2937)'
                                        }}
                                    >
                                        {cat.imageUrl ? (
                                            <>
                                                <img
                                                    src={cat.imageUrl}
                                                    alt={cat.name}
                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="absolute inset-0 bg-white/5 transform group-hover:scale-110 transition-transform duration-500"></div>
                                                <Package className="w-12 h-12 text-white/80 relative z-10 group-hover:rotate-12 transition-transform" />
                                            </>
                                        )}
                                    </div>
                                    <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-4 text-center border-t border-gray-700/50">
                                        <span className="text-white font-bold block mb-1">{cat.name}</span>
                                        <span className="text-amber-400 text-xs font-semibold">
                                            {getCategoryCount(cat.name)} món
                                        </span>
                                    </div>
                                    {selectedCategory === cat.name && (
                                        <div className="absolute top-2 right-2 bg-amber-500 text-white p-1.5 rounded-full shadow-lg animate-bounce">
                                            <Eye className="w-4 h-4" />
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Selected Category Display */}
                <div className="text-center mb-8 bg-gradient-to-r from-gray-800/50 to-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-6">
                    {selectedCategory === null ? (
                        <div className="flex items-center justify-center gap-3">
                            <ChevronRight className="w-6 h-6 text-amber-400 animate-pulse" />
                            <h3 className="text-xl text-gray-300">
                                Vui lòng chọn một danh mục để xem sản phẩm
                            </h3>
                            <ChevronRight className="w-6 h-6 text-amber-400 animate-pulse rotate-180" />
                        </div>
                    ) : (
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                            <h3 className="text-xl text-gray-300 flex items-center gap-2">
                                Đang xem:
                                <span className="text-amber-400 font-black text-2xl flex items-center gap-2">
                                    {selectedCategory === 'all' ? 'Tất cả' : selectedCategory}
                                    <TrendingUp className="w-5 h-5" />
                                </span>
                            </h3>
                            <span className="text-gray-400 text-sm bg-gray-800 px-4 py-2 rounded-full border border-gray-700">
                                {displayProducts.length} sản phẩm
                            </span>
                        </div>
                    )}
                </div>

                {/* Loading State */}
                {loading && (
                    <div className="text-center py-32">
                        <div className="relative inline-block">
                            <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-amber-500 mb-6"></div>
                            <div className="absolute inset-0 rounded-full h-20 w-20 border-t-4 border-b-4 border-orange-500 animate-spin-slow"></div>
                        </div>
                        <p className="text-gray-300 text-lg font-semibold animate-pulse">Đang tải sản phẩm...</p>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="bg-gradient-to-br from-red-900/50 to-red-800/50 border border-red-700 text-red-100 p-8 rounded-2xl text-center backdrop-blur-sm">
                        <Package className="w-16 h-16 text-red-400 mx-auto mb-4" />
                        <p className="text-xl font-bold mb-2">Lỗi kết nối</p>
                        <p className="text-red-200">{error}</p>
                    </div>
                )}

                {/* Products Display */}
                {!loading && !error && (
                    <>
                        {selectedCategory === null ? (
                            <div className="text-center py-32">
                                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-12 max-w-md mx-auto">
                                    <Package className="w-24 h-24 text-gray-600 mx-auto mb-6 animate-pulse" />
                                    <p className="text-gray-300 text-xl font-bold mb-2">Hãy chọn một danh mục</p>
                                    <p className="text-gray-500 text-sm">để xem các sản phẩm tuyệt vời</p>
                                </div>
                            </div>
                        ) : displayProducts.length === 0 ? (
                            <div className="text-center py-32">
                                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-12 max-w-md mx-auto">
                                    <Package className="w-24 h-24 text-gray-600 mx-auto mb-6" />
                                    <p className="text-gray-300 text-xl font-bold mb-2">Danh mục trống</p>
                                    <p className="text-gray-500 text-sm">Không có sản phẩm nào trong danh mục này</p>
                                </div>
                            </div>
                        ) : (
                            <div className={
                                viewMode === 'grid'
                                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                                    : "flex flex-col gap-4"
                            }>
                                {displayProducts.map((product, index) => (
                                    viewMode === 'grid' ? (
                                        /* Grid View */
                                        <div
                                            key={product.id}
                                            className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl overflow-hidden border border-gray-700/50 hover:border-amber-500/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-amber-500/20"
                                            style={{
                                                animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`
                                            }}
                                        >
                                            {/* Image */}
                                            <div className="relative h-56 overflow-hidden bg-gradient-to-br from-gray-700 to-gray-800">
                                                <img
                                                    src={product.imageUrl || 'https://via.placeholder.com/400x400/1f2937/d97706?text=No+Image'}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                    onError={(e) => {
                                                        e.target.src = 'https://via.placeholder.com/400x400/1f2937/d97706?text=Error';
                                                    }}
                                                />

                                                {/* Hover Overlay */}
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                                                    <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                                                        <button
                                                            onClick={() => handleAddToCart(product)}
                                                            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all hover:shadow-xl"
                                                        >
                                                            <ShoppingCart className="w-5 h-5" />
                                                            Thêm Vào Giỏ
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Category Badge */}
                                                <span className="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-sm border border-white/20">
                                                    {product.category?.name || 'Khác'}
                                                </span>
                                            </div>

                                            {/* Info */}
                                            <div className="p-5">
                                                <h3 className="text-white font-bold text-lg mb-2 line-clamp-1 group-hover:text-amber-400 transition-colors">
                                                    {product.name}
                                                </h3>
                                                <p className="text-gray-400 text-sm mb-3 line-clamp-2 h-10 leading-relaxed">
                                                    {product.description || 'Món ăn thơm ngon, hấp dẫn'}
                                                </p>

                                                {/* Rating */}
                                                <div className="flex items-center gap-1 mb-3">
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                        <Star
                                                            key={star}
                                                            className={`w-4 h-4 ${star <= 4
                                                                    ? 'fill-yellow-400 text-yellow-400'
                                                                    : 'text-gray-600'
                                                                }`}
                                                        />
                                                    ))}
                                                    <span className="text-gray-400 text-sm ml-1">(4.8)</span>
                                                </div>

                                                {/* Price & Cart */}
                                                <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
                                                    <span className="text-amber-400 font-black text-xl">
                                                        {(product.price || 0).toLocaleString('vi-VN')}đ
                                                    </span>
                                                    <button
                                                        onClick={() => handleAddToCart(product)}
                                                        className="bg-gray-800 hover:bg-gradient-to-r hover:from-amber-600 hover:to-orange-600 text-white p-3 rounded-xl transition-all group/btn shadow-md hover:shadow-lg"
                                                        title="Thêm vào giỏ hàng"
                                                    >
                                                        <ShoppingCart className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        /* List View */
                                        <div
                                            key={product.id}
                                            className="group bg-gradient-to-r from-gray-800 to-gray-900 rounded-2xl overflow-hidden border border-gray-700/50 hover:border-amber-500/50 transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/20"
                                            style={{
                                                animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`
                                            }}
                                        >
                                            <div className="flex flex-col sm:flex-row">
                                                {/* Image */}
                                                <div className="relative w-full sm:w-64 h-48 sm:h-auto overflow-hidden bg-gradient-to-br from-gray-700 to-gray-800 flex-shrink-0">
                                                    <img
                                                        src={product.imageUrl || 'https://via.placeholder.com/400x400/1f2937/d97706?text=No+Image'}
                                                        alt={product.name}
                                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                        onError={(e) => {
                                                            e.target.src = 'https://via.placeholder.com/400x400/1f2937/d97706?text=Error';
                                                        }}
                                                    />
                                                    <span className="absolute top-3 right-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
                                                        {product.category?.name || 'Khác'}
                                                    </span>
                                                </div>

                                                {/* Info */}
                                                <div className="flex-1 p-6 flex flex-col justify-between">
                                                    <div>
                                                        <h3 className="text-white font-bold text-2xl mb-2 group-hover:text-amber-400 transition-colors">
                                                            {product.name}
                                                        </h3>
                                                        <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                                                            {product.description || 'Món ăn thơm ngon, hấp dẫn'}
                                                        </p>

                                                        {/* Rating */}
                                                        <div className="flex items-center gap-1 mb-4">
                                                            {[1, 2, 3, 4, 5].map((star) => (
                                                                <Star
                                                                    key={star}
                                                                    className={`w-5 h-5 ${star <= 4
                                                                            ? 'fill-yellow-400 text-yellow-400'
                                                                            : 'text-gray-600'
                                                                        }`}
                                                                />
                                                            ))}
                                                            <span className="text-gray-400 text-sm ml-2">(4.8)</span>
                                                        </div>
                                                    </div>

                                                    {/* Price & Action */}
                                                    <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
                                                        <span className="text-amber-400 font-black text-3xl">
                                                            {(product.price || 0).toLocaleString('vi-VN')}đ
                                                        </span>
                                                        <button
                                                            onClick={() => handleAddToCart(product)}
                                                            className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg transition-all hover:shadow-xl hover:scale-105"
                                                        >
                                                            <ShoppingCart className="w-5 h-5" />
                                                            Thêm Vào Giỏ
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>

            <Footer />

            {/* Animations */}
            <style>{`
                @keyframes slide-in {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slide-out {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
                .animate-slide-in {
                    animation: slide-in 0.3s ease-out;
                }
                @keyframes fade-in {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.3s ease-out;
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
                @keyframes fade-in-up {
                    from {
                        opacity: 0;
                        transform: translateY(30px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.6s ease-out;
                }
                .animate-spin-slow {
                    animation: spin 3s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .delay-300 {
                    animation-delay: 300ms;
                }
            `}</style>
        </div>
    );
}

export default MenuPage;