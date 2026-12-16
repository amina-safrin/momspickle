import React from 'react';

const STATUS_STYLES = {
  available: 'bg-sage-light text-sage-dark border-sage/30',
  approved: 'bg-sage-light text-sage-dark border-sage/30',
  Delivered: 'bg-sage-light text-sage-dark border-sage/30',
  paid: 'bg-sage-light text-sage-dark border-sage/30',
  pending: 'bg-spice-light text-spice border-spice/30',
  'Order Placed': 'bg-spice-light text-spice border-spice/30',
  Confirmed: 'bg-amber-50 text-amber-800 border-amber-200',
  Processing: 'bg-amber-50 text-amber-800 border-amber-200',
  Shipped: 'bg-sky-50 text-sky-800 border-sky-200',
  'Out for Delivery': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  draft: 'bg-beige text-clay border-clay/20',
  out_of_stock: 'bg-red-50 text-red-700 border-red-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  suspended: 'bg-red-50 text-red-700 border-red-200',
};

export default function StatusBadge({ status }) {
  const label = String(status || '').replace(/_/g, ' ');
  const cls = STATUS_STYLES[status] || 'bg-beige text-espresso border-clay/20';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cls}`}>
      {label}
    </span>
  );
}
