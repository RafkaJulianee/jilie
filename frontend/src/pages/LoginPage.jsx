import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { authApi } from '../api/services';
import { extractApiError } from '../api/client';
import { AppShell } from '../components/layout/AppShell';
import { ErrorBanner } from '../components/common/StateViews';
import { GoogleMark, ShieldIcon } from '../components/icons/Icons';
import jilieIcon from '../components/icons/jilie.png';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(() => {
    const oauthErr = searchParams.get('oauth_error');
    if (oauthErr === 'account_restricted') return 'Akun Google Anda sedang dibatasi oleh tim moderasi.';
    if (oauthErr === 'google_failed') return 'Login Google dibatalkan atau gagal diproses. Silakan coba lagi.';
    return '';
  });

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
      <div className="mx-auto max-w-md px-4 py-12 sm:py-18">
        <div className="jilie-stacked-card">
          <div className="jilie-card-shadow relative z-10 rounded-[32px] bg-[var(--jilie-surface)] p-6 text-center sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--jilie-dock-bg)] px-3.5 py-1 text-[11px] font-bold text-white">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
              <span>Akses Aman 18+</span>
            </span>

            <img
              src={jilieIcon}
              alt="Jilie"
              width={72}
              height={72}
              className="mx-auto mt-5 h-18 w-18 rounded-[22px] object-cover shadow-md"
            />

            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-3xl">
              Masuk ke <span className="text-[var(--jilie-accent-text)]">Jilie</span>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
              Gunakan akun Google Anda untuk masuk. Setelah itu Anda bisa melengkapi lokasi wilayah dan verifikasi usia 18+.
            </p>

            <div className="mt-4">
              <ErrorBanner message={error} />
            </div>

            <button
              type="button"
              disabled={googleLoading}
              onClick={handleGoogleLogin}
              className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-full bg-[var(--jilie-dock-bg)] px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#5B4BDB] active:scale-[0.98] disabled:opacity-60"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-xs">
                <GoogleMark className="h-4 w-4" />
              </span>
              <span>{googleLoading ? 'Mengarahkan ke Google...' : 'Lanjutkan dengan Google'}</span>
            </button>

            <div
              style={{ background: 'var(--jilie-pastel-peach)', color: 'var(--jilie-pastel-peach-text)' }}
              className="mt-6 flex items-start gap-2.5 rounded-[22px] p-3.5 text-left text-xs leading-relaxed"
            >
              <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Jilie hanya menggunakan login Google untuk menjaga keamanan komunitas. Tidak ada kata sandi manual yang disimpan.
              </span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
