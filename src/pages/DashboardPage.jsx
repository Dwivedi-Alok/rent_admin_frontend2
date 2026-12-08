import React, { useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  FileText,
  Clock,
  CheckCircle2,
  MessageCircle,
  Eye,
  FilePlus2,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  formatINR,
  formatMonthYear,
  buildWhatsAppBillUrl,
} from '../utils/formatters';

export default function DashboardPage({
  onNavigate,
  onSelectBill,
  onMarkPaidClick,
  paymentNote,
  refreshKey,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/api/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-500 text-lg">Loading dashboard...</div>
    );
  }

  if (error) {
    return (
      <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-700 font-medium">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentBills = data?.recentBills || [];
  const periodLabel = data?.period
    ? formatMonthYear(data.period.month, data.period.year)
    : 'This Month';

  const cards = [
    {
      title: 'Total Tenants',
      sub: 'Kul Kirayedar',
      value: stats.totalTenants ?? 0,
      icon: Users,
      color: 'bg-slate-100 text-slate-700',
    },
    {
      title: 'Active Tenants',
      sub: 'Abhi Rah Rahe Hain',
      value: stats.totalActiveTenants ?? 0,
      icon: UserCheck,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      title: `Rent Generated (${periodLabel})`,
      sub: `${stats.billsGeneratedThisMonth ?? 0} bills generated`,
      value: formatINR(stats.totalRentGeneratedThisMonth ?? 0),
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-700',
    },
    {
      title: 'Total Pending Payments',
      sub: `${stats.pendingBillsCount ?? 0} unpaid bills (Baaki)`,
      value: formatINR(stats.totalPendingPayments ?? 0),
      icon: Clock,
      color: 'bg-red-50 text-red-700',
      highlight: 'text-red-700',
    },
    {
      title: 'Total Collected Payments',
      sub: `${stats.collectedBillsCount ?? 0} paid bills (Jama)`,
      value: formatINR(stats.totalCollectedPayments ?? 0),
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-700',
      highlight: 'text-emerald-700',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('generate')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-sm"
        >
          <FilePlus2 className="w-5 h-5" />
          <span>Generate Monthly Rent</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('tenants')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-base"
        >
          <Users className="w-5 h-5" />
          <span>Manage Tenants</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-4"
            >
              <div>
                <p className="text-sm font-semibold text-slate-600">{card.title}</p>
                <p className={`text-3xl font-extrabold mt-2 ${card.highlight || 'text-slate-900'}`}>
                  {card.value}
                </p>
                <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recently Generated Bills */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Recently Generated Bills</h3>
            <p className="text-sm text-slate-500">Latest monthly bills &amp; quick actions</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            View All Bills
          </button>
        </div>

        {recentBills.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No bills generated yet. Click <strong>Generate Monthly Rent</strong> to create your first bill.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {recentBills.map((bill) => {
              const isPaid = bill.paymentStatus === 'paid';
              return (
                <div
                  key={bill._id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900">
                        {bill.tenantNameSnapshot}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                        {bill.propertyNumberSnapshot}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {isPaid ? 'PAID' : 'UNPAID'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      {formatMonthYear(bill.billingMonth, bill.billingYear)} • Rent{' '}
                      {formatINR(bill.fixedRent)} + Bijli {formatINR(bill.electricityCharges)} (
                      {bill.unitsConsumed} units) + Paani {formatINR(bill.waterCharges)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xl font-extrabold text-slate-900 mr-2">
                      {formatINR(bill.totalAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectBill(bill)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View</span>
                    </button>
                    <a
                      href={buildWhatsAppBillUrl(bill, paymentNote)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => onMarkPaidClick(bill)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
