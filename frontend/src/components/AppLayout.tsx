import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `ah-nav-link flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-500 md:inline-flex md:py-1.5 ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
  }`;

/** Header and page frame for signed-in pages. On small screens the links fold behind a menu button. */
export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useEffect(() => { setProfileOpen(false); setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !profileRef.current?.contains(e.target)) setProfileOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setProfileOpen(false); setMenuOpen(false); } };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, []);
  const navId = useId();
  const close = () => { setMenuOpen(false); setProfileOpen(false); };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap md:grid md:grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link
            to="/"
            onClick={close}
            className="ah-brand mr-auto rounded focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <span aria-hidden="true" className="ah-logo">◈</span> EVENTORA.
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
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/></svg> Dashboard
                </NavLink>
              </li>
              <li>
                <NavLink to="/bookings" className={navClass} onClick={close}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 6v12" strokeDasharray="0"/></svg> My Bookings
                </NavLink>
              </li>
              {isAdmin && (
                <li>
                  <NavLink to="/admin" className={navClass} onClick={close}>
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> Backstage
                  </NavLink>
                </li>
              )}
            </ul>
          </nav>
          <div ref={profileRef} className="relative md:justify-self-end">
            <button type="button" aria-label="Account" aria-expanded={profileOpen} onClick={() => setProfileOpen(v => !v)} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5 hover:bg-slate-50">
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-indigo-50 font-bold text-indigo-700">{user?.name?.slice(0,1).toUpperCase()}</span>
              <span className="text-left text-sm"><span className="block font-semibold">{user?.name}</span>{isAdmin && <span data-role-badge className="block text-xs text-indigo-700">Administrator</span>}</span>
              <span aria-hidden="true">⌄</span>
            </button>
            {profileOpen && <div className="ah-enter absolute right-0 top-full mt-2 min-w-40 rounded-lg border border-slate-200 bg-white p-2 shadow-xl">
              <button type="button" onClick={logout} className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-slate-50">Log out</button>
            </div>}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
