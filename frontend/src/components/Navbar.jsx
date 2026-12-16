import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Search, User, Menu, X, Sparkles, Store, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar({ onOpenAiChat }) {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/pickles?q=${encodeURIComponent(searchTerm.trim())}`);
      setMobileOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-beige">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-sage text-white flex items-center justify-center font-serif font-bold text-lg shadow-sm">
              A
            </div>
            <div className="leading-tight">
              <span className="font-serif text-lg font-bold text-espresso block">Amma's Pantry</span>
              <span className="text-[10px] uppercase tracking-widest text-terracotta font-semibold block">
                Homemade Pickles
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-espresso">
            <Link to="/" className="hover:text-terracotta transition">Home</Link>
            <Link to="/brands" className="hover:text-terracotta transition">Explore Brands</Link>
            <Link to="/pickles" className="hover:text-terracotta transition">All Pickles</Link>
            <Link to="/offers" className="hover:text-terracotta transition text-terracotta font-semibold">Offers</Link>
            {user && (
              <Link to="/orders" className="hover:text-terracotta transition">My Orders</Link>
            )}
          </nav>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex items-center flex-1 max-w-xs relative">
            <Search className="w-4 h-4 text-clay absolute left-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search mango, fish, garlic..."
              className="w-full pl-9 pr-3 py-1.5 rounded-full bg-white border border-beige text-sm focus:outline-none focus:border-sage"
            />
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {onOpenAiChat && (
              <button
                onClick={onOpenAiChat}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-terracotta-light text-terracotta-dark hover:bg-terracotta hover:text-white text-xs font-semibold transition"
                title="Ask AI Pickle Assistant"
              >
                <Sparkles className="w-3.5 h-3.5" /> Ask AI
              </button>
            )}

            <Link
              to="/cart"
              className="relative p-2 rounded-full bg-white border border-beige hover:border-sage text-espresso transition"
              title="Shopping Cart"
            >
              <ShoppingCart className="w-4 h-4" />
              {cart.summary.itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center">
                  {cart.summary.itemCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                {user.role === 'seller' && (
                  <Link
                    to="/seller"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sage text-white text-xs font-semibold hover:bg-sage-dark transition"
                  >
                    <Store className="w-3.5 h-3.5" /> Seller Hub
                  </Link>
                )}
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-espresso text-white text-xs font-semibold hover:bg-clay transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-beige text-xs font-semibold text-espresso hover:border-sage"
                >
                  <User className="w-3.5 h-3.5" /> {user.full_name.split(' ')[0]}
                </Link>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-full text-clay hover:text-terracotta hover:bg-beige/50 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-espresso hover:bg-beige transition"
                >
                  Login
                </Link>
                <Link
                  to="/register/seller"
                  className="px-3.5 py-1.5 rounded-full bg-sage text-white text-xs font-semibold hover:bg-sage-dark transition"
                >
                  Sell Pickles
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl border border-beige bg-white text-espresso"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden py-4 border-t border-beige space-y-3">
            <form onSubmit={handleSearch} className="flex items-center relative">
              <Search className="w-4 h-4 text-clay absolute left-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search homemade pickles..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-beige text-sm"
              />
            </form>
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <Link to="/" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-beige">Home</Link>
              <Link to="/brands" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-beige">Explore Brands</Link>
              <Link to="/pickles" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-beige">All Pickles</Link>
              <Link to="/offers" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg text-terracotta hover:bg-beige">Special Offers</Link>
              {user && <Link to="/orders" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-beige">My Orders</Link>}
              {user && <Link to="/profile" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-beige">Profile</Link>}
              {user?.role === 'seller' && <Link to="/seller" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg bg-sage text-white">Seller Dashboard</Link>}
              {user?.role === 'admin' && <Link to="/admin" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg bg-espresso text-white">Admin Panel</Link>}
              {!user ? (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg border border-beige text-center">Login</Link>
                  <Link to="/register/seller" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg bg-sage text-white text-center">Become a Seller</Link>
                </>
              ) : (
                <button onClick={handleLogout} className="p-2 rounded-lg text-left text-terracotta hover:bg-beige">Logout</button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
