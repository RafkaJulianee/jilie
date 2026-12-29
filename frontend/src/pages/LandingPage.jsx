import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Modal } from '../components/common/Modal';
import { useRegions } from '../hooks/useRegions';
import { ChatIcon, GlobePinIcon, ShieldIcon, VideoIcon } from '../components/icons/Icons';

const SCOPES = [
  {
    key: 'city',
    tag: 'Kab / Kota',
    label: 'Kabupaten / Kota',
    rule: 'Memasangkan pengguna dari negara, provinsi, dan kabupaten/kota yang sama.',
    detail: 'Cocok untuk ngobrol dengan pengguna satu kota tanpa membagikan alamat rumah atau koordinat GPS.',
    cardBg: 'var(--jilie-pastel-pink)',
    cardText: 'var(--jilie-pastel-pink-text)',
  },
  {
    key: 'province',
    tag: 'Provinsi',
    label: 'Provinsi',
    rule: 'Memasangkan pengguna dari negara dan provinsi yang sama.',
    detail: 'Memperluas jangkauan ke kota sekitar dalam satu provinsi saat antrean lokal sedang sepi.',
    cardBg: 'var(--jilie-pastel-peach)',
    cardText: 'var(--jilie-pastel-peach-text)',
  },
  {
    key: 'country',
    tag: 'Negara',
    label: 'Negara',
    rule: 'Memasangkan pengguna dari negara yang sama.',
    detail: 'Bertemu teman baru dari berbagai daerah dengan bahasa dan zona waktu yang sama.',
    cardBg: 'var(--jilie-pastel-sky)',
    cardText: 'var(--jilie-pastel-sky-text)',
  },
  {
    key: 'global',
    tag: 'Global',
    label: 'Global',
    rule: 'Memasangkan pengguna aktif dari seluruh negara yang tersedia di Jilie.',
    detail: 'Pas untuk latihan bahasa asing atau percakapan lintas negara secara langsung.',
    cardBg: 'var(--jilie-pastel-lavender)',
    cardText: 'var(--jilie-pastel-lavender-text)',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [selectedScope, setSelectedScope] = useState('city');
  const [policyOpen, setPolicyOpen] = useState(false);
  const { countries, loadingCountries } = useRegions(null, null);

  const activeScope = SCOPES.find((item) => item.key === selectedScope) || SCOPES[0];

  return (
    <AppShell>
      <section className="bg-[var(--jilie-bg)] pb-14 pt-8 sm:pb-18 sm:pt-12 lg:pb-22 lg:pt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--jilie-dock-bg)] px-4 py-1.5 text-xs font-semibold text-white">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#34D399]" />
                <span>Video Chat Regional · 18+ Terverifikasi</span>
              </span>

              <h1 className="mt-5 text-[2.4rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--jilie-text)] sm:text-[3.3rem] lg:text-[3.85rem]">
                Temukan teman <span className="text-[var(--jilie-accent-text)]">ngobrol</span> di dekatmu
              </h1>

              <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--jilie-text-secondary)]">
                Panggilan video langsung antar browser berbasis WebRTC dengan filter wilayah dari kabupaten/kota hingga global,
                login Google cepat, dan moderasi aktif.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to={isAuthenticated ? '/chat' : '/login'}
                  className="inline-flex min-h-[50px] items-center gap-3 rounded-full bg-[var(--jilie-dock-bg)] py-1.5 pl-6 pr-2 text-sm font-bold text-white transition-all hover:bg-[#5B4BDB] active:scale-[0.97]"
                >
                  <span>{isAuthenticated ? 'Mulai Video Chat' : 'Masuk dengan Google'}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--jilie-dock-pill)] text-base text-white"
                  >
                    →
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setPolicyOpen(true)}
                  className="inline-flex min-h-[50px] items-center rounded-full border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] px-5 text-sm font-semibold text-[var(--jilie-text)] transition-all hover:border-[#8576EE] active:scale-[0.97]"
                >
                  Aturan 18+
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="jilie-stacked-card mx-auto max-w-md">
                <div
                  style={{
                    background: 'var(--jilie-pastel-lavender)',
                    color: 'var(--jilie-pastel-lavender-text)',
                  }}
                  className="jilie-card-shadow relative z-10 rounded-[32px] p-6 sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex rounded-full bg-white/22 px-3 py-1 text-xs font-semibold">
                        Ruang Langsung
                      </span>
                      <h2 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">
                        Jilie Video Chat
                      </h2>
                      <p className="mt-1 text-sm opacity-90">
                        {loadingCountries ? 'Menyiapkan data wilayah...' : `${countries.length} negara siap terhubung`}
                      </p>
                    </div>
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/22">
                      <VideoIcon className="h-6 w-6" />
                    </span>
                  </div>

                  <div className="mt-7 grid grid-cols-3 gap-2.5">
                    <div className="rounded-2xl bg-white/18 p-3">
                      <span className="block text-[11px] font-medium opacity-85">Koneksi</span>
                      <span className="mt-0.5 block text-sm font-extrabold">WebRTC</span>
                    </div>
                    <div className="rounded-2xl bg-white/18 p-3">
                      <span className="block text-[11px] font-medium opacity-85">Cakupan</span>
                      <span className="mt-0.5 block text-sm font-extrabold">4 Level</span>
                    </div>
                    <div className="rounded-2xl bg-white/18 p-3">
                      <span className="block text-[11px] font-medium opacity-85">Rekaman</span>
                      <span className="mt-0.5 block text-sm font-extrabold">Tidak</span>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold opacity-90">
                      Kamera & mikrofon wajib aktif saat panggilan
                    </span>
                    <Link
                      to={isAuthenticated ? '/chat' : '/login'}
                      aria-label="Buka ruang video chat"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-[#16171F] transition-transform hover:scale-105 active:scale-95"
                    >
                      →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="fitur-jilie" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-3xl">
            Fitur utama <span className="text-[var(--jilie-accent-text)]">Jilie</span>
          </h2>
          <p className="max-w-md text-sm text-[var(--jilie-text-muted)]">
            Tampilan kartu pastel lembut dengan navigasi cepat dan keamanan terjaga.
          </p>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          <article
            style={{ background: 'var(--jilie-pastel-pink)', color: 'var(--jilie-pastel-pink-text)' }}
            className="jilie-card-shadow rounded-[28px] p-6"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/65 text-[#16171F]">
                <GlobePinIcon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-[#16171F] px-3 py-1 text-[11px] font-bold text-white">
                Regional
              </span>
            </div>
            <h3 className="mt-5 text-xl font-extrabold">Pencocokan Wilayah</h3>
            <p className="mt-2 text-sm leading-relaxed opacity-85">
              Pilih pencarian dari kabupaten/kota, provinsi, negara, atau global tanpa menampilkan koordinat GPS Anda.
            </p>
          </article>

          <article
            style={{ background: 'var(--jilie-pastel-peach)', color: 'var(--jilie-pastel-peach-text)' }}
            className="jilie-card-shadow rounded-[28px] p-6"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/65 text-[#16171F]">
                <VideoIcon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-[#16171F] px-3 py-1 text-[11px] font-bold text-white">
                Live P2P
              </span>
            </div>
            <h3 className="mt-5 text-xl font-extrabold">Video WebRTC Cepat</h3>
            <p className="mt-2 text-sm leading-relaxed opacity-85">
              Skip cepat tanpa jeda, ganti kamera/OBS langsung saat panggilan, flip mirror, dan atur posisi kamera sesuai selera.
            </p>
          </article>

          <article
            style={{ background: 'var(--jilie-pastel-sky)', color: 'var(--jilie-pastel-sky-text)' }}
            className="jilie-card-shadow rounded-[28px] p-6"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/65 text-[#16171F]">
                <ChatIcon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-[#16171F] px-3 py-1 text-[11px] font-bold text-white">
                Moderasi
              </span>
            </div>
            <h3 className="mt-5 text-xl font-extrabold">Chat & Keamanan</h3>
            <p className="mt-2 text-sm leading-relaxed opacity-85">
              Pesan teks real-time selama panggilan, filter anti-spam otomatis, tombol Report, serta blokir dua arah instan.
            </p>
          </article>
        </div>
      </section>

      <section id="cakupan-wilayah" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="jilie-card-shadow rounded-[32px] bg-[var(--jilie-surface)] p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-3xl">
                Pilih <span className="text-[var(--jilie-accent-text)]">jangkauan</span> pencarian
              </h2>
              <p className="mt-1 text-sm text-[var(--jilie-text-secondary)]">
                Ketuk salah satu cakupan di bawah untuk melihat cara sistem memasangkan Anda.
              </p>
            </div>
            <span className="inline-flex w-fit rounded-full bg-[var(--jilie-accent-soft-bg)] px-3.5 py-1 text-xs font-bold text-[var(--jilie-accent-soft-text)]">
              {loadingCountries ? 'Memuat wilayah...' : `${countries.length} negara aktif`}
            </span>
          </div>

          <div role="tablist" aria-label="Pilih cakupan wilayah" className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {SCOPES.map((item) => {
              const active = item.key === selectedScope;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedScope(item.key)}
                  className={`flex min-h-[60px] flex-col items-start justify-center rounded-full px-5 py-2.5 text-left transition-all active:scale-[0.97] ${
                    active
                      ? 'bg-[var(--jilie-dock-bg)] text-white shadow-md'
                      : 'bg-[var(--jilie-surface-alt)] text-[var(--jilie-text)] hover:bg-[var(--jilie-surface-hover)]'
                  }`}
                >
                  <span className={`text-[11px] font-medium ${active ? 'text-white/70' : 'text-[var(--jilie-text-muted)]'}`}>
                    Level
                  </span>
                  <span className="text-sm font-bold">{item.tag}</span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            style={{ background: activeScope.cardBg, color: activeScope.cardText }}
            className="mt-5 rounded-[28px] p-5 transition-colors duration-200 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold sm:text-xl">Mode Aktif: {activeScope.label}</h3>
              <span className="rounded-full bg-[#16171F] px-3.5 py-1 text-xs font-bold text-white">
                {activeScope.tag}
              </span>
            </div>
            <p className="mt-2.5 text-sm font-medium leading-relaxed">{activeScope.rule}</p>
            <p className="mt-1 text-sm leading-relaxed opacity-85">{activeScope.detail}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pb-20">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="jilie-card-shadow rounded-[32px] bg-[var(--jilie-dock-bg)] p-7 text-white lg:col-span-7 sm:p-9">
            <span className="inline-flex rounded-full bg-[var(--jilie-dock-pill)] px-3.5 py-1 text-xs font-bold text-white">
              Keamanan Komunitas
            </span>
            <h2 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">
              Aman dengan login Google, verifikasi 18+, dan moderasi aktif
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75">
              Jilie tidak menyimpan rekaman video/audio secara default dan tidak menampilkan alamat atau lokasi GPS ke pengguna lain.
            </p>
            <div className="mt-6">
              <Link
                to={isAuthenticated ? '/chat' : '/login'}
                className="inline-flex min-h-[48px] items-center gap-3 rounded-full bg-white py-1.5 pl-6 pr-2 text-sm font-bold text-[#16171F] transition-all hover:bg-[#EAE6FD] active:scale-[0.97]"
              >
                <span>{isAuthenticated ? 'Buka Video Chat' : 'Masuk dengan Google'}</span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--jilie-dock-bg)] text-white"
                >
                  →
                </span>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <div className="jilie-card-shadow rounded-[28px] bg-[var(--jilie-surface)] p-5">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--jilie-accent-soft-bg)] text-[var(--jilie-accent-text)]">
                  <ShieldIcon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[var(--jilie-text)]">Verifikasi Akun 18+</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
                    Akses antrean panggilan hanya terbuka setelah login Google, usia 18+ tercatat, dan kebijakan keamanan disetujui.
                  </p>
                </div>
              </div>
            </div>
            <div className="jilie-card-shadow rounded-[28px] bg-[var(--jilie-surface)] p-5">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--jilie-pastel-yellow)] text-[#16171F]">
                  <GlobePinIcon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-[var(--jilie-text)]">Privasi Wilayah</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
                    Anda bebas menentukan apakah negara, provinsi, atau kota profil ditampilkan pada layar lawan bicara.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Modal
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        title="Kebijakan Keamanan & Pedoman Komunitas Jilie"
        description="Aturan wajib sebelum mengakses layanan video chat."
      >
        <ul className="space-y-3 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
          <li>1. Platform hanya diperuntukkan bagi pengguna berusia minimal 18 tahun dengan akun Google terverifikasi.</li>
          <li>2. Dilarang menampilkan konten seksual, pelecehan, ujaran kebencian, kekerasan, atau promosi spam/penipuan.</li>
          <li>3. Jilie tidak mengumpulkan alamat rumah atau lokasi GPS, dan tidak menyimpan rekaman video/audio secara default.</li>
          <li>4. Pengguna dapat mengakhiri sesi kapan saja, melaporkan pelanggaran, atau memblokir pengguna lain secara permanen.</li>
          <li>5. Tim moderasi berhak menangguhkan sementara (suspend) atau memblokir permanen (ban) akun yang melanggar.</li>
        </ul>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPolicyOpen(false)}
            className="min-h-[44px] w-full rounded-full bg-[var(--jilie-dock-bg)] px-6 text-sm font-bold text-white transition-all hover:bg-[#5B4BDB] sm:w-auto"
          >
            Saya mengerti
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
