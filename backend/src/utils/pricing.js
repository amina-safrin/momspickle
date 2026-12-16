function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function getWeightPrice(product, selectedWeight) {
  const basePrice = Number(product.price || 0);
  if (!selectedWeight || !Array.isArray(product.weight_options) || product.weight_options.length === 0) {
    return basePrice;
  }
  const match = product.weight_options.find((opt) => opt.weight === selectedWeight);
  return match && match.price != null ? Number(match.price) : basePrice;
}

function computeDiscountedPrice(unitPrice, discountPercentage) {
  const price = Number(unitPrice || 0);
  const pct = Number(discountPercentage || 0);
  if (pct <= 0) return Number(price.toFixed(2));
  const discounted = price * (1 - pct / 100);
  return Number(discounted.toFixed(2));
}

function calculateDeliveryCharge(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= 600 ? 0 : 49;
}

module.exports = {
  slugify,
  getWeightPrice,
  computeDiscountedPrice,
  calculateDeliveryCharge,
};
