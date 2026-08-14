import React, { useState } from 'react';
import { 
  ShieldCheck, 
  UserCheck, 
  LogOut, 
  QrCode, 
  Search, 
  Lock, 
  Edit2, 
  PlusCircle, 
  CheckCircle2, 
  Eye, 
  X 
} from 'lucide-react';

const INITIAL_PRODUCTS = [
  { id: 1, barcode: '628100100101', name: 'حليب نادك كامل الدسم 1 لتر', price: '6.50', category: 'ألبان', stock: 45 },
  { id: 2, barcode: '628100200202', name: 'زيت زيتون الباشا 500 مل', price: '28.00', category: 'زيوت', stock: 18 },
  { id: 3, barcode: '628100300303', name: 'أرز شعلان بستمي 5 كجم', price: '42.50', category: 'حبوب', stock: 12 },
  { id: 4, barcode: '628100400404', name: 'شاي الكبوس 100 كيس', price: '14.00', category: 'مشروبات', stock: 30 },
  { id: 5, barcode: '628100500505', name: 'معجون طماطم لونا 8×135غ', price: '11.00', category: 'معلبات', stock: 60 }
];

export default function DashboardScreen({ user, onLogout }) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedResult, setScannedResult] = useState(null);
  const [editProduct, setEditProduct] = useState(null);
  const [notification, setNotification] = useState('');

  const isAdmin = user.role === 'admin';

  const filteredProducts = products.filter(p => 
    p.name.includes(searchQuery) || p.barcode.includes(searchQuery)
  );

  const handleSimulateScan = (product) => {
    setScannedResult(product);
    setIsScannerOpen(false);
  };

  const handleUpdatePrice = (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    setProducts(products.map(p => 
      p.id === editProduct.id ? { ...p, price: editProduct.price } : p
    ));
    setNotification(`تم تحديث سعر "${editProduct.name}" بنجاح!`);
    setEditProduct(null);
    setTimeout(() => setNotification(''), 3000);
  };

  return (
    <div className="screen-wrapper animate-fade-in">
      {/* Top Bar */}
      <div className="dash-header">
        <div className={`dash-role-badge ${isAdmin ? 'admin' : 'employee'}`}>
          {isAdmin ? <ShieldCheck size={14} /> : <UserCheck size={14} />}
          <span>{isAdmin ? 'حساب المدير (صلاحيات كاملة)' : 'حساب الموظف (فحص الأسعار فقط)'}</span>
        </div>

        <button onClick={onLogout} className="logout-btn" title="تسجيل الخروج">
          <LogOut size={14} />
          <span>خروج</span>
        </button>
      </div>

      {/* Role Notice */}
      {!isAdmin && (
        <div className="readonly-banner">
          <Lock size={16} color="#60a5fa" />
          <span>وضع القراءة فقط: يمكنك البحث وفحص الأسعار ولكن لا يمكنك تعديلها.</span>
        </div>
      )}

      {notification && (
        <div className="error-banner" style={{ background: 'rgba(16, 185, 129, 0.15)', borderColor: 'var(--primary)', color: '#6ee7b7' }}>
          <CheckCircle2 size={16} />
          <span>{notification}</span>
        </div>
      )}

      {/* Action Header */}
      <div className="dash-actions-row">
        <button onClick={() => setIsScannerOpen(true)} className="scan-btn">
          <QrCode size={20} />
          <span>مسح البار كود (ماسح الضوئي)</span>
        </button>

        {isAdmin && (
          <button onClick={() => alert('ميزة إضافة منتج جديد متوفرة للمدير.')} className="add-product-btn">
            <PlusCircle size={18} />
            <span>إضافة منتج</span>
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="input-wrapper" style={{ marginBottom: '16px' }}>
        <span className="input-icon-right">
          <Search size={18} />
        </span>
        <input
          type="text"
          className="input-field"
          placeholder="ابحث باسم المنتج أو رقم البار كود..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* List Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 700 }}>قائمة المنتجات ({filteredProducts.length})</h3>
        <span style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>تحديث مباشر</span>
      </div>

      {/* Products List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto' }}>
        {filteredProducts.map((item) => (
          <div key={item.id} className="product-card">
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px', color: 'var(--text-main)' }}>
                {item.name}
              </div>
              <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                <span>البار كود: <code style={{ color: 'var(--text-main)', direction: 'ltr', display: 'inline-block' }}>{item.barcode}</code></span>
                <span>المخزون: {item.stock}</span>
              </div>
            </div>

            <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <div className="price-tag">
                {item.price} د.ج
              </div>

              {isAdmin ? (
                <button
                  onClick={() => setEditProduct({ ...item })}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--admin-accent)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px'
                  }}
                >
                  <Edit2 size={12} />
                  <span>تعديل السعر</span>
                </button>
              ) : (
                <span style={{ fontSize: '10px', color: 'var(--text-subtle)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <Eye size={10} />
                  <span>عرض فقط</span>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Barcode Scanner Modal */}
      {isScannerOpen && (
        <div className="modal-overlay">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700 }}>محاكاة ماسح البار كود</h3>
              <button 
                onClick={() => setIsScannerOpen(false)}
                style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
              >
                <X size={24} />
              </button>
            </div>

            <div style={{
              height: '200px',
              border: '2px dashed var(--primary)',
              borderRadius: '20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              background: 'rgba(16, 185, 129, 0.05)',
              marginBottom: '20px'
            }}>
              <QrCode size={48} color="var(--primary)" />
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>
                قم بتوجيه الكاميرا نحو البار كود أو اختر منتج للتجربة:
              </p>
            </div>

            <p style={{ fontSize: '12px', fontWeight: 700, marginBottom: '10px' }}>اختر منتجاً لاختبار الماسح:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {products.slice(0, 3).map(p => (
                <button
                  key={p.id}
                  onClick={() => handleSimulateScan(p)}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'white',
                    padding: '10px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    textAlign: 'right',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>{p.name}</span>
                  <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{p.price} د.ج</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Scanned Result Modal */}
      {scannedResult && (
        <div className="modal-overlay" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div className="modal-box scan-result">
            <CheckCircle2 size={40} color="var(--primary)" style={{ margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>نتيجة الفحص</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '12px' }}>{scannedResult.name}</p>
            
            <div style={{
              fontSize: '24px',
              fontWeight: 900,
              color: 'var(--primary)',
              background: 'var(--primary-light)',
              padding: '10px',
              borderRadius: '12px',
              marginBottom: '16px'
            }}>
              السعر: {scannedResult.price} د.ج
            </div>

            <button
              onClick={() => setScannedResult(null)}
              style={{
                width: '100%',
                background: 'var(--primary)',
                border: 'none',
                color: 'white',
                padding: '12px',
                borderRadius: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* Admin Edit Modal */}
      {editProduct && (
        <div className="modal-overlay" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <form onSubmit={handleUpdatePrice} className="modal-box admin-edit" style={{ textAlign: 'right' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>تعديل السعر (المدير)</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px' }}>{editProduct.name}</p>

            <label style={{ fontSize: '12px', display: 'block', marginBottom: '6px' }}>السعر الجديد (د.ج):</label>
            <input
              type="number"
              step="0.25"
              className="input-field"
              style={{ marginBottom: '16px' }}
              value={editProduct.price}
              onChange={(e) => setEditProduct({ ...editProduct, price: e.target.value })}
              required
            />

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="submit"
                style={{
                  flex: 1,
                  background: 'var(--admin-accent)',
                  border: 'none',
                  color: 'white',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                حفظ السعر
              </button>
              <button
                type="button"
                onClick={() => setEditProduct(null)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  color: 'white',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
