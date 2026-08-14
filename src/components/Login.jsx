import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Store, 
  UserCheck, 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  LogIn, 
  Sparkles,
  AlertCircle
} from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [role, setRole] = useState('employee'); // 'admin' or 'employee'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    setErrorMsg('');
    if (selectedRole === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('cashier');
      setPassword('worker123');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim().toLowerCase();

    if (!cleanUsername) {
      setErrorMsg('يرجى إدخال اسم المستخدم');
      return;
    }
    if (!password) {
      setErrorMsg('يرجى إدخال كلمة المرور');
      return;
    }

    const userData = {
      username: cleanUsername,
      role: role === 'admin' || cleanUsername === 'admin' ? 'admin' : 'employee',
      name: role === 'admin' || cleanUsername === 'admin' ? 'مدير المحل (Owner)' : 'عامل الصندوق (Cashier)'
    };

    if (onLoginSuccess) {
      onLoginSuccess(userData);
    }

    // Navigation logic: admin -> /admin, cashier -> /pos
    if (cleanUsername === 'admin' || role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/pos');
    }
  };

  return (
    <div className="screen-wrapper animate-fade-in" dir="rtl">
      {/* Brand Header Logo */}
      <div className="login-logo-section" style={{ textAlign: 'center', marginTop: '10px', marginBottom: '20px' }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '18px',
          background: 'var(--primary-light)',
          border: '1.5px solid var(--primary-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 12px',
          boxShadow: '0 8px 16px rgba(15, 118, 110, 0.12)'
        }}>
          <Store size={34} color="var(--primary)" />
        </div>
        <h1 style={{ fontSize: '22px', fontWeight: 900, color: 'var(--text-main)', marginBottom: '4px' }}>
          متجر السعادة سوبرماركت
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          نظام نقطة البيع الحديث (POS System)
        </p>
      </div>

      {/* Role Switcher Toggle */}
      <div className="role-switcher">
        <button
          type="button"
          className={`role-btn ${role === 'employee' ? 'active-employee' : ''}`}
          onClick={() => handleRoleChange('employee')}
        >
          <UserCheck size={18} />
          <span>العامل (Cashier)</span>
        </button>

        <button
          type="button"
          className={`role-btn ${role === 'admin' ? 'active-admin' : ''}`}
          onClick={() => handleRoleChange('admin')}
        >
          <ShieldCheck size={18} />
          <span>المدير (Owner)</span>
        </button>
      </div>

      {/* Error Message Banner */}
      {errorMsg && (
        <div className="error-banner" style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: '12px', marginBottom: '14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Login Card Form */}
      <div style={{
        background: '#ffffff',
        border: '1.5px solid var(--border-color)',
        borderRadius: '20px',
        padding: '20px',
        boxShadow: 'var(--shadow-main)'
      }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Username Input */}
          <div className="input-group">
            <label className="input-label" htmlFor="username">
              <span>اسم المستخدم</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon-right">
                <User size={18} />
              </span>
              <input
                id="username"
                type="text"
                className="input-field"
                placeholder="أدخل اسم المستخدم (مثل: admin أو cashier)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="input-group">
            <label className="input-label" htmlFor="password">
              <span>كلمة المرور</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon-right">
                <Lock size={18} />
              </span>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="أدخل كلمة المرور..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Options Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: 'var(--text-main)' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
              />
              <span>تذكر بياناتي</span>
            </label>

            <button
              type="button"
              onClick={() => alert('يرجى التواصل مع مدير النظام لإعادة ضبط كلمة المرور')}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer' }}
            >
              نسيت كلمة المرور؟
            </button>
          </div>

          {/* Login Submit Button */}
          <button
            type="submit"
            className={`submit-btn ${role === 'admin' ? 'admin' : ''}`}
            style={{ marginTop: '6px', padding: '14px', fontSize: '15px', fontWeight: 900 }}
          >
            <LogIn size={18} />
            <span>تسجيل الدخول</span>
          </button>
        </form>
      </div>

      {/* Developer Quick-Fill Buttons */}
      <div style={{ marginTop: '20px', padding: '14px', background: '#f8fafc', borderRadius: '14px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
        <p style={{ fontSize: '11.5px', color: 'var(--text-subtle)', marginBottom: '8px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
          <Sparkles size={13} color="var(--primary)" />
          <span>تعبة تجريبية سريعة للاختبار:</span>
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => handleRoleChange('admin')}
            style={{
              flex: 1,
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e40af',
              padding: '8px',
              borderRadius: '8px',
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            👑 دخول المدير (admin)
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('employee')}
            style={{
              flex: 1,
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#15803d',
              padding: '8px',
              borderRadius: '8px',
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            🛒 دخول العامل (cashier)
          </button>
        </div>
      </div>
    </div>
  );
}
