import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, Sparkles } from 'lucide-react';
import api from '../../api/client';
import VoiceIngredientInput from '../../components/VoiceIngredientInput';

const PICKLE_CATEGORIES = [
  'Mango Pickle',
  'Lemon Pickle',
  'Garlic Pickle',
  'Chilli Pickle',
  'Mixed Vegetable Pickle',
  'Fish Pickle',
  'Prawn Pickle',
  'Chicken Pickle',
  'Other Traditional Pickles',
];

export default function SellerAddEditProductPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Mango Pickle',
    price: '',
    weight: '250g',
    availableQuantity: '20',
    spiceLevel: 'Medium',
    preparationDate: new Date().toISOString().slice(0, 10),
    shelfLife: '6 Months',
    storageInstructions: 'Keep in a cool, dry place. Always use a clean dry spoon.',
    availabilityStatus: 'available',
    discountPercentage: '',
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [ingredientsConfirmed, setIngredientsConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/seller/products/${id}`).then(({ data }) => {
      const p = data.product;
      setForm({
        name: p.name || '',
        description: p.description || '',
        category: p.category || 'Mango Pickle',
        price: String(p.price || ''),
        weight: p.weight || '250g',
        availableQuantity: String(p.available_quantity ?? 0),
        spiceLevel: p.spice_level || 'Medium',
        preparationDate: p.preparation_date ? p.preparation_date.slice(0, 10) : '',
        shelfLife: p.shelf_life || '6 Months',
        storageInstructions: p.storage_instructions || '',
        availabilityStatus: p.availability_status || 'available',
        discountPercentage: '',
      });
      setExistingImages(p.images || []);
      setIngredients(p.ingredients || []);
      setIngredientsConfirmed(Boolean(p.ingredients_confirmed));
    });
  }, [id, isEdit]);

  const generateAiDescription = async () => {
    if (!form.name) {
      setError('Enter the product name first so AI can draft a description.');
      return;
    }
    setAiDescLoading(true);
    try {
      const ingList = ingredients.map((i) => i.standardized_name).join(', ');
      const { data } = await api.post('/ai/seller/assistant', {
        taskType: 'description',
        prompt: `Write a warm, appetizing 2-sentence homemade pickle product description for "${form.name}" (${form.category}, ${form.spiceLevel} spice).`,
        productContext: { name: form.name, category: form.category, spiceLevel: form.spiceLevel, ingredients: ingList },
      });
      setForm((prev) => ({ ...prev, description: data.reply }));
    } catch (err) {
      setError(err.response?.data?.error || 'Could not generate AI description.');
    } finally {
      setAiDescLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.availabilityStatus === 'available' && !ingredientsConfirmed) {
      setError('Please verify and confirm the ingredient list before publishing this pickle.');
      return;
    }
    if (form.availabilityStatus === 'available' && ingredients.length === 0) {
      setError('Please add at least one ingredient (via voice or manual entry) before publishing.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('ingredients', JSON.stringify(ingredients));
      fd.append('ingredientsConfirmed', String(ingredientsConfirmed));
      const baseP = Number(form.price);
      if (baseP > 0 && form.weight === '250g') {
        fd.append(
          'weightOptions',
          JSON.stringify([
            { weight: '250g', price: baseP },
            { weight: '500g', price: Math.round(baseP * 1.88) },
            { weight: '1kg', price: Math.round(baseP * 3.6) },
          ])
        );
      }
      imageFiles.forEach((file) => fd.append('images', file));

      if (isEdit) {
        await api.put(`/seller/products/${id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/seller/products', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      navigate('/seller/products');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-espresso">
          {isEdit ? 'Edit Homemade Pickle' : 'Add New Pickle Product'}
        </h1>
        <p className="text-sm text-clay mt-0.5">
          Use voice or manual entry for ingredients, upload photos, and publish directly to your brand store.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-3xl border border-beige p-6 space-y-4 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-espresso">Pickle Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Homemade Kanni Mango Pickle"
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Pickle Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              >
                {PICKLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-clay">Product Description *</label>
              <button
                type="button"
                onClick={generateAiDescription}
                disabled={aiDescLoading}
                className="text-xs font-semibold text-terracotta hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" /> {aiDescLoading ? 'Drafting...' : 'Draft with AI'}
              </button>
            </div>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the taste, oil used, and traditional preparation..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Price (₹) *</label>
              <input
                type="number"
                required
                min="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Weight *</label>
              <select
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              >
                <option value="100g">100g</option>
                <option value="250g">250g</option>
                <option value="500g">500g</option>
                <option value="1kg">1kg</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Available Quantity *</label>
              <input
                type="number"
                required
                min="0"
                value={form.availableQuantity}
                onChange={(e) => setForm({ ...form, availableQuantity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Spice Level</label>
              <select
                value={form.spiceLevel}
                onChange={(e) => setForm({ ...form, spiceLevel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              >
                <option value="Mild">Mild</option>
                <option value="Medium">Medium</option>
                <option value="Spicy">Spicy</option>
                <option value="Extra Spicy">Extra Spicy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Preparation Date</label>
              <input
                type="date"
                value={form.preparationDate}
                onChange={(e) => setForm({ ...form, preparationDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-clay mb-1">Shelf Life</label>
              <input
                type="text"
                value={form.shelfLife}
                onChange={(e) => setForm({ ...form, shelfLife: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
              />
            </div>
            {!isEdit && (
              <div>
                <label className="block text-xs font-semibold text-clay mb-1">Optional Launch Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  placeholder="e.g., 10"
                  value={form.discountPercentage}
                  onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Storage Instructions</label>
            <input
              type="text"
              value={form.storageInstructions}
              onChange={(e) => setForm({ ...form, storageInstructions: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-beige text-sm"
            />
          </div>

          {/* Multiple Images Upload */}
          <div>
            <label className="block text-xs font-semibold text-clay mb-1">Product Images (Upload up to 6 photos)</label>
            {existingImages.length > 0 && (
              <div className="flex gap-2 mb-2">
                {existingImages.map((img) => (
                  <img key={img.id} src={img.image_url} alt="" className="w-16 h-16 rounded-xl object-cover border border-beige" />
                ))}
              </div>
            )}
            <label className="flex items-center gap-3 px-4 py-3 rounded-xl bg-cream border border-dashed border-clay/40 cursor-pointer hover:border-sage text-sm text-clay">
              <Upload className="w-4 h-4 text-sage" />
              <span>
                {imageFiles.length > 0 ? `${imageFiles.length} image(s) selected` : 'Select one or more pickle photos'}
              </span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setImageFiles(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Voice-Based & Manual Ingredient Entry */}
        <VoiceIngredientInput
          ingredients={ingredients}
          setIngredients={setIngredients}
          confirmed={ingredientsConfirmed}
          setConfirmed={setIngredientsConfirmed}
        />

        {/* Availability Status & Submit */}
        <div className="bg-white rounded-3xl border border-beige p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-clay">Availability Status:</label>
            <select
              value={form.availabilityStatus}
              onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
              className="px-3 py-2 rounded-xl bg-cream border border-beige text-sm font-semibold"
            >
              <option value="available">Available (Publish Live)</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="draft">Save as Draft</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3.5 rounded-2xl bg-sage hover:bg-sage-dark disabled:opacity-50 text-white font-bold text-sm transition"
          >
            {saving ? 'Saving Pickle...' : isEdit ? 'Update Pickle Product' : 'Save & Publish Pickle'}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}
      </form>
    </div>
  );
}
