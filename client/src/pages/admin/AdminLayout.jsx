import { Outlet } from 'react-router-dom';

// The admin links live in the sidebar, this just frames the page.
export default function AdminLayout() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Admin panel</h1>
        <p className="text-sm text-muted-foreground">Manage users, posts and comments.</p>
      </div>
      <Outlet />
    </div>
  );
}
