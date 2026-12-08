import React, { useEffect, useState } from 'react';
import { Save, KeyRound, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function SettingsPage({ settings, onSettingsSaved }) {
  const [form, setForm] = useState({
    landlordName: '',
    propertyTitle: '',
    defaultCountryCode: '+91',
    suggestedElectricityRate: '8',
    suggestedWaterCharges: '200',
    paymentNote: 'Kripya samay par kiraya jama karein.',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwdMessage, setPwdMessage] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        landlordName: settings.landlordName || '',
        propertyTitle: settings.propertyTitle || '',
        defaultCountryCode: settings.defaultCountryCode || '+91',
        suggestedElectricityRate: String(settings.suggestedElectricityRate ?? 8),
        suggestedWaterCharges: String(settings.suggestedWaterCharges ?? 200),
        paymentNote: settings.paymentNote || '',
      });
    }
  }, [settings]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await apiRequest('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          landlordName: form.landlordName,
          propertyTitle: form.propertyTitle,
          defaultCountryCode: form.defaultCountryCode,
          suggestedElectricityRate: Number(form.suggestedElectricityRate),
          suggestedWaterCharges: Number(form.suggestedWaterCharges),
          paymentNote: form.paymentNote,
        }),
      });
      onSettingsSaved?.(res.settings);
      setMessage('Settings saved successfully.');
    } catch (err) {
      setMessage(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMessage('');
    setPwdError('');
    setPwdSaving(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify(pwdForm),
      });
      setPwdMessage('Admin password updated successfully.');
      setPwdForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setPwdError(err.message || 'Failed to update password');
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-lg font-bold text-slate-900">Property &amp; Billing Defaults</h3>
          <p className="text-sm text-slate-500">
            Suggested defaults for new tenants &amp; WhatsApp messages (individual tenant rates
            always override these).
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Landlord Name</label>
          <input
            type="text"
            value={form.landlordName}
            onChange={(e) => setForm({ ...form, landlordName: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Property / Building Name
          </label>
          <input
            type="text"
            value={form.propertyTitle}
            onChange={(e) => setForm({ ...form, propertyTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Default Country Code
            </label>
            <input
              type="text"
              value={form.defaultCountryCode}
              onChange={(e) => setForm({ ...form, defaultCountryCode: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Suggested Bijli Rate (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.suggestedElectricityRate}
              onChange={(e) => setForm({ ...form, suggestedElectricityRate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Suggested Water (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.suggestedWaterCharges}
              onChange={(e) => setForm({ ...form, suggestedWaterCharges: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            WhatsApp Footer Note
          </label>
          <input
            type="text"
            value={form.paymentNote}
            onChange={(e) => setForm({ ...form, paymentNote: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </form>

      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-lg font-bold text-slate-900">Change Admin Password</h3>
          <p className="text-sm text-slate-500">Keep your landlord account secure.</p>
        </div>

        {pwdMessage && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {pwdMessage}
          </div>
        )}
        {pwdError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {pwdError}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Current Password
          </label>
          <input
            type="password"
            required
            value={pwdForm.currentPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            New Password (min 4 characters)
          </label>
          <input
            type="password"
            required
            minLength={4}
            value={pwdForm.newPassword}
            onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
          />
        </div>

        <button
          type="submit"
          disabled={pwdSaving}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
        >
          <KeyRound className="w-5 h-5" />
          <span>{pwdSaving ? 'Updating...' : 'Update Password'}</span>
        </button>
      </form>
    </div>
  );
}
