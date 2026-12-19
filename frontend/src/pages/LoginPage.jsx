import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/services';
import { extractApiError } from '../api/client';
import { AppShell } from '../components/layout/AppShell';
import { ArrowCircleIcon, SquiggleUnderline } from '../components/common/PlayfulMotifs';
import { ErrorBanner, SuccessBanner } from '../components/common/StateViews';
import { GoogleMark } from '../components/icons/Icons';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({ login: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(() => {
    const oauthErr = searchParams.get('oauth_error');
    if (oauthErr === 'account_restricted') return 'Akun Google Anda sedang dibatasi oleh tim moderasi.';
    if (oauthErr === 'google_failed') return 'Autentikasi Google dibatalkan atau gagal diproses.';
    return '';
  });

  const verifiedParam = searchParams.get('verified');
  const fromPath = location.state?.from || '/chat';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(form);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Gagal masuk. Periksa kembali kredensial Anda.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const data = await authApi.googleRedirect();
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setError(extractApiError(err, 'Gagal menghubungkan ke Google OAuth.'));
      setGoogleLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-md px-4 py-7 sm:py-16">
        <div className="rounded-[24px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm sm:rounded-[28px] sm:p-8">
          <h1 className="text-3xl font-extrabold text-[var(--jilie-text)]">
            Masuk ke{' '}
            <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-accent-text)]">
              Jilie
              <SquiggleUnderline color="#FACC15" className="absolute -bottom-1.5 left-0 h-2.5 w-full" />
            </span>
          </h1>
          <p className="mt-2.5 text-sm text-[var(--jilie-text-secondary)]">
            Gunakan email atau username terdaftar untuk membuka ruang video chat regional.
          </p>

          <div className="mt-5 space-y-3">
            {verifiedParam === '1' && (
              <SuccessBanner message="Email Anda berhasil diverifikasi. Silakan masuk untuk mulai menggunakan video chat." />
            )}
            {verifiedParam === 'invalid' && (
              <ErrorBanner message="Tautan verifikasi email tidak valid atau sudah kedaluwarsa." />
            )}
            <ErrorBanner message={error} />
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-identifier" className="block text-sm font-semibold text-[var(--jilie-text)]">
                Email atau Username
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                required
                value={form.login}
                onChange={(e) => setForm((prev) => ({ ...prev, login: e.target.value }))}
                placeholder="email@domain.com atau username"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-4 text-base text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)] focus:border-[#2563EB] sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-[var(--jilie-text)]">
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Masukkan kata sandi"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-4 text-base text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)] focus:border-[#2563EB] sm:text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-between rounded-full bg-[#1D4ED8] py-1.5 pl-6 pr-2 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
            >
              <span>{submitting ? 'Memproses login...' : 'Masuk ke Ruang Chat'}</span>
              <ArrowCircleIcon className="h-8 w-8" bgClass="bg-white text-[#091229]" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-[var(--jilie-text-muted)]">
            <span className="h-px flex-1 bg-[var(--jilie-border)]" />
            <span>atau</span>
            <span className="h-px flex-1 bg-[var(--jilie-border)]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-4 text-sm font-semibold text-[var(--jilie-text)] transition-colors hover:border-[#2563EB] hover:bg-[var(--jilie-surface-hover)] disabled:opacity-60"
          >
            <GoogleMark className="h-5 w-5" />
            <span>{googleLoading ? 'Mengarahkan ke Google...' : 'Masuk dengan Google'}</span>
          </button>

          <p className="mt-6 text-center text-sm text-[var(--jilie-text-muted)]">
            Belum punya akun?{' '}
            <Link to="/register" className="font-semibold text-[var(--jilie-accent-text)] hover:underline">
              Buat akun sekarang
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
