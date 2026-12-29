import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi, profileApi, safetyApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useRegions } from '../hooks/useRegions';
import { AppShell } from '../components/layout/AppShell';
import { SquiggleUnderline } from '../components/common/PlayfulMotifs';
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner, UserAvatar } from '../components/common/StateViews';

export function ProfilePage() {
  const { user, setUser, refreshUser } = useAuth();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    username: '',
    display_name: '',
    bio: '',
    gender: 'prefer_not_to_say',
    country_id: '',
    province_id: '',
    city_id: '',
    preferred_scope: 'country',
  });

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      username: user.username || '',
      display_name: user.profile?.display_name || user.name || '',
      bio: user.profile?.bio || '',
      gender: user.profile?.gender || 'prefer_not_to_say',
      country_id: user.profile?.country_id ? String(user.profile.country_id) : '',
      province_id: user.profile?.province_id ? String(user.profile.province_id) : '',
      city_id: user.profile?.city_id ? String(user.profile.city_id) : '',
      preferred_scope: user.profile?.preferred_scope || 'country',
    });
  }, [user]);

  const { countries, provinces, cities, loadingCountries, loadingProvinces, loadingCities } = useRegions(
    form.country_id,
    form.province_id
  );

  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState('');

  useEffect(() => {
    let active = true;
    safetyApi
      .recentSessions()
      .then((list) => {
        if (active) setSessions(list);
      })
      .catch((err) => {
        if (active) setSessionsError(extractApiError(err, 'Gagal memuat riwayat sesi.'));
      })
      .finally(() => {
        if (active) setSessionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = {
        ...form,
        country_id: form.country_id ? Number(form.country_id) : undefined,
        province_id: form.province_id ? Number(form.province_id) : null,
        city_id: form.city_id ? Number(form.city_id) : null,
      };
      const result = await profileApi.update(payload);
      setUser(result.user);
      setSuccess('Perubahan profil dan wilayah berhasil disimpan.');
    } catch (err) {
      setError(extractApiError(err, 'Gagal memperbarui profil.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');
    setAvatarBusy(true);
    try {
      const result = await profileApi.uploadAvatar(file);
      setUser(result.user);
      setSuccess('Foto profil berhasil diperbarui.');
    } catch (err) {
      setError(extractApiError(err, 'Gagal mengunggah foto profil (maks 2 MB, JPG/PNG/WEBP).'));
    } finally {
      setAvatarBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAvatar = async () => {
    setError('');
    setSuccess('');
    setAvatarBusy(true);
    try {
      const result = await profileApi.deleteAvatar();
      setUser(result.user);
      setSuccess('Foto profil dihapus.');
    } catch (err) {
      setError(extractApiError(err, 'Gagal menghapus foto profil.'));
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setError('');
    setSuccess('');
    setResendBusy(true);
    try {
      const result = await authApi.resendVerification();
      setSuccess(result.message || 'Tautan verifikasi dikirim ulang.');
      if (result.dev_verification_url) {
        setDevVerifyUrl(result.dev_verification_url);
      }
    } catch (err) {
      setError(extractApiError(err, 'Gagal mengirim ulang verifikasi email.'));
    } finally {
      setResendBusy(false);
    }
  };

  const handleVerifyLocalLink = async () => {
    if (!devVerifyUrl) return;
    try {
      await fetch(devVerifyUrl, { headers: { Accept: 'application/json' } });
      await refreshUser();
      setDevVerifyUrl('');
      setSuccess('Email Anda berhasil diverifikasi.');
    } catch {
      setError('Gagal menyelesaikan verifikasi email.');
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor((seconds || 0) / 60);
    const secs = (seconds || 0) % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const fieldClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] px-3.5 text-base text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)] disabled:opacity-50 sm:text-sm';

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--jilie-border)] pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[var(--jilie-text)]">
              Profil{' '}
              <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-accent-text)]">
                Pengguna
                <SquiggleUnderline color="#FFE07D" className="absolute -bottom-1.5 left-0 h-2.5 w-full" />
              </span>
            </h1>
            <p className="mt-2 text-sm text-[var(--jilie-text-secondary)]">
              Kelola tampilan nama, foto profil, dan wilayah yang digunakan mesin pencocokan regional.
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-bold ${
              user?.email_verified
                ? 'border-[var(--jilie-success-border)] bg-[var(--jilie-success-bg)] text-[var(--jilie-success-text)]'
                : 'border-[var(--jilie-warn-border)] bg-[var(--jilie-warn-bg)] text-[var(--jilie-warn-text)]'
            }`}
          >
            {user?.email_verified ? 'Email terverifikasi' : 'Email belum terverifikasi'}
          </span>
        </div>

        <div className="mt-5 space-y-3">
          <ErrorBanner message={error} />
          <SuccessBanner message={success} />
        </div>

        {!user?.email_verified && (
          <div className="mt-5 rounded-2xl border border-[var(--jilie-warn-border)] bg-[var(--jilie-warn-bg)] p-4 text-sm text-[var(--jilie-warn-text)]">
            <p className="font-semibold">Verifikasi email diperlukan sebelum memulai video chat.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendBusy}
                className="min-h-[44px] rounded-full bg-[#5B4BDB] px-4 text-xs font-semibold text-white transition-all hover:bg-[#4A3BC7] active:scale-[0.97] disabled:opacity-60"
              >
                {resendBusy ? 'Mengirim...' : 'Kirim ulang tautan verifikasi'}
              </button>
              {devVerifyUrl && (
                <button
                  type="button"
                  onClick={handleVerifyLocalLink}
                  className="min-h-[44px] rounded-full border border-[#5B4BDB] bg-[var(--jilie-accent-soft-bg)] px-4 text-xs font-semibold text-[var(--jilie-accent-soft-text)]"
                >
                  Verifikasi sekarang (mode lokal)
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <div className="rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-6 shadow-[var(--jilie-shadow-soft)]">
              <div className="flex flex-col items-center text-center">
                <UserAvatar
                  src={user?.profile?.avatar_url}
                  name={user?.profile?.display_name || user?.name}
                  size="lg"
                />
                <h2 className="mt-4 text-lg font-bold text-[var(--jilie-text)]">
                  {user?.profile?.display_name || user?.name}
                </h2>
                <p className="text-sm text-[var(--jilie-text-muted)]">@{user?.username}</p>
                <p className="mt-1 text-xs text-[var(--jilie-text-muted)]">{user?.email}</p>
              </div>

              <div className="mt-6 flex flex-col gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="sr-only"
                  id="avatar-upload-input"
                />
                <label
                  htmlFor="avatar-upload-input"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#5B4BDB] px-4 text-sm font-bold text-white transition-colors hover:bg-[#5B4BDB]"
                >
                  {avatarBusy ? 'Mengunggah...' : 'Unggah Foto Profil'}
                </label>
                {user?.profile?.avatar_url && (
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={handleDeleteAvatar}
                    className="min-h-[44px] w-full rounded-full border border-[var(--jilie-border-strong)] px-4 text-sm font-semibold text-[var(--jilie-text-secondary)] hover:border-[#DC2626] hover:text-[#DC2626] disabled:opacity-60"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
              <p className="mt-3 text-center text-xs text-[var(--jilie-text-muted)]">Format JPG, PNG, atau WEBP. Maksimal 2 MB.</p>
            </div>
          </aside>

          <section className="lg:col-span-8">
            <form
              onSubmit={handleSaveProfile}
              className="space-y-5 rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-6 shadow-sm"
            >
              <h2 className="text-lg font-bold text-[var(--jilie-text)]">Detail Profil & Lokasi</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-display" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Nama Tampilan (terlihat oleh partner)
                  </label>
                  <input
                    id="prof-display"
                    type="text"
                    required
                    value={form.display_name}
                    onChange={(e) => setForm((p) => ({ ...p, display_name: e.target.value }))}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="prof-username" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Username
                  </label>
                  <input
                    id="prof-username"
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                    className={fieldClass}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Nama Akun
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label htmlFor="prof-gender" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Gender
                  </label>
                  <select
                    id="prof-gender"
                    value={form.gender}
                    onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                    className={fieldClass}
                  >
                    <option value="prefer_not_to_say">Tidak ingin menyebutkan</option>
                    <option value="male">Laki-laki</option>
                    <option value="female">Perempuan</option>
                    <option value="other">Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prof-bio" className="block text-sm font-semibold text-[var(--jilie-text)]">
                  Bio Singkat
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={300}
                  value={form.bio}
                  onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Minat obrolan atau bahasa yang Anda gunakan"
                  className="mt-1.5 w-full rounded-xl border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface-alt)] p-3 text-sm text-[var(--jilie-text)] placeholder-[var(--jilie-text-muted)]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="prof-country" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Negara
                  </label>
                  <select
                    id="prof-country"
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
                    className={fieldClass}
                  >
                    <option value="">Pilih negara</option>
                    {countries.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prof-province" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Provinsi
                  </label>
                  <select
                    id="prof-province"
                    disabled={!form.country_id || loadingProvinces}
                    value={form.province_id}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        province_id: e.target.value,
                        city_id: '',
                      }))
                    }
                    className={fieldClass}
                  >
                    <option value="">Pilih provinsi</option>
                    {provinces.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {prov.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prof-city" className="block text-sm font-semibold text-[var(--jilie-text)]">
                    Kabupaten / Kota
                  </label>
                  <select
                    id="prof-city"
                    disabled={!form.province_id || loadingCities}
                    value={form.city_id}
                    onChange={(e) => setForm((p) => ({ ...p, city_id: e.target.value }))}
                    className={fieldClass}
                  >
                    <option value="">Pilih kab/kota</option>
                    {cities.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prof-scope" className="block text-sm font-semibold text-[var(--jilie-text)]">
                  Cakupan Pencarian Default
                </label>
                <select
                  id="prof-scope"
                  value={form.preferred_scope}
                  onChange={(e) => setForm((p) => ({ ...p, preferred_scope: e.target.value }))}
                  className={fieldClass}
                >
                  <option value="city">Kabupaten / Kota</option>
                  <option value="province">Provinsi</option>
                  <option value="country">Negara</option>
                  <option value="global">Global</option>
                </select>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[46px] w-full rounded-full bg-[#5B4BDB] px-7 text-sm font-bold text-white transition-colors hover:bg-[#5B4BDB] disabled:opacity-60 sm:w-auto"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>

            <div className="mt-8 rounded-[28px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[var(--jilie-text)]">Riwayat Sesi Video Terakhir</h2>
              <p className="mt-1 text-xs text-[var(--jilie-text-muted)]">
                Hanya menyimpan metadata waktu dan cakupan wilayah. Video dan audio tidak pernah direkam.
              </p>

              <div className="mt-4">
                {sessionsLoading ? (
                  <LoadingState message="Memuat riwayat sesi video..." />
                ) : sessionsError ? (
                  <ErrorBanner message={sessionsError} />
                ) : sessions.length === 0 ? (
                  <EmptyState
                    title="Belum ada sesi video chat"
                    description="Riwayat ringkas akan tampil di sini setelah Anda menyelesaikan panggilan pertama."
                  />
                ) : (
                  <div className="divide-y divide-[var(--jilie-border)]">
                    {sessions.map((item) => (
                      <div key={item.session_uuid} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div className="flex items-center gap-3">
                          <UserAvatar src={item.partner?.avatar_url} name={item.partner?.display_name} size="sm" />
                          <div>
                            <p className="font-semibold text-[var(--jilie-text)]">
                              {item.partner?.display_name || 'Pengguna'}
                            </p>
                            <p className="text-xs text-[var(--jilie-text-muted)]">
                              Cakupan: {item.matched_scope} | Status: {item.status}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[var(--jilie-accent-text)]">
                          {formatDuration(item.duration_seconds)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
