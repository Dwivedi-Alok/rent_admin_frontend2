import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  UserX,
  UserCheck,
  Trash2,
  X,
  Phone,
  MapPin,
  Zap,
  Home,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatINR, formatNumber } from '../utils/formatters';

const EMPTY_FORM = {
  tenantName: '',
  mobileNumber: '+91',
  propertyNumber: '',
  address: '',
  monthlyRent: '',
  electricityRate: '8',
  initialMeterReading: '0',
  username: '',
  password: '',
  status: 'active',
};

export default function TenantsPage({ settings, onDataChanged }) {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadTenants = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/api/tenants?${params.toString()}`);
      setTenants(res.tenants || []);
    } catch (err) {
      setError(err.message || 'Failed to load tenants');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenants();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadTenants();
  };

  const openAddModal = () => {
    setEditingTenant(null);
    setForm({
      ...EMPTY_FORM,
      mobileNumber: settings?.defaultCountryCode || '+91',
      electricityRate:
        settings?.suggestedElectricityRate !== undefined
          ? String(settings.suggestedElectricityRate)
          : '8',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (tenant) => {
    setEditingTenant(tenant);
    setForm({
      tenantName: tenant.tenantName || '',
      mobileNumber: tenant.mobileNumber || '',
      propertyNumber: tenant.propertyNumber || '',
      address: tenant.address || '',
      monthlyRent: String(tenant.monthlyRent ?? ''),
      electricityRate: String(tenant.electricityRate ?? ''),
      initialMeterReading: String(tenant.initialMeterReading ?? ''),
      username: tenant.userId?.username || '',
      password: '',
      status: tenant.status || 'active',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      const payload = {
        tenantName: form.tenantName.trim(),
        mobileNumber: form.mobileNumber.trim(),
        propertyNumber: form.propertyNumber.trim(),
        address: form.address.trim(),
        monthlyRent: Number(form.monthlyRent),
        electricityRate: Number(form.electricityRate),
        initialMeterReading: Number(form.initialMeterReading),
        username: form.username.trim(),
        status: form.status,
      };

      if (form.password.trim()) {
        payload.password = form.password.trim();
      } else if (!editingTenant) {
        setFormError('Please enter a login password for the tenant (min 4 characters).');
        setSaving(false);
        return;
      }

      if (editingTenant) {
        await apiRequest(`/api/tenants/${editingTenant._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/tenants', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setModalOpen(false);
      await loadTenants();
      onDataChanged?.();
    } catch (err) {
      setFormError(err.message || 'Failed to save tenant');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (tenant) => {
    const nextStatus = tenant.status === 'active' ? 'inactive' : 'active';
    const confirmText =
      nextStatus === 'inactive'
        ? `Deactivate ${tenant.tenantName}? They will not be included in bulk billing.`
        : `Activate ${tenant.tenantName}?`;
    if (!window.confirm(confirmText)) return;

    try {
      await apiRequest(`/api/tenants/${tenant._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadTenants();
      onDataChanged?.();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (tenant) => {
    if (
      !window.confirm(
        `Delete ${tenant.tenantName} permanently? (Only possible if they have no bills; otherwise deactivate instead.)`
      )
    ) {
      return;
    }

    try {
      await apiRequest(`/api/tenants/${tenant._id}?permanent=true`, {
        method: 'DELETE',
      });
      await loadTenants();
      onDataChanged?.();
    } catch (err) {
      alert(err.message || 'Could not delete tenant');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, room no, mobile, or Tenant ID..."
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 bg-white text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
            {['all', 'active', 'inactive'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold capitalize ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm"
          >
            <Plus className="w-5 h-5" />
            <span>Add New Tenant</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">{error}</div>
      )}

      {/* Tenants Grid */}
      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading tenants...</div>
      ) : tenants.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          No tenants found. Click <strong>Add New Tenant</strong> to add your first tenant.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {tenants.map((tenant) => {
            const isActive = tenant.status === 'active';
            return (
              <div
                key={tenant._id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                          {tenant.tenantCode}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                        {tenant.unpaidBillsCount > 0 && (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                            {tenant.unpaidBillsCount} Unpaid ({formatINR(tenant.unpaidAmount)})
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 mt-2">
                        {tenant.tenantName}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <Home className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800">{tenant.propertyNumber}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{tenant.mobileNumber}</span>
                      {tenant.userId?.username && (
                        <span className="text-xs text-slate-500">
                          (Username: {tenant.userId.username})
                        </span>
                      )}
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{tenant.address}</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                    <div>
                      <div className="text-xs text-slate-500">Fixed Rent</div>
                      <div className="text-base font-bold text-slate-900">
                        {formatINR(tenant.monthlyRent)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Bijli Rate</div>
                      <div className="text-base font-bold text-slate-900">
                        {formatINR(tenant.electricityRate)}/unit
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        Latest Reading
                      </div>
                      <div className="text-base font-bold text-slate-900">
                        {formatNumber(tenant.latestMeterReading ?? tenant.initialMeterReading)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openEditModal(tenant)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(tenant)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-semibold ${
                      isActive
                        ? 'border-orange-300 text-orange-700 hover:bg-orange-50'
                        : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    {isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                    <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(tenant)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 ml-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
              <h3 className="text-xl font-bold text-slate-900">
                {editingTenant ? `Edit Tenant (${editingTenant.tenantCode})` : 'Add New Tenant'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tenantName}
                    onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Mobile Number (with country code) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    placeholder="+919876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Property / House / Room Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.propertyNumber}
                    onChange={(e) => setForm({ ...form, propertyNumber: e.target.value })}
                    placeholder="e.g. Room 101 / Ground Floor"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Account Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Complete Address *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House No, Street, Area, City"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Monthly Fixed Rent (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.monthlyRent}
                    onChange={(e) => setForm({ ...form, monthlyRent: e.target.value })}
                    placeholder="5000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Electricity Rate (₹/unit) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.electricityRate}
                    onChange={(e) => setForm({ ...form, electricityRate: e.target.value })}
                    placeholder="8"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Initial Meter Reading *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.initialMeterReading}
                    onChange={(e) => setForm({ ...form, initialMeterReading: e.target.value })}
                    placeholder="12500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Login Username (Optional — mobile number also works)
                  </label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. ramesh101"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    {editingTenant ? 'New Password (leave blank to keep)' : 'Login Password *'}
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingTenant ? '••••••' : 'Min 4 characters'}
                    required={!editingTenant}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingTenant ? 'Update Tenant' : 'Save Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
