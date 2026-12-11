import { useId, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-500 md:inline-block md:py-1.5 ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
  }`;

/** Header and page frame for signed-in pages. On small screens the links fold behind a menu button. */
export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navId = useId();
  const close = () => setMenuOpen(false);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link
            to="/"
            onClick={close}
            className="mr-auto rounded text-lg font-bold text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            Event Tickets
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={navId}
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-500 md:hidden"
          >
            Menu
          </button>
          <nav
            id={navId}
            aria-label="Main"
            className={`${menuOpen ? 'block' : 'hidden'} order-last w-full md:order-none md:block md:w-auto`}
          >
            <ul className="flex flex-col gap-1 md:flex-row md:items-center">
              <li>
                <NavLink to="/" end className={navClass} onClick={close}>
                  Dashboard
                </NavLink>
              </li>
              <li>
                <NavLink to="/bookings" className={navClass} onClick={close}>
                  My Bookings
                </NavLink>
              </li>
              {isAdmin && (
                <li>
                  <NavLink to="/admin" className={navClass} onClick={close}>
                    Admin
                  </NavLink>
                </li>
              )}
            </ul>
          </nav>
          <div className="order-last flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-2 md:order-none md:w-auto md:border-0 md:pt-0">
            <span className="flex items-center gap-2 text-sm text-slate-600">
              {user?.name}
              {isAdmin && (
                <span data-role-badge className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  Admin
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
