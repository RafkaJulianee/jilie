import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRegions } from '../hooks/useRegions';
import { extractApiError } from '../api/client';
import { AppShell } from '../components/layout/AppShell';
import { ArrowCircleIcon, SquiggleUnderline } from '../components/common/PlayfulMotifs';
import { ErrorBanner, SuccessBanner } from '../components/common/StateViews';

export function RegisterPage() {
  const { register, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    password_confirmation: '',
    date_of_birth: '',
    country_id: '',
    province_id: '',
    city_id: '',
    preferred_scope: 'country',
    accept_safety_policy: false,
  });

  const { countries, provinces, cities, loadingCountries, loadingProvinces, loadingCities, error: regionError } =
    useRegions(form.country_id, form.province_id);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [devVerifyUrl, setDevVerifyUrl] = useState('');
  const [verifyingDev, setVerifyingDev] = useState(false);

  const maxDob = (() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 18);
    return date.toISOString().split('T')[0];
  })();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        ...form,
        country_id: Number(form.country_id),
        province_id: form.province_id ? Number(form.province_id) : null,
        city_id: form.city_id ? Number(form.city_id) : null,
      };
      const result = await register(payload);

      if (result.dev_verification_url) {
        setDevVerifyUrl(result.dev_verification_url);
      } else {
        navigate('/chat', { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, 'Pendaftaran gagal. Periksa data yang Anda isi.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLocalDevVerify = async () => {
    if (!devVerifyUrl) return;
    setVerifyingDev(true);
    try {
      await fetch(devVerifyUrl, { headers: { Accept: 'application/json' } });
      await refreshUser();
      navigate('/chat', { replace: true });
    } catch {
      setError('Gagal memverifikasi email secara otomatis.');
    } finally {
      setVerifyingDev(false);
    }
  };

  const inputClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-3.5 text-base text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)] focus:border-[#2563EB] sm:text-sm';
  const selectClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] px-3 text-base text-[var(--jilie-text)] disabled:opacity-50 sm:text-sm';

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-4 py-6 sm:py-14">
        <div className="rounded-[24px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5 shadow-sm sm:rounded-[28px] sm:p-8">
          <h1 className="text-3xl font-extrabold text-[var(--jilie-text)]">
            Buat Akun{' '}
            <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-accent-text)]">
              Jilie
              <SquiggleUnderline color="#FACC15" className="absolute -bottom-1.5 left-0 h-2.5 w-full" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-[var(--jilie-text-secondary)]">
            Lengkapi identitas akun, tanggal lahir (minimal 18 tahun), dan wilayah profil untuk pencocokan video chat.
          </p>

          <div className="mt-5 space-y-3">
            <ErrorBanner message={error || regionError} />
            {devVerifyUrl && (
              <div className="space-y-3">
                <SuccessBanner message="Akun berhasil dibuat. Verifikasi email diperlukan sebelum masuk ke antrean video chat." />
                <div className="rounded-2xl border border-[#2563EB]/50 bg-[var(--jilie-accent-soft-bg)] p-4 text-sm text-[var(--jilie-text)]">
                  <p className="font-bold text-[var(--jilie-accent-soft-text)]">Mode Pengembangan Lokal (Mail Log Aktif)</p>
                  <p className="mt-1 text-xs text-[var(--jilie-text-secondary)]">
                    Tautan verifikasi email tercatat di log Laravel. Klik tombol di bawah untuk memverifikasi akun Anda sekarang.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleLocalDevVerify}
                      disabled={verifyingDev}
                      className="min-h-[44px] rounded-full bg-[#1D4ED8] px-5 text-sm font-semibold text-white hover:bg-[#2563EB] disabled:opacity-60"
                    >
                      {verifyingDev ? 'Memverifikasi...' : 'Verifikasi Email Sekarang & Masuk'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/chat')}
                      className="min-h-[44px] rounded-full border border-[var(--jilie-border-strong)] px-4 text-sm text-[var(--jilie-text)] hover:border-[#2563EB]"
                    >
                      Lanjut nanti
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {!devVerifyUrl && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-name" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Nama Lengkap
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Nama tampilan Anda"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="reg-username" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Username
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                    placeholder="huruf, angka, titik, underscore"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="reg-dob" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Tanggal Lahir (Minimal 18 Tahun)
                  </label>
                  <input
                    id="reg-dob"
                    type="date"
                    required
                    max={maxDob}
                    value={form.date_of_birth}
                    onChange={(e) => setForm((p) => ({ ...p, date_of_birth: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-password" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Kata Sandi
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Minimal 8 karakter, huruf & angka"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="reg-password-confirm" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Konfirmasi Kata Sandi
                  </label>
                  <input
                    id="reg-password-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={form.password_confirmation}
                    onChange={(e) => setForm((p) => ({ ...p, password_confirmation: e.target.value }))}
                    placeholder="Ulangi kata sandi"
                    className={inputClass}
                  />
                </div>
              </div>

              <fieldset className="rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] p-4">
                <legend className="px-2 text-xs font-bold uppercase tracking-wide text-[var(--jilie-accent-text)]">
                  Wilayah Profil (Pencocokan Regional)
                </legend>
                <div className="mt-2 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="reg-country" className="block text-sm font-medium text-[var(--jilie-text)]">
                      Negara
                    </label>
                    <select
                      id="reg-country"
                      required
                      disabled={loadingCountries}
                      value={form.country_id}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          country_id: e.target.value,
                          province_id: '',
                          city_id: '',
                        }))
                      }
                      className={selectClass}
                    >
                      <option value="">{loadingCountries ? 'Memuat...' : 'Pilih negara'}</option>
                      {countries.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-province" className="block text-sm font-medium text-[var(--jilie-text)]">
                      Provinsi
                    </label>
                    <select
                      id="reg-province"
                      disabled={!form.country_id || loadingProvinces}
                      value={form.province_id}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          province_id: e.target.value,
                          city_id: '',
                        }))
                      }
                      className={selectClass}
                    >
                      <option value="">{loadingProvinces ? 'Memuat...' : 'Pilih provinsi'}</option>
                      {provinces.map((prov) => (
                        <option key={prov.id} value={prov.id}>
                          {prov.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-city" className="block text-sm font-medium text-[var(--jilie-text)]">
                      Kabupaten / Kota
                    </label>
                    <select
                      id="reg-city"
                      disabled={!form.province_id || loadingCities}
                      value={form.city_id}
                      onChange={(e) => setForm((p) => ({ ...p, city_id: e.target.value }))}
                      className={selectClass}
                    >
                      <option value="">{loadingCities ? 'Memuat...' : 'Pilih kab/kota'}</option>
                      {cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="reg-scope" className="block text-sm font-medium text-[var(--jilie-text)]">
                    Jangkauan Pencarian Bawaan
                  </label>
                  <select
                    id="reg-scope"
                    value={form.preferred_scope}
                    onChange={(e) => setForm((p) => ({ ...p, preferred_scope: e.target.value }))}
                    className={selectClass}
                  >
                    <option value="city">Kabupaten / Kota yang sama</option>
                    <option value="province">Provinsi yang sama</option>
                    <option value="country">Negara yang sama</option>
                    <option value="global">Global (seluruh negara)</option>
                  </select>
                </div>
              </fieldset>

              <label className="flex items-start gap-3 rounded-2xl border border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] p-4 text-sm text-[var(--jilie-text-secondary)]">
                <input
                  type="checkbox"
                  required
                  checked={form.accept_safety_policy}
                  onChange={(e) => setForm((p) => ({ ...p, accept_safety_policy: e.target.checked }))}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#1D4ED8]"
                />
                <span>
                  Saya menyatakan berusia minimal 18 tahun dan menyetujui kebijakan keamanan serta pedoman komunitas Jilie.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[50px] w-full items-center justify-between rounded-full bg-[#1D4ED8] py-1.5 pl-6 pr-2 text-sm font-bold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
              >
                <span>{submitting ? 'Membuat akun...' : 'Daftar Akun Jilie'}</span>
                <ArrowCircleIcon className="h-8 w-8" bgClass="bg-white text-[#091229]" />
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[var(--jilie-text-muted)]">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-semibold text-[var(--jilie-accent-text)] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
