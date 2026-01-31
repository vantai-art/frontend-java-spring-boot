// src/pages/staff/StaffPage.jsx - COMPLETE POS SYSTEM WITH AUTO PAYMENT DETECTION
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    Plus,
    Minus,
    Trash2,
    ShoppingCart,
    CreditCard,
    Search,
    LogOut,
    X,
    Banknote,
    ChevronRight,
    CheckCircle2,
    Loader2,
    QrCode,
    Wallet,
    Bell,
    Sparkles,
    History,
    Smartphone
} from "lucide-react";
import { useAppContext } from "../../contexts/AppContext";
import { useNavigate } from "react-router-dom";

function StaffPage() {
    const navigate = useNavigate();

    const {
        products: contextProducts,
        tables: contextTables,
        cart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartTotal,
        axiosInstance,
    } = useAppContext();

    // State Management
    const [products, setProducts] = useState([]);
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("Tất cả");
    const [customerName, setCustomerName] = useState("");
    const [isLoadingTables, setIsLoadingTables] = useState(false);
    const [isCreatingOrder, setIsCreatingOrder] = useState(false);

    // Payment Modal States
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [receivedAmount, setReceivedAmount] = useState("");
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);
    const [pendingOrderData, setPendingOrderData] = useState(null);

    // Slide to Pay States
    const [slidePosition, setSlidePosition] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const slideRef = useRef(null);
    const containerRef = useRef(null);

    // QR Code & Auto Payment Detection States
    const [qrCodeUrl, setQrCodeUrl] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("PENDING");
    const [transactionId, setTransactionId] = useState("");
    const [checkingPayment, setCheckingPayment] = useState(false);
    const [autoCheckInterval, setAutoCheckInterval] = useState(null);
    const [paymentDetected, setPaymentDetected] = useState(false);
    const [paymentResponse, setPaymentResponse] = useState(null);

    // Bills History States
    const [showBillsModal, setShowBillsModal] = useState(false);
    const [bills, setBills] = useState([]);
    const [isLoadingBills, setIsLoadingBills] = useState(false);

    const user = JSON.parse(localStorage.getItem("staff_user") || "{}");
    const getToken = () => localStorage.getItem("staff_token");

    // ==================== NOTIFICATION TOAST ====================
    const showNotification = useCallback((message, type = "success") => {
        // Remove existing notifications
        const existing = document.querySelectorAll('.payment-notification');
        existing.forEach(el => el.remove());

        const notification = document.createElement("div");
        notification.className = `payment-notification fixed top-4 right-4 z-[100] px-6 py-4 rounded-xl shadow-2xl transform transition-all duration-500 animate-bounce ${type === "success"
            ? "bg-gradient-to-r from-green-500 to-emerald-600"
            : "bg-gradient-to-r from-red-500 to-rose-600"
            }`;

        notification.innerHTML = `
            <div class="flex items-center gap-3 text-white">
                <div class="text-2xl">${type === "success" ? "✅" : "❌"}</div>
                <div>
                    <div class="font-bold">${type === "success" ? "Thành công!" : "Lỗi!"}</div>
                    <div class="text-sm opacity-90">${message}</div>
                </div>
            </div>
        `;

        document.body.appendChild(notification);

        // Play success sound
        if (type === "success") {
            const audio = new Audio('data:audio/wav;base64,UklGRhwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQA=');
            audio.volume = 0.3;
            audio.play().catch(() => { });
        }

        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.style.opacity = "0";
            notification.style.transform = "translateX(400px)";
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }, []);

    // ==================== FETCH DATA ====================
    const fetchTables = async () => {
        setIsLoadingTables(true);
        try {
            const token = getToken();
            if (!token) {
                navigate('/staff/login');
                return;
            }

            const res = await axiosInstance.get('/tables', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = res.data?.data || res.data;
            setTables(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("❌ Lỗi tải bàn:", err);
            if (err.response?.status === 401) {
                showNotification('Phiên hết hạn! Vui lòng đăng nhập lại', 'error');
                localStorage.removeItem('staff_token');
                localStorage.removeItem('staff_user');
                navigate('/staff/login');
            }
        } finally {
            setIsLoadingTables(false);
        }
    };

    const fetchBills = async () => {
        setIsLoadingBills(true);
        try {
            const token = getToken();
            if (!token) return;

            const res = await axiosInstance.get('/bills', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = res.data?.data || res.data;
            const billsList = Array.isArray(data) ? data : [];
            billsList.sort((a, b) => new Date(b.issuedAt || b.createdAt) - new Date(a.issuedAt || a.createdAt));
            setBills(billsList);
        } catch (err) {
            console.error("❌ Lỗi tải bills:", err);
            showNotification('Không thể tải lịch sử hóa đơn', 'error');
        } finally {
            setIsLoadingBills(false);
        }
    };

    useEffect(() => {
        setProducts(contextProducts || []);
        if (contextTables?.length > 0) {
            setTables(contextTables);
        } else {
            fetchTables();
        }
    }, [contextProducts, contextTables]);

    const refreshTables = async () => {
        await fetchTables();
    };

    // ==================== AUTO CHECK PAYMENT STATUS ====================
    const startAutoCheckPayment = useCallback(() => {
        if (autoCheckInterval) {
            clearInterval(autoCheckInterval);
        }

        console.log("🔍 Bắt đầu tự động kiểm tra thanh toán...");

        const interval = setInterval(async () => {
            if (paymentDetected || paymentSuccess || !transactionId) {
                clearInterval(interval);
                return;
            }

            await checkPaymentStatusAPI();
        }, 3000); // Check mỗi 3 giây

        setAutoCheckInterval(interval);

        // Cleanup
        return () => clearInterval(interval);
    }, [transactionId, paymentDetected, paymentSuccess, pendingOrderData]);

    // Trong StaffPage.jsx, sửa hàm checkPaymentStatusAPI:

    const checkPaymentStatusAPI = async () => {
        if (!transactionId || !pendingOrderData || paymentDetected) {
            return;
        }

        try {
            setCheckingPayment(true);
            const token = getToken();

            // Gọi API kiểm tra thanh toán
            const response = await axiosInstance.get(
                `/payments/check/${transactionId}`,
                {
                    headers: { 'Authorization': `Bearer ${token}` },
                    params: {
                        method: paymentMethod,
                        amount: pendingOrderData.total
                    }
                }
            );

            const data = response.data;
            console.log("📥 Payment Check Result:", data);

            if (data.status === "PAID") {
                // ✅ PHÁT HIỆN THANH TOÁN THÀNH CÔNG!
                console.log("🎉 Đã phát hiện thanh toán thành công!");

                setPaymentDetected(true);
                setPaymentStatus("PAID");
                setPaymentResponse(data);

                // Stop auto check
                if (autoCheckInterval) {
                    clearInterval(autoCheckInterval);
                    setAutoCheckInterval(null);
                }

                // Show BIG notification
                showNotification(
                    `💰 ĐÃ NHẬN ${data.amount.toLocaleString('vi-VN')}đ TỪ KHÁCH HÀNG!`,
                    "success"
                );

                // Play success sound
                playSuccessSound();

                // Tự động kéo slider sau 2 giây
                setTimeout(() => {
                    autoSlideToComplete();
                }, 2000);

            } else if (data.status === "AMOUNT_MISMATCH") {
                showNotification('⚠️ Số tiền không khớp! Vui lòng kiểm tra lại.', 'error');
            } else if (data.status === "PENDING") {
                // Vẫn đang chờ, hiển thị hint nếu có
                if (data.hint) {
                    console.log("💡 Hint:", data.hint);
                }
            }

        } catch (err) {
            console.error("❌ Lỗi check payment API:", err);
            if (err.response?.status !== 404) {
                // Không show notification cho lỗi 404 (chưa có giao dịch)
                showNotification('Lỗi kết nối kiểm tra thanh toán', 'error');
            }
        } finally {
            setCheckingPayment(false);
        }
    };

    // Hàm phát âm thanh thông báo
    const playSuccessSound = () => {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 800;
            oscillator.type = 'sine';

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (e) {
            console.log("⚠️ Không thể phát âm thanh:", e);
        }
    };

    // Tự động kéo slider khi phát hiện thanh toán
    const autoSlideToComplete = () => {
        const container = containerRef.current;
        const slider = slideRef.current;

        if (!container || !slider) {
            handlePaymentComplete();
            return;
        }

        const maxSlide = container.offsetWidth - slider.offsetWidth;
        let currentPos = 0;
        const duration = 800; // 0.8 giây
        const steps = 60;
        const increment = maxSlide / steps;
        const stepDuration = duration / steps;

        const animate = () => {
            currentPos += increment;

            if (currentPos >= maxSlide) {
                setSlidePosition(maxSlide);
                setTimeout(() => handlePaymentComplete(), 300);
            } else {
                setSlidePosition(currentPos);
                setTimeout(animate, stepDuration);
            }
        };

        animate();
    };

    // Cleanup interval khi đóng modal
    useEffect(() => {
        if (!showPaymentModal && autoCheckInterval) {
            clearInterval(autoCheckInterval);
            setAutoCheckInterval(null);
        }
    }, [showPaymentModal]);

    // ==================== CART MANAGEMENT ====================
    const handleAddToCart = (product) => {
        addToCart(product);
        showNotification(`Đã thêm "${product.name}" vào giỏ hàng`, "success");
    };

    const handleUpdateQuantity = (id, newQuantity) => {
        if (newQuantity <= 0) removeFromCart(id);
        else updateQuantity(id, newQuantity);
    };

    // ==================== PAYMENT QR GENERATION ====================
    // Trong StaffPage.jsx, sửa hàm generateQRCode:

    const generateQRCode = async (method, orderData) => {
        try {
            const token = getToken();

            if (method === "MOMO") {
                // Gọi API tạo MoMo QR thật
                const response = await axiosInstance.post('/payments/momo/create', {
                    amount: orderData.total,
                    orderInfo: `Order_${orderData.orderId}`,
                    billId: orderData.orderId
                }, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                // MoMo sẽ trả về QR URL riêng
                return {
                    qrUrl: response.data.paymentUrl || createMoMoQR(orderData.total, orderData.orderId),
                    transactionId: response.data.transactionId || `MOMO_${Date.now()}`
                };

            } else if (method === "VNPAY") {
                // Gọi API VNPay
                const response = await axiosInstance.post('/payments/vnpay/create', {
                    amount: orderData.total,
                    orderInfo: `Order_${orderData.orderId}`,
                    billId: orderData.orderId
                }, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                return {
                    qrUrl: response.data.paymentUrl || createVNPayQR(orderData.total, orderData.orderId),
                    transactionId: response.data.transactionId || `VNPAY_${Date.now()}`
                };

            } else if (method === "PAYOS") {
                // PayOS dùng VietQR
                return {
                    qrUrl: createVietQR(orderData.total, orderData.orderId, "PayOS"),
                    transactionId: `PAYOS_${Date.now()}`
                };
            }

            // Fallback
            return {
                qrUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`Payment ${orderData.total}VND - Order ${orderData.orderId}`)}`,
                transactionId: `${method}_${Date.now()}`
            };

        } catch (err) {
            console.error("❌ Lỗi tạo QR:", err);

            // Fallback QR codes cho từng phương thức
            switch (method) {
                case "MOMO":
                    return {
                        qrUrl: createMoMoQR(orderData.total, orderData.orderId),
                        transactionId: `MOMO_${Date.now()}`
                    };
                case "VNPAY":
                    return {
                        qrUrl: createVNPayQR(orderData.total, orderData.orderId),
                        transactionId: `VNPAY_${Date.now()}`
                    };
                case "PAYOS":
                    return {
                        qrUrl: createVietQR(orderData.total, orderData.orderId, "PayOS"),
                        transactionId: `PAYOS_${Date.now()}`
                    };
                default:
                    return {
                        qrUrl: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`Payment ${orderData.total}VND`)}`,
                        transactionId: `${method}_${Date.now()}`
                    };
            }
        }
    };

    // Helper functions cho từng loại QR
    const createMoMoQR = (amount, orderId) => {
        // Format MoMo QR: Số điện thoại + số tiền + nội dung
        const momoPhone = "0328778198"; // Thay bằng số MoMo thật của bạn
        const note = `Order_${orderId}`;
        const momoData = `2|99|${momoPhone}|||0|0|${amount}|${note}`;
        return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&format=png&data=${encodeURIComponent(momoData)}`;
    };

    const createVNPayQR = (amount, orderId) => {
        // VNPay thường dùng URL payment, không phải QR trực tiếp
        // Hoặc có thể dùng VietQR cho ngân hàng
        const bank = "TPBANK";
        const account = "0328778198"; // Thay bằng số tài khoản thật
        return `https://img.vietqr.io/image/${bank}-${account}-compact.png?amount=${amount}&addInfo=Order_${orderId}`;
    };

    const createVietQR = (amount, orderId, method) => {
        // VietQR chung cho các ngân hàng
        const bank = "TPBANK";
        const account = "0328778198"; // Thay bằng số tài khoản thật
        const accountName = "FOOD AND DRINK";
        return `https://img.vietqr.io/image/${bank}-${account}-compact.png?amount=${amount}&addInfo=${method}_Order_${orderId}&accountName=${encodeURIComponent(accountName)}`;
    };

    // ==================== SLIDE TO PAY ====================
    const handleMouseDown = (e) => {
        if (paymentSuccess || isProcessingPayment) return;

        if (paymentMethod === "CASH") {
            const received = parseFloat(receivedAmount);
            if (!received || received < pendingOrderData?.total) {
                showNotification("Vui lòng nhập số tiền khách đưa hợp lệ!", "error");
                return;
            }
        }

        if (["VNPAY", "MOMO", "PAYOS"].includes(paymentMethod) && !qrCodeUrl) {
            showNotification("Đang tạo mã QR, vui lòng đợi...", "error");
            return;
        }

        setIsDragging(true);
        e.preventDefault();
    };

    const handleMouseMove = (e) => {
        if (!isDragging || paymentSuccess) return;

        const container = containerRef.current;
        const slider = slideRef.current;
        if (!container || !slider) return;

        const containerRect = container.getBoundingClientRect();
        const sliderWidth = slider.offsetWidth;
        const maxSlide = containerRect.width - sliderWidth;

        let clientX;
        if (e.type === 'mousemove') {
            clientX = e.clientX;
        } else if (e.type === 'touchmove') {
            clientX = e.touches[0].clientX;
        }

        let newPosition = clientX - containerRect.left - (sliderWidth / 2);
        newPosition = Math.max(0, Math.min(newPosition, maxSlide));
        setSlidePosition(newPosition);

        if (newPosition >= maxSlide * 0.95) {
            setIsDragging(false);
            handlePaymentComplete();
        }
    };

    const handleMouseUp = () => {
        if (paymentSuccess) return;
        setIsDragging(false);
        const container = containerRef.current;
        const slider = slideRef.current;
        if (container && slider) {
            const maxSlide = container.offsetWidth - slider.offsetWidth;
            if (slidePosition < maxSlide * 0.95) {
                setSlidePosition(0);
            }
        }
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            window.addEventListener('touchmove', handleMouseMove);
            window.addEventListener('touchend', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            window.removeEventListener('touchmove', handleMouseMove);
            window.removeEventListener('touchend', handleMouseUp);
        };
    }, [isDragging, slidePosition, paymentSuccess]);

    // ==================== CREATE ORDER ====================
    const handleCreateOrder = async () => {
        const token = getToken();

        if (!token || !user?.username) {
            showNotification("Phiên đăng nhập hết hạn!", "error");
            navigate("/staff/login");
            return;
        }

        if (!selectedTable) {
            showNotification("Chưa chọn bàn!", "error");
            return;
        }

        if (cart.length === 0) {
            showNotification("Giỏ hàng trống!", "error");
            return;
        }

        if (selectedTable.status !== "FREE") {
            showNotification("Bàn đã có khách!", "error");
            return;
        }

        setIsCreatingOrder(true);

        try {
            const orderPayload = {
                tableId: selectedTable.id,
                totalAmount: cartTotal,
                status: "PENDING",
                customerName: customerName?.trim() || "Khách lẻ",
                notes: `Nhân viên: ${user.username || user.fullName}`
            };

            const orderRes = await axiosInstance.post("/orders", orderPayload, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const order = orderRes.data?.data || orderRes.data;

            if (!order?.id) {
                throw new Error("Server không trả về ID đơn hàng");
            }

            // Thêm order items
            for (const item of cart) {
                await axiosInstance.post("/order-items", {
                    orderId: order.id,
                    productId: item.id,
                    quantity: item.quantity,
                    price: item.price
                }, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            }

            // Cập nhật bàn thành OCCUPIED
            await axiosInstance.put(`/tables/${selectedTable.id}`, {
                number: selectedTable.number,
                capacity: selectedTable.capacity,
                status: "OCCUPIED"
            }, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            setPendingOrderData({
                orderId: order.id,
                table: { ...selectedTable },
                customer: { name: customerName || "Khách lẻ" },
                items: [...cart],
                total: cartTotal
            });

            setShowPaymentModal(true);

            showNotification("Đơn hàng đã được tạo thành công!", "success");

        } catch (err) {
            console.error("❌ Lỗi tạo đơn hàng:", err);
            showNotification("Không thể tạo đơn hàng: " + (err.response?.data?.message || err.message), "error");
            await refreshTables();
        } finally {
            setIsCreatingOrder(false);
        }
    };

    // ==================== HANDLE PAYMENT ====================
    const handlePaymentComplete = async () => {
        if (paymentSuccess || isProcessingPayment) return;

        setPaymentSuccess(true);
        setIsProcessingPayment(true);

        // Stop auto check
        if (autoCheckInterval) {
            clearInterval(autoCheckInterval);
        }

        try {
            const token = getToken();
            let finalTransactionId = transactionId;
            let finalStatus = "PAID";

            // Nếu là payment QR, kiểm tra lại lần cuối
            if (["VNPAY", "MOMO", "PAYOS"].includes(paymentMethod)) {
                setCheckingPayment(true);

                try {
                    const response = await axiosInstance.get(
                        `/payments/check/${transactionId}`,
                        {
                            headers: { 'Authorization': `Bearer ${token}` },
                            params: {
                                method: paymentMethod,
                                amount: pendingOrderData.total
                            }
                        }
                    );

                    const data = response.data;
                    if (data.status !== "PAID") {
                        showNotification(`Thanh toán chưa hoàn tất! ${data.message || ""}`, "error");
                        resetSlider();
                        setIsProcessingPayment(false);
                        return;
                    }

                    finalStatus = data.status;
                } catch (err) {
                    console.error("❌ Lỗi verify payment:", err);
                    showNotification("Không thể xác minh thanh toán!", "error");
                    resetSlider();
                    setIsProcessingPayment(false);
                    return;
                } finally {
                    setCheckingPayment(false);
                }
            }

            // Tạo bill trong database
            try {
                const billPayload = {
                    orderId: pendingOrderData.orderId,
                    totalAmount: pendingOrderData.total,
                    paymentMethod: paymentMethod,
                    paymentStatus: finalStatus,
                    transactionId: finalTransactionId,
                    issuedAt: new Date().toISOString(),
                    notes: `Bàn ${pendingOrderData.table.number} - ${pendingOrderData.customer.name}\nNV: ${user.username || user.fullName}\nPT: ${getPaymentMethodName(paymentMethod)}`
                };

                await axiosInstance.post("/bills", billPayload, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
            } catch (billErr) {
                console.error("⚠️ Không thể lưu bill:", billErr);
                // Vẫn tiếp tục dù có lỗi lưu bill
            }

            // Xuất hóa đơn
            await exportBillToPDF(pendingOrderData, paymentMethod, {
                received: paymentMethod === "CASH" ? parseFloat(receivedAmount) : null,
                change: paymentMethod === "CASH" ? parseFloat(receivedAmount) - pendingOrderData.total : null,
                transactionId: finalTransactionId
            });

            // Cập nhật bàn về FREE sau 2 giây
            setTimeout(async () => {
                try {
                    await axiosInstance.put(`/tables/${pendingOrderData.table.id}`, {
                        number: pendingOrderData.table.number,
                        capacity: pendingOrderData.table.capacity,
                        status: "FREE"
                    }, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                } catch (err) {
                    console.error("⚠️ Không thể cập nhật bàn:", err);
                }
            }, 2000);

            // Hiển thị thông báo thành công
            setTimeout(() => {
                const changeAmount = paymentMethod === "CASH"
                    ? (parseFloat(receivedAmount) - pendingOrderData.total).toLocaleString('vi-VN')
                    : null;

                showNotification(
                    paymentMethod === "CASH"
                        ? `💵 Thanh toán thành công! Tiền thừa: ${changeAmount}đ`
                        : `✅ Thanh toán thành công! Mã GD: ${finalTransactionId}`,
                    "success"
                );

                // Reset tất cả state
                clearCart();
                setSelectedTable(null);
                setCustomerName("");
                setShowPaymentModal(false);
                setPendingOrderData(null);
                setReceivedAmount("");
                setPaymentMethod("CASH");
                resetSlider();
                setQrCodeUrl("");
                setPaymentStatus("PENDING");
                setTransactionId("");
                setPaymentDetected(false);
                setPaymentResponse(null);

                refreshTables();
            }, 500);

        } catch (err) {
            console.error("❌ Lỗi thanh toán:", err);
            showNotification("Thanh toán thất bại: " + (err.response?.data?.message || err.message), "error");
            resetSlider();
        } finally {
            setIsProcessingPayment(false);
        }
    };

    const resetSlider = () => {
        setSlidePosition(0);
        setPaymentSuccess(false);
        setIsDragging(false);
        setPaymentDetected(false);
    };

    const getPaymentMethodName = (method) => {
        const names = {
            CASH: "Tiền mặt",
            VNPAY: "VNPay",
            MOMO: "MoMo",
            PAYOS: "PayOS"
        };
        return names[method] || method;
    };

    // ==================== EXPORT BILL ====================
    const exportBillToPDF = async (orderData, method, paymentInfo) => {
        try {
            const token = getToken();
            const res = await axiosInstance.get(`/order-items/order/${orderData.orderId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = res.data?.data || res.data;
            const orderItems = Array.isArray(data) ? data : [];

            let total = 0;
            const itemsHTML = orderItems.map((item, i) => {
                const productName = item.productName || item.product?.name || "N/A";
                const quantity = item.quantity || 0;
                const price = item.price || 0;
                const amount = quantity * price;
                total += amount;

                return `
                    <tr>
                        <td style="text-align: center; padding: 10px; border-bottom: 1px solid #e5e7eb;">${i + 1}</td>
                        <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${productName}</td>
                        <td style="text-align: center; padding: 10px; border-bottom: 1px solid #e5e7eb;">${quantity}</td>
                        <td style="text-align: right; padding: 10px; border-bottom: 1px solid #e5e7eb;">${price.toLocaleString("vi-VN")}đ</td>
                        <td style="text-align: right; padding: 10px; border-bottom: 1px solid #e5e7eb;"><strong>${amount.toLocaleString("vi-VN")}đ</strong></td>
                    </tr>
                `;
            }).join('');

            const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Hóa đơn #${orderData.orderId}</title>
    <style>
        @page { size: A4; margin: 20mm; }
        body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            padding: 20px;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 3px solid #d97706;
            padding-bottom: 15px;
        }
        .header h1 {
            color: #d97706;
            margin: 0;
            font-size: 32px;
        }
        .header h2 {
            color: #666;
            margin: 10px 0 0 0;
            font-size: 18px;
            font-weight: normal;
        }
        .info-section {
            margin: 25px 0;
            background: #f9fafb;
            padding: 20px;
            border-radius: 8px;
        }
        .info-section h3 {
            background: #d97706;
            color: white;
            padding: 10px;
            margin: -20px -20px 15px -20px;
            border-radius: 8px 8px 0 0;
            font-size: 16px;
        }
        .info-row {
            padding: 8px 0;
            display: flex;
            justify-content: space-between;
            border-bottom: 1px dashed #ddd;
        }
        .info-row:last-child {
            border-bottom: none;
        }
        .info-label {
            font-weight: bold;
            color: #555;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 25px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        th {
            background: #d97706;
            color: white;
            padding: 15px 10px;
            text-align: left;
            font-weight: bold;
        }
        td {
            padding: 12px 10px;
            border-bottom: 1px solid #e5e7eb;
        }
        .total-section {
            margin-top: 30px;
            padding: 25px;
            background: linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%);
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .total-row {
            display: flex;
            justify-content: space-between;
            padding: 15px 0;
            font-size: 28px;
            font-weight: bold;
            color: #d97706;
        }
        .payment-info {
            margin-top: 25px;
            padding: 20px;
            background: #ecfdf5;
            border: 3px solid #10b981;
            border-radius: 10px;
        }
        .payment-info h3 {
            color: #059669;
            margin: 0 0 15px 0;
            font-size: 18px;
        }
        .footer {
            text-align: center;
            margin-top: 50px;
            padding-top: 25px;
            border-top: 3px solid #d97706;
            color: #666;
        }
        .footer p {
            margin: 8px 0;
        }
        @media print {
            body { padding: 10mm; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>☕ FOOD AND DRINK</h1>
        <h2>HÓA ĐƠN THANH TOÁN</h2>
    </div>

    <div class="info-section">
        <h3>📋 THÔNG TIN ĐƠN HÀNG</h3>
        <div class="info-row">
            <span class="info-label">Mã đơn hàng:</span>
            <span><strong>#${orderData.orderId}</strong></span>
        </div>
        <div class="info-row">
            <span class="info-label">Ngày tạo:</span>
            <span>${new Date().toLocaleString("vi-VN")}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Bàn:</span>
            <span>Bàn ${orderData.table.number}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Khách hàng:</span>
            <span>${orderData.customer.name}</span>
        </div>
        <div class="info-row">
            <span class="info-label">Nhân viên:</span>
            <span>${user.username || user.fullName}</span>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th style="width: 50px; text-align: center;">STT</th>
                <th>Tên món</th>
                <th style="width: 80px; text-align: center;">SL</th>
                <th style="width: 120px; text-align: right;">Đơn giá</th>
                <th style="width: 140px; text-align: right;">Thành tiền</th>
            </tr>
        </thead>
        <tbody>
            ${itemsHTML}
        </tbody>
    </table>

    <div class="total-section">
        <div class="total-row">
            <span>TỔNG CỘNG:</span>
            <span>${total.toLocaleString("vi-VN")}đ</span>
        </div>
    </div>

    <div class="payment-info">
        <h3>✓ THÔNG TIN THANH TOÁN</h3>
        <div class="info-row">
            <span class="info-label">Phương thức:</span>
            <span><strong>${getPaymentMethodName(method)}</strong></span>
        </div>
        <div class="info-row">
            <span class="info-label">Trạng thái:</span>
            <span style="color: #059669; font-weight: bold;">✓ Đã thanh toán</span>
        </div>
        ${method === 'CASH' ? `
        <div class="info-row">
            <span class="info-label">Khách đưa:</span>
            <span>${paymentInfo.received?.toLocaleString("vi-VN")}đ</span>
        </div>
        <div class="info-row">
            <span class="info-label">Tiền thừa:</span>
            <span style="color: #059669; font-weight: bold; font-size: 18px;">${paymentInfo.change?.toLocaleString("vi-VN")}đ</span>
        </div>
        ` : `
        <div class="info-row">
            <span class="info-label">Mã giao dịch:</span>
            <span><code style="background: #fff; padding: 4px 8px; border-radius: 4px;">${paymentInfo.transactionId}</code></span>
        </div>
        `}
        ${paymentResponse?.transactionTime ? `
        <div class="info-row">
            <span class="info-label">Thời gian:</span>
            <span>${new Date(paymentResponse.transactionTime).toLocaleString("vi-VN")}</span>
        </div>
        ` : ''}
    </div>

    <div class="footer">
        <p style="font-size: 18px; font-weight: bold; color: #d97706;">Cảm ơn quý khách! Hẹn gặp lại! 🙏</p>
        <p style="font-size: 14px; margin-top: 10px;">FOOD AND DRINK - Dịch vụ chuyên nghiệp, chất lượng</p>
        <p style="font-size: 12px; color: #999;">Hotline: 0328778198 | Email: ngovantai291@gmail.com</p>
    </div>

    <div class="no-print" style="margin-top: 40px; text-align: center; padding: 20px; background: #f3f4f6; border-radius: 10px;">
        <button onclick="window.print()" style="
            background: #d97706;
            color: white;
            border: none;
            padding: 15px 40px;
            font-size: 16px;
            font-weight: bold;
            border-radius: 8px;
            cursor: pointer;
            margin-right: 15px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        ">🖨️ In hóa đơn / Lưu PDF</button>
        <button onclick="window.close()" style="
            background: #6b7280;
            color: white;
            border: none;
            padding: 15px 40px;
            font-size: 16px;
            font-weight: bold;
            border-radius: 8px;
            cursor: pointer;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        ">✕ Đóng</button>
    </div>
</body>
</html>
            `;

            const printWindow = window.open('', '_blank');

            if (printWindow && !printWindow.closed) {
                printWindow.document.write(html);
                printWindow.document.close();
            } else {
                const blob = new Blob([html], { type: 'text/html' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `HoaDon_Ban${orderData.table.number}_${orderData.orderId}_${Date.now()}.html`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }

        } catch (err) {
            console.error("❌ Lỗi xuất hóa đơn:", err);
            showNotification("Không thể xuất hóa đơn: " + err.message, "error");
        }
    };

    // ==================== PAYMENT METHOD CHANGE ====================
    const handlePaymentMethodChange = async (method) => {
        setPaymentMethod(method);
        setQrCodeUrl("");
        setTransactionId("");
        setPaymentStatus("PENDING");
        setPaymentDetected(false);
        setPaymentResponse(null);

        // Stop previous auto check
        if (autoCheckInterval) {
            clearInterval(autoCheckInterval);
            setAutoCheckInterval(null);
        }

        if (["VNPAY", "MOMO", "PAYOS"].includes(method) && pendingOrderData) {
            try {
                // Tạo QR code từ API
                const result = await generateQRCode(method, pendingOrderData);
                setQrCodeUrl(result.qrUrl);
                setTransactionId(result.transactionId);

                // Bắt đầu tự động kiểm tra thanh toán sau khi có QR
                setTimeout(() => {
                    startAutoCheckPayment();
                }, 1000);

                showNotification("Mã QR đã được tạo! Hệ thống đang tự động kiểm tra thanh toán...", "success");

            } catch (err) {
                console.error("❌ Lỗi tạo QR:", err);
                showNotification("Không thể tạo mã QR thanh toán!", "error");
            }
        }
    };

    // ==================== LOGOUT ====================
    const handleLogout = () => {
        if (!window.confirm("Bạn có chắc muốn đăng xuất?")) return;
        localStorage.removeItem("staff_token");
        localStorage.removeItem("staff_user");
        navigate("/staff/login");
    };

    // ==================== FILTER LOGIC ====================
    const categories = [
        "Tất cả",
        ...new Set(products.map((p) => p.category?.name).filter(Boolean)),
    ];

    const filteredProducts = products.filter((p) => {
        const matchSearch = p.name?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchCat = selectedCategory === "Tất cả" || p.category?.name === selectedCategory;
        return matchSearch && matchCat;
    });

    const sliderProgress = containerRef.current && slideRef.current
        ? (slidePosition / (containerRef.current.offsetWidth - slideRef.current.offsetWidth)) * 100
        : 0;

    // ==================== RENDER ====================
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-950 flex">
            {/* LEFT PANEL - Products */}
            <div className="flex-1 p-6 overflow-y-auto h-screen">
                <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-2xl p-6 mb-6 flex items-center justify-between shadow-2xl border border-gray-700">
                    <div>
                        <h1 className="text-3xl font-bold text-white">☕ POS FOOD AND DRINK</h1>
                        {user?.username && (
                            <p className="text-gray-400 text-sm mt-1 flex items-center gap-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                Chào {user.username || user.fullName}
                            </p>
                        )}
                    </div>
                    {getToken() && (
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate('/staff/tables')}
                                className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-5 py-2.5 rounded-xl transition-all duration-300 shadow-lg hover:shadow-purple-500/20"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                <span className="font-semibold">Quản lý bàn</span>
                            </button>
                            <button
                                onClick={() => {
                                    setShowBillsModal(true);
                                    fetchBills();
                                }}
                                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-5 py-2.5 rounded-xl transition-all duration-300 shadow-lg hover:shadow-blue-500/20"
                            >
                                <History className="w-5 h-5" />
                                <span className="font-semibold">Lịch sử</span>
                            </button>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white px-5 py-2.5 rounded-xl transition-all duration-300 shadow-lg hover:shadow-red-500/20"
                            >
                                <LogOut className="w-5 h-5" />
                                <span className="font-semibold">Đăng xuất</span>
                            </button>
                        </div>
                    )}
                </div>

                <div className="mb-6 space-y-4">
                    <div className="relative">
                        <Search className="absolute left-4 top-4 text-gray-400 w-5 h-5" />
                        <input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="🔍 Tìm kiếm sản phẩm..."
                            className="w-full bg-gray-800 text-white pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-700 focus:border-amber-500 outline-none transition-colors"
                        />
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-5 py-2.5 rounded-xl whitespace-nowrap transition-all duration-300 shadow-lg ${selectedCategory === cat
                                    ? "bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-amber-500/30"
                                    : "bg-gray-800 text-gray-300 hover:bg-gray-700 hover:shadow-lg"
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filteredProducts.map((product) => (
                        <button
                            key={product.id}
                            onClick={() => handleAddToCart(product)}
                            disabled={!product.stockQuantity}
                            className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-4 hover:from-gray-700 hover:to-gray-800 text-left disabled:opacity-50 transition-all duration-300 shadow-lg hover:shadow-xl border border-gray-700 hover:border-amber-500/30"
                        >
                            <div className="aspect-square bg-gray-700/50 rounded-xl mb-4 overflow-hidden group-hover:scale-[1.02] transition-transform duration-300">
                                {product.imageUrl ? (
                                    <img
                                        src={product.imageUrl}
                                        alt={product.name}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://placehold.co/400x400/374151/9ca3af?text=No+Image';
                                        }}
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">
                                        No Image
                                    </div>
                                )}
                            </div>
                            <h3 className="text-white font-semibold mb-1 line-clamp-2 group-hover:text-amber-100 transition-colors">
                                {product.name}
                            </h3>
                            <p className="text-amber-500 font-bold text-lg">
                                {product.price?.toLocaleString("vi-VN")}đ
                            </p>
                            <p className={`text-sm mt-1 ${product.stockQuantity > 0 ? "text-gray-500" : "text-red-500"}`}>
                                {product.stockQuantity > 0 ? `📦 Còn: ${product.stockQuantity}` : "❌ Hết hàng"}
                            </p>
                        </button>
                    ))}
                </div>
            </div>

            {/* RIGHT PANEL - Cart & Tables */}
            <div className="w-[400px] bg-gradient-to-b from-gray-800 to-gray-900 flex flex-col max-h-screen border-l border-gray-700 shadow-2xl">
                <div className="flex-1 overflow-y-auto p-6 pb-4">
                    <div className="mb-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-white font-bold text-xl flex items-center gap-2">
                                <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
                                Danh sách bàn
                            </h2>
                            <button
                                onClick={refreshTables}
                                disabled={isLoadingTables}
                                className="text-amber-500 hover:text-amber-400 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm font-semibold"
                            >
                                {isLoadingTables ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Đang tải...
                                    </>
                                ) : (
                                    "🔄 Làm mới"
                                )}
                            </button>
                        </div>

                        <div className="grid grid-cols-3 gap-3 mb-6">
                            {tables.map((table) => (
                                <button
                                    key={table.id}
                                    onClick={() => {
                                        if (table.status !== "FREE") {
                                            showNotification("Bàn đang có khách!", "error");
                                            return;
                                        }
                                        setSelectedTable(table);
                                    }}
                                    className={`p-4 rounded-xl text-center transition-all duration-300 shadow-lg ${table.status === "FREE"
                                        ? selectedTable?.id === table.id
                                            ? "bg-gradient-to-br from-amber-600 to-orange-600 shadow-amber-500/30"
                                            : "bg-gradient-to-br from-green-700 to-emerald-800 hover:from-green-600 hover:to-emerald-700"
                                        : "bg-gradient-to-br from-gray-700 to-gray-800 text-gray-400 cursor-not-allowed"
                                        } text-white`}
                                >
                                    <div className="font-bold text-lg">Bàn {table.number}</div>
                                    <div className="text-xs mt-2 px-2 py-1 rounded-full bg-black/30 inline-block">
                                        {table.status === "FREE" ? "🟢 Trống" : "🔴 Bận"}
                                    </div>
                                </button>
                            ))}
                        </div>

                        {selectedTable && (
                            <div className="bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl p-4 border border-gray-600 shadow-lg">
                                <p className="text-white font-semibold mb-3 text-sm flex items-center gap-2">
                                    <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                                    Bàn {selectedTable.number} đang chọn
                                </p>
                                <input
                                    placeholder="👤 Tên khách hàng (tùy chọn)"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    className="w-full bg-gray-600/50 text-white px-4 py-3 rounded-lg border border-gray-500 focus:border-amber-500 outline-none transition-colors"
                                />
                            </div>
                        )}
                    </div>

                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-white font-bold text-xl flex items-center gap-2">
                                <ShoppingCart className="w-6 h-6" />
                                Đơn hàng ({cart.length})
                            </h2>
                            {cart.length > 0 && (
                                <button
                                    onClick={() => {
                                        if (window.confirm(`Xóa tất cả ${cart.length} món trong giỏ hàng?`)) {
                                            clearCart();
                                            showNotification("Đã xóa tất cả món khỏi giỏ hàng", "success");
                                        }
                                    }}
                                    className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-semibold transition-colors shadow-lg"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Xóa tất cả
                                </button>
                            )}
                        </div>

                        {cart.length === 0 ? (
                            <div className="text-center py-12 bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-2xl border border-gray-700">
                                <ShoppingCart className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                                <p className="text-gray-400">Chưa có món nào trong giỏ hàng</p>
                            </div>
                        ) : (
                            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                                {cart.map((item) => (
                                    <div key={item.id} className="bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl p-4 border border-gray-600 shadow-lg hover:border-amber-500/30 transition-colors">
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <h3 className="text-white font-semibold text-sm line-clamp-2">
                                                    {item.name}
                                                </h3>
                                                <p className="text-amber-500 font-bold text-lg">
                                                    {item.price?.toLocaleString("vi-VN")}đ
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => removeFromCart(item.id)}
                                                className="text-red-400 hover:text-red-300 transition-colors p-1 hover:bg-red-500/10 rounded-lg"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                                                className="bg-gray-600 hover:bg-gray-500 text-white w-8 h-8 rounded-lg flex items-center justify-center transition-colors shadow-lg"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <span className="text-white font-bold text-lg w-12 text-center bg-gray-600/50 py-1.5 rounded-lg">
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                                                className="bg-gray-600 hover:bg-gray-500 text-white w-8 h-8 rounded-lg flex items-center justify-center transition-colors shadow-lg"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                            <span className="text-gray-300 ml-auto font-semibold text-lg">
                                                {(item.quantity * item.price).toLocaleString("vi-VN")}đ
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-6 pt-0 border-t border-gray-700 bg-gradient-to-t from-gray-900 to-transparent">
                    <div className="bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl p-5 mb-5 border border-gray-600 shadow-xl">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-gray-400">Tạm tính:</span>
                            <span className="text-white font-semibold text-lg">
                                {cartTotal.toLocaleString("vi-VN")}đ
                            </span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-white font-bold text-xl">Tổng cộng:</span>
                            <span className="text-amber-500 font-bold text-2xl">
                                {cartTotal.toLocaleString("vi-VN")}đ
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={handleCreateOrder}
                        disabled={isCreatingOrder || cart.length === 0 || !selectedTable}
                        className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition-all duration-300 shadow-lg hover:shadow-amber-500/30 flex items-center justify-center gap-3 text-lg"
                    >
                        {isCreatingOrder ? (
                            <>
                                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Đang xử lý...
                            </>
                        ) : (
                            <>
                                <CreditCard className="w-6 h-6" />
                                Tạo đơn & Thanh toán
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* PAYMENT MODAL WITH AUTO DETECTION */}
            {showPaymentModal && pendingOrderData && (
                <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-700">
                        <div className="p-5 border-b border-gray-700 flex justify-between items-center flex-shrink-0 bg-gradient-to-r from-amber-600 to-orange-600 rounded-t-2xl">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <Sparkles className="w-5 h-5" />
                                Thanh toán
                            </h2>
                            <button
                                onClick={async () => {
                                    if (window.confirm("Hủy thanh toán? Bàn sẽ được giải phóng và đơn hàng sẽ bị hủy.")) {
                                        try {
                                            const token = getToken();

                                            // Stop auto check
                                            if (autoCheckInterval) {
                                                clearInterval(autoCheckInterval);
                                            }

                                            // Delete order
                                            if (pendingOrderData?.orderId) {
                                                try {
                                                    await axiosInstance.delete(`/orders/${pendingOrderData.orderId}`, {
                                                        headers: { 'Authorization': `Bearer ${token}` }
                                                    });
                                                } catch (err) {
                                                    console.error("⚠️ Không thể xóa order:", err);
                                                }
                                            }

                                            // Reset table status
                                            if (pendingOrderData?.table?.id) {
                                                try {
                                                    await axiosInstance.put(`/tables/${pendingOrderData.table.id}`, {
                                                        number: pendingOrderData.table.number,
                                                        capacity: pendingOrderData.table.capacity,
                                                        status: "FREE"
                                                    }, {
                                                        headers: { 'Authorization': `Bearer ${token}` }
                                                    });
                                                } catch (err) {
                                                    console.error("⚠️ Không thể reset bàn:", err);
                                                }
                                            }

                                            // Reset UI states
                                            setShowPaymentModal(false);
                                            setPendingOrderData(null);
                                            setReceivedAmount("");
                                            setPaymentMethod("CASH");
                                            setQrCodeUrl("");
                                            setTransactionId("");
                                            setPaymentDetected(false);
                                            resetSlider();
                                            clearCart();
                                            setSelectedTable(null);
                                            setCustomerName("");

                                            await refreshTables();

                                            showNotification("Đã hủy thanh toán và giải phóng bàn", "success");

                                        } catch (err) {
                                            console.error("❌ Lỗi hủy thanh toán:", err);
                                            showNotification("Có lỗi khi hủy: " + err.message, "error");
                                        }
                                    }
                                }}
                                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="px-5 py-5 space-y-5 flex-1 overflow-y-auto">
                            {/* Order Info */}
                            <div className="bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl p-4 border border-gray-600 shadow-lg">
                                <p className="text-gray-400 text-xs mb-1">Đơn hàng #{pendingOrderData.orderId}</p>
                                <p className="text-white font-semibold text-sm">
                                    Bàn {pendingOrderData.table.number} - {pendingOrderData.customer.name}
                                </p>
                                <p className="text-amber-500 font-bold text-3xl mt-2">
                                    {pendingOrderData.total.toLocaleString('vi-VN')}đ
                                </p>
                            </div>

                            {/* Payment Method Selection */}
                            <div>
                                <label className="text-white font-semibold block mb-4 text-sm flex items-center gap-2">
                                    <CreditCard className="w-5 h-5" />
                                    Chọn phương thức thanh toán
                                </label>
                                <div className="grid grid-cols-4 gap-3">
                                    {["CASH", "MOMO", "VNPAY", "PAYOS"].map((method) => (
                                        <button
                                            key={method}
                                            onClick={() => handlePaymentMethodChange(method)}
                                            disabled={paymentDetected}
                                            className={`p-3 rounded-xl border-2 transition-all duration-300 ${paymentMethod === method
                                                ? getMethodStyle(method, true)
                                                : "border-gray-600 bg-gray-700 hover:border-gray-500"
                                                } ${paymentDetected ? "opacity-50 cursor-not-allowed" : "hover:scale-105"}`}
                                        >
                                            {getMethodIcon(method, paymentMethod === method)}
                                            <p className={`font-medium text-center text-xs mt-1 ${paymentMethod === method ? "text-white" : "text-gray-300"}`}>
                                                {getPaymentMethodName(method)}
                                            </p>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Cash Input */}
                            {paymentMethod === "CASH" && (
                                <div className="animate-fadeIn">
                                    <label className="text-white font-semibold block mb-3 text-sm">
                                        💵 Số tiền khách đưa
                                    </label>
                                    <input
                                        type="number"
                                        value={receivedAmount}
                                        onChange={(e) => setReceivedAmount(e.target.value)}
                                        placeholder="Nhập số tiền..."
                                        className="w-full bg-gray-700 text-white px-4 py-3.5 rounded-xl border-2 border-gray-600 focus:border-amber-500 outline-none transition-colors text-lg"
                                    />
                                    {receivedAmount && parseFloat(receivedAmount) >= pendingOrderData.total && (
                                        <div className="mt-3 bg-gradient-to-r from-green-900/50 to-emerald-900/50 border-2 border-green-500 rounded-xl p-3 animate-pulse">
                                            <p className="text-green-400 font-semibold text-sm flex items-center gap-2">
                                                <CheckCircle2 className="w-5 h-5" />
                                                💎 Tiền thừa: {(parseFloat(receivedAmount) - pendingOrderData.total).toLocaleString('vi-VN')}đ
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* QR Code Display with Auto Detection */}
                            {["VNPAY", "MOMO", "PAYOS"].includes(paymentMethod) && (
                                <div className="bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl p-4 border border-gray-600 animate-fadeIn shadow-lg">
                                    {qrCodeUrl ? (
                                        <>
                                            {paymentDetected ? (
                                                // ✅ SUCCESS STATE
                                                <div className="text-center py-6 animate-scaleIn">
                                                    <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center animate-bounce shadow-xl">
                                                        <CheckCircle2 className="w-12 h-12 text-white" />
                                                    </div>
                                                    <h3 className="text-2xl font-bold text-green-400 mb-2">
                                                        💰 ĐÃ NHẬN TIỀN!
                                                    </h3>
                                                    <p className="text-gray-300 text-lg font-semibold mb-1">
                                                        {pendingOrderData.total.toLocaleString('vi-VN')}đ
                                                    </p>
                                                    <p className="text-gray-400 text-sm">
                                                        Mã GD: <code className="bg-gray-900 px-2 py-1 rounded">{transactionId}</code>
                                                    </p>
                                                    <div className="mt-4 text-amber-500 animate-pulse">
                                                        ⚡ Đang tự động hoàn tất thanh toán...
                                                    </div>
                                                </div>
                                            ) : (
                                                // 🔍 WAITING STATE - Hiển thị QR đúng loại
                                                <>
                                                    <div className="text-center mb-3">
                                                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 mb-2">
                                                            {paymentMethod === "MOMO" && <Wallet className="w-5 h-5 text-pink-500" />}
                                                            {paymentMethod === "VNPAY" && <CreditCard className="w-5 h-5 text-blue-500" />}
                                                            {paymentMethod === "PAYOS" && <QrCode className="w-5 h-5 text-green-500" />}
                                                            <span className="font-semibold text-white">
                                                                {paymentMethod === "MOMO" && "MoMo"}
                                                                {paymentMethod === "VNPAY" && "VNPay"}
                                                                {paymentMethod === "PAYOS" && "PayOS (VietQR)"}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className={`bg-white rounded-xl p-4 mb-4 ${checkingPayment ? 'animate-pulse' : ''}`}>
                                                        <img
                                                            src={qrCodeUrl}
                                                            alt="QR Code"
                                                            className="w-full h-auto max-h-64 object-contain mx-auto"
                                                            onError={(e) => {
                                                                e.target.onerror = null;
                                                                e.target.src = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`Payment ${pendingOrderData.total}VND - ${paymentMethod}`)}`;
                                                            }}
                                                        />
                                                    </div>

                                                    <div className="text-center space-y-3">
                                                        <p className="text-amber-500 font-semibold text-sm flex items-center justify-center gap-2">
                                                            <Bell className="w-4 h-4 animate-bounce" />
                                                            {paymentMethod === "MOMO" && "📱 Mở MoMo quét mã để thanh toán"}
                                                            {paymentMethod === "VNPAY" && "📱 Mở VNPay/ngân hàng quét mã"}
                                                            {paymentMethod === "PAYOS" && "📱 Mở app ngân hàng quét mã"}
                                                        </p>

                                                        <div className="bg-gray-900/50 rounded-lg p-3">
                                                            <p className="text-gray-300 text-sm">
                                                                💰 Số tiền: <span className="font-bold text-amber-500">{pendingOrderData.total.toLocaleString('vi-VN')}đ</span>
                                                            </p>
                                                            <p className="text-gray-400 text-xs mt-1">
                                                                🔑 Mã GD: <code className="bg-gray-800 px-2 py-1 rounded text-xs">{transactionId}</code>
                                                            </p>
                                                        </div>

                                                        {checkingPayment && (
                                                            <div className="mt-2 flex items-center justify-center gap-2 text-blue-400 bg-blue-900/20 rounded-xl py-2 animate-pulse">
                                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                                <span className="text-xs">🔍 Đang kiểm tra thanh toán...</span>
                                                            </div>
                                                        )}

                                                        <div className="mt-3 bg-gray-900/30 rounded-xl p-3 border border-gray-600">
                                                            <p className="text-green-400 text-xs flex items-center gap-2">
                                                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                                                ✅ Hệ thống tự động phát hiện khi bạn chuyển tiền
                                                            </p>
                                                            <p className="text-gray-500 text-xs mt-1">
                                                                ⏱️ Kiểm tra mỗi 3 giây
                                                            </p>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </>
                                    ) : (
                                        <div className="text-center py-8">
                                            <Loader2 className="w-12 h-12 text-amber-500 animate-spin mx-auto mb-3" />
                                            <p className="text-gray-400 text-sm">Đang tạo mã QR {paymentMethod}...</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Slide to Pay */}
                        <div className="p-5 border-t border-gray-700 bg-gradient-to-br from-gray-800 to-gray-900 flex-shrink-0">
                            <div className="space-y-3">
                                <p className="text-gray-400 text-xs text-center">
                                    {paymentSuccess
                                        ? "✅ Đã xác nhận thanh toán!"
                                        : paymentDetected
                                            ? "🎉 Đã phát hiện thanh toán! Đang tự động xử lý..."
                                            : "👉 Kéo sang phải để xác nhận thanh toán"
                                    }
                                </p>

                                <div
                                    ref={containerRef}
                                    className={`relative h-16 rounded-full overflow-hidden shadow-inner transition-all duration-300 ${paymentSuccess
                                        ? "bg-gradient-to-r from-green-600 to-emerald-600"
                                        : paymentDetected
                                            ? "bg-gradient-to-r from-amber-600 to-orange-600 animate-pulse"
                                            : "bg-gray-700"
                                        }`}
                                >
                                    <div
                                        className={`absolute inset-0 transition-all duration-200 ${paymentSuccess
                                            ? "bg-green-500"
                                            : paymentDetected
                                                ? "bg-amber-500"
                                                : "bg-amber-500"
                                            }`}
                                        style={{
                                            width: `${paymentSuccess ? 100 : sliderProgress}%`,
                                            opacity: paymentSuccess || paymentDetected ? 1 : 0.3
                                        }}
                                    />

                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                        <span className={`font-bold text-sm ${paymentSuccess
                                            ? "text-white"
                                            : sliderProgress > 50
                                                ? "text-white"
                                                : "text-gray-400"
                                            }`}>
                                            {paymentSuccess
                                                ? "✓ Đã thanh toán"
                                                : isProcessingPayment
                                                    ? "Đang xử lý..."
                                                    : paymentDetected
                                                        ? "Tự động xử lý..."
                                                        : "Kéo sang phải →"
                                            }
                                        </span>
                                    </div>

                                    {!paymentSuccess && !paymentDetected && (
                                        <div
                                            ref={slideRef}
                                            onMouseDown={handleMouseDown}
                                            onTouchStart={handleMouseDown}
                                            className={`absolute left-0 top-0 h-full w-16 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing transition-all duration-200 ${isDragging
                                                ? "bg-amber-400 shadow-xl shadow-amber-500/50 scale-110"
                                                : "bg-gradient-to-r from-amber-500 to-orange-500 hover:shadow-lg hover:shadow-amber-500/50"
                                                }`}
                                            style={{
                                                transform: `translateX(${slidePosition}px)`,
                                                touchAction: 'none'
                                            }}
                                        >
                                            {isProcessingPayment ? (
                                                <Loader2 className="w-6 h-6 text-white animate-spin" />
                                            ) : (
                                                <ChevronRight className="w-6 h-6 text-white" />
                                            )}
                                        </div>
                                    )}

                                    {paymentSuccess && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <CheckCircle2 className="w-8 h-8 text-white animate-bounce" />
                                        </div>
                                    )}
                                </div>

                                <p className="text-gray-500 text-xs text-center">
                                    {paymentMethod === "CASH"
                                        ? "⚠️ Nhập đủ số tiền trước khi kéo"
                                        : ["VNPAY", "MOMO", "PAYOS"].includes(paymentMethod)
                                            ? paymentDetected
                                                ? "✅ Đã phát hiện thanh toán thành công"
                                                : "🔍 Hệ thống tự động phát hiện khi khách chuyển tiền"
                                            : "Kéo để hoàn tất thanh toán"
                                    }
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* BILLS HISTORY MODAL */}
            {showBillsModal && (
                <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-700">
                        <div className="p-6 border-b border-gray-700 flex justify-between items-center flex-shrink-0 bg-gradient-to-r from-blue-600 to-blue-700 rounded-t-2xl">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <History className="w-5 h-5" />
                                Lịch sử hóa đơn
                            </h2>
                            <button
                                onClick={() => setShowBillsModal(false)}
                                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 flex-1 overflow-y-auto">
                            {isLoadingBills ? (
                                <div className="text-center py-12">
                                    <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                                    <p className="text-gray-400">Đang tải lịch sử...</p>
                                </div>
                            ) : bills.length === 0 ? (
                                <div className="text-center py-12">
                                    <CreditCard className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                                    <p className="text-gray-400">Chưa có hóa đơn nào</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {bills.map((bill) => (
                                        <div key={bill.id} className="bg-gradient-to-br from-gray-700 to-gray-800 rounded-xl p-4 hover:from-gray-600 hover:to-gray-700 transition-all duration-300 border border-gray-600 shadow-lg">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <p className="text-white font-semibold text-lg">
                                                        Hóa đơn #{bill.id}
                                                    </p>
                                                    <p className="text-gray-400 text-sm mt-1">
                                                        📅 {new Date(bill.issuedAt || bill.createdAt).toLocaleString("vi-VN")}
                                                    </p>
                                                    {bill.transactionId && (
                                                        <p className="text-gray-500 text-xs mt-2">
                                                            🔑 Mã GD: <code className="bg-gray-900 px-2 py-1 rounded text-xs">{bill.transactionId}</code>
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-amber-500 font-bold text-2xl">
                                                        {bill.totalAmount?.toLocaleString("vi-VN")}đ
                                                    </p>
                                                    <span className={`inline-block px-3 py-1.5 rounded-full text-xs font-semibold mt-2 ${bill.paymentStatus === "PAID"
                                                        ? "bg-gradient-to-r from-green-900 to-emerald-900 text-green-300"
                                                        : "bg-gradient-to-r from-yellow-900 to-amber-900 text-yellow-300"
                                                        }`}>
                                                        {bill.paymentStatus === "PAID" ? "✅ Đã thanh toán" : "⏳ Chờ thanh toán"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4 text-sm">
                                                <span className="flex items-center gap-2 text-gray-300 bg-gray-900/50 px-3 py-1.5 rounded-lg">
                                                    {getMethodIconForBill(bill.paymentMethod)}
                                                    {getPaymentMethodName(bill.paymentMethod)}
                                                </span>
                                            </div>

                                            {bill.notes && (
                                                <div className="mt-4 pt-4 border-t border-gray-600">
                                                    <p className="text-gray-400 text-sm whitespace-pre-line">
                                                        📝 {bill.notes}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Inline CSS for animations */}
            <style jsx>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes scaleIn {
                    from { opacity: 0; transform: scale(0.8); }
                    to { opacity: 1; transform: scale(1); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.3s ease-out;
                }
                .animate-scaleIn {
                    animation: scaleIn 0.5s ease-out;
                }
                .scrollbar-hide {
                    scrollbar-width: none;
                }
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
        </div>
    );

    // Helper functions
    function getMethodStyle(method, isSelected) {
        const styles = {
            CASH: isSelected ? "border-amber-500 bg-gradient-to-br from-amber-600 to-orange-600 shadow-amber-500/30" : "",
            MOMO: isSelected ? "border-pink-500 bg-gradient-to-br from-pink-600 to-rose-600 shadow-pink-500/30" : "",
            VNPAY: isSelected ? "border-blue-500 bg-gradient-to-br from-blue-600 to-cyan-600 shadow-blue-500/30" : "",
            PAYOS: isSelected ? "border-green-500 bg-gradient-to-br from-green-600 to-emerald-600 shadow-green-500/30" : ""
        };
        return styles[method] || "";
    }

    function getMethodIcon(method, isSelected) {
        const icons = {
            CASH: <Banknote className={`w-6 h-6 mx-auto mb-1 ${isSelected ? "text-white" : "text-gray-400"}`} />,
            MOMO: <Wallet className={`w-6 h-6 mx-auto mb-1 ${isSelected ? "text-white" : "text-gray-400"}`} />,
            VNPAY: <CreditCard className={`w-6 h-6 mx-auto mb-1 ${isSelected ? "text-white" : "text-gray-400"}`} />,
            PAYOS: <QrCode className={`w-6 h-6 mx-auto mb-1 ${isSelected ? "text-white" : "text-gray-400"}`} />
        };
        return icons[method] || <Smartphone className="w-6 h-6 mx-auto mb-1 text-gray-400" />;
    }

    function getMethodIconForBill(method) {
        const icons = {
            CASH: <Banknote className="w-4 h-4" />,
            MOMO: <Wallet className="w-4 h-4 text-pink-400" />,
            VNPAY: <CreditCard className="w-4 h-4 text-blue-400" />,
            PAYOS: <QrCode className="w-4 h-4 text-green-400" />
        };
        return icons[method] || <Smartphone className="w-4 h-4" />;
    }
}

export default StaffPage;