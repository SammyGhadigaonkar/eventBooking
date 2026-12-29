import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { useAuth } from './AuthContext.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { EventsPage } from './pages/EventsPage.jsx';
import { EventDetailsPage } from './pages/EventDetailsPage.jsx';
import { LocationPage, ArtistPage } from './pages/EntityPages.jsx';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from './pages/AuthPages.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { BookingDetailsPage } from './pages/BookingPages.jsx';
import { StaticPage, NotFoundPage } from './pages/StaticPages.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="py-20 text-center text-sm text-slate-500">Loading session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:slug" element={<EventDetailsPage />} />
        <Route path="/locations/:slug" element={<LocationPage />} />
        <Route path="/artists/:slug" element={<ArtistPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookings/:id"
          element={
            <ProtectedRoute>
              <BookingDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/about" element={<StaticPage type="about" />} />
        <Route path="/contact" element={<StaticPage type="contact" />} />
        <Route path="/terms" element={<StaticPage type="terms" />} />
        <Route path="/privacy" element={<StaticPage type="privacy" />} />
        <Route path="/refund-policy" element={<StaticPage type="refund" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
