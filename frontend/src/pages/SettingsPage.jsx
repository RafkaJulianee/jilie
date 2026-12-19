import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi, profileApi, safetyApi } from '../api/services';
import { extractApiError } from '../api/client';
import { useRegions } from '../hooks/useRegions';
import { AppShell } from '../components/layout/AppShell';
import { SquiggleUnderline } from '../components/common/PlayfulMotifs';
import { EmptyState, ErrorBanner, LoadingState, SuccessBanner, UserAvatar } from '../components/common/StateViews';

function ToggleRow({ id, label, description, checked, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <label htmlFor={id} className="block text-sm font-medium text-[#F1F5F9]">
          {label}
        </label>
        <p className="mt-0.5 text-xs text-[#94A3B8]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
          checked ? 'border-[#2563EB] bg-[#2563EB]' : 'border-[#334155] bg-[#162035]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const [privacy, setPrivacy] = useState({
    show_country: true,
    show_province: true,
    show_city: false,
    allow_text_chat: true,
  });

  const [safetyForm, setSafetyForm] = useState({
    date_of_birth: '',
    country_id: '',
    province_id: '',
    city_id: '',
    accept_safety_policy: false,
  });

  const { countries, provinces, cities } = useRegions(safetyForm.country_id, safetyForm.province_id);

  const [blocks, setBlocks] = useState([]);
  const [blocksLoading, setBlocksLoading] = useState(true);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingSafety, setSavingSafety] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) return;
    setPrivacy({
      show_country: Boolean(user.profile?.privacy?.show_country ?? true),
      show_province: Boolean(user.profile?.privacy?.show_province ?? true),
      show_city: Boolean(user.profile?.privacy?.show_city ?? false),
      allow_text_chat: Boolean(user.profile?.privacy?.allow_text_chat ?? true),
    });
    setSafetyForm((prev) => ({
      ...prev,
      date_of_birth: user.date_of_birth || prev.date_of_birth,
      country_id: user.profile?.country_id ? String(user.profile.country_id) : prev.country_id,
      province_id: user.profile?.province_id ? String(user.profile.province_id) : prev.province_id,
      city_id: user.profile?.city_id ? String(user.profile.city_id) : prev.city_id,
      accept_safety_policy: Boolean(user.safety_policy_accepted_at),
    }));
  }, [user]);

  const loadBlocks = async () => {
    setBlocksLoading(true);
    try {
      const list = await safetyApi.blocks();
      setBlocks(list);
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat daftar pengguna diblokir.'));
    } finally {
      setBlocksLoading(false);
    }
  };

  useEffect(() => {
    loadBlocks();
  }, []);

  const handleTogglePrivacy = async (key, value) => {
    const next = { ...privacy, [key]: value };
    setPrivacy(next);
    setSavingPrivacy(true);
    setError('');
    setSuccess('');

    try {
      const result = await profileApi.updatePrivacy(next);
      setUser(result.user);
      setSuccess('Pengaturan privasi tersimpan.');
    } catch (err) {
      setPrivacy(privacy);
      setError(extractApiError(err, 'Gagal menyimpan pengaturan privasi.'));
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleCompleteSafety = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSavingSafety(true);

    try {
      const result = await authApi.completeSafetyGate({
        date_of_birth: safetyForm.date_of_birth,
        accept_safety_policy: safetyForm.accept_safety_policy,
        country_id: safetyForm.country_id ? Number(safetyForm.country_id) : undefined,
        province_id: safetyForm.province_id ? Number(safetyForm.province_id) : null,
        city_id: safetyForm.city_id ? Number(safetyForm.city_id) : null,
      });
      setUser(result.user);
      setSuccess('Verifikasi usia dan persetujuan kebijakan keamanan berhasil disimpan.');
    } catch (err) {
      setError(extractApiError(err, 'Gagal menyimpan verifikasi keamanan.'));
    } finally {
      setSavingSafety(false);
    }
  };

  const handleUnblock = async (blockedUserId) => {
    setError('');
    setSuccess('');
    try {
      await safetyApi.unblock(blockedUserId);
      setBlocks((prev) => prev.filter((item) => item.blocked_user_id !== blockedUserId));
      setSuccess('Blokir pengguna telah dibuka.');
    } catch (err) {
      setError(extractApiError(err, 'Gagal membuka blokir pengguna.'));
    }
  };

  const checks = user?.video_chat_eligibility?.checks || {};
  const needsSafetyGate = !checks.age_verified || !checks.safety_policy_accepted || !checks.location_configured;

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="border-b border-[#18243E] pb-6">
          <h1 className="text-3xl font-extrabold text-[#F8FAFC]">
            Pengaturan{' '}
            <span className="relative inline-block font-serif-accent font-normal text-[#60A5FA]">
              Privasi & Keamanan
              <SquiggleUnderline color="#FACC15" className="absolute -bottom-1.5 left-0 h-2.5 w-full" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-[#CBD5E1]">
            Atur informasi wilayah yang terlihat oleh lawan bicara, fitur text chat, dan daftar pengguna diblokir.
          </p>
        </div>

        <div className="mt-5 space-y-3">
          <ErrorBanner message={error} />
          <SuccessBanner message={success} />
        </div>

        <div className="mt-8 space-y-8">
          <section className="rounded-2xl border border-[#1E2C47] bg-[#0E1525] p-6">
            <h2 className="text-lg font-semibold text-[#F1F5F9]">Privasi Wilayah & Interaksi</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Lokasi profil tetap digunakan oleh sistem pencocokan, tetapi Anda bebas menyembunyikan nama kota dari layar partner.
            </p>
            <div className="mt-4 divide-y divide-[#1A2640]">
              <ToggleRow
                id="toggle-show-country"
                label="Tampilkan nama negara ke partner"
                description="Menampilkan label negara profil Anda saat panggilan berlangsung."
                checked={privacy.show_country}
                disabled={savingPrivacy}
                onChange={(val) => handleTogglePrivacy('show_country', val)}
              />
              <ToggleRow
                id="toggle-show-province"
                label="Tampilkan nama provinsi ke partner"
                description="Menampilkan provinsi yang Anda pilih pada profil."
                checked={privacy.show_province}
                disabled={savingPrivacy}
                onChange={(val) => handleTogglePrivacy('show_province', val)}
              />
              <ToggleRow
                id="toggle-show-city"
                label="Tampilkan kabupaten/kota ke partner"
                description="Nonaktif secara bawaan untuk menjaga privasi kota tempat tinggal Anda."
                checked={privacy.show_city}
                disabled={savingPrivacy}
                onChange={(val) => handleTogglePrivacy('show_city', val)}
              />
              <ToggleRow
                id="toggle-text-chat"
                label="Izinkan text chat selama sesi video"
                description="Jika dimatikan, pesan teks tidak dapat dikirim maupun diterima selama panggilan."
                checked={privacy.allow_text_chat}
                disabled={savingPrivacy}
                onChange={(val) => handleTogglePrivacy('allow_text_chat', val)}
              />
            </div>
          </section>

          {needsSafetyGate && (
            <section className="rounded-2xl border border-[#2563EB]/60 bg-[#0F1B33] p-6">
              <h2 className="text-lg font-semibold text-[#F1F5F9]">Lengkapi Pemeriksaan Usia & Kebijakan Keamanan</h2>
              <p className="mt-1 text-sm text-[#CBD5E1]">
                Diperlukan sebelum akun Anda dapat menggunakan ruang video chat.
              </p>

              <form onSubmit={handleCompleteSafety} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="safety-dob" className="block text-sm font-medium text-[#E2E8F0]">
                      Tanggal Lahir (Minimal 18 Tahun)
                    </label>
                    <input
                      id="safety-dob"
                      type="date"
                      required
                      value={safetyForm.date_of_birth}
                      onChange={(e) => setSafetyForm((p) => ({ ...p, date_of_birth: e.target.value }))}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#26385C] bg-[#0A101D] px-3 text-sm text-[#F1F5F9]"
                    />
                  </div>
                  <div>
                    <label htmlFor="safety-country" className="block text-sm font-medium text-[#E2E8F0]">
                      Negara Profil
                    </label>
                    <select
                      id="safety-country"
                      required
                      value={safetyForm.country_id}
                      onChange={(e) =>
                        setSafetyForm((p) => ({ ...p, country_id: e.target.value, province_id: '', city_id: '' }))
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#26385C] bg-[#0A101D] px-3 text-sm text-[#F1F5F9]"
                    >
                      <option value="">Pilih negara</option>
                      {countries.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="safety-province" className="block text-sm font-medium text-[#E2E8F0]">
                      Provinsi
                    </label>
                    <select
                      id="safety-province"
                      disabled={!safetyForm.country_id}
                      value={safetyForm.province_id}
                      onChange={(e) => setSafetyForm((p) => ({ ...p, province_id: e.target.value, city_id: '' }))}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#26385C] bg-[#0A101D] px-3 text-sm text-[#F1F5F9] disabled:opacity-50"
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
                    <label htmlFor="safety-city" className="block text-sm font-medium text-[#E2E8F0]">
                      Kabupaten / Kota
                    </label>
                    <select
                      id="safety-city"
                      disabled={!safetyForm.province_id}
                      value={safetyForm.city_id}
                      onChange={(e) => setSafetyForm((p) => ({ ...p, city_id: e.target.value }))}
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#26385C] bg-[#0A101D] px-3 text-sm text-[#F1F5F9] disabled:opacity-50"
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

                <label className="flex items-start gap-3 text-sm text-[#E2E8F0]">
                  <input
                    type="checkbox"
                    required
                    checked={safetyForm.accept_safety_policy}
                    onChange={(e) => setSafetyForm((p) => ({ ...p, accept_safety_policy: e.target.checked }))}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#2563EB]"
                  />
                  <span>Saya berusia 18 tahun ke atas dan menyetujui aturan keamanan serta moderasi Jilie.</span>
                </label>

                <button
                  type="submit"
                  disabled={savingSafety}
                  className="min-h-[44px] rounded-lg bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {savingSafety ? 'Menyimpan...' : 'Simpan Verifikasi Keamanan'}
                </button>
              </form>
            </section>
          )}

          <section className="rounded-2xl border border-[#1E2C47] bg-[#0E1525] p-6">
            <h2 className="text-lg font-semibold text-[#F1F5F9]">Daftar Pengguna Diblokir</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Pengguna pada daftar ini tidak akan pernah dipasangkan kembali dengan Anda di semua cakupan wilayah.
            </p>

            <div className="mt-4">
              {blocksLoading ? (
                <LoadingState message="Memuat daftar blokir..." />
              ) : blocks.length === 0 ? (
                <EmptyState
                  title="Daftar blokir kosong"
                  description="Anda belum memblokir pengguna mana pun."
                />
              ) : (
                <div className="divide-y divide-[#1A2640]">
                  {blocks.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar src={item.avatar_url} name={item.display_name} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-[#F1F5F9]">{item.display_name}</p>
                          <p className="text-xs text-[#94A3B8]">
                            @{item.username} {item.reason ? `| ${item.reason}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnblock(item.blocked_user_id)}
                        className="min-h-[44px] rounded-lg border border-[#26385C] px-3.5 text-xs font-medium text-[#CBD5E1] hover:border-[#3B82F6] hover:text-white"
                      >
                        Buka blokir
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
