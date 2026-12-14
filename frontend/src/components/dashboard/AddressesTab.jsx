import { Building2, CheckCircle2, Home, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

const EMPTY_FORM = {
  name: '',
  phone: '',
  houseStreet: '',
  city: '',
  state: '',
  pincode: '',
  type: 'home',
  isDefault: false,
};

export function AddressesTab() {
  const { showToast } = useStore();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadAddresses = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/buyer/addresses');
      setAddresses(res.data.addresses || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setFormOpen(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr._id);
    setForm({
      name: addr.name,
      phone: addr.phone,
      houseStreet: addr.houseStreet,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      type: addr.type,
      isDefault: addr.isDefault,
    });
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/api/buyer/addresses/${editingId}`, {
          method: 'PATCH',
          body: form,
        });
        showToast('Address updated');
      } else {
        await apiRequest('/api/buyer/addresses', {
          method: 'POST',
          body: form,
        });
        showToast('Address added');
      }
      setFormOpen(false);
      await loadAddresses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      await apiRequest(`/api/buyer/addresses/${addressId}/default`, { method: 'PATCH' });
      showToast('Default delivery address updated');
      await loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (addressId) => {
    try {
      await apiRequest(`/api/buyer/addresses/${addressId}`, { method: 'DELETE' });
      showToast('Address deleted');
      await loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-zinc-950">Saved Addresses</h2>
          <p className="text-xs text-zinc-500">
            Multiple delivery addresses save karein aur default set karein (max 10).
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-1.5 rounded-xl bg-[#0E1525] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" /> Add New Address
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="relative rounded-2xl border border-zinc-300 bg-zinc-50 p-5"
        >
          <button
            type="button"
            onClick={() => setFormOpen(false)}
            className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>

          <h3 className="mb-4 text-sm font-bold text-zinc-950">
            {editingId ? 'Edit Address' : 'New Delivery Address'}
          </h3>

          {error && (
            <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              minLength={2}
              placeholder="Recipient Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none focus:border-[#0E1525]"
            />
            <input
              type="tel"
              required
              pattern="[6-9][0-9]{9}"
              maxLength={10}
              placeholder="10-digit Mobile *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none focus:border-[#0E1525]"
            />
            <input
              type="text"
              required
              minLength={5}
              placeholder="House / Flat / Street *"
              value={form.houseStreet}
              onChange={(e) => setForm({ ...form, houseStreet: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none focus:border-[#0E1525]"
            />
            <input
              type="text"
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none focus:border-[#0E1525]"
            />
            <input
              type="text"
              required
              placeholder="State *"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none focus:border-[#0E1525]"
            />
            <input
              type="text"
              required
              pattern="[1-9][0-9]{5}"
              maxLength={6}
              placeholder="6-digit Pincode *"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none focus:border-[#0E1525]"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-xs text-zinc-900 outline-none"
            >
              <option value="home">Home</option>
              <option value="office">Office</option>
            </select>
          </div>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              className="accent-[#0E1525]"
            />
            Set as default delivery address
          </label>

          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#0E1525] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-2xl bg-zinc-100" />
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center">
          <MapPin className="mx-auto h-10 w-10 text-zinc-400" />
          <p className="mt-2 text-sm font-bold text-zinc-800">No saved addresses yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Add your Home or Office address for faster checkout.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className={`flex flex-col justify-between rounded-2xl border p-4 ${
                addr.isDefault
                  ? 'border-[#0E1525] bg-slate-50'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-bold uppercase text-zinc-700">
                      {addr.type === 'office' ? (
                        <Building2 className="h-3 w-3" />
                      ) : (
                        <Home className="h-3 w-3" />
                      )}
                      {addr.type}
                    </span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Default
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(addr)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(addr._id)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="mt-3 text-sm font-bold text-zinc-950">{addr.name}</h4>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  {addr.houseStreet}, {addr.city}, {addr.state} —{' '}
                  <strong className="text-zinc-950">{addr.pincode}</strong>
                </p>
                <p className="mt-1 text-xs text-zinc-500">Phone: +91 {addr.phone}</p>
              </div>

              {!addr.isDefault && (
                <button
                  type="button"
                  onClick={() => handleSetDefault(addr._id)}
                  className="mt-4 w-full rounded-xl border border-zinc-300 py-1.5 text-xs font-bold text-zinc-800 hover:border-[#0E1525]"
                >
                  Set as Default
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
