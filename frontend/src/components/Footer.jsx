import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-espresso text-cream/90 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <h3 className="font-serif text-xl font-bold text-white mb-2">Amma's Pantry</h3>
          <p className="text-sm text-cream/75 leading-relaxed">
            Empowering home-based women pickle makers to build their own digital brands and deliver authentic homemade flavors across India.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Marketplace</h4>
          <ul className="space-y-2 text-sm text-cream/75">
            <li><Link to="/brands" className="hover:text-white">Explore Brands</Link></li>
            <li><Link to="/pickles" className="hover:text-white">All Pickles</Link></li>
            <li><Link to="/offers" className="hover:text-white">Special Discounts</Link></li>
            <li><Link to="/cart" className="hover:text-white">Shopping Cart</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">For Home Makers</h4>
          <ul className="space-y-2 text-sm text-cream/75">
            <li><Link to="/register/seller" className="hover:text-white">Register Your Brand</Link></li>
            <li><Link to="/login" className="hover:text-white">Seller Login</Link></li>
            <li><span className="text-cream/60">Voice Ingredient Entry (ML / EN)</span></li>
            <li><span className="text-cream/60">FSSAI Verified Home Kitchens</span></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Trust & Quality</h4>
          <p className="text-sm text-cream/75 leading-relaxed">
            Every product displays its seller-confirmed ingredient list. Zero hidden preservatives, direct from verified home kitchens.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-cream/60">
        © {new Date().getFullYear()} Amma's Pantry — AI-Powered Multi-Vendor Homemade Pickle Marketplace
      </div>
    </footer>
  );
}
