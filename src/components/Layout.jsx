import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FilePlus2,
  History,
  IndianRupee,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', subLabel: 'Overview', icon: LayoutDashboard },
  { id: 'tenants', label: 'Tenants', subLabel: 'Kirayedar', icon: Users },
  { id: 'generate', label: 'Generate Monthly Rent', subLabel: 'Naya Bill', icon: FilePlus2 },
  { id: 'history', label: 'Billing History', subLabel: 'Purane Bills', icon: History },
  { id: 'payments', label: 'Payment Management', subLabel: 'Hisab / Jama', icon: IndianRupee },
  { id: 'settings', label: 'Settings', subLabel: 'App Setup', icon: Settings },
];

export default function Layout({ activeTab, onNavigate, children }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow">
            <Home className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Kiraya Manager</h1>
            <p className="text-xs text-slate-400">Admin Panel</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800"
          aria-label="Close menu"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-colors ${
                isActive
                  ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                  : 'text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <div className="text-base leading-snug truncate">{item.label}</div>
                <div className={`text-xs ${isActive ? 'text-emerald-100' : 'text-slate-400'}`}>
                  {item.subLabel}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="mb-3 px-2">
          <div className="text-sm font-semibold text-white truncate">{user?.name || 'Admin'}</div>
          <div className="text-xs text-slate-400 truncate">{user?.mobileNumber}</div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-100 font-semibold transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{currentNav.label}</h2>
              <p className="text-xs sm:text-sm text-slate-500">{currentNav.subLabel}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNav('generate')}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>+ Generate Bill</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
