import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  PlusCircle, 
  Edit2, 
  Trash2, 
  LogOut, 
  CheckCircle2, 
  QrCode, 
  Search, 
  AlertCircle,
  X,
  Save,
  Camera,
  RefreshCw,
  Plus,
  Check,
  Database
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { supabase } from '../supabaseClient';

const INITIAL_CATEGORIES = [
  { id: 1, name: 'مواد غذائية' },
  { id: 2, name: 'مشروبات' },
  { id: 3, name: 'مواد تنظيف' },
  { id: 4, name: 'ألبان و أجبان' },
  { id: 5, name: 'معلبات' },
  { id: 6, name: 'حلويات و سكاكر' }
];

const INITIAL_PRODUCTS = [
  { id: 1, barcode: '628100100101', name: 'حليب نادك كامل الدسم 1 لتر', price: '180.00', category: 'ألبان و أجبان', stock: 45 },
  { id: 2, barcode: '628100200202', name: 'زيت زيتون الباشا 500 مل', price: '750.00', category: 'مواد غذائية', stock: 18 },
  { id: 3, barcode: '628100300303', name: 'مياه حمود بوعلام 1.5 لتر', price: '65.00', category: 'مشروبات', stock: 60 },
  { id: 4, barcode: '628100400404', name: 'مسحوق غسيل إيزيس 3 كجم', price: '520.00', category: 'مواد تنظيف', stock: 20 },
  { id: 5, barcode: '628100500505', name: 'معجون طماطم صومام 400غ', price: '140.00', category: 'معلبات', stock: 35 }
];

export default function AdminDashboard({ user, onLogout }) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);

  // Dynamic Category State
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  // Form State for Add / Edit Product
  const [editingId, setEditingId] = useState(null);
  const [productName, setProductName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [price, setPrice] = useState('');

  // Camera Scanner Modal State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const html5QrcodeRef = useRef(null);

  // Notifications State
  const [notification, setNotification] = useState({ type: '', message: '' });

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification({ type: '', message: '' }), 4000);
  };

  // 1. Fetch Categories & Products from Supabase on Component Mount
  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase.from('categories').select('*').order('id', { ascending: true });
      if (!error && data && data.length > 0) {
        setCategories(data);
        if (!selectedCatId && data[0]) {
          setSelectedCatId(data[0].id);
        }
      }
    } catch (err) {
      console.log('Using local categories fallback:', err);
    }
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          barcode,
          name,
          price,
          category_id,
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
          category_id: p.category_id,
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

  const handleResetForm = () => {
    setEditingId(null);
    setProductName('');
    setBarcode('');
    setSelectedCatId(categories[0]?.id || '');
    setPrice('');
  };

  // 2. Add Custom Category to Supabase
  const handleAddCustomCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;

    const existingCat = categories.find(c => c.name === trimmed);
    if (existingCat) {
      setSelectedCatId(existingCat.id);
      setIsAddingCategory(false);
      setNewCategoryInput('');
      showNotification('error', `التصنيف "${trimmed}" موجود بالفعل`);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('categories')
        .insert([{ name: trimmed }])
        .select();

      if (!error && data && data[0]) {
        const newCat = data[0];
        setCategories(prev => [...prev, newCat]);
        setSelectedCatId(newCat.id);
        showNotification('success', `تم إضافة التصنيف "${trimmed}" بنجاح في قاعدة البيانات 🗄️`);
      } else {
        const mockCat = { id: Date.now(), name: trimmed };
        setCategories(prev => [...prev, mockCat]);
        setSelectedCatId(mockCat.id);
        showNotification('success', `تم إضافة التصنيف "${trimmed}" محلياً`);
      }
    } catch (err) {
      const mockCat = { id: Date.now(), name: trimmed };
      setCategories(prev => [...prev, mockCat]);
      setSelectedCatId(mockCat.id);
    }

    setIsAddingCategory(false);
    setNewCategoryInput('');
  };

  // 3. Add / Edit Product in Supabase Table
  const handleSaveProduct = async (e) => {
    e.preventDefault();

    if (!productName.trim()) {
      showNotification('error', 'يرجى إدخال اسم المنتج');
      return;
    }
    if (!barcode.trim()) {
      showNotification('error', 'يرجى إدخال رمز الباركود');
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      showNotification('error', 'يرجى إدخال سعر صحيح بالدينار الجزائري');
      return;
    }

    // Determine category ID & name
    let catObj = categories.find(c => String(c.id) === String(selectedCatId) || c.name === selectedCatId);
    let categoryId = catObj ? catObj.id : (categories[0]?.id || null);
    let categoryName = catObj ? catObj.name : 'عام';

    if (editingId) {
      // UPDATE operation in Supabase
      try {
        const { error } = await supabase
          .from('products')
          .update({
            name: productName.trim(),
            barcode: barcode.trim(),
            price: parseFloat(price),
            category_id: categoryId
          })
          .eq('id', editingId);

        if (error) {
          showNotification('error', 'خطأ في تحديث قاعدة البيانات: ' + error.message);
        } else {
          showNotification('success', `تم تعديل المنتج "${productName}" بنجاح في قاعدة البيانات 🗄️`);
          fetchProducts();
        }
      } catch (err) {
        setProducts(products.map(p => p.id === editingId ? { ...p, name: productName.trim(), barcode: barcode.trim(), category: categoryName, price: parseFloat(price).toFixed(2) } : p));
        showNotification('success', `تم تعديل المنتج محلياً`);
      }
    } else {
      // INSERT operation in Supabase
      try {
        const { data, error } = await supabase
          .from('products')
          .insert([{
            name: productName.trim(),
            barcode: barcode.trim(),
            price: parseFloat(price),
            category_id: categoryId,
            stock: 30
          }])
          .select();

        if (error) {
          showNotification('error', 'تنبيه: ' + error.message + ' - سيتم الحفظ محلياً');
          const newProduct = {
            id: Date.now(),
            name: productName.trim(),
            barcode: barcode.trim(),
            category: categoryName,
            price: parseFloat(price).toFixed(2),
            stock: 30
          };
          setProducts([newProduct, ...products]);
        } else {
          showNotification('success', `تم إدراج المنتج "${productName}" بنجاح في قاعدة بيانات Supabase! 🎉`);
          fetchProducts();
        }
      } catch (err) {
        const newProduct = {
          id: Date.now(),
          name: productName.trim(),
          barcode: barcode.trim(),
          category: categoryName,
          price: parseFloat(price).toFixed(2),
          stock: 30
        };
        setProducts([newProduct, ...products]);
        showNotification('success', `تم حفظ المنتج محلياً`);
      }
    }

    handleResetForm();
  };

  // 4. Delete Product from Supabase
  const handleDeleteProduct = async (product) => {
    if (window.confirm(`هل أنت تأكد من إرادة حذف المنتج "${product.name}"؟`)) {
      try {
        const { error } = await supabase.from('products').delete().eq('id', product.id);
        if (error) {
          showNotification('error', 'تعذر حذف المنتج من قاعدة البيانات');
        } else {
          showNotification('success', `تم حذف المنتج "${product.name}" بنجاح من قاعدة البيانات`);
          fetchProducts();
        }
      } catch (err) {
        setProducts(products.filter(p => p.id !== product.id));
        showNotification('success', `تم حذف المنتج محلياً`);
      }
      if (editingId === product.id) {
        handleResetForm();
      }
    }
  };

  const handleStartEdit = (product) => {
    setEditingId(product.id);
    setProductName(product.name);
    setBarcode(product.barcode);
    
    const matchedCat = categories.find(c => c.name === product.category || c.id === product.category_id);
    if (matchedCat) {
      setSelectedCatId(matchedCat.id);
    }
    setPrice(product.price);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playSuccessBeep = () => {
    try {
      if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([100, 50, 100]);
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
        osc.stop(ctx.currentTime + 0.15);
      }
    } catch (err) {}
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
              playSuccessBeep();
              setBarcode(decodedText);
              showNotification('success', `تم مسح الباركود بنجاح: ${decodedText}`);
              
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
          setCameraError('تعذر فتح الكاميرا. يرجى التأكد من السماح بالوصول للكاميرا في متصفح الويب الخاص بك.');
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

  const handleSimulateCameraScan = (sampleBarcode) => {
    playSuccessBeep();
    setBarcode(sampleBarcode);
    showNotification('success', `تم اختبار مسح الباركود بنجاح: ${sampleBarcode}`);
    handleCloseCamera();
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.barcode.includes(searchQuery) ||
    p.category.includes(searchQuery)
  );

  return (
    <div className="screen-wrapper animate-fade-in" dir="rtl">
      {/* Top Header Bar */}
      <div className="dash-header">
        <div className="dash-role-badge admin">
          <ShieldCheck size={16} />
          <span>لوحة المدير</span>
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
          color: notification.type === 'error' ? '#dc2626' : '#15803d'
        }}>
          {notification.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Add / Edit Product Form Card */}
      <div style={{
        background: '#ffffff',
        border: '1.5px solid var(--admin-border)',
        borderRadius: '16px',
        padding: '16px',
        marginBottom: '20px',
        boxShadow: 'var(--shadow-card)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--admin-accent)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <PlusCircle size={18} />
            <span>{editingId ? 'تعديل منتج' : 'إضافة منتج'}</span>
          </h2>
          {editingId && (
            <button 
              type="button" 
              onClick={handleResetForm}
              style={{ background: 'none', border: 'none', color: 'var(--text-subtle)', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
            >
              <X size={14} />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Product Name */}
          <div className="input-group">
            <label className="input-label" htmlFor="productName">
              <span>اسم المنتج</span>
            </label>
            <input
              id="productName"
              type="text"
              className="input-field"
              placeholder="مثال: حليب صومام 1 لتر..."
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              required
            />
          </div>

          {/* Barcode Input with Camera Scan Button */}
          <div className="input-group">
            <label className="input-label" htmlFor="barcode">
              <span>رمز الباركود</span>
            </label>
            <div className="input-wrapper">
              <input
                id="barcode"
                type="text"
                className="input-field"
                placeholder="أدخل رمز الباركود أو امسح بالكاميرا..."
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                style={{ paddingLeft: '85px' }}
                required
              />

              <button
                type="button"
                onClick={() => setIsCameraOpen(true)}
                style={{
                  position: 'absolute',
                  left: '6px',
                  background: 'var(--admin-accent)',
                  border: 'none',
                  color: '#ffffff',
                  padding: '5px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: '0 2px 6px rgba(30, 64, 175, 0.25)'
                }}
                title="فتح كاميرا ماسح الباركود"
              >
                <Camera size={13} />
                <span>مسح 📷</span>
              </button>
            </div>
          </div>

          {/* Category Select & Price in Algerian Dinar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                <label className="input-label" htmlFor="categorySelect" style={{ margin: 0 }}>
                  <span>التصنيف</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(!isAddingCategory)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--admin-accent)',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '2px'
                  }}
                >
                  <Plus size={11} />
                  <span>{isAddingCategory ? 'إلغاء' : '+ تصنيف جديد'}</span>
                </button>
              </div>

              {isAddingCategory ? (
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="اسم التصنيف..."
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    style={{ padding: '8px 10px', fontSize: '12px' }}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCategory}
                    style={{
                      background: 'var(--admin-accent)',
                      border: 'none',
                      color: 'white',
                      padding: '0 10px',
                      borderRadius: '8px',
                      fontSize: '11px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <Check size={14} />
                  </button>
                </div>
              ) : (
                <select
                  id="categorySelect"
                  className="input-field"
                  value={selectedCatId}
                  onChange={(e) => setSelectedCatId(e.target.value)}
                  style={{ paddingRight: '12px' }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="priceInput">
                <span>السعر (د.ج)</span>
              </label>
              <input
                id="priceInput"
                type="number"
                step="0.50"
                min="0"
                className="input-field"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="submit-btn admin"
            style={{ marginTop: '4px', padding: '12px', fontSize: '14px' }}
          >
            {editingId ? <Save size={16} /> : <PlusCircle size={16} />}
            <span>{editingId ? 'حفظ التعديلات' : 'إضافة منتج'}</span>
          </button>
        </form>
      </div>

      {/* Registered Products List Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>المنتجات المسجلة ({filteredProducts.length})</span>
          {isLoading && <RefreshCw size={14} className="animate-spin" color="var(--admin-accent)" />}
        </h3>
      </div>

      {/* Search Input */}
      <div className="input-wrapper" style={{ marginBottom: '14px' }}>
        <span className="input-icon-right">
          <Search size={18} />
        </span>
        <input
          type="text"
          className="input-field"
          placeholder="ابحث باسم المنتج، التصنيف أو الباركود..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Products Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto' }}>
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <div key={product.id} className="product-card" style={{
              borderLeft: editingId === product.id ? '4px solid var(--admin-accent)' : '1px solid var(--border-color)',
              background: editingId === product.id ? 'var(--admin-light)' : 'var(--bg-card)'
            }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-main)', marginBottom: '3px' }}>
                  {product.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', border: '1px solid #e2e8f0', fontWeight: 600 }}>
                    {product.category}
                  </span>
                  <span>باركود: <code style={{ color: 'var(--text-main)', direction: 'ltr', display: 'inline-block' }}>{product.barcode}</code></span>
                </div>
              </div>

              <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                <div style={{
                  fontSize: '15px',
                  fontWeight: 900,
                  color: 'var(--admin-accent)',
                  background: 'var(--admin-light)',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  border: '1px solid var(--admin-border)'
                }}>
                  {product.price} د.ج
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(product)}
                    style={{
                      background: 'var(--admin-light)',
                      border: '1px solid var(--admin-border)',
                      color: 'var(--admin-accent)',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <Edit2 size={11} />
                    <span>تعديل</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(product)}
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#dc2626',
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}
                  >
                    <Trash2 size={11} />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-subtle)', fontSize: '13px' }}>
            لا يوجد منتجات مسجلة تطابق البحث "{searchQuery}"
          </div>
        )}
      </div>

      {/* Camera Barcode Scanner Modal */}
      {isCameraOpen && (
        <div className="modal-overlay" style={{ animation: 'fadeIn 0.2s ease' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', color: '#ffffff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={20} color="#60a5fa" />
                <h3 style={{ fontSize: '15px', fontWeight: 800 }}>ماسح الباركود بالكاميرا</h3>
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
                textAlign: 'center',
                lineHeight: '1.5'
              }}>
                <AlertCircle size={28} color="#ef4444" style={{ margin: '0 auto 8px' }} />
                <p style={{ fontWeight: 700, marginBottom: '4px' }}>تنبيه الكاميرا</p>
                <p>{cameraError}</p>
              </div>
            ) : (
              <p style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', marginBottom: '12px' }}>
                قم بتوجيه الكاميرا مباشرة نحو الباركود (EAN-13 / UPC / Code-128)
              </p>
            )}

            <div style={{
              position: 'relative',
              width: '100%',
              minHeight: '240px',
              background: '#090e17',
              borderRadius: '16px',
              overflow: 'hidden',
              border: '2px solid rgba(59, 130, 246, 0.5)',
              boxShadow: '0 0 20px rgba(59, 130, 246, 0.3)',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {!cameraError && <div className="scanner-laser-line"></div>}
              <div id="reader" style={{ width: '100%' }}></div>

              {isCameraStarting && !cameraError && (
                <div style={{ position: 'absolute', color: '#93c5fd', fontSize: '12.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <RefreshCw size={18} className="animate-spin" />
                  <span>جاري تشغيل الكاميرا...</span>
                </div>
              )}
            </div>

            <div style={{ background: 'rgba(255, 255, 255, 0.06)', borderRadius: '12px', padding: '10px', textAlign: 'center' }}>
              <p style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px', fontWeight: 700 }}>
                اختبار فورس لمسح الباركود (في حال عدم وجود كاميرا):
              </p>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => handleSimulateCameraScan('628100100101')}
                  style={{
                    flex: 1,
                    background: 'rgba(59, 130, 246, 0.2)',
                    border: '1px solid rgba(59, 130, 246, 0.4)',
                    color: '#93c5fd',
                    padding: '6px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  حليب (6281001)
                </button>
                <button
                  type="button"
                  onClick={() => handleSimulateCameraScan('613998877665')}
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
                  منتج جديد (613998)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
