import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiRequest } from './api/client';
import Layout from './components/Layout';
import BillDetailModal from './components/BillDetailModal';
import PaymentModal from './components/PaymentModal';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TenantsPage from './pages/TenantsPage';
import GenerateBillPage from './pages/GenerateBillPage';
import BillingHistoryPage from './pages/BillingHistoryPage';
import PaymentsPage from './pages/PaymentsPage';
import SettingsPage from './pages/SettingsPage';

function AdminWorkspace() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settings, setSettings] = useState(null);
  const [selectedBill, setSelectedBill] = useState(null);
  const [payingBill, setPayingBill] = useState(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!user) return;
    apiRequest('/api/settings')
      .then((res) => setSettings(res.settings))
      .catch(() => {});
  }, [user]);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleConfirmPayment = async ({ billId, paymentStatus, paymentDate, paymentMethod }) => {
    setPaymentBusy(true);
    try {
      const res = await apiRequest(`/api/bills/${billId}/payment`, {
        method: 'PUT',
        body: JSON.stringify({ paymentStatus, paymentDate, paymentMethod }),
      });
      setPayingBill(null);
      if (selectedBill && selectedBill._id === billId) {
        setSelectedBill(res.bill);
      }
      triggerRefresh();
    } catch (err) {
      alert(err.message || 'Failed to update payment status');
    } finally {
      setPaymentBusy(false);
    }
  };

  const handleMarkUnpaid = async (bill) => {
    if (!window.confirm(`Mark ${bill.tenantNameSnapshot}'s bill as UNPAID?`)) return;
    try {
      const res = await apiRequest(`/api/bills/${bill._id}/payment`, {
        method: 'PUT',
        body: JSON.stringify({ paymentStatus: 'unpaid' }),
      });
      if (selectedBill && selectedBill._id === bill._id) {
        setSelectedBill(res.bill);
      }
      triggerRefresh();
    } catch (err) {
      alert(err.message || 'Failed to mark bill as unpaid');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-lg font-medium">
        Loading Kiraya Manager...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout activeTab={activeTab} onNavigate={setActiveTab}>
      {activeTab === 'dashboard' && (
        <DashboardPage
          onNavigate={setActiveTab}
          onSelectBill={setSelectedBill}
          onMarkPaidClick={setPayingBill}
          paymentNote={settings?.paymentNote}
          refreshKey={refreshKey}
        />
      )}
      {activeTab === 'tenants' && (
        <TenantsPage settings={settings} onDataChanged={triggerRefresh} />
      )}
      {activeTab === 'generate' && (
        <GenerateBillPage settings={settings} onDataChanged={triggerRefresh} />
      )}
      {activeTab === 'history' && (
        <BillingHistoryPage
          onSelectBill={setSelectedBill}
          onMarkPaidClick={setPayingBill}
          paymentNote={settings?.paymentNote}
          refreshKey={refreshKey}
        />
      )}
      {activeTab === 'payments' && (
        <PaymentsPage
          onMarkPaidClick={setPayingBill}
          onMarkUnpaidClick={handleMarkUnpaid}
          paymentNote={settings?.paymentNote}
          refreshKey={refreshKey}
        />
      )}
      {activeTab === 'settings' && (
        <SettingsPage settings={settings} onSettingsSaved={setSettings} />
      )}

      <BillDetailModal
        bill={selectedBill}
        paymentNote={settings?.paymentNote}
        onClose={() => setSelectedBill(null)}
        onMarkPaidClick={(bill) => setPayingBill(bill)}
        onMarkUnpaidClick={handleMarkUnpaid}
      />

      <PaymentModal
        bill={payingBill}
        onClose={() => setPayingBill(null)}
        onConfirm={handleConfirmPayment}
        loading={paymentBusy}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AdminWorkspace />
    </AuthProvider>
  );
}
