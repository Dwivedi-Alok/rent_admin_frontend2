import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import {
  Zap,
  Droplets,
  Home,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Users,
  User,
  FileCheck2,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  MONTHS,
  formatINR,
  formatMonthYear,
  formatNumber,
  buildWhatsAppBillUrl,
} from '../utils/formatters';

export default function GenerateBillPage({ settings, onDataChanged }) {
  const now = dayjs();
  const [mode, setMode] = useState('single'); // 'single' | 'bulk'
  const [billingMonth, setBillingMonth] = useState(now.month() + 1);
  const [billingYear, setBillingYear] = useState(now.year());

  const [tenants, setTenants] = useState([]);
  const [loadingTenants, setLoadingTenants] = useState(true);

  // Single mode state
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [prevInfo, setPrevInfo] = useState(null);
  const [loadingPrev, setLoadingPrev] = useState(false);
  const [currentReading, setCurrentReading] = useState('');
  const [waterCharges, setWaterCharges] = useState(
    settings?.suggestedWaterCharges !== undefined ? String(settings.suggestedWaterCharges) : '200'
  );
  const [verifiedPreview, setVerifiedPreview] = useState(null);
  const [generatedBill, setGeneratedBill] = useState(null);
  const [singleError, setSingleError] = useState('');
  const [singleBusy, setSingleBusy] = useState(false);
  const [waNotifiedId, setWaNotifiedId] = useState('');

  // Bulk mode state
  const [bulkRows, setBulkRows] = useState([]);
  const [loadingBulk, setLoadingBulk] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkError, setBulkError] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const years = [now.year() - 1, now.year(), now.year() + 1];

  useEffect(() => {
    setLoadingTenants(true);
    apiRequest('/api/tenants?status=active')
      .then((res) => {
        const list = res.tenants || [];
        setTenants(list);
        if (list.length > 0 && !selectedTenantId) {
          setSelectedTenantId(list[0]._id);
        }
      })
      .catch((err) => setSingleError(err.message || 'Failed to load active tenants'))
      .finally(() => setLoadingTenants(false));
  }, []);

  // Fetch previous reading whenever tenant, month, or year changes in single mode
  useEffect(() => {
    if (mode !== 'single' || !selectedTenantId) return;
    let active = true;
    setLoadingPrev(true);
    setPrevInfo(null);
    setVerifiedPreview(null);
    setGeneratedBill(null);
    setSingleError('');
    setCurrentReading('');

    apiRequest(
      `/api/bills/previous-reading/${selectedTenantId}?month=${billingMonth}&year=${billingYear}`
    )
      .then((res) => {
        if (active) setPrevInfo(res);
      })
      .catch((err) => {
        if (active) setSingleError(err.message || 'Could not load previous meter reading');
      })
      .finally(() => {
        if (active) setLoadingPrev(false);
      });

    return () => {
      active = false;
    };
  }, [mode, selectedTenantId, billingMonth, billingYear]);

  // Load bulk rows when switching to bulk mode or changing month/year
  useEffect(() => {
    if (mode !== 'bulk' || tenants.length === 0) return;
    let active = true;
    setLoadingBulk(true);
    setBulkResult(null);
    setBulkError('');

    Promise.all(
      tenants.map((t) =>
        apiRequest(
          `/api/bills/previous-reading/${t._id}?month=${billingMonth}&year=${billingYear}`
        ).then((info) => ({
          tenant: t,
          info,
          currentMeterReading: '',
          waterCharges:
            settings?.suggestedWaterCharges !== undefined
              ? String(settings.suggestedWaterCharges)
              : '200',
          include: !info.duplicateExists,
        }))
      )
    )
      .then((rows) => {
        if (active) setBulkRows(rows);
      })
      .catch((err) => {
        if (active) setBulkError(err.message || 'Failed to prepare bulk billing table');
      })
      .finally(() => {
        if (active) setLoadingBulk(false);
      });

    return () => {
      active = false;
    };
  }, [mode, tenants, billingMonth, billingYear]);

  // Live single calculation
  const prevReadingNum = prevInfo ? Number(prevInfo.previousMeterReading) : 0;
  const currReadingNum = currentReading === '' ? null : Number(currentReading);
  const waterNum = waterCharges === '' ? 0 : Number(waterCharges);
  const readingInvalid =
    currReadingNum !== null && (!Number.isFinite(currReadingNum) || currReadingNum < prevReadingNum);

  const liveUnits =
    prevInfo && currReadingNum !== null && !readingInvalid
      ? Math.round((currReadingNum - prevReadingNum) * 100) / 100
      : null;
  const liveElectricity =
    liveUnits !== null && prevInfo
      ? Math.round(liveUnits * Number(prevInfo.electricityRate) * 100) / 100
      : null;
  const liveTotal =
    liveElectricity !== null && prevInfo && Number.isFinite(waterNum) && waterNum >= 0
      ? Math.round((Number(prevInfo.monthlyRent) + liveElectricity + waterNum) * 100) / 100
      : null;

  const handleVerifyPreview = async (e) => {
    e.preventDefault();
    setSingleError('');
    setVerifiedPreview(null);

    if (!prevInfo) return;
    if (prevInfo.duplicateExists) {
      setSingleError(
        `A bill already exists for ${formatMonthYear(billingMonth, billingYear)}.`
      );
      return;
    }
    if (currReadingNum === null || readingInvalid) {
      setSingleError(
        `Current meter reading must be greater than or equal to previous reading (${prevReadingNum}).`
      );
      return;
    }

    setSingleBusy(true);
    try {
      const res = await apiRequest('/api/bills/preview', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: selectedTenantId,
          billingMonth,
          billingYear,
          currentMeterReading: currReadingNum,
          waterCharges: waterNum,
        }),
      });
      setVerifiedPreview(res.preview);
    } catch (err) {
      setSingleError(err.message || 'Preview failed');
    } finally {
      setSingleBusy(false);
    }
  };

  const handleConfirmGenerate = async () => {
    if (!verifiedPreview) return;
    setSingleBusy(true);
    setSingleError('');
    try {
      const res = await apiRequest('/api/bills/generate', {
        method: 'POST',
        body: JSON.stringify({
          tenantId: verifiedPreview.tenantId,
          billingMonth: verifiedPreview.billingMonth,
          billingYear: verifiedPreview.billingYear,
          currentMeterReading: verifiedPreview.currentMeterReading,
          waterCharges: verifiedPreview.waterCharges,
        }),
      });
      setGeneratedBill(res.bill);
      setVerifiedPreview(null);
      onDataChanged?.();
    } catch (err) {
      setSingleError(err.message || 'Failed to generate bill');
    } finally {
      setSingleBusy(false);
    }
  };

  const updateBulkRow = (index, patch) => {
    setBulkRows((prev) => prev.map((r, idx) => (idx === index ? { ...r, ...patch } : r)));
  };

  const handleGenerateBulk = async () => {
    setBulkError('');
    const toGenerate = bulkRows.filter(
      (r) => r.include && !r.info.duplicateExists && r.currentMeterReading !== ''
    );

    if (toGenerate.length === 0) {
      setBulkError('Please enter current meter readings for at least one active tenant.');
      return;
    }

    for (const row of toGenerate) {
      const curr = Number(row.currentMeterReading);
      if (!Number.isFinite(curr) || curr < row.info.previousMeterReading) {
        setBulkError(
          `${row.tenant.tenantName}: Current reading (${row.currentMeterReading}) cannot be less than previous reading (${row.info.previousMeterReading}).`
        );
        return;
      }
    }

    setBulkBusy(true);
    try {
      const entries = toGenerate.map((r) => ({
        tenantId: r.tenant._id,
        currentMeterReading: Number(r.currentMeterReading),
        waterCharges: Number(r.waterCharges || 0),
      }));

      const res = await apiRequest('/api/bills/generate-bulk', {
        method: 'POST',
        body: JSON.stringify({
          billingMonth,
          billingYear,
          entries,
        }),
      });
      setBulkResult(res);
      onDataChanged?.();
    } catch (err) {
      setBulkError(err.message || 'Bulk generation failed');
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode & Month/Year Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${
              mode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Single Tenant</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('bulk')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${
              mode === 'bulk' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>All Active Tenants (Bulk)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Billing Month
            </label>
            <select
              value={billingMonth}
              onChange={(e) => setBillingMonth(Number(e.target.value))}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">
              Billing Year
            </label>
            <select
              value={billingYear}
              onChange={(e) => setBillingYear(Number(e.target.value))}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loadingTenants ? (
        <div className="py-12 text-center text-slate-500">Loading active tenants...</div>
      ) : tenants.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-600">
          No active tenants available. Please add or activate a tenant first.
        </div>
      ) : mode === 'single' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Form */}
          <form
            onSubmit={handleVerifyPreview}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
          >
            <h3 className="text-lg font-bold text-slate-900">
              1. Enter Reading for {formatMonthYear(billingMonth, billingYear)}
            </h3>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Select Tenant (Kirayedar Chunein)
              </label>
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {tenants.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.tenantName} — {t.propertyNumber} ({t.tenantCode})
                  </option>
                ))}
              </select>
            </div>

            {loadingPrev ? (
              <div className="p-4 rounded-xl bg-slate-50 text-slate-500 text-sm">
                Fetching previous meter reading from database...
              </div>
            ) : (
              prevInfo && (
                <>
                  {prevInfo.duplicateExists && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm font-medium flex items-start gap-2.5">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                      <div>
                        Bill for <strong>{formatMonthYear(billingMonth, billingYear)}</strong> has
                        already been generated for this tenant. Duplicate bills are not allowed.
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div>
                      <div className="text-xs text-slate-500">Fixed Monthly Rent</div>
                      <div className="text-lg font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                        <Home className="w-4 h-4 text-slate-500" />
                        {formatINR(prevInfo.monthlyRent)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Electricity Rate</div>
                      <div className="text-lg font-bold text-slate-900 mt-0.5">
                        {formatINR(prevInfo.electricityRate)} / unit
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">
                        Previous Reading (
                        {prevInfo.source === 'previous_bill' ? 'Last Bill' : 'Initial'})
                      </div>
                      <div className="text-lg font-extrabold text-indigo-700 mt-0.5">
                        {formatNumber(prevInfo.previousMeterReading)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Current Month Meter Reading (Is Mahine Ki Reading) *
                    </label>
                    <div className="relative">
                      <Zap className="w-5 h-5 text-amber-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        min={prevInfo.previousMeterReading}
                        step="0.01"
                        required
                        disabled={prevInfo.duplicateExists}
                        value={currentReading}
                        onChange={(e) => {
                          setCurrentReading(e.target.value);
                          setVerifiedPreview(null);
                        }}
                        placeholder={`Enter >= ${prevInfo.previousMeterReading}`}
                        className="w-full pl-11 pr-4 py-3.5 text-lg font-bold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
                      />
                    </div>
                    {readingInvalid && (
                      <p className="text-sm text-red-600 font-medium mt-1">
                        Current reading cannot be less than previous reading (
                        {prevInfo.previousMeterReading}).
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Water Charges (Paani Ka Bill ₹) *
                    </label>
                    <div className="relative">
                      <Droplets className="w-5 h-5 text-blue-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        disabled={prevInfo.duplicateExists}
                        value={waterCharges}
                        onChange={(e) => {
                          setWaterCharges(e.target.value);
                          setVerifiedPreview(null);
                        }}
                        className="w-full pl-11 pr-4 py-3.5 text-lg font-bold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                </>
              )
            )}

            {singleError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                {singleError}
              </div>
            )}

            <button
              type="submit"
              disabled={singleBusy || loadingPrev || !prevInfo || prevInfo.duplicateExists || readingInvalid}
              className="w-full py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-lg font-bold disabled:opacity-50"
            >
              {singleBusy ? 'Calculating...' : 'Preview Complete Bill'}
            </button>
          </form>

          {/* Right: Live Preview -> Verified Preview -> Generated Bill */}
          <div className="space-y-5">
            {generatedBill ? (
              <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 shadow-md space-y-5">
                <div className="flex items-center gap-3 text-emerald-700">
                  <CheckCircle2 className="w-8 h-8 shrink-0" />
                  <div>
                    <h3 className="text-xl font-extrabold">Bill Generated &amp; Saved!</h3>
                    <p className="text-sm text-slate-600">
                      {generatedBill.tenantNameSnapshot} ({generatedBill.propertyNumberSnapshot}) •{' '}
                      {formatMonthYear(generatedBill.billingMonth, generatedBill.billingYear)}
                    </p>
                  </div>
                </div>

                <div className="bg-emerald-50 rounded-xl p-5 text-center border border-emerald-200">
                  <div className="text-sm font-semibold text-emerald-800">
                    Total Payable (Kul Dey Rakam)
                  </div>
                  <div className="text-4xl font-extrabold text-emerald-700 mt-1">
                    {formatINR(generatedBill.totalAmount)}
                  </div>
                </div>

                <div className="text-sm space-y-2 border-t border-b border-slate-200 py-3">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Fixed Monthly Rent</span>
                    <span className="font-semibold">{formatINR(generatedBill.fixedRent)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Electricity ({generatedBill.unitsConsumed} units ×{' '}
                      {formatINR(generatedBill.electricityRate)})
                    </span>
                    <span className="font-semibold">
                      {formatINR(generatedBill.electricityCharges)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Water Charges</span>
                    <span className="font-semibold">{formatINR(generatedBill.waterCharges)}</span>
                  </div>
                </div>

                <a
                  href={buildWhatsAppBillUrl(generatedBill, settings?.paymentNote)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWaNotifiedId(generatedBill._id)}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-lg font-extrabold shadow"
                >
                  <MessageCircle className="w-6 h-6" />
                  <span>Share Bill on WhatsApp</span>
                </a>

                {waNotifiedId === generatedBill._id && (
                  <p className="text-xs text-center text-slate-600">
                    WhatsApp opened with pre-filled bill message. Please press{' '}
                    <strong>Send</strong> in WhatsApp.
                  </p>
                )}
              </div>
            ) : verifiedPreview ? (
              <div className="bg-white rounded-2xl border-2 border-slate-900 p-6 shadow-md space-y-5">
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-6 h-6 text-emerald-600" />
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      Verify Complete Bill Preview
                    </h3>
                    <p className="text-sm text-slate-500">
                      {verifiedPreview.tenantNameSnapshot} ({verifiedPreview.propertyNumberSnapshot}
                      ) • {formatMonthYear(verifiedPreview.billingMonth, verifiedPreview.billingYear)}
                    </p>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-base">
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="px-4 py-3 text-slate-600">Fixed Monthly Rent</td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(verifiedPreview.fixedRent)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-slate-600">
                          Previous → Current Reading
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatNumber(verifiedPreview.previousMeterReading)} →{' '}
                          {formatNumber(verifiedPreview.currentMeterReading)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-slate-600">
                          Units Consumed × {formatINR(verifiedPreview.electricityRate)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatNumber(verifiedPreview.unitsConsumed)} units ={' '}
                          {formatINR(verifiedPreview.electricityCharges)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-slate-600">Water Charges</td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(verifiedPreview.waterCharges)}
                        </td>
                      </tr>
                      <tr className="bg-emerald-50">
                        <td className="px-4 py-4 font-extrabold text-slate-900 text-lg">
                          Total Rent Payable
                        </td>
                        <td className="px-4 py-4 text-right font-extrabold text-2xl text-emerald-700">
                          {formatINR(verifiedPreview.totalAmount)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmGenerate}
                  disabled={singleBusy}
                  className="w-full py-4 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-lg font-extrabold shadow-sm disabled:opacity-60"
                >
                  {singleBusy ? 'Saving Bill...' : 'Confirm & Generate Bill'}
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <h3 className="text-lg font-bold text-slate-900">2. Live Calculation Summary</h3>
                <div className="space-y-3 text-base">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Fixed Monthly Rent</span>
                    <span className="font-semibold">
                      {prevInfo ? formatINR(prevInfo.monthlyRent) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Units Consumed</span>
                    <span className="font-semibold">
                      {liveUnits !== null ? `${formatNumber(liveUnits)} units` : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Electricity Bill</span>
                    <span className="font-semibold">
                      {liveElectricity !== null ? formatINR(liveElectricity) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Water Charges</span>
                    <span className="font-semibold">
                      {Number.isFinite(waterNum) ? formatINR(waterNum) : '—'}
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
                    <span className="text-lg font-bold text-slate-900">Estimated Total</span>
                    <span className="text-3xl font-extrabold text-emerald-700">
                      {liveTotal !== null ? formatINR(liveTotal) : '—'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Click <strong>Preview Complete Bill</strong> to verify and confirm before saving.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* BULK MODE */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Bulk Bill Generation — {formatMonthYear(billingMonth, billingYear)}
              </h3>
              <p className="text-sm text-slate-500">
                Only active tenants are listed. Enter current meter readings for the tenants you
                want to bill.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateBulk}
              disabled={bulkBusy || loadingBulk}
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm disabled:opacity-50"
            >
              {bulkBusy ? 'Generating Bills...' : 'Generate Selected Bills'}
            </button>
          </div>

          {bulkError && (
            <div className="m-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {bulkError}
            </div>
          )}

          {bulkResult && (
            <div className="m-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="font-bold text-emerald-900 text-lg">
                Generated {bulkResult.generatedCount} bill(s) successfully
                {bulkResult.errorCount > 0 ? ` (${bulkResult.errorCount} skipped/errors)` : ''}.
              </div>
              {bulkResult.generated?.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {bulkResult.generated.map((bill) => (
                    <div
                      key={bill._id}
                      className="bg-white rounded-xl p-3.5 border border-emerald-200 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{bill.tenantNameSnapshot}</div>
                        <div className="text-sm text-slate-600">
                          {bill.propertyNumberSnapshot} • {formatINR(bill.totalAmount)}
                        </div>
                      </div>
                      <a
                        href={buildWhatsAppBillUrl(bill, settings?.paymentNote)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  ))}
                </div>
              )}
              {bulkResult.errors?.length > 0 && (
                <div className="text-sm text-red-700 space-y-1">
                  {bulkResult.errors.map((e, i) => (
                    <div key={i}>
                      • {e.tenantName || e.tenantId}: {e.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {loadingBulk ? (
            <div className="p-8 text-center text-slate-500">Loading active tenants...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Bill?</th>
                    <th className="px-4 py-3">Tenant</th>
                    <th className="px-4 py-3">Fixed Rent</th>
                    <th className="px-4 py-3">Prev Reading</th>
                    <th className="px-4 py-3">Current Reading</th>
                    <th className="px-4 py-3">Water (₹)</th>
                    <th className="px-4 py-3 text-right">Calculated Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {bulkRows.map((row, idx) => {
                    const dup = row.info.duplicateExists;
                    const curr =
                      row.currentMeterReading === '' ? null : Number(row.currentMeterReading);
                    const prev = row.info.previousMeterReading;
                    const invalid = curr !== null && (!Number.isFinite(curr) || curr < prev);
                    const units = curr !== null && !invalid ? curr - prev : null;
                    const elec =
                      units !== null
                        ? Math.round(units * row.tenant.electricityRate * 100) / 100
                        : null;
                    const water = Number(row.waterCharges || 0);
                    const total =
                      elec !== null
                        ? Math.round((row.tenant.monthlyRent + elec + water) * 100) / 100
                        : null;

                    return (
                      <tr key={row.tenant._id} className={dup ? 'bg-slate-50 opacity-65' : ''}>
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            disabled={dup}
                            checked={row.include && !dup}
                            onChange={(e) => updateBulkRow(idx, { include: e.target.checked })}
                            className="w-5 h-5 accent-emerald-600"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{row.tenant.tenantName}</div>
                          <div className="text-xs text-slate-500">
                            {row.tenant.propertyNumber} • Rate {formatINR(row.tenant.electricityRate)}
                            /u
                          </div>
                          {dup && (
                            <span className="inline-block mt-1 text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                              Already Billed
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {formatINR(row.tenant.monthlyRent)}
                        </td>
                        <td className="px-4 py-3 font-bold text-indigo-700">
                          {formatNumber(prev)}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={prev}
                            step="0.01"
                            disabled={dup || !row.include}
                            value={row.currentMeterReading}
                            onChange={(e) =>
                              updateBulkRow(idx, { currentMeterReading: e.target.value })
                            }
                            placeholder={`>= ${prev}`}
                            className={`w-32 px-3 py-2 rounded-lg border font-bold ${
                              invalid ? 'border-red-500 bg-red-50' : 'border-slate-300'
                            }`}
                          />
                          {units !== null && (
                            <div className="text-xs text-slate-500 mt-1">
                              {units} units ({formatINR(elec)})
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            disabled={dup || !row.include}
                            value={row.waterCharges}
                            onChange={(e) => updateBulkRow(idx, { waterCharges: e.target.value })}
                            className="w-24 px-3 py-2 rounded-lg border border-slate-300 font-semibold"
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold text-base text-slate-900">
                          {total !== null ? formatINR(total) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
