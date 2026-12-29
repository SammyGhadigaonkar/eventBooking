import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  CalendarClock,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Mic2,
  ScrollText,
  Sparkles,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../AuthContext.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/events', label: 'Events', icon: Sparkles },
  { to: '/sessions', label: 'Sessions & Tickets', icon: CalendarClock },
  { to: '/categories', label: 'Categories', icon: Tag },
  { to: '/locations', label: 'Locations', icon: MapPin },
  { to: '/artists', label: 'Artists', icon: Mic2 },
  { to: '/bookings', label: 'Bookings', icon: Ticket },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText },
];

export function Shell({ children }) {
  const { admin, logout } = useAdminAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col rounded-2xl bg-gradient-to-b from-neon-pink/90 via-purple-700/90 to-indigo-900/95 p-4 text-white shadow-2xl">
      <div className="mb-6 flex items-center justify-between border-b border-white/20 px-2 pb-4">
        <div className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <Sparkles className="h-5 w-5" />
          <span>EventPulse</span>
        </div>
        <button className="lg:hidden" onClick={() => setDrawerOpen(false)}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-white/20 font-bold text-white shadow' : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-white/20 pt-4">
        <div className="mb-2 px-2 text-xs text-white/80">
          <div className="font-bold text-white">{admin?.name}</div>
          <div className="truncate text-[11px]">{admin?.email}</div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-black/25 py-2 text-xs font-semibold hover:bg-black/40"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-obsidian">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 p-4 lg:block">
        <div className="sticky top-4 h-[calc(100vh-2rem)]">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/60 lg:hidden">
          <div className="h-full w-64 p-3">{sidebarContent}</div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-obsidian/90 px-4 py-3 backdrop-blur lg:px-8">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-lg p-2 text-slate-300 hover:bg-card lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Admin Control Center
          </div>
          <div className="text-xs text-slate-400">
            Role: <span className="font-bold text-neon-teal">{admin?.role}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
