import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AiShoppingAssistant from './components/AiShoppingAssistant';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import ExploreBrandsPage from './pages/ExploreBrandsPage';
import BrandStorePage from './pages/BrandStorePage';
import AllPicklesPage from './pages/AllPicklesPage';
import OffersPage from './pages/OffersPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrdersPage from './pages/OrdersPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterBuyerPage from './pages/RegisterBuyerPage';
import RegisterSellerPage from './pages/RegisterSellerPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

import SellerLayout from './pages/seller/SellerLayout';
import SellerDashboard from './pages/seller/SellerDashboard';
import SellerBrandPage from './pages/seller/SellerBrandPage';
import SellerProductsPage from './pages/seller/SellerProductsPage';
import SellerAddEditProductPage from './pages/seller/SellerAddEditProductPage';
import SellerOrdersPage from './pages/seller/SellerOrdersPage';
import SellerDiscountsPage from './pages/seller/SellerDiscountsPage';
import SellerReviewsPage from './pages/seller/SellerReviewsPage';
import SellerAiAssistantPage from './pages/seller/SellerAiAssistantPage';
import SellerSettingsPage from './pages/seller/SellerSettingsPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';

function StorefrontShell({ onOpenAiChat }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onOpenAiChat={onOpenAiChat} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            {/* Public / Buyer / Admin Layout */}
            <Route element={<StorefrontShell onOpenAiChat={() => setAiOpen(true)} />}>
              <Route path="/" element={<HomePage onOpenAiChat={() => setAiOpen(true)} />} />
              <Route path="/brands" element={<ExploreBrandsPage />} />
              <Route path="/brands/:slug" element={<BrandStorePage />} />
              <Route path="/pickles" element={<AllPicklesPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/products/:id" element={<ProductDetailsPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders"
                element={
                  <ProtectedRoute>
                    <OrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register/buyer" element={<RegisterBuyerPage />} />
              <Route path="/register/seller" element={<RegisterSellerPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Seller Dedicated Dashboard Layout */}
            <Route
              path="/seller"
              element={
                <ProtectedRoute roles={['seller']}>
                  <SellerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<SellerDashboard />} />
              <Route path="brand" element={<SellerBrandPage />} />
              <Route path="products" element={<SellerProductsPage />} />
              <Route path="products/new" element={<SellerAddEditProductPage />} />
              <Route path="products/:id/edit" element={<SellerAddEditProductPage />} />
              <Route path="orders" element={<SellerOrdersPage />} />
              <Route path="discounts" element={<SellerDiscountsPage />} />
              <Route path="reviews" element={<SellerReviewsPage />} />
              <Route path="ai-assistant" element={<SellerAiAssistantPage />} />
              <Route path="settings" element={<SellerSettingsPage />} />
            </Route>
          </Routes>

          <AiShoppingAssistant open={aiOpen} onClose={() => setAiOpen(false)} />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
