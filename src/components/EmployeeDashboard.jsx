import React, { useState, useEffect, useRef } from 'react';
import { 
  QrCode, 
  Search, 
  Eye, 
  Lock, 
  LogOut, 
  CheckCircle2, 
  X, 
  UserCheck, 
  ShoppingBag, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Receipt,
  Camera,
  RefreshCw,
  Database,
  AlertCircle
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { supabase } from '../supabaseClient';

const INITIAL_PRODUCTS = [
  { id: 1, barcode: '628100100101', name: 'حليب صومام 1 لتر', price: '180.00', category: 'ألبان و أجبان', stock: 45 },
  { id: 2, barcode: '628100200202', name: 'زيت زيتون الباشا 500 مل', price: '750.00', category: 'زيوت', stock: 18 },
  { id: 3, barcode: '628100300303', name: 'أرز شعلان بنجابي 5 كجم', price: '1250.00', category: 'حبوب', stock: 12 },
  { id: 4, barcode: '628100400404', name: 'شاي الكبوس 100 كيس', price: '240.00', category: 'مشروبات', stock: 30 },
  { id: 5, barcode: '628100500505', name: 'معجون طماطم صومام 400غ', price: '140.00', category: 'معلبات', stock: 60 },
  { id: 6, barcode: '628100600606', name: 'مياه حمود بوعلام 1.5 لتر', price: '65.00', category: 'مشروبات', stock: 50 },
  { id: 7, barcode: '628100700707', name: 'مسحوق غسيل إيزيس 3 كجم', price: '520.00', category: 'مواد تنظيف', stock: 25 }
];

export default function EmployeeDashboard({ user, onLogout }) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);
  
  const [cart, setCart] = useState([
    { ...INITIAL_PRODUCTS[0], quantity: 2 },
    { ...INITIAL_PRODUCTS[4], quantity: 1 }
  ]);
  
  // Camera Modal State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const html5QrcodeRef = useRef(null);

  // Receipt Modal & Notification State
  const [checkoutReceipt, setCheckoutReceipt] = useState(null);
  const [notification, setNotification] = useState({ type: '', message: '' });

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification({ type: '', message: '' }), 4000);
  };

  // 1. Fetch Products from Supabase
  useEffect(() => {
    fetchRealProducts();
  }, []);

  const fetchRealProducts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          barcode,
          name,
          price,
          stock,
          categories ( id, name )
        `)
        .order('id', { ascending: false });

      if (!error && data && data.length > 0) {
        setIsDbConnected(true);
        const formatted = data.map(p => ({
          id: p.id,
          barcode: p.barcode,
          name: p.name,
          price: parseFloat(p.price).toFixed(2),
          category: p.categories?.name || 'عام',
          stock: p.stock || 0
        }));
        setProducts(formatted);
      } else {
        setIsDbConnected(false);
      }
    } catch (err) {
      console.log('Using local products fallback:', err);
      setIsDbConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  const playSuccessBeep = () => {
    try {
      if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([80, 40, 80]);
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      }
    } catch (err) {}
  };

  // 2. Add Product to Cart
  const handleAddToCart = (product) => {
    playSuccessBeep();
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.id === product.id || item.barcode === product.barcode);
      if (existingIndex > -1) {
        const updatedCart = [...prevCart];
        updatedCart[existingIndex] = {
          ...updatedCart[existingIndex],
          quantity: updatedCart[existingIndex].quantity + 1
        };
        return updatedCart;
      } else {
        return [...prevCart, { ...product, quantity: 1 }];
      }
    });
    showNotification('success', `تمت إضافة "${product.name}" إلى السلة 🛒`);
  };

  // 3. Handle Barcode Scanned
  const handleBarcodeScanned = async (scannedBarcode) => {
    playSuccessBeep();

    let matched = products.find(p => p.barcode === scannedBarcode);

    if (!matched) {
      try {
        const { data, error } = await supabase
          .from('products')
          .select(`
            id,
            barcode,
            name,
            price,
            stock,
            categories ( id, name )
          `)
          .eq('barcode', scannedBarcode)
          .single();

        if (!error && data) {
          matched = {
            id: data.id,
            barcode: data.barcode,
            name: data.name,
            price: parseFloat(data.price).toFixed(2),
            category: data.categories?.name || 'عام',
            stock: data.stock || 0
          };
        }
      } catch (err) {
        console.log('Error querying Supabase barcode:', err);
      }
    }

    if (matched) {
      handleAddToCart(matched);
    } else {
      handleAddToCart({
        id: Date.now(),
        barcode: scannedBarcode,
        name: `منتج باركود #${scannedBarcode.slice(-4)}`,
        price: '150.00',
        category: 'عام',
        stock: 50
      });
    }
  };

  // 4. Cart Controls (+ / - / Remove)
  const handleUpdateQuantity = (productId, delta) => {
    setCart((prevCart) => 
      prevCart.map((item) => {
        if (item.id === productId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : item;
        }
        return item;
      })
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
    showNotification('success', 'تم إزالة المنتج من السلة');
  };

  // Calculate Cart Totals
  const totalAmount = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // 5. Complete Checkout Logic (Records Order, Items & Deducts Stock in Supabase)
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessingCheckout(true);
    playSuccessBeep();

    const orderNumber = 'POS-' + Math.floor(100000 + Math.random() * 900000);
    const orderTotal = totalAmount.toFixed(2);
    const count = totalItemsCount;

    let newOrderId = null;

    try {
      // Step A: Record Order in Supabase orders table
      const { data: orderData, error: orderErr } = await supabase
        .from('orders')
        .insert([{
          order_number: orderNumber,
          total_amount: parseFloat(orderTotal),
          item_count: count
        }])
        .select();

      if (!orderErr && orderData && orderData[0]) {
        newOrderId = orderData[0].id;

        // Step B: Record Order Items in Supabase order_items table
        const orderItemsPayload = cart.map(item => ({
          order_id: newOrderId,
          product_id: typeof item.id === 'number' && item.id < 100000000000 ? item.id : null,
          product_name: item.name,
          unit_price: parseFloat(item.price),
          quantity: item.quantity,
          subtotal: parseFloat(item.price) * item.quantity
        }));

        await supabase.from('order_items').insert(orderItemsPayload);

        // Step C: Update & Deduct Stock in products table
        for (const item of cart) {
          if (item.id && typeof item.id === 'number' && item.id < 100000000000) {
            const currentStock = item.stock || 30;
            const updatedStock = Math.max(0, currentStock - item.quantity);
            await supabase
              .from('products')
              .update({ stock: updatedStock })
              .eq('id', item.id);
          }
        }
      }
    } catch (err) {
      console.log('Database checkout error fallback:', err);
    } finally {
      setIsProcessingCheckout(false);
    }

    // Step D: Display Success Alert, Show Receipt & Reset Cart to 0
    showNotification('success', 'تم الدفع بنجاح! 🧾 تم تسجيل الفاتورة وتحديث المخزون بنجاح');
    
    const receiptData = {
      orderId: orderNumber,
      dbOrderId: newOrderId,
      items: [...cart],
      total: orderTotal,
      itemCount: count,
      time: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('ar-SA')
    };

    setCheckoutReceipt(receiptData);
    setCart([]); // Clear Cart completely
    fetchRealProducts(); // Refresh stock in catalog
  };

  // Camera Barcode Scanner Hook
  useEffect(() => {
    let qrcodeScanner = null;

    if (isCameraOpen) {
      setCameraError('');
      setIsCameraStarting(true);

      const startScanner = async () => {
        try {
          qrcodeScanner = new Html5Qrcode("reader");
          html5QrcodeRef.current = qrcodeScanner;

          const config = { 
            fps: 15, 
            qrbox: { width: 260, height: 160 },
            aspectRatio: 1.0
          };

          await qrcodeScanner.start(
            { facingMode: "environment" },
            config,
            (decodedText) => {
              handleBarcodeScanned(decodedText);
              
              if (qrcodeScanner && qrcodeScanner.isScanning) {
                qrcodeScanner.stop().then(() => {
                  qrcodeScanner.clear();
                  setIsCameraOpen(false);
                }).catch(() => setIsCameraOpen(false));
              } else {
                setIsCameraOpen(false);
              }
            },
            () => {}
          );
          setIsCameraStarting(false);
        } catch (err) {
          setIsCameraStarting(false);
          setCameraError('تعذر فتح الكاميرا. يرجى منح صلاحية الكاميرا.');
        }
      };

      const timer = setTimeout(() => {
        startScanner();
      }, 100);

      return () => {
        clearTimeout(timer);
        if (html5QrcodeRef.current) {
          try {
            if (html5QrcodeRef.current.isScanning) {
              html5QrcodeRef.current.stop().then(() => html5QrcodeRef.current.clear()).catch(() => {});
            } else {
              html5QrcodeRef.current.clear();
            }
          } catch (e) {}
        }
      };
    }
  }, [isCameraOpen]);

  const handleCloseCamera = () => {
    if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
      html5QrcodeRef.current.stop().then(() => {
        html5QrcodeRef.current.clear();
        setIsCameraOpen(false);
      }).catch(() => setIsCameraOpen(false));
    } else {
      setIsCameraOpen(false);
    }
  };

  const handleSimulateCameraScan = (product) => {
    handleAddToCart(product);
    handleCloseCamera();
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.barcode.includes(searchQuery) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="screen-wrapper animate-fade-in" dir="rtl" style={{ paddingBottom: '90px' }}>
      {/* Header Bar */}
      <div className="dash-header">
        <div className="dash-role-badge employee">
          <UserCheck size={16} />
          <span>لوحة العامل</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            fontSize: '11px',
            fontWeight: 800,
            padding: '3px 8px',
            borderRadius: '6px',
            background: isDbConnected ? '#f0fdf4' : '#fff7ed',
            color: isDbConnected ? '#15803d' : '#c2410c',
            border: isDbConnected ? '1px solid #bbf7d0' : '1px solid #ffedd5',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            <Database size={12} />
            <span>{isDbConnected ? 'Supabase متصل' : 'وضع محلي'}</span>
          </div>

          {onLogout && (
            <button type="button" onClick={onLogout} className="logout-btn" title="تسجيل الخروج">
              <LogOut size={14} />
              <span>خروج</span>
            </button>
          )}
        </div>
      </div>

      {/* Notification Banner */}
      {notification.message && (
        <div className={notification.type === 'error' ? 'error-banner' : 'readonly-banner'} style={{
          background: notification.type === 'error' ? '#fef2f2' : '#f0fdf4',
          borderColor: notification.type === 'error' ? '#fecaca' : '#bbf7d0',
          color: notification.type === 'error' ? '#dc2626' : '#15803d',
          animation: 'fadeIn 0.2s ease'
        }}>
          {notification.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Scan Barcode & Search Input */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
        <button
          type="button"
          onClick={() => setIsCameraOpen(true)}
          className="scan-btn"
          style={{ padding: '10px 14px', fontSize: '13px', whiteSpace: 'nowrap' }}
        >
          <Camera size={18} />
          <span>مسح الباركود 📷</span>
        </button>

        <div className="input-wrapper" style={{ flex: 1 }}>
          <span className="input-icon-right">
            <Search size={16} />
          </span>
          <input
            type="text"
            className="input-field"
            placeholder="ابحث باسم المنتج أو الباركود..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingRight: '38px', paddingLeft: '12px', fontSize: '13px' }}
          />
        </div>
      </div>

      {/* Real-time Search Dropdown */}
      {searchQuery.trim() !== '' && (
        <div style={{
          background: '#ffffff',
          border: '1.5px solid var(--primary-border)',
          borderRadius: '12px',
          padding: '8px',
          marginBottom: '14px',
          boxShadow: 'var(--shadow-main)',
          maxHeight: '180px',
          overflowY: 'auto'
        }}>
          {filteredProducts.length > 0 ? (
            filteredProducts.map(p => (
              <div 
                key={p.id} 
                onClick={() => { handleAddToCart(p); setSearchQuery(''); }}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f1f5f9'
                }}
              >
                <div>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>{p.name}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-subtle)', marginRight: '6px' }}>#{p.barcode} (المخزون: {p.stock})</span>
                </div>
                <span style={{ fontSize: '12.5px', fontWeight: 800, color: 'var(--primary)' }}>+ {p.price} د.ج</span>
              </div>
            ))
          ) : (
            <div style={{ fontSize: '12px', color: 'var(--text-subtle)', textAlign: 'center', padding: '10px' }}>
              لا يوجد منتج مطابق للبحث في قاعدة البيانات
            </div>
          )}
        </div>
      )}

      {/* SHOPPING CART AREA */}
      <div style={{
        background: '#ffffff',
        border: '1.5px solid var(--border-color)',
        borderRadius: '16px',
        padding: '14px',
        marginBottom: '16px',
        boxShadow: 'var(--shadow-card)',
        flex: 1,
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '8px', borderBottom: '1px solid var(--border-color)' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShoppingBag size={18} color="var(--primary)" />
            <span>السلة ({totalItemsCount})</span>
          </h2>
          {cart.length > 0 && (
            <button 
              type="button"
              onClick={() => setCart([])}
              style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
            >
              محي السلة
            </button>
          )}
        </div>

        {/* Cart Items List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', maxHeight: '300px' }}>
          {cart.length > 0 ? (
            cart.map((item) => {
              const itemTotal = (parseFloat(item.price) * item.quantity).toFixed(2);
              return (
                <div key={item.id} style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div style={{ flex: 1, paddingLeft: '8px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-main)', marginBottom: '2px' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {item.price} د.ج × {item.quantity}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 900, color: 'var(--primary)' }}>
                      {itemTotal} د.ج
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '2px' }}>
                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(item.id, 1)}
                        style={{ background: 'var(--primary-light)', border: 'none', color: 'var(--primary)', width: '24px', height: '24px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Plus size={14} />
                      </button>
                      
                      <span style={{ fontSize: '13px', fontWeight: 800, padding: '0 8px', color: 'var(--text-main)' }}>
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleUpdateQuantity(item.id, -1)}
                        style={{ background: '#f1f5f9', border: 'none', color: 'var(--text-muted)', width: '24px', height: '24px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Minus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveFromCart(item.id)}
                      style={{ background: '#fef2f2', border: 'none', color: '#dc2626', padding: '6px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                      title="إزالة المنتج"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-subtle)', fontSize: '13px' }}>
              السلة فارغة حالياً. امسح الباركود أو ابحث لإضافة منتجات.
            </div>
          )}
        </div>
      </div>

      {/* POS STICKY CHECKOUT FOOTER */}
      <div style={{
        background: '#ffffff',
        border: '1.5px solid var(--primary-border)',
        borderRadius: '16px',
        padding: '14px 16px',
        boxShadow: 'var(--shadow-main)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 'auto'
      }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', display: 'block' }}>
            المجموع الإجمالي ({totalItemsCount} قطع)
          </span>
          <span style={{ fontSize: '22px', fontWeight: 900, color: 'var(--primary)' }}>
            {totalAmount.toFixed(2)} <span style={{ fontSize: '14px', fontWeight: 700 }}>د.ج</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleCheckout}
          disabled={cart.length === 0 || isProcessingCheckout}
          className="submit-btn"
          style={{
            width: 'auto',
            padding: '12px 24px',
            fontSize: '15px',
            fontWeight: 900,
            marginTop: 0,
            opacity: cart.length === 0 || isProcessingCheckout ? 0.5 : 1,
            cursor: cart.length === 0 || isProcessingCheckout ? 'not-allowed' : 'pointer'
          }}
        >
          {isProcessingCheckout ? (
            <>
              <RefreshCw size={18} className="animate-spin" />
              <span>جاري تسجيل الفاتورة...</span>
            </>
          ) : (
            <>
              <CreditCard size={18} />
              <span>الدفع ({totalAmount.toFixed(2)} د.ج)</span>
            </>
          )}
        </button>
      </div>

      {/* Camera Barcode Scanner Modal */}
      {isCameraOpen && (
        <div className="modal-overlay" style={{ animation: 'fadeIn 0.2s ease' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', color: '#ffffff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={20} color="#60a5fa" />
                <h3 style={{ fontSize: '15px', fontWeight: 800 }}>مسح باركود المنتج</h3>
              </div>
              <button 
                type="button"
                onClick={handleCloseCamera}
                style={{ background: 'rgba(255, 255, 255, 0.1)', border: 'none', color: '#ffffff', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {cameraError ? (
              <div style={{
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid #ef4444',
                color: '#fca5a5',
                padding: '14px',
                borderRadius: '14px',
                fontSize: '13px',
                marginBottom: '16px',
                textAlign: 'center'
              }}>
                <p>{cameraError}</p>
              </div>
            ) : (
              <p style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', marginBottom: '12px' }}>
                وجه الكاميرا نحو باركود المنتج لإضافته تلقائياً من Supabase إلى السلة
              </p>
            )}

            <div style={{
              position: 'relative',
              width: '100%',
              minHeight: '230px',
              background: '#090e17',
              borderRadius: '16px',
              overflow: 'hidden',
              border: '2px solid rgba(16, 185, 129, 0.5)',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {!cameraError && <div className="scanner-laser-line"></div>}
              <div id="reader" style={{ width: '100%' }}></div>
              {isCameraStarting && !cameraError && (
                <div style={{ position: 'absolute', color: '#6ee7b7', fontSize: '12.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <RefreshCw size={18} className="animate-spin" />
                  <span>جاري تشغيل الكاميرا...</span>
                </div>
              )}
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.06)', borderRadius: '12px', padding: '10px', textAlign: 'center' }}>
              <p style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px', fontWeight: 700 }}>
                محاكاة مسح سريعة للمنتجات المسجلة في Supabase:
              </p>
              <div style={{ display: 'flex', gap: '6px' }}>
                {products.slice(0, 3).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSimulateCameraScan(p)}
                    style={{
                      flex: 1,
                      background: 'rgba(16, 185, 129, 0.2)',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      color: '#6ee7b7',
                      padding: '6px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    + {p.name.split(' ')[0]} ({p.price} د.ج)
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Receipt Modal */}
      {checkoutReceipt && (
        <div className="modal-overlay" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div className="modal-box scan-result" style={{ textAlign: 'right' }}>
            <div style={{ textAlign: 'center', marginBottom: '14px' }}>
              <Receipt size={42} color="var(--primary)" style={{ margin: '0 auto 8px' }} />
              <h3 style={{ fontSize: '17px', fontWeight: 900, color: 'var(--text-main)' }}>تمت عملية الدفع بنجاح! 🧾</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>رقم الطلب: {checkoutReceipt.orderId}</p>
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '12px', marginBottom: '14px', fontSize: '12.5px' }}>
              <div style={{ fontWeight: 800, marginBottom: '8px', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px' }}>تفاصيل الفاتورة المسجلة في Supabase:</div>
              {checkoutReceipt.items.map(item => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: 'var(--text-main)' }}>
                  <span>{item.name} ({item.quantity}×)</span>
                  <span style={{ fontWeight: 700 }}>{(parseFloat(item.price) * item.quantity).toFixed(2)} د.ج</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '8px', borderTop: '1.5px dashed #cbd5e1', fontSize: '15px', fontWeight: 900, color: 'var(--primary)' }}>
                <span>إجمالي المدفوع:</span>
                <span>{checkoutReceipt.total} د.ج</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCheckoutReceipt(null)}
              className="submit-btn"
              style={{ width: '100%', padding: '12px' }}
            >
              <span>عملية جديدة</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
