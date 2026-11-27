import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';

import { Home } from './pages/Home';
import { PublicProfile } from './pages/PublicProfile';
import { AdminLogin } from './pages/AdminLogin';

import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminProfile } from './pages/AdminProfile';
import { AdminLinks } from './pages/AdminLinks';
import { AdminAnalytics } from './pages/AdminAnalytics';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* Vitrine pública */}
          <Route path="" element={<Home />} />
          <Route path="/" element={<Home />} />
          <Route path="/u" element={<Navigate to="/" replace />} />
          <Route path="/u/:username" element={<PublicProfile />} />

          {/* Autenticação Admin */}
          <Route path="/admin/login" element={<AdminLogin />} />
          
          {/* Painel Administrativo com Layout Aninhado */} 
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="links" element={<AdminLinks />} />
            <Route path="analytics" element={<AdminAnalytics />} />
          </Route>

          {/* Rotas defensivas */} 
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
