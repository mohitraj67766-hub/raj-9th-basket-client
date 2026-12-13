import { Routes, BrowserRouter, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Home from "../pages/Home";
import ProductDetails from "../pages/ProductDetails";
import ShoppingCart from "../pages/ShoppingCart";
import CheckoutPage from "../pages/CheckoutPage";
import ConfirmationModal from "../pages/ConfirmationModal";
import AdminLogin from "../pages/admin/AdminLogin";
import OrderManagement from "../pages/admin/OrderManagement";
import ViewOrder from "../pages/admin/ViewOrder";
import MyOrders from "../pages/MyOrders";
import MetaPixel from "../pages/admin/MetaPixel";
import UserSettings from "../pages/admin/UserSettings";
import ProtectedRoute from "../components/ProtectedRoute";
import ScrollToTop from "../components/global/ScrollToTop";

const Layout = () => {
  return (
    <BrowserRouter>
      <ScrollToTop /> 
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/product-details/:id" element={<ProductDetails />} />
        <Route path="/shopping-cart/:id" element={<ShoppingCart />} />
        <Route path="/checkout/:id" element={<CheckoutPage />} />
        <Route path="/my-order" element={<MyOrders />} />
        <Route path="/thanku" element={<ConfirmationModal />} />

        {/* Admin Login */}
        <Route path="/sma/oo/yoo" element={<AdminLogin />} />

   
        {/* Protected Admin Routes */}
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrderManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <ViewOrder />
            </ProtectedRoute>
          }
        />

        <Route
          path="/meta-pixel"
          element={
            <ProtectedRoute>
              <MetaPixel />
            </ProtectedRoute>
          }
        />

        <Route
          path="/user-settings"
          element={
            <ProtectedRoute>
              <UserSettings />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
};

export default Layout;
