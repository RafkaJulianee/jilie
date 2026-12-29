import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandMark } from '../common/BrandMark';
import { ArrowCircleIcon } from '../common/PlayfulMotifs';
import { UserAvatar } from '../common/StateViews';
import { AdminIcon, CloseIcon, MenuIcon, MoonIcon, SlidersIcon, SunIcon, UserIcon, VideoIcon } from '../icons/Icons';

export function AppShell({ children, fullWidth = false, hideFooter = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const isStaff = user?.role === 'admin' || user?.role === 'moderator';
  const showMobileBottomNav = isAuthenticated && !hideFooter;

  const navLinkClass = ({ isActive }) =>
    `inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-all active:scale-[0.96] ${
      isActive
        ? 'bg-[var(--jilie-dock-bg)] text-white'
        : 'text-[var(--jilie-text-secondary)] hover:bg-[var(--jilie-surface-alt)] hover:text-[var(--jilie-text)]'
    }`;

  const bottomNavClass = ({ isActive }) =>
    `flex h-12 w-12 items-center justify-center rounded-full transition-all active:scale-[0.92] ${
      isActive
        ? 'bg-[var(--jilie-dock-pill)] text-white shadow-lg'
        : 'text-white/60 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--jilie-bg)] text-[var(--jilie-text)] transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#5B4BDB] focus:px-4 focus:py-2 text-sm font-semibold text-white"
      >
        Langsung ke konten utama
      </a>

      <header
        style={{ backgroundColor: 'var(--jilie-header-bg)' }}
        className="sticky top-0 z-40 border-b border-[var(--jilie-border)] backdrop-blur-md"
      >
        <div
          className={`mx-auto flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 md:h-18 ${
            fullWidth ? 'max-w-[1600px]' : 'max-w-6xl'
          }`}
        >
          <Link to={isAuthenticated ? '/chat' : '/'} className="inline-flex min-h-[44px] items-center rounded-full pr-1">
            <BrandMark />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-2 md:flex">
            {isAuthenticated ? (
              <>
                <NavLink to="/chat" className={navLinkClass}>
                  <VideoIcon className="h-4 w-4" />
                  Video Chat
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  <UserIcon className="h-4 w-4" />
                  Profil
                </NavLink>
                <NavLink to="/settings" className={navLinkClass}>
                  <SlidersIcon className="h-4 w-4" />
                  Pengaturan
                </NavLink>
                {isStaff && (
                  <NavLink to="/admin" className={navLinkClass}>
                    <AdminIcon className="h-4 w-4" />
                    Admin
                  </NavLink>
                )}
              </>
            ) : (
              <>
                <NavLink to="/" end className={navLinkClass}>
                  Beranda
                </NavLink>
                <a
                  href="#fitur-jilie"
                  className="inline-flex min-h-[40px] items-center rounded-lg px-3 text-sm font-semibold text-[var(--jilie-text-secondary)] transition-colors hover:text-[var(--jilie-text)]"
                >
                  Fitur
                </a>
                <a
                  href="#cakupan-wilayah"
                  className="inline-flex min-h-[40px] items-center rounded-lg px-3 text-sm font-semibold text-[var(--jilie-text-secondary)] transition-colors hover:text-[var(--jilie-text)]"
                >
                  Wilayah
                </a>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
              aria-pressed={!isDark}
              title={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-full border border-[var(--jilie-border)] bg-[var(--jilie-surface)] px-3 text-sm font-semibold text-[var(--jilie-text)] transition-all hover:border-[#5B4BDB] active:scale-[0.96]"
            >
              {isDark ? (
                <>
                  <SunIcon className="h-4 w-4 text-[#FACC15]" />
                  <span className="hidden lg:inline">Terang</span>
                </>
              ) : (
                <>
                  <MoonIcon className="h-4 w-4 text-[#5B4BDB]" />
                  <span className="hidden lg:inline">Gelap</span>
                </>
              )}
            </button>

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/profile"
                  className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-[var(--jilie-border)] bg-[var(--jilie-surface)] py-1 pl-1.5 pr-3.5 transition-all hover:border-[#8576EE]"
                >
                  <UserAvatar src={user?.profile?.avatar_url} name={user?.profile?.display_name || user?.name} size="sm" />
                  <span className="max-w-[130px] truncate text-sm font-semibold text-[var(--jilie-text)]">
                    {user?.profile?.display_name || user?.name}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[44px] rounded-full border border-[var(--jilie-border)] bg-[var(--jilie-surface)] px-4 text-sm font-semibold text-[var(--jilie-text-secondary)] transition-colors hover:border-[#DC2626] hover:text-[#DC2626]"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/login"
                  className="inline-flex min-h-[42px] items-center rounded-full bg-[var(--jilie-dock-bg)] px-5 text-sm font-semibold text-white transition-all hover:bg-[#5B4BDB] active:scale-[0.97]"
                >
                  Masuk dengan Google
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[var(--jilie-border)] bg-[var(--jilie-surface)] px-3.5 text-sm font-semibold text-[var(--jilie-text)] md:hidden"
            >
              {mobileOpen ? <CloseIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
              <span>{mobileOpen ? 'Tutup' : 'Menu'}</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Navigasi seluler"
            className="border-t border-[var(--jilie-border)] bg-[var(--jilie-surface)] px-4 py-4 shadow-xl md:hidden"
          >
            {isAuthenticated && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] p-3">
                <UserAvatar src={user?.profile?.avatar_url} name={user?.profile?.display_name || user?.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--jilie-text)]">
                    {user?.profile?.display_name || user?.name}
                  </p>
                  <p className="truncate text-xs text-[var(--jilie-text-muted)]">@{user?.username}</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <NavLink to="/chat" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    <VideoIcon className="h-4 w-4" />
                    Video Chat
                  </NavLink>
                  <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    <UserIcon className="h-4 w-4" />
                    Profil
                  </NavLink>
                  <NavLink to="/settings" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    <SlidersIcon className="h-4 w-4" />
                    Pengaturan
                  </NavLink>
                  {isStaff && (
                    <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                      <AdminIcon className="h-4 w-4" />
                      Dashboard Admin
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 min-h-[44px] w-full rounded-full border border-[var(--jilie-error-border)] bg-[var(--jilie-error-bg)] px-4 text-center text-sm font-semibold text-[var(--jilie-error-text)]"
                  >
                    Keluar dari akun
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Beranda
                  </NavLink>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="mt-1 inline-flex min-h-[46px] items-center justify-center rounded-full bg-[var(--jilie-dock-bg)] px-5 text-sm font-bold text-white transition-all hover:bg-[#5B4BDB]"
                  >
                    Masuk dengan Google
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main
        id="main-content"
        className={`flex-1 ${showMobileBottomNav ? 'pb-22 md:pb-0' : ''}`}
      >
        {children}
      </main>

      {!hideFooter && (
        <footer
          className={`border-t border-[var(--jilie-border)] bg-[var(--jilie-footer-bg)] ${
            showMobileBottomNav ? 'pb-20 md:pb-0' : ''
          }`}
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-7 text-sm text-[var(--jilie-text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <BrandMark />
              <span className="text-xs sm:text-sm">Random video chat aman berbasis wilayah.</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
              <Link to="/" className="min-h-[44px] inline-flex items-center hover:text-[var(--jilie-text)]">
                Beranda
              </Link>
              {isAuthenticated ? (
                <>
                  <Link to="/chat" className="min-h-[44px] inline-flex items-center hover:text-[var(--jilie-text)]">
                    Video Chat
                  </Link>
                  <Link to="/settings" className="min-h-[44px] inline-flex items-center hover:text-[var(--jilie-text)]">
                    Privasi & Keamanan
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="min-h-[44px] inline-flex items-center hover:text-[var(--jilie-text)]">
                    Masuk dengan Google
                  </Link>
                </>
              )}
            </div>
          </div>
        </footer>
      )}

      {showMobileBottomNav && (
        <nav
          aria-label="Navigasi cepat bawah"
          style={{ bottom: 'max(0.85rem, env(safe-area-inset-bottom))' }}
          className="fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--jilie-dock-bg)] p-2 shadow-2xl md:hidden"
        >
          <NavLink to="/chat" aria-label="Video Chat" className={bottomNavClass}>
            <VideoIcon className="h-5 w-5" />
          </NavLink>
          <NavLink to="/profile" aria-label="Profil" className={bottomNavClass}>
            <UserIcon className="h-5 w-5" />
          </NavLink>
          <NavLink to="/settings" aria-label="Pengaturan" className={bottomNavClass}>
            <SlidersIcon className="h-5 w-5" />
          </NavLink>
          {isStaff && (
            <NavLink to="/admin" aria-label="Admin" className={bottomNavClass}>
              <AdminIcon className="h-5 w-5" />
            </NavLink>
          )}
        </nav>
      )}
    </div>
  );
}
