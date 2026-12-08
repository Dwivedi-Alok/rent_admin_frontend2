import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Search, Eye, MessageCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  MONTHS,
  formatINR,
  formatMonthYear,
  formatNumber,
  formatDate,
  buildWhatsAppBillUrl,
} from '../utils/formatters';

export default function BillingHistoryPage({
  onSelectBill,
  onMarkPaidClick,
  paymentNote,
  refreshKey,
}) {
  const now = dayjs();
  const [bills, setBills] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [tenantFilter, setTenantFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (monthFilter) params.set('month', monthFilter);
      if (yearFilter) params.set('year', yearFilter);
      if (tenantFilter) params.set('tenantId', tenantFilter);
      if (statusFilter) params.set('paymentStatus', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const [billsRes, tenantsRes] = await Promise.all([
        apiRequest(`/api/bills?${params.toString()}`),
        apiRequest('/api/tenants'),
      ]);
      setBills(billsRes.bills || []);
      setTenants(tenantsRes.tenants || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [monthFilter, yearFilter, tenantFilter, statusFilter, refreshKey]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const years = [now.year() - 2, now.year() - 1, now.year(), now.year() + 1];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tenant name, room number, mobile..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
          >
            <option value="">All Months</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={tenantFilter}
            onChange={(e) => setTenantFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
          >
            <option value="">All Tenants</option>
            {tenants.map((t) => (
              <option key={t._id} value={t._id}>
                {t.tenantName} ({t.propertyNumber})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
          >
            <option value="">All Status</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      {/* Bills List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-500">Loading billing history...</div>
        ) : bills.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            No bills match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Month</th>
                  <th className="px-5 py-3.5">Tenant</th>
                  <th className="px-5 py-3.5">Rent</th>
                  <th className="px-5 py-3.5">Electricity</th>
                  <th className="px-5 py-3.5">Water</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {bills.map((bill) => {
                  const isPaid = bill.paymentStatus === 'paid';
                  return (
                    <tr key={bill._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-semibold text-slate-900 whitespace-nowrap">
                        {formatMonthYear(bill.billingMonth, bill.billingYear)}
                        <div className="text-xs font-normal text-slate-500">
                          {formatDate(bill.generatedAt)}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-900">{bill.tenantNameSnapshot}</div>
                        <div className="text-xs text-slate-500">
                          {bill.propertyNumberSnapshot} • {bill.tenantCodeSnapshot}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium">{formatINR(bill.fixedRent)}</td>
                      <td className="px-5 py-4">
                        <div className="font-medium">{formatINR(bill.electricityCharges)}</div>
                        <div className="text-xs text-slate-500">
                          {formatNumber(bill.previousMeterReading)} →{' '}
                          {formatNumber(bill.currentMeterReading)} ({bill.unitsConsumed} u)
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium">{formatINR(bill.waterCharges)}</td>
                      <td className="px-5 py-4 font-extrabold text-base text-slate-900">
                        {formatINR(bill.totalAmount)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                            isPaid
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {isPaid ? 'PAID' : 'UNPAID'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectBill(bill)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                          >
                            <Eye className="w-4 h-4" />
                            <span>View</span>
                          </button>
                          <a
                            href={buildWhatsAppBillUrl(bill, paymentNote)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white font-semibold"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>WhatsApp</span>
                          </a>
                          {!isPaid && (
                            <button
                              type="button"
                              onClick={() => onMarkPaidClick(bill)}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                            >
                              Mark Paid
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
