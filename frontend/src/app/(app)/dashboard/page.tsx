'use client';

import { useAuthStore } from '@/store/auth';
import StoreDashboard from '@/components/dashboards/StoreDashboard';
import OcDashboard from '@/components/dashboards/OcDashboard';
import HeadDashboard from '@/components/dashboards/HeadDashboard';
import AdminDashboard from '@/components/dashboards/AdminDashboard';

export default function DashboardPage() {
  const { user } = useAuthStore();
  if (!user) return null;

  switch (user.role) {
    case 'store_manager': return <StoreDashboard />;
    case 'oc': return <OcDashboard />;
    case 'head': return <HeadDashboard />;
    case 'admin': return <AdminDashboard />;
    default: return null;
  }
}
