import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  KanbanSquare,
  BellRing,
  LogOut,
} from 'lucide-react';
import { Logo } from '../ui/Logo.jsx';
import { useCurrentUser, useLogout } from '../../features/auth/hooks/useAuth.js';
import { getAvatarTone } from '../../utils/format.js';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/applications', label: 'Applications', icon: Briefcase },
  { to: '/board', label: 'Kanban Board', icon: KanbanSquare },
  { to: '/follow-ups', label: 'Follow-ups', icon: BellRing },
];

export function SidebarContent({ onNavigate }) {
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div className="flex h-full flex-col bg-white border-r border-line">
      <div className="flex h-16 items-center px-5 border-b border-line">
        <NavLink to="/dashboard" onClick={onNavigate} className="focus-visible:outline-none">
          <Logo />
        </NavLink>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-light text-primary'
                    : 'text-ink-secondary hover:bg-slate-100 hover:text-ink'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-line p-3 space-y-2">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${getAvatarTone(user?.name || 'User')}`}
            aria-hidden="true"
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{user?.name || 'Account'}</p>
            <p className="truncate text-xs text-ink-secondary">{user?.email || ''}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-red-50 hover:text-danger disabled:opacity-60"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{logout.isPending ? 'Signing out...' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
      <SidebarContent />
    </aside>
  );
}
