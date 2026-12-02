/**
 * Admin section layout with server-side authorization guard.
 *
 * All /admin/* routes are protected by the same authorization check.
 */

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isAdmin } from '@/lib/analytics/admin';
import ForbiddenPage from './forbidden/page';
import './analytics/admin-analytics.css';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Require authentication
  if (!user) {
    redirect('/login?next=/admin/analytics');
  }

  // Require admin authorization
  const authorized = await isAdmin(user.id);
  if (!authorized) {
    // The standalone forbidden page inherits this layout too. Rendering its
    // view here avoids a redirect back into the same authorization check.
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}
