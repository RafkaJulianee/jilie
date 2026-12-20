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
      <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <div className="rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] p-6 text-center sm:p-8">
          <img
            src={jilieIcon}
            alt="Jilie"
            width={64}
            height={64}
            className="mx-auto h-16 w-16 rounded-2xl border-[1.5px] border-[var(--jilie-ink)] object-cover"
          />

          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-3xl">
            Masuk ke <span className="text-[#2563EB]">Jilie</span>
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
            className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl border-[1.5px] border-[var(--jilie-ink)] bg-[#2563EB] px-5 text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white">
              <GoogleMark className="h-4 w-4" />
            </span>
            <span>{googleLoading ? 'Mengarahkan ke Google...' : 'Lanjutkan dengan Google'}</span>
          </button>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] p-3.5 text-left text-xs leading-relaxed text-[var(--jilie-text-secondary)]">
            <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>
              Jilie hanya menggunakan login Google untuk menjaga keamanan komunitas. Tidak ada kata sandi manual yang disimpan.
            </span>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
