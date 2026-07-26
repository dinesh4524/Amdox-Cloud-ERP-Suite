"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  CircleDollarSign,
  Users,
  Package,
  FolderKanban,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  badge?: number;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    // Connect to Server-Sent Events (SSE) for realtime notification updates
    const eventSource = new EventSource('/api/notifications/stream?tenantId=default-tenant-uuid');
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setNotifications((prev) => [data, ...prev]);
      } catch (err) {
        console.error('Error parsing SSE event', err);
      }
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const navItems: SidebarItem[] = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Finance & Ledger', href: '/finance', icon: CircleDollarSign },
    { name: 'HR & Payroll', href: '/hr', icon: Users },
    { name: 'Inventory & SCM', href: '/inventory', icon: Package, badge: notifications.filter(n => !n.read && n.type === 'ALERT').length || undefined },
    { name: 'Projects', href: '/projects', icon: FolderKanban },
    { name: 'BI & Reports', href: '/bi', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#0d0e12] text-gray-100 flex font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-[#15171e] border-r border-gray-800 p-5 shrink-0 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-32 -left-32 w-64 h-64 bg-indigo-500 rounded-full blur-[120px] opacity-15 pointer-events-none"></div>

        <div className="flex items-center space-x-3 mb-10 relative">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-md shadow-indigo-500/20">
            <span className="text-white font-black text-base">A</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">Amdox ERP</h1>
            <span className="text-xs text-gray-500 font-medium">Enterprise Suite</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 relative">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-200 group ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500/10 to-indigo-600/5 text-indigo-400 border-l-2 border-indigo-500'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-[#1f222e]'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`h-5 w-5 ${isActive ? 'text-indigo-400' : 'text-gray-400 group-hover:text-gray-200'}`} />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className="bg-red-500/10 text-red-400 text-xs px-2 py-0.5 rounded-full font-bold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User profile section */}
        <div className="border-t border-gray-800 pt-5 mt-auto flex items-center justify-between relative">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
              AD
            </div>
            <div>
              <p className="text-sm font-bold text-white">Amdox Admin</p>
              <p className="text-xs text-gray-500">Super Admin</p>
            </div>
          </div>
          <Link href="/" className="text-gray-500 hover:text-red-400 transition-colors">
            <LogOut className="h-5 w-5" />
          </Link>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-[#15171e] border-b border-gray-800 flex items-center justify-between px-4 z-50">
        <div className="flex items-center space-x-3">
          <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white font-bold">
            A
          </div>
          <span className="font-bold text-white">Amdox ERP</span>
        </div>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="text-gray-400 hover:text-white"
        >
          {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 bg-black/60 z-40" onClick={() => setIsMobileOpen(false)}>
          <aside className="w-64 h-full bg-[#15171e] p-5 pt-20 flex flex-col space-y-6" onClick={(e) => e.stopPropagation()}>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileOpen(false)}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-indigo-500/10 text-indigo-400 border-l-2 border-indigo-500'
                        : 'text-gray-400 hover:text-white hover:bg-[#1f222e]'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className="h-5 w-5" />
                      <span>{item.name}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-gray-800 pt-5 mt-auto flex items-center justify-between">
              <span className="text-sm font-bold text-white">Amdox Admin</span>
              <Link href="/" className="text-gray-400 hover:text-red-400">
                <LogOut className="h-5 w-5" />
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-8 pt-20 md:pt-8 overflow-y-auto max-w-7xl mx-auto w-full relative">
        {children}
      </main>
    </div>
  );
}
