import React, { useState, useEffect, useRef } from 'react';
import {
    Search, Plus, Edit, Trash2, X, Tag, Package, Percent,
    ChevronDown, Calendar, Clock, Zap, TrendingUp, AlertCircle,
    CheckCircle, XCircle, Sparkles, Gift, Image
} from 'lucide-react';
import { promotionAPI, productAPI } from '../../services/api';
import { authAPI } from '../../services/authAPI';

function AdminPromotions() {
    const [activeTab, setActiveTab] = useState('promotions');
    const [promotions, setPromotions] = useState([]);
    const [promotionProducts, setPromotionProducts] = useState([]);
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('Tất cả');
    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [loading, setLoading] = useState(true);

    // 🔥 AUTOCOMPLETE STATE
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [showProductDropdown, setShowProductDropdown] = useState(false);
    const productDropdownRef = useRef(null);

    const [formData, setFormData] = useState({
        name: '',
        discountPercentage: '',
        discountAmount: '',
        startDate: '',
        endDate: '',
        isActive: true
    });

    const [ppFormData, setPpFormData] = useState({
        promotionId: '',
        productId: '',
        discountPercent: ''
    });

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    // 🔥 Đóng dropdown khi click bên ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (productDropdownRef.current && !productDropdownRef.current.contains(event.target)) {
                setShowProductDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);

            if (!authAPI.isAuthenticated()) {
                alert('⚠️ Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
                window.location.href = '/admin/login';
                return;
            }

            if (activeTab === 'promotions') {
                const res = await promotionAPI.getAll();
                setPromotions(res.data);
            } else {
                const [ppRes, proRes, prodRes] = await Promise.all([
                    fetch('http://localhost:8080/api/promotion-products', {
                        headers: { 'Authorization': `Bearer ${authAPI.getToken()}` }
                    }),
                    promotionAPI.getAll(),
                    productAPI.getAll()
                ]);

                if (ppRes.ok) {
                    setPromotionProducts(await ppRes.json());
                }
                setPromotions(proRes.data);
                setProducts(prodRes.data);
            }
        } catch (err) {
            console.error('Lỗi khi tải dữ liệu:', err);
            if (err.response?.status === 401 || err.response?.status === 403) {
                alert('❌ Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
                authAPI.logout();
                window.location.href = '/admin/login';
            } else {
                alert('❌ Không thể tải dữ liệu');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAddPromotion = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                ...formData,
                startDate: formData.startDate ? new Date(formData.startDate).toISOString() : null,
                endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null
            };

            if (editingItem) {
                await promotionAPI.update(editingItem.id, payload);
            } else {
                await promotionAPI.create(payload);
            }

            alert(`✅ ${editingItem ? 'Cập nhật' : 'Tạo'} khuyến mãi thành công!`);
            setShowModal(false);
            resetForm();
            fetchData();
        } catch (err) {
            console.error(err);
            alert('❌ Không thể lưu khuyến mãi');
        }
    };

    const handleAddPromotionProduct = async (e) => {
        e.preventDefault();
        try {
            const token = authAPI.getToken();
            const method = editingItem ? 'PUT' : 'POST';
            const url = editingItem
                ? `http://localhost:8080/api/promotion-products/${editingItem.id}`
                : 'http://localhost:8080/api/promotion-products';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(ppFormData)
            });

            if (!res.ok) throw new Error('Không thể lưu sản phẩm khuyến mãi');

            alert(`✅ ${editingItem ? 'Cập nhật' : 'Thêm'} sản phẩm khuyến mãi thành công!`);
            setShowModal(false);
            resetForm();
            fetchData();
        } catch (err) {
            console.error(err);
            alert('❌ ' + err.message);
        }
    };

    const handleDelete = async (id) => {
        const endpoint = activeTab === 'promotions' ? 'promotions' : 'promotion-products';
        if (!window.confirm(`Bạn có chắc muốn xóa ${activeTab === 'promotions' ? 'khuyến mãi' : 'sản phẩm khuyến mãi'} này?`)) return;

        try {
            if (activeTab === 'promotions') {
                await promotionAPI.delete(id);
            } else {
                const token = authAPI.getToken();
                const res = await fetch(`http://localhost:8080/api/promotion-products/${id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!res.ok) throw new Error('Không thể xóa');
            }

            alert('✅ Đã xóa thành công');
            fetchData();
        } catch (err) {
            console.error(err);
            alert('❌ Không thể xóa');
        }
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        if (activeTab === 'promotions') {
            setFormData({
                name: item.name || '',
                discountPercentage: item.discountPercentage || '',
                discountAmount: item.discountAmount || '',
                startDate: item.startDate ? new Date(item.startDate).toISOString().slice(0, 16) : '',
                endDate: item.endDate ? new Date(item.endDate).toISOString().slice(0, 16) : '',
                isActive: item.isActive !== false
            });
        } else {
            const selectedProduct = products.find(p => p.id === item.productId);
            setPpFormData({
                promotionId: item.promotionId || '',
                productId: item.productId || '',
                discountPercent: item.discountPercent || ''
            });
            setProductSearchTerm(selectedProduct ? selectedProduct.name : '');
        }
        setShowModal(true);
    };

    const resetForm = () => {
        setEditingItem(null);
        setFormData({
            name: '',
            discountPercentage: '',
            discountAmount: '',
            startDate: '',
            endDate: '',
            isActive: true
        });
        setPpFormData({
            promotionId: '',
            productId: '',
            discountPercent: ''
        });
        setProductSearchTerm('');
    };

    // 🔥 Chọn sản phẩm từ dropdown
    const handleSelectProduct = (product) => {
        setPpFormData({ ...ppFormData, productId: product.id });
        setProductSearchTerm(product.name);
        setShowProductDropdown(false);
    };

    // 🔥 Filter sản phẩm theo search term
    const filteredProductsForDropdown = products.filter(p =>
        p.name.toLowerCase().includes(productSearchTerm.toLowerCase())
    );

    const getPromotionName = (id) => {
        const promo = promotions.find(p => p.id === id);
        return promo ? promo.name : 'N/A';
    };

    const getProductName = (id) => {
        const prod = products.find(p => p.id === id);
        return prod ? prod.name : 'N/A';
    };

    const getProductImage = (id) => {
        const prod = products.find(p => p.id === id);
        return prod ? prod.imageUrl : 'https://via.placeholder.com/100';
    };

    const filteredPromotions = promotions.filter(p => {
        const matchSearch = p.name?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchStatus = statusFilter === 'Tất cả' ||
            (statusFilter === 'Hoạt động' && p.isActive) ||
            (statusFilter === 'Không hoạt động' && !p.isActive);
        return matchSearch && matchStatus;
    });

    const filteredPromotionProducts = promotionProducts.filter(pp => {
        const promoName = getPromotionName(pp.promotionId);
        const prodName = getProductName(pp.productId);
        return promoName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            prodName.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const stats = {
        totalPromotions: promotions.length,
        activePromotions: promotions.filter(p => p.isActive).length,
        totalProducts: promotionProducts.length
    };

    // Kiểm tra promotion có đang active không
    const isPromotionActive = (promo) => {
        if (!promo.isActive) return false;
        const now = new Date();
        const start = promo.startDate ? new Date(promo.startDate) : null;
        const end = promo.endDate ? new Date(promo.endDate) : null;

        if (start && now < start) return false;
        if (end && now > end) return false;
        return true;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-amber-500 mx-auto mb-4"></div>
                    <p className="text-gray-400 text-lg">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 min-h-screen">
            {/* Header */}
            <div className="mb-8">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-3 rounded-xl shadow-lg">
                                <Gift className="w-8 h-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-4xl font-black text-white">Quản Lý Khuyến Mãi</h1>
                                <p className="text-gray-400 mt-1">Quản lý chương trình khuyến mãi & sản phẩm giảm giá tự động</p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => {
                            resetForm();
                            setShowModal(true);
                        }}
                        className="flex items-center gap-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white px-6 py-3 rounded-xl font-bold transition-all hover:scale-105 shadow-xl"
                    >
                        <Plus className="w-5 h-5" />
                        {activeTab === 'promotions' ? 'Tạo Khuyến Mãi' : 'Thêm Sản Phẩm'}
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-2 border-blue-500/30 rounded-2xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-3">
                            <Tag className="w-8 h-8 text-blue-400" />
                            <TrendingUp className="w-6 h-6 text-blue-400" />
                        </div>
                        <div className="text-3xl font-black text-white mb-1">{stats.totalPromotions}</div>
                        <div className="text-blue-300 text-sm font-semibold">Tổng Khuyến Mãi</div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-2 border-green-500/30 rounded-2xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-3">
                            <Zap className="w-8 h-8 text-green-400" />
                            <CheckCircle className="w-6 h-6 text-green-400" />
                        </div>
                        <div className="text-3xl font-black text-white mb-1">{stats.activePromotions}</div>
                        <div className="text-green-300 text-sm font-semibold">Đang Hoạt Động</div>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-2 border-amber-500/30 rounded-2xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl"></div>
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-3">
                            <Package className="w-8 h-8 text-amber-400" />
                            <Sparkles className="w-6 h-6 text-amber-400" />
                        </div>
                        <div className="text-3xl font-black text-white mb-1">{stats.totalProducts}</div>
                        <div className="text-amber-300 text-sm font-semibold">Sản Phẩm Giảm Giá</div>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-3 mb-6">
                <button
                    onClick={() => setActiveTab('promotions')}
                    className={`flex items-center gap-3 px-6 py-4 rounded-xl font-bold transition-all ${activeTab === 'promotions'
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-xl scale-105'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white border border-gray-700'
                        }`}
                >
                    <Tag className="w-5 h-5" />
                    Khuyến Mãi
                </button>
                <button
                    onClick={() => setActiveTab('products')}
                    className={`flex items-center gap-3 px-6 py-4 rounded-xl font-bold transition-all ${activeTab === 'products'
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-xl scale-105'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white border border-gray-700'
                        }`}
                >
                    <Package className="w-5 h-5" />
                    Sản Phẩm Giảm Giá
                </button>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder={activeTab === 'promotions' ? 'Tìm khuyến mãi...' : 'Tìm sản phẩm...'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-gray-800 text-white pl-12 pr-4 py-4 rounded-xl border-2 border-gray-700 focus:border-amber-500 outline-none"
                    />
                </div>
                {activeTab === 'promotions' && (
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-gray-800 text-white px-6 py-4 rounded-xl border-2 border-gray-700 focus:border-amber-500 outline-none font-semibold"
                    >
                        <option value="Tất cả">📋 Tất cả</option>
                        <option value="Hoạt động">✅ Hoạt động</option>
                        <option value="Không hoạt động">❌ Không hoạt động</option>
                    </select>
                )}
            </div>

            {/* Table/Grid */}
            <div className="bg-gray-800 rounded-2xl border-2 border-gray-700 overflow-hidden shadow-2xl">
                {activeTab === 'promotions' ? (
                    /* PROMOTIONS TAB */
                    <div className="overflow-x-auto">
                        {filteredPromotions.length === 0 ? (
                            <div className="p-16 text-center">
                                <AlertCircle className="w-20 h-20 text-gray-600 mx-auto mb-4" />
                                <p className="text-gray-400 text-lg">Không tìm thấy khuyến mãi nào</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-6">
                                {filteredPromotions.map((promo, index) => {
                                    const active = isPromotionActive(promo);
                                    return (
                                        <div
                                            key={promo.id}
                                            className={`bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-6 border-2 transition-all hover:scale-105 hover:shadow-2xl ${active
                                                ? 'border-green-500/50 hover:border-green-500'
                                                : 'border-gray-700 hover:border-gray-600'
                                                }`}
                                            style={{
                                                animation: `fadeInUp 0.5s ease-out ${index * 0.1}s both`
                                            }}
                                        >
                                            {/* Header */}
                                            <div className="flex items-start justify-between mb-4">
                                                <div className="flex items-center gap-3 flex-1">
                                                    <div className={`p-3 rounded-xl ${active
                                                        ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                                                        : 'bg-gray-700'
                                                        }`}>
                                                        <Tag className="w-6 h-6 text-white" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <h3 className="text-white font-bold text-lg mb-1">{promo.name}</h3>
                                                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${active
                                                            ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                                            : 'bg-gray-500/20 text-gray-400 border border-gray-600/30'
                                                            }`}>
                                                            {active ? (
                                                                <><CheckCircle className="w-3 h-3" /> Đang hoạt động</>
                                                            ) : (
                                                                <><XCircle className="w-3 h-3" /> Không hoạt động</>
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleEdit(promo)}
                                                        className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all hover:scale-110"
                                                    >
                                                        <Edit className="w-5 h-5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(promo.id)}
                                                        className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all hover:scale-110"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Discount Info */}
                                            <div className="bg-gray-900/50 rounded-lg p-4 mb-4 border border-gray-700">
                                                <div className="text-gray-400 text-sm mb-2">Mức giảm giá:</div>
                                                {promo.discountPercentage && (
                                                    <div className="flex items-center gap-2 text-green-400 text-2xl font-black">
                                                        <Percent className="w-6 h-6" />
                                                        {promo.discountPercentage}%
                                                    </div>
                                                )}
                                                {promo.discountAmount && (
                                                    <div className="text-amber-400 text-2xl font-black">
                                                        -{promo.discountAmount.toLocaleString('vi-VN')}đ
                                                    </div>
                                                )}
                                            </div>

                                            {/* Time Info */}
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                                                    <div className="flex items-center gap-2 text-blue-400 text-xs mb-1">
                                                        <Calendar className="w-4 h-4" />
                                                        Bắt đầu
                                                    </div>
                                                    <div className="text-white text-sm font-semibold">
                                                        {promo.startDate ? new Date(promo.startDate).toLocaleDateString('vi-VN') : 'Không giới hạn'}
                                                    </div>
                                                </div>
                                                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                                                    <div className="flex items-center gap-2 text-red-400 text-xs mb-1">
                                                        <Clock className="w-4 h-4" />
                                                        Kết thúc
                                                    </div>
                                                    <div className="text-white text-sm font-semibold">
                                                        {promo.endDate ? new Date(promo.endDate).toLocaleDateString('vi-VN') : 'Không giới hạn'}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ) : (
                    /* PRODUCTS TAB */
                    <div className="overflow-x-auto">
                        {filteredPromotionProducts.length === 0 ? (
                            <div className="p-16 text-center">
                                <Package className="w-20 h-20 text-gray-600 mx-auto mb-4" />
                                <p className="text-gray-400 text-lg">Chưa có sản phẩm giảm giá nào</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                                {filteredPromotionProducts.map((pp, index) => (
                                    <div
                                        key={pp.id}
                                        className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl overflow-hidden border-2 border-gray-700 hover:border-amber-500 transition-all hover:scale-105 hover:shadow-2xl"
                                        style={{
                                            animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`
                                        }}
                                    >
                                        {/* Product Image */}
                                        <div className="relative h-48 overflow-hidden bg-gray-700">
                                            <img
                                                src={getProductImage(pp.productId)}
                                                alt={getProductName(pp.productId)}
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    e.target.src = 'https://via.placeholder.com/400';
                                                }}
                                            />
                                            {/* Discount Badge */}
                                            <div className="absolute top-3 right-3 bg-gradient-to-r from-red-500 to-pink-500 text-white px-3 py-2 rounded-xl font-black text-lg shadow-xl flex items-center gap-1">
                                                <Percent className="w-4 h-4" />
                                                -{pp.discountPercent}%
                                            </div>
                                        </div>

                                        {/* Product Info */}
                                        <div className="p-5">
                                            <div className="flex items-center gap-2 text-amber-400 text-sm mb-2">
                                                <Tag className="w-4 h-4" />
                                                {getPromotionName(pp.promotionId)}
                                            </div>
                                            <h3 className="text-white font-bold text-lg mb-4">
                                                {getProductName(pp.productId)}
                                            </h3>

                                            {/* Actions */}
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleEdit(pp)}
                                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                    Sửa
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(pp.id)}
                                                    className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                    Xóa
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modal - Continuing in next message due to length */}
            {showModal && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl max-w-2xl w-full border-2 border-gray-700 shadow-2xl my-8">
                        <div className="p-6 border-b-2 border-gray-700 flex items-center justify-between bg-gradient-to-r from-amber-900/20 to-orange-900/20">
                            <h2 className="text-2xl font-black text-white flex items-center gap-3">
                                <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-2 rounded-lg">
                                    {activeTab === 'promotions' ? <Gift className="w-6 h-6 text-white" /> : <Package className="w-6 h-6 text-white" />}
                                </div>
                                {editingItem ? 'Cập Nhật' : 'Thêm'} {activeTab === 'promotions' ? 'Khuyến Mãi' : 'Sản Phẩm Giảm Giá'}
                            </h2>
                            <button
                                onClick={() => setShowModal(false)}
                                className="text-gray-400 hover:text-white transition-colors hover:bg-red-500/20 p-2 rounded-lg"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {activeTab === 'promotions' ? (
                            /* PROMOTION FORM */
                            <form onSubmit={handleAddPromotion} className="p-6 space-y-5">
                                <div>
                                    <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                        <Tag className="w-4 h-4 text-amber-400" />
                                        Tên khuyến mãi *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-amber-500 outline-none"
                                        placeholder="VD: Giảm giá mùa hè"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                            <Percent className="w-4 h-4 text-green-400" />
                                            Giảm % (0-100)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                            value={formData.discountPercentage}
                                            onChange={(e) => setFormData({ ...formData, discountPercentage: e.target.value })}
                                            className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-green-500 outline-none"
                                            placeholder="10"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                            💰 Giảm số tiền (đ)
                                        </label>
                                        <input
                                            type="number"
                                            step="1000"
                                            min="0"
                                            value={formData.discountAmount}
                                            onChange={(e) => setFormData({ ...formData, discountAmount: e.target.value })}
                                            className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-amber-500 outline-none"
                                            placeholder="50000"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                            <Calendar className="w-4 h-4 text-blue-400" />
                                            Ngày bắt đầu
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={formData.startDate}
                                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                            className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-red-400" />
                                            Ngày kết thúc
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={formData.endDate}
                                            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                            className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-red-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="bg-gray-900/50 border-2 border-gray-700 rounded-xl p-4">
                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.isActive}
                                            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                            className="w-5 h-5 accent-green-500"
                                        />
                                        <span className="text-white font-bold flex items-center gap-2">
                                            <Zap className="w-5 h-5 text-green-400" />
                                            Kích hoạt ngay (Tự động áp dụng)
                                        </span>
                                    </label>
                                    <p className="text-gray-400 text-sm mt-2 ml-8">
                                        ✨ Sản phẩm được chọn sẽ tự động giảm giá theo thời gian đã đặt
                                    </p>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-xl font-bold transition-all"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white py-3 rounded-xl font-bold transition-all hover:scale-105 shadow-lg"
                                    >
                                        {editingItem ? '✅ Cập nhật' : '✨ Tạo mới'}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            /* PRODUCT FORM */
                            <form onSubmit={handleAddPromotionProduct} className="p-6 space-y-5">
                                <div>
                                    <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                        <Gift className="w-4 h-4 text-amber-400" />
                                        Chương trình khuyến mãi *
                                    </label>
                                    <select
                                        required
                                        value={ppFormData.promotionId}
                                        onChange={(e) => setPpFormData({ ...ppFormData, promotionId: e.target.value })}
                                        className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-amber-500 outline-none"
                                    >
                                        <option value="">-- Chọn khuyến mãi --</option>
                                        {promotions.filter(p => p.isActive).map(p => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} ({p.discountPercentage ? `${p.discountPercentage}%` : `${p.discountAmount}đ`})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* AUTOCOMPLETE PRODUCT SELECTOR */}
                                <div ref={productDropdownRef}>
                                    <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                        <Package className="w-4 h-4 text-blue-400" />
                                        Sản phẩm *
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            required
                                            value={productSearchTerm}
                                            onChange={(e) => {
                                                setProductSearchTerm(e.target.value);
                                                setShowProductDropdown(true);
                                                setPpFormData({ ...ppFormData, productId: '' });
                                            }}
                                            onFocus={() => setShowProductDropdown(true)}
                                            className="w-full bg-gray-900 text-white px-4 py-3 pr-10 rounded-xl border-2 border-gray-700 focus:border-blue-500 outline-none"
                                            placeholder="Tìm và chọn sản phẩm..."
                                        />
                                        <ChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />

                                        {/* Dropdown */}
                                        {showProductDropdown && (
                                            <div className="absolute z-50 w-full mt-2 bg-gray-900 border-2 border-gray-700 rounded-xl shadow-2xl max-h-72 overflow-y-auto">
                                                {filteredProductsForDropdown.length > 0 ? (
                                                    filteredProductsForDropdown.map((product) => (
                                                        <div
                                                            key={product.id}
                                                            onClick={() => handleSelectProduct(product)}
                                                            className="px-4 py-3 hover:bg-gray-700 cursor-pointer transition-all border-b border-gray-800 last:border-0"
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <img
                                                                    src={product.imageUrl || 'https://via.placeholder.com/50'}
                                                                    alt={product.name}
                                                                    className="w-12 h-12 object-cover rounded-lg border border-gray-700"
                                                                />
                                                                <div className="flex-1">
                                                                    <div className="text-white font-semibold">{product.name}</div>
                                                                    <div className="text-amber-400 text-sm font-bold">
                                                                        {product.price.toLocaleString('vi-VN')}đ
                                                                    </div>
                                                                </div>
                                                                <div className="text-gray-400 text-xs bg-gray-800 px-2 py-1 rounded">
                                                                    {product.category?.name}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="px-4 py-8 text-gray-400 text-center">
                                                        <Package className="w-12 h-12 mx-auto mb-2 text-gray-600" />
                                                        Không tìm thấy sản phẩm
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-white font-bold mb-2 flex items-center gap-2">
                                        <Percent className="w-4 h-4 text-green-400" />
                                        Giảm giá (%) *
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        value={ppFormData.discountPercent}
                                        onChange={(e) => setPpFormData({ ...ppFormData, discountPercent: e.target.value })}
                                        className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border-2 border-gray-700 focus:border-green-500 outline-none"
                                        placeholder="10"
                                    />
                                    <p className="text-gray-400 text-sm mt-2">
                                        💡 Giá sản phẩm sẽ tự động giảm theo % này
                                    </p>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-xl font-bold transition-all"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white py-3 rounded-xl font-bold transition-all hover:scale-105 shadow-lg"
                                    >
                                        {editingItem ? '✅ Cập nhật' : '✨ Thêm'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            <style>{`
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
            `}</style>
        </div>
    );
}

export default AdminPromotions;