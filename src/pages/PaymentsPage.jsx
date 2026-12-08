import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, MessageCircle, RotateCcw } from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  formatINR,
  formatMonthYear,
  formatDate,
  buildWhatsAppBillUrl,
} from '../utils/formatters';

export default function PaymentsPage({
  onMarkPaidClick,
  onMarkUnpaidClick,
  paymentNote,
  refreshKey,
}) {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('unpaid'); // 'unpaid' | 'paid' | 'all'

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/api/bills')
      .then((res) => {
        if (active) setBills(res.bills || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const unpaidBills = bills.filter((b) => b.paymentStatus === 'unpaid');
  const paidBills = bills.filter((b) => b.paymentStatus === 'paid');
  const totalPending = unpaidBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalCollected = paidBills.reduce((sum, b) => sum + b.totalAmount, 0);

  const displayed = tab === 'unpaid' ? unpaidBills : tab === 'paid' ? paidBills : bills;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-red-800">
              Pending Payments (Baaki Kiraya)
            </div>
            <div className="text-3xl font-extrabold text-red-700 mt-1">
              {formatINR(totalPending)}
            </div>
            <div className="text-xs text-red-700 mt-1">{unpaidBills.length} unpaid bill(s)</div>
          </div>
          <Clock className="w-10 h-10 text-red-500" />
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-emerald-800">
              Collected Payments (Jama Kiraya)
            </div>
            <div className="text-3xl font-extrabold text-emerald-700 mt-1">
              {formatINR(totalCollected)}
            </div>
            <div className="text-xs text-emerald-700 mt-1">{paidBills.length} paid bill(s)</div>
          </div>
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab('unpaid')}
          className={`px-4 py-2 rounded-lg text-sm font-bold ${
            tab === 'unpaid' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Pending ({unpaidBills.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('paid')}
          className={`px-4 py-2 rounded-lg text-sm font-bold ${
            tab === 'paid' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Payment History / Paid ({paidBills.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`px-4 py-2 rounded-lg text-sm font-bold ${
            tab === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All ({bills.length})
        </button>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-500">Loading payments...</div>
        ) : displayed.length === 0 ? (
          <div className="p-10 text-center text-slate-500">No records in this view.</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {displayed.map((bill) => {
              const isPaid = bill.paymentStatus === 'paid';
              return (
                <div
                  key={bill._id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-bold text-slate-900">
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
                      Bill Month: <strong>{formatMonthYear(bill.billingMonth, bill.billingYear)}</strong>
                      {isPaid && (
                        <span>
                          {' '}
                          • Paid on <strong>{formatDate(bill.paymentDate)}</strong> via{' '}
                          <strong>{bill.paymentMethod}</strong>
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-2xl font-extrabold text-slate-900 mr-2">
                      {formatINR(bill.totalAmount)}
                    </span>

                    {!isPaid && (
                      <a
                        href={buildWhatsAppBillUrl(bill, paymentNote)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Remind on WhatsApp</span>
                      </a>
                    )}

                    {isPaid ? (
                      <button
                        type="button"
                        onClick={() => onMarkUnpaidClick(bill)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-orange-300 text-orange-700 text-sm font-bold hover:bg-orange-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Mark Unpaid</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMarkPaidClick(bill)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Mark as Paid</span>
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
