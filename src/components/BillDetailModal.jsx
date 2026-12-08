import React, { useState } from 'react';
import { X, MessageCircle, CheckCircle2, Clock } from 'lucide-react';
import {
  formatINR,
  formatMonthYear,
  formatNumber,
  formatDate,
  buildWhatsAppBillUrl,
} from '../utils/formatters';

export default function BillDetailModal({
  bill,
  paymentNote,
  onClose,
  onMarkPaidClick,
  onMarkUnpaidClick,
}) {
  const [waOpened, setWaOpened] = useState(false);

  if (!bill) return null;

  const isPaid = bill.paymentStatus === 'paid';
  const waUrl = buildWhatsAppBillUrl(bill, paymentNote);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              {formatMonthYear(bill.billingMonth, bill.billingYear)} Bill
            </h3>
            <p className="text-sm text-slate-500">
              {bill.tenantNameSnapshot} • {bill.propertyNumberSnapshot} ({bill.tenantCodeSnapshot})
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

        <div className="p-6 space-y-5">
          {/* Total Highlight */}
          <div
            className={`rounded-2xl p-5 border ${
              isPaid
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-orange-50 border-orange-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                Kul Dey Rakam (Total Payable)
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold ${
                  isPaid
                    ? 'bg-emerald-600 text-white'
                    : 'bg-red-600 text-white'
                }`}
              >
                {isPaid ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                {isPaid ? 'PAID' : 'UNPAID'}
              </span>
            </div>
            <div className="text-4xl font-extrabold text-slate-900 mt-2">
              {formatINR(bill.totalAmount)}
            </div>
            {isPaid && (
              <div className="text-sm text-emerald-800 mt-2 font-medium">
                Paid on {formatDate(bill.paymentDate)} via {bill.paymentMethod}
              </div>
            )}
          </div>

          {/* Breakdown Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-base">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-3 text-slate-700">Makan Ka Kiraya (Fixed Rent)</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {formatINR(bill.fixedRent)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">
                    Bijli Ka Bill ({formatNumber(bill.unitsConsumed)} units ×{' '}
                    {formatINR(bill.electricityRate)})
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {formatINR(bill.electricityCharges)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-slate-700">Paani Ka Bill (Water Charges)</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {formatINR(bill.waterCharges)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-bold">
                  <td className="px-4 py-3.5 text-slate-900">Total Amount</td>
                  <td className="px-4 py-3.5 text-right text-lg text-slate-900">
                    {formatINR(bill.totalAmount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Meter Readings */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-slate-500">Previous Reading</div>
              <div className="text-lg font-bold text-slate-900">
                {formatNumber(bill.previousMeterReading)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Current Reading</div>
              <div className="text-lg font-bold text-slate-900">
                {formatNumber(bill.currentMeterReading)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Units Consumed</div>
              <div className="text-lg font-bold text-slate-900">
                {formatNumber(bill.unitsConsumed)} units
              </div>
            </div>
            <div>
              <div className="text-slate-500">Generated On</div>
              <div className="text-base font-semibold text-slate-900">
                {formatDate(bill.generatedAt)}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setWaOpened(true)}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-lg font-bold shadow-sm"
            >
              <MessageCircle className="w-6 h-6" />
              <span>Share Bill on WhatsApp</span>
            </a>

            {waOpened && (
              <p className="text-xs text-center text-slate-600">
                WhatsApp opened with pre-filled bill message. Please press <strong>Send</strong> in
                WhatsApp to deliver it to the tenant.
              </p>
            )}

            {isPaid ? (
              <button
                type="button"
                onClick={() => onMarkUnpaidClick(bill)}
                className="w-full px-4 py-3 rounded-xl border border-orange-300 text-orange-700 font-semibold hover:bg-orange-50"
              >
                Mark as Unpaid
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onMarkPaidClick(bill)}
                className="w-full px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold"
              >
                Mark as Paid
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
