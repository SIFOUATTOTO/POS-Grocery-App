import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import EmployeeDashboard from './components/EmployeeDashboard';

function AppContent() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    navigate('/');
  };

  return (
    <div className="app-viewport shadow-viewport">
      {/* Device Status Bar */}
      <div className="app-status-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span>📶</span>
          <span>⚡ 100%</span>
        </div>
        <div>
          <span>{new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      {/* Route Switcher Container */}
      <div className="app-content-container">
        <Routes>
          <Route 
            path="/" 
            element={<Login onLoginSuccess={handleLoginSuccess} />} 
          />
          <Route 
            path="/admin" 
            element={<AdminDashboard user={currentUser} onLogout={handleLogout} />} 
          />
          <Route 
            path="/pos" 
            element={<EmployeeDashboard user={currentUser} onLogout={handleLogout} />} 
          />
          <Route 
            path="*" 
            element={<Navigate to="/" replace />} 
          />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="pos-app-root">
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </div>
  );
}
