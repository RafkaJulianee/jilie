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
  },
  {
    key: 'province',
    tag: 'Provinsi',
    label: 'Provinsi',
    rule: 'Memasangkan pengguna dari negara dan provinsi yang sama.',
    detail: 'Memperluas jangkauan ke kota sekitar dalam satu provinsi saat antrean lokal sedang sepi.',
  },
  {
    key: 'country',
    tag: 'Negara',
    label: 'Negara',
    rule: 'Memasangkan pengguna dari negara yang sama.',
    detail: 'Bertemu teman baru dari berbagai daerah dengan bahasa dan zona waktu yang sama.',
  },
  {
    key: 'global',
    tag: 'Global',
    label: 'Global',
    rule: 'Memasangkan pengguna aktif dari seluruh negara yang tersedia di Jilie.',
    detail: 'Pas untuk latihan bahasa asing atau percakapan lintas negara secara langsung.',
  },
];

function HeroLineIllustration() {
  return (
    <svg
      viewBox="0 0 420 300"
      fill="none"
      aria-hidden="true"
      className="mx-auto w-full max-w-[420px] select-none"
    >
      <path
        d="M36 250C72 192 145 142 222 152C298 162 344 106 392 92"
        stroke="currentColor"
        strokeOpacity="0.1"
        strokeWidth="36"
        strokeLinecap="round"
      />

      <path
        d="M110 66l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10z"
        fill="#FFD147"
      />
      <path
        d="M364 114l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z"
        fill="#FFD147"
      />
      <path
        d="M84 226l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5 2.5-6z"
        fill="#60A5FA"
      />

      <g transform="rotate(-6 146 156)">
        <rect
          x="52"
          y="96"
          width="176"
          height="128"
          rx="18"
          fill="var(--jilie-surface)"
          stroke="var(--jilie-ink)"
          strokeWidth="2.5"
        />
        <rect
          x="64"
          y="108"
          width="152"
          height="84"
          rx="11"
          fill="var(--jilie-card-blue)"
          stroke="var(--jilie-ink)"
          strokeWidth="2"
        />
        <circle cx="140" cy="142" r="16" fill="#FFFFFF" stroke="var(--jilie-ink)" strokeWidth="2" />
        <path
          d="M112 192c4-18 16-26 28-26s24 8 28 26"
          fill="#2563EB"
          stroke="var(--jilie-ink)"
          strokeWidth="2"
        />
        <rect x="74" y="203" width="52" height="8" rx="4" fill="var(--jilie-ink)" fillOpacity="0.22" />
        <circle cx="206" cy="207" r="5" fill="#10B981" />
      </g>

      <g transform="rotate(5 276 176)">
        <rect
          x="198"
          y="112"
          width="172"
          height="126"
          rx="18"
          fill="var(--jilie-surface)"
          stroke="var(--jilie-ink)"
          strokeWidth="2.5"
        />
        <rect
          x="210"
          y="124"
          width="148"
          height="82"
          rx="11"
          fill="#FFD147"
          stroke="var(--jilie-ink)"
          strokeWidth="2"
        />
        <circle cx="284" cy="156" r="15" fill="#FFFFFF" stroke="var(--jilie-ink)" strokeWidth="2" />
        <path
          d="M258 206c4-16 14-24 26-24s22 8 26 24"
          fill="#111827"
          stroke="var(--jilie-ink)"
          strokeWidth="2"
        />
        <rect x="220" y="218" width="44" height="8" rx="4" fill="var(--jilie-ink)" fillOpacity="0.22" />
        <circle cx="348" cy="222" r="5" fill="#2563EB" />
      </g>

      <rect
        x="170"
        y="74"
        width="82"
        height="34"
        rx="17"
        fill="#2563EB"
        stroke="var(--jilie-ink)"
        strokeWidth="2.2"
      />
      <path d="M198 84l14 7-14 7V84z" fill="#FFFFFF" />
      <rect x="218" y="88" width="18" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.85" />
    </svg>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [selectedScope, setSelectedScope] = useState('city');
  const [policyOpen, setPolicyOpen] = useState(false);
  const { countries, loadingCountries } = useRegions(null, null);

  const activeScope = SCOPES.find((item) => item.key === selectedScope) || SCOPES[0];

  return (
    <AppShell>
      <section className="border-b border-[var(--jilie-border)] bg-[var(--jilie-bg)]">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="text-[2.45rem] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--jilie-text)] sm:text-[3.4rem] lg:text-[4rem]">
                Temukan teman{' '}
                <span className="text-[#2563EB]">ngobrol</span> di wilayahmu
              </h1>

              <p className="mt-5 max-w-md text-base leading-relaxed text-[var(--jilie-text-secondary)]">
                Video chat langsung antar browser berbasis WebRTC dengan filter wilayah dari kabupaten/kota hingga global,
                verifikasi 18+, dan moderasi aktif.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  to={isAuthenticated ? '/chat' : '/login'}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border-[1.5px] border-[var(--jilie-ink)] bg-[#2563EB] px-6 text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  {isAuthenticated ? 'Mulai Video Chat' : 'Masuk dengan Google'}
                </Link>
                <button
                  type="button"
                  onClick={() => setPolicyOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--jilie-accent-text)] transition-opacity hover:opacity-80"
                >
                  <span>Baca aturan 18+</span>
                  <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="mb-3 flex flex-wrap items-center justify-start gap-2 lg:justify-end">
                <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] px-3 py-1 text-xs font-semibold text-[var(--jilie-text)]">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#10B981]" />
                  <span>WebRTC Peer-to-Peer</span>
                </span>
                <span className="inline-flex items-center rounded-full border-[1.5px] border-[var(--jilie-ink)] bg-[#FFD147] px-3 py-1 text-xs font-bold text-[#111827]">
                  18+ Terverifikasi
                </span>
              </div>
              <HeroLineIllustration />
            </div>
          </div>

          <div className="mt-10 grid gap-3.5 sm:grid-cols-3 lg:mt-12 lg:max-w-2xl">
            <button
              type="button"
              onClick={() => {
                setSelectedScope('city');
                document.getElementById('cakupan-wilayah')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex flex-col items-start rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] p-5 text-left transition-transform hover:-translate-y-0.5"
            >
              <span className="inline-flex rounded-full border border-[var(--jilie-ink)] bg-[var(--jilie-card-blue)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--jilie-card-blue-text)]">
                Lokal
              </span>
              <span className="mt-4 text-xs font-medium text-[var(--jilie-text-muted)]">cakupan wilayah</span>
              <span className="mt-0.5 text-2xl font-extrabold tracking-tight text-[var(--jilie-text)]">
                4 Level
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedScope('country');
                document.getElementById('cakupan-wilayah')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex flex-col items-start rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-card-blue)] p-5 text-left text-[var(--jilie-card-blue-text)] transition-transform hover:-translate-y-0.5"
            >
              <span className="inline-flex rounded-full border border-[var(--jilie-ink)] bg-[#FFD147] px-2.5 py-0.5 text-[11px] font-bold text-[#111827]">
                Database
              </span>
              <span className="mt-4 text-xs font-medium opacity-80">negara tersedia</span>
              <span className="mt-0.5 text-2xl font-extrabold tracking-tight">
                {loadingCountries ? '...' : `${countries.length} Negara`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className="flex flex-col items-start rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[#FFD147] p-5 text-left text-[#111827] transition-transform hover:-translate-y-0.5"
            >
              <span className="inline-flex rounded-full border border-[#111827] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#111827]">
                Privasi
              </span>
              <span className="mt-4 text-xs font-medium text-[#1F2937]">tanpa rekam video</span>
              <span className="mt-0.5 text-2xl font-extrabold tracking-tight">
                100% Live
              </span>
            </button>
          </div>
        </div>
      </section>

      <section id="fitur-jilie" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-4xl">
            Fitur utama <span className="text-[#2563EB]">Jilie</span>
          </h2>
          <p className="max-w-md text-sm text-[var(--jilie-text-muted)]">
            Sederhana, cepat, dan aman untuk percakapan video langsung antar browser.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <article className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] p-6">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-card-blue)] text-[var(--jilie-card-blue-text)]">
                <GlobePinIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-extrabold text-[var(--jilie-text)]">Pencocokan Regional</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
                Pilih pencarian dari kabupaten/kota, provinsi, negara, atau global tanpa menampilkan alamat rumah atau GPS.
              </p>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-card-blue)] p-6 text-[var(--jilie-card-blue-text)]">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[var(--jilie-ink)] bg-white text-[#111827]">
                <VideoIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-extrabold">Video WebRTC Langsung</h3>
              <p className="mt-2 text-sm leading-relaxed opacity-90">
                Terhubung langsung antar browser dengan tombol Next cepat, atur posisi kamera, flip mirror, dan pindah kamera/OBS.
              </p>
            </div>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[#FFD147] p-6 text-[#111827]">
            <div>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[#111827] bg-white text-[#111827]">
                <ChatIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-extrabold">Chat & Moderasi</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2937]">
                Pesan teks real-time selama panggilan, filter anti-spam, tombol Report, serta blokir dua arah instan.
              </p>
            </div>
          </article>
        </div>
      </section>

      <section id="cakupan-wilayah" className="border-y border-[var(--jilie-border)] bg-[var(--jilie-surface-alt)] py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-3xl">
                Pilih <span className="text-[#2563EB]">jangkauan</span> pencarian
              </h2>
              <p className="mt-1 text-sm text-[var(--jilie-text-secondary)]">
                Klik salah satu cakupan di bawah untuk melihat cara sistem mencocokkan pasangan Anda.
              </p>
            </div>
            <span className="font-mono text-xs text-[var(--jilie-text-muted)]">
              {loadingCountries ? 'Memuat wilayah...' : `${countries.length} negara aktif`}
            </span>
          </div>

          <div role="tablist" aria-label="Pilih cakupan wilayah" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {SCOPES.map((item) => {
              const active = item.key === selectedScope;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedScope(item.key)}
                  className={`flex min-h-[60px] flex-col items-start justify-center rounded-2xl border-[1.5px] px-4 py-3 text-left transition-colors ${
                    active
                      ? 'border-[var(--jilie-ink)] bg-[#2563EB] text-white'
                      : 'border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] text-[var(--jilie-text)] hover:border-[var(--jilie-ink)]'
                  }`}
                >
                  <span className={`font-mono text-[11px] ${active ? 'text-[#DBEAFE]' : 'text-[var(--jilie-text-muted)]'}`}>
                    {item.tag}
                  </span>
                  <span className="mt-0.5 text-sm font-bold">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            className="mt-5 rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-[var(--jilie-text)]">
                Mode: <span className="text-[#2563EB]">{activeScope.label}</span>
              </h3>
              <span className="rounded-full border border-[var(--jilie-ink)] bg-[#FFD147] px-3 py-0.5 text-xs font-bold text-[#111827]">
                {activeScope.tag}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--jilie-text)]">{activeScope.rule}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">{activeScope.detail}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-[var(--jilie-text)] sm:text-3xl">
              Aman dengan <span className="text-[#2563EB]">verifikasi 18+</span> dan kontrol penuh
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--jilie-text-secondary)] sm:text-base">
              Setiap akun wajib verifikasi email, melewati konfirmasi usia 18+, dan menyetujui izin kamera/mikrofon sebelum bisa masuk antrean panggilan.
            </p>
            <div className="mt-6">
              <Link
                to={isAuthenticated ? '/chat' : '/login'}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border-[1.5px] border-[var(--jilie-ink)] bg-[#2563EB] px-6 text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                {isAuthenticated ? 'Buka Video Chat' : 'Masuk dengan Google'}
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] p-5">
              <ShieldIcon className="h-5 w-5 text-[#2563EB]" />
              <h3 className="mt-3 text-base font-extrabold text-[var(--jilie-text)]">Verifikasi Akun</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
                Akses panggilan hanya terbuka setelah email diverifikasi, usia 18+ tercatat, dan kebijakan keamanan disetujui.
              </p>
            </div>
            <div className="rounded-2xl border-[1.5px] border-[var(--jilie-ink)] bg-[var(--jilie-surface)] p-5">
              <GlobePinIcon className="h-5 w-5 text-[#2563EB]" />
              <h3 className="mt-3 text-base font-extrabold text-[var(--jilie-text)]">Privasi Wilayah</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--jilie-text-secondary)]">
                Anda bebas menentukan apakah negara, provinsi, atau kota profil ditampilkan pada layar lawan bicara.
              </p>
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
          <li>1. Platform hanya diperuntukkan bagi pengguna berusia minimal 18 tahun dengan akun email terverifikasi.</li>
          <li>2. Dilarang menampilkan konten seksual, pelecehan, ujaran kebencian, kekerasan, atau promosi spam/penipuan.</li>
          <li>3. Jilie tidak mengumpulkan alamat rumah atau lokasi GPS, dan tidak menyimpan rekaman video/audio secara default.</li>
          <li>4. Pengguna dapat mengakhiri sesi kapan saja, melaporkan pelanggaran, atau memblokir pengguna lain secara permanen.</li>
          <li>5. Tim moderasi berhak menangguhkan sementara (suspend) atau memblokir permanen (ban) akun yang melanggar.</li>
        </ul>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPolicyOpen(false)}
            className="min-h-[44px] w-full rounded-xl border-[1.5px] border-[var(--jilie-ink)] bg-[#2563EB] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8] sm:w-auto"
          >
            Saya mengerti
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
