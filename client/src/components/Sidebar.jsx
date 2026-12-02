import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  FileText,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Newspaper,
  PenSquare,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import UserAvatar from './UserAvatar';

function NavItem({ to, icon: Icon, end, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
            : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
        )
      }
    >
      <Icon className="size-4" />
      {children}
    </NavLink>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </p>
      {children}
    </div>
  );
}

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <div className="flex h-full flex-col border-r bg-slate-100 text-slate-800">
      <Link to="/" className="flex items-center gap-2 px-6 py-5 text-xl font-bold tracking-tight">
        <span className="grid size-9 place-items-center rounded-lg bg-indigo-600 text-white">
          <Newspaper className="size-5" />
        </span>
        BlogPortal
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        <Section title="Blog">
          <NavItem to="/" icon={Home} end>
            Home
          </NavItem>
          {user && (
            <>
              <NavItem to="/posts/new" icon={PenSquare}>
                Write a post
              </NavItem>
              <NavItem to="/my-posts" icon={FileText}>
                My posts
              </NavItem>
            </>
          )}
        </Section>

        {user?.role === 'admin' && (
          <Section title="Admin">
            <NavItem to="/admin" icon={LayoutDashboard} end>
              Dashboard
            </NavItem>
            <NavItem to="/admin/users" icon={Users}>
              Users
            </NavItem>
            <NavItem to="/admin/posts" icon={Newspaper}>
              Posts
            </NavItem>
            <NavItem to="/admin/comments" icon={MessageSquare}>
              Comments
            </NavItem>
            <NavItem to="/admin/activity" icon={Activity}>
              Activity
            </NavItem>
          </Section>
        )}

        {!user && (
          <Section title="Account">
            <NavItem to="/login" icon={LogIn}>
              Login
            </NavItem>
            <NavItem to="/register" icon={UserPlus}>
              Register
            </NavItem>
          </Section>
        )}
      </nav>

      {user && (
        <div className="m-3 flex items-center gap-3 rounded-lg border bg-white p-3">
          <UserAvatar name={user.name} className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs capitalize text-slate-500">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
