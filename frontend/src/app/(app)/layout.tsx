'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth';
import { notificationsApi } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard, FileText, Settings, Users, Store,
  Bell, LogOut, ChevronRight, Menu, X, BarChart3,
} from 'lucide-react';
import type { UserRole } from '@/types';
import { cn } from '@/lib/utils';

const navItems: {
  href: string;
  label: string;
  icon: any;
  roles: UserRole[];
}[] = [
  { href: '/dashboard', label: '대시보드', icon: LayoutDashboard, roles: ['store_manager', 'oc', 'head', 'admin'] },
  { href: '/pnl', label: 'P&L 관리', icon: FileText, roles: ['store_manager', 'oc', 'head', 'admin'] },
  { href: '/admin/users', label: '사용자 관리', icon: Users, roles: ['admin'] },
  { href: '/admin/stores', label: '매장 관리', icon: Store, roles: ['admin'] },
  { href: '/admin/config', label: '시스템 설정', icon: Settings, roles: ['admin'] },
];

const ROLE_LABELS: Record<UserRole, string> = {
  store_manager: '매장 관리자',
  oc: '운영 코디네이터',
  head: '운영 총괄',
  admin: '시스템 관리자',
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, clearAuth, isAuthenticated } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: unreadData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: notificationsApi.getUnreadCount,
    refetchInterval: 30000,
    enabled: !!user,
  });

  useEffect(() => {
    if (!isAuthenticated()) router.push('/auth/login');
  }, []);

  if (!user) return null;

  const filteredNav = navItems.filter((item) => item.roles.includes(user.role));

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b">
        <span className="text-2xl">🍗</span>
        <div>
          <p className="font-bold text-gray-900 text-sm">P&L Management</p>
          <p className="text-xs text-gray-500">Popeyes Korea</p>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b">
        <div className="bg-green-50 rounded-lg p-3">
          <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
          <p className="text-xs text-green-700 font-medium">{ROLE_LABELS[user.role]}</p>
          <p className="text-xs text-gray-400 truncate">{user.email}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-green-700 text-white'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
              )}
            >
              <item.icon className="h-4 w-4 flex-shrink-0" />
              <span className="flex-1">{item.label}</span>
              {active && <ChevronRight className="h-3 w-3" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t space-y-1">
        <Link
          href="/notifications"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <Bell className="h-4 w-4" />
          <span className="flex-1">알림</span>
          {(unreadData?.count || 0) > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {unreadData.count}
            </span>
          )}
        </Link>
        <button
          onClick={() => { clearAuth(); router.push('/auth/login'); }}
          className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>로그아웃</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 flex-col bg-white border-r flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-60 h-full bg-white shadow-xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3 right-3 p-1 rounded-md hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b">
          <button onClick={() => setSidebarOpen(true)} className="p-1 rounded-md hover:bg-gray-100">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold text-gray-900">🍗 P&L Management</span>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
