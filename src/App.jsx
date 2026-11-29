import React, { useEffect, useState } from "react";
import Footer from "./components/Footer";
import MobileNav from "./components/MobileNav";
import { BrowserRouter, Routes, Route, useMatch, useLocation } from "react-router-dom";

import AllCategories from "./pages/AllCategories";
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Enquiry from "./pages/Enquiry";
import Admin from "./pages/Admin";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Enquiries from "./pages/Enquiries";
import Login from "./pages/Login";
import Account from "./pages/Account";
import Checkout from "./pages/Checkout";
import Policy from "./pages/Policy";
import Wishlist from "./pages/Wishlist";
import Settings from "./pages/Settings";
import OrderSuccess from "./pages/OrderSuccess";

function GlobalFooter() {
  const isProductDetails = useMatch("/product/:id");
  const { pathname } = useLocation();
  const hideOnMobile = ["/cart", "/categories", "/account"].includes(pathname.replace(/\/$/, ""));
  return isProductDetails ? null : <div className={hideOnMobile ? "gs-footer-desktop-only" : undefined}><Footer /></div>;
}

function App() {
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    const refresh = () => {
      try {
        const items = JSON.parse(localStorage.getItem("jr_cart") || "[]");
        setCartCount(items.reduce((sum, item) => sum + Number(item.quantity || 0), 0));
      } catch { setCartCount(0); }
    };
    refresh();
    window.addEventListener("cart-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("cart-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/categories" element={<AllCategories />} />
        <Route path="/products" element={<Products />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/login" element={<Login />} />
        <Route path="/account" element={<Account />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-success/:orderId" element={<OrderSuccess />} />
        <Route path="/enquiry" element={<Enquiry />} />
        <Route path="/shipping-returns" element={<Policy />} />
        <Route path="/terms" element={<Policy />} />
        <Route path="/privacy" element={<Policy />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin/enquiries" element={<Enquiries />} />
      </Routes>
      <GlobalFooter />
      <MobileNav cartCount={cartCount} />
    </BrowserRouter>
  );
}

export default App;
