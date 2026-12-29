import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAdminAuth } from './AuthContext.jsx';
import { Shell } from './components/Shell.jsx';
import { AdminLoginPage } from './modules/AdminLoginPage.jsx';
import { DashboardPage } from './modules/DashboardPage.jsx';
import { UsersPage } from './modules/UsersPage.jsx';
import { EventsAdminPage } from './modules/EventsAdminPage.jsx';
import { SessionsAdminPage } from './modules/SessionsAdminPage.jsx';
import { CategoriesAdminPage, LocationsAdminPage, ArtistsAdminPage } from './modules/CatalogAdminPages.jsx';
import { BookingsAdminPage, PaymentsAdminPage, AuditLogsPage } from './modules/OperationsAdminPages.jsx';

function RequireAdmin({ children }) {
  const { admin, loading } = useAdminAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-obsidian text-sm text-slate-400">Verifying admin session...</div>;
  if (!admin) return <Navigate to="/login" replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLoginPage />} />
      <Route path="/" element={<RequireAdmin><DashboardPage /></RequireAdmin>} />
      <Route path="/users" element={<RequireAdmin><UsersPage /></RequireAdmin>} />
      <Route path="/events" element={<RequireAdmin><EventsAdminPage /></RequireAdmin>} />
      <Route path="/sessions" element={<RequireAdmin><SessionsAdminPage /></RequireAdmin>} />
      <Route path="/categories" element={<RequireAdmin><CategoriesAdminPage /></RequireAdmin>} />
      <Route path="/locations" element={<RequireAdmin><LocationsAdminPage /></RequireAdmin>} />
      <Route path="/artists" element={<RequireAdmin><ArtistsAdminPage /></RequireAdmin>} />
      <Route path="/bookings" element={<RequireAdmin><BookingsAdminPage /></RequireAdmin>} />
      <Route path="/payments" element={<RequireAdmin><PaymentsAdminPage /></RequireAdmin>} />
      <Route path="/audit-logs" element={<RequireAdmin><AuditLogsPage /></RequireAdmin>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
