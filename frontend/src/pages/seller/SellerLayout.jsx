import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Package,
  PlusCircle,
  ClipboardList,
  Tag,
  MessageSquare,
  Sparkles,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const SIDEBAR_ITEMS = [
  { to: '/seller', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/seller/brand', label: 'My Brand', icon: Store },
  { to: '/seller/products', label: 'Manage Products', icon: Package },
  { to: '/seller/products/new', label: 'Add New Product', icon: PlusCircle },
  { to: '/seller/orders', label: 'Manage Orders', icon: ClipboardList },
  { to: '/seller/discounts', label: 'Discounts and Offers', icon: Tag },
  { to: '/seller/reviews', label: 'Customer Reviews', icon: MessageSquare },
  { to: '/seller/ai-assistant', label: 'AI Business Assistant', icon: Sparkles },
  { to: '/seller/settings', label: 'Profile and Settings', icon: Settings },
];

export default function SellerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-beige">
        <Link to="/" className="font-serif text-xl font-bold text-espresso block">
          Amma's Pantry
        </Link>
        <p className="text-xs font-semibold text-sage-dark mt-0.5 truncate">{user?.brand_name || 'Seller Kitchen'}</p>
        {user?.brand_slug && user?.verification_status === 'approved' && (
          <Link
            to={`/brands/${user.brand_slug}`}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-terracotta hover:underline"
          >
            View Live Store <ExternalLink className="w-3 h-3" />
          </Link>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-sage text-white shadow-sm'
                    : 'text-espresso hover:bg-beige/70'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-beige">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-terracotta hover:bg-terracotta-light transition"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-beige shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64 bg-white h-full border-r border-beige shadow-xl">{navContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden bg-white border-b border-beige px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-xl border border-beige">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-serif font-bold text-espresso">{user?.brand_name}</span>
          <Link to="/seller/products/new" className="px-3 py-1.5 rounded-lg bg-terracotta text-white text-xs font-semibold">
            + Add Pickle
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
