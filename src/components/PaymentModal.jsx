import React, { useState } from 'react';
import dayjs from 'dayjs';
import { X, CheckCircle2 } from 'lucide-react';
import { formatINR, formatMonthYear } from '../utils/formatters';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Other'];

export default function PaymentModal({ bill, onClose, onConfirm, loading }) {
  const [paymentDate, setPaymentDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  if (!bill) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({
      billId: bill._id,
      paymentStatus: 'paid',
      paymentDate,
      paymentMethod,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Record Payment</h3>
            <p className="text-sm text-slate-500">
              {bill.tenantNameSnapshot} • {formatMonthYear(bill.billingMonth, bill.billingYear)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
            <div className="text-sm font-medium text-emerald-800">Amount Received (Kul Rakam)</div>
            <div className="text-3xl font-extrabold text-emerald-700 mt-1">
              {formatINR(bill.totalAmount)}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Payment Date (Tarikh)
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
              className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Payment Method (Madhyam)
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`px-4 py-3 rounded-xl border text-base font-semibold transition-colors ${
                    paymentMethod === method
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-60"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{loading ? 'Saving...' : 'Mark as Paid'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
