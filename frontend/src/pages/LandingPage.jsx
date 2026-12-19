import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { Modal } from '../components/common/Modal';
import { useRegions } from '../hooks/useRegions';
import {
  ArrowCircleIcon,
  CircularStamp,
  ConcentricRings,
  DotMatrixPattern,
  HandDrawnArrow,
  LoopHighlight,
  ScallopBadge,
  SquiggleUnderline,
  WavyRibbon,
} from '../components/common/PlayfulMotifs';
import { ChatIcon, GlobePinIcon, ShieldIcon, VideoIcon } from '../components/icons/Icons';

const SCOPES = [
  {
    key: 'city',
    tag: '#kabupaten-kota',
    label: 'Kabupaten / Kota',
    rule: 'Memasangkan pengguna dari negara, provinsi, dan kabupaten/kota yang sama.',
    detail: 'Ideal untuk menemukan teman ngobrol satu kota tanpa membagikan alamat rumah atau koordinat GPS.',
  },
  {
    key: 'province',
    tag: '#provinsi',
    label: 'Provinsi',
    rule: 'Memasangkan pengguna dari negara dan provinsi yang sama.',
    detail: 'Memperluas jangkauan ke kota sekitar dalam satu provinsi saat antrean lokal sedang sedikit.',
  },
  {
    key: 'country',
    tag: '#negara',
    label: 'Negara',
    rule: 'Memasangkan pengguna dari negara yang sama.',
    detail: 'Bertemu pengguna dari berbagai daerah dengan bahasa dan zona waktu yang sama.',
  },
  {
    key: 'global',
    tag: '#global',
    label: 'Global',
    rule: 'Memasangkan pengguna aktif dari seluruh negara yang tersedia di Jilie.',
    detail: 'Cocok untuk latihan bahasa asing atau percakapan lintas negara secara langsung.',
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
      <section className="relative overflow-hidden border-b border-[var(--jilie-border)] bg-[var(--jilie-bg)]">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-12 sm:px-6 sm:pt-18 lg:pb-24 lg:pt-22">
          <div className="relative mx-auto max-w-3xl text-center">
            <div className="hidden md:block">
              <div className="pointer-events-none absolute -left-14 top-6 flex flex-col items-center gap-2">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#2563EB] bg-[var(--jilie-accent-soft-bg)] text-[var(--jilie-accent-soft-text)]">
                  <VideoIcon className="h-7 w-7" />
                </span>
                <HandDrawnArrow className="h-12 w-16 text-[var(--jilie-accent-text)]" />
              </div>

              <div className="pointer-events-none absolute -right-14 top-2">
                <CircularStamp className="h-24 w-24" />
              </div>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[var(--jilie-text)] sm:text-6xl">
              Tempat seru untuk{' '}
              <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-accent-text)]">
                terhubung
                <SquiggleUnderline color="#3B82F6" className="absolute -bottom-2 left-0 h-3 w-full" />
              </span>{' '}
              dan{' '}
              <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-gold-text)]">
                ngobrol
                <SquiggleUnderline color="#FACC15" className="absolute -bottom-2 left-0 h-3 w-full" />
              </span>{' '}
              sesuai wilayahmu
            </h1>

            <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-[var(--jilie-text-secondary)] sm:text-lg">
              Video chat langsung antar browser berbasis WebRTC dengan filter wilayah dari kabupaten/kota hingga global,
              lengkap dengan verifikasi akun 18+ dan moderasi aktif.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex min-h-[52px] items-center gap-3 rounded-full bg-[#1D4ED8] py-1.5 pl-6 pr-2 text-base font-bold text-white shadow-lg shadow-[#1D4ED8]/20 transition-all hover:bg-[#2563EB]"
              >
                <span>{isAuthenticated ? 'Buka Ruang Video Chat' : 'Mulai Video Chat'}</span>
                <ArrowCircleIcon className="h-9 w-9" bgClass="bg-white text-[#091229]" />
              </Link>
              <button
                type="button"
                onClick={() => setPolicyOpen(true)}
                className="inline-flex min-h-[52px] items-center rounded-full border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] px-6 text-sm font-semibold text-[var(--jilie-text)] transition-colors hover:border-[#2563EB]"
              >
                Aturan Keamanan 18+
              </button>
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-2.5">
              {SCOPES.map((item, idx) => {
                const isSelected = selectedScope === item.key;
                const tiltClass = idx === 1 ? 'rotate-1' : idx === 2 ? '-rotate-1' : '';
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSelectedScope(item.key);
                      document.getElementById('cakupan-wilayah')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`min-h-[44px] rounded-full border px-4 text-sm font-bold transition-transform hover:-translate-y-0.5 ${tiltClass} ${
                      isSelected
                        ? 'border-[#FACC15] bg-[#FACC15] text-[#091229]'
                        : idx % 2 === 0
                        ? 'border-[#93C5FD] bg-[#DBEAFE] text-[#091229] hover:bg-[#BFDBFE]'
                        : 'border-[#1D4ED8] bg-[#1D4ED8] text-white hover:bg-[#2563EB]'
                    }`}
                  >
                    {item.tag}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="fitur-jilie" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-4xl">
            Fitur{' '}
            <span className="font-serif-accent font-normal text-[var(--jilie-accent-text)]">interaktif</span>{' '}
            di Jilie
          </h2>
          <p className="max-w-md text-sm text-[var(--jilie-text-muted)]">
            Dirancang agar pencarian lawan bicara cepat, pilihan perangkat kamera fleksibel, dan sesi tetap aman.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <article className="relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-[#DBEAFE] p-7 text-[#091229]">
            <ConcentricRings color="#2563EB" className="pointer-events-none absolute -right-7 -top-7 h-32 w-32 opacity-85" />
            <div className="relative z-10">
              <ScallopBadge bg="#FFFFFF">
                <GlobePinIcon className="h-6 w-6 text-[#1D4ED8]" />
              </ScallopBadge>
              <h3 className="mt-8 text-2xl font-extrabold leading-snug">
                Regional{' '}
                <span className="font-serif-accent font-normal text-[#1D4ED8]">Matching</span>
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#1E3A5F]">
                Prioritaskan pertemuan dari kabupaten/kota, provinsi, negara, atau global secara timbal balik tanpa
                menampilkan lokasi GPS.
              </p>
            </div>
            <div className="relative z-10 mt-6">
              <a
                href="#cakupan-wilayah"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#091229]/20 bg-white py-1 pl-4 pr-1.5 text-xs font-bold text-[#091229] hover:bg-[#EFF6FF]"
              >
                <span>Coba simulasi cakupan</span>
                <ArrowCircleIcon className="h-7 w-7" bgClass="bg-[#1D4ED8] text-white" />
              </a>
            </div>
          </article>

          <article className="relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-[#1D4ED8] p-7 text-white">
            <WavyRibbon color="#93C5FD" className="pointer-events-none absolute -right-4 top-5 h-16 w-32 opacity-90" />
            <div className="relative z-10">
              <ScallopBadge bg="#3B82F6">
                <VideoIcon className="h-6 w-6 text-white" />
              </ScallopBadge>
              <h3 className="mt-8 text-2xl font-extrabold leading-snug">
                WebRTC{' '}
                <span className="font-serif-accent font-normal text-[#FACC15]">Live P2P</span>
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#DBEAFE]">
                Aliran video dan audio terhubung langsung antar browser dengan STUN/TURN, tombol Next instan, serta ganti
                kamera (Integrated / OBS) langsung saat panggilan.
              </p>
            </div>
            <div className="relative z-10 mt-6">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white py-1 pl-4 pr-1.5 text-xs font-bold text-[#091229] hover:bg-[#EFF6FF]"
              >
                <span>Masuk ruang video</span>
                <ArrowCircleIcon className="h-7 w-7" bgClass="bg-[#091229] text-white" />
              </Link>
            </div>
          </article>

          <article className="relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-[#FACC15] p-7 text-[#091229]">
            <DotMatrixPattern color="#091229" className="pointer-events-none absolute -right-2 top-3 h-28 w-28 opacity-20" />
            <div className="relative z-10">
              <ScallopBadge bg="#FFFFFF">
                <ChatIcon className="h-6 w-6 text-[#091229]" />
              </ScallopBadge>
              <h3 className="mt-8 text-2xl font-extrabold leading-snug">
                Chat &{' '}
                <span className="font-serif-accent font-normal text-[#1D4ED8]">Moderasi</span>
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#1E293B]">
                Kirim pesan teks real-time dengan filter anti-spam, opsi matikan chat, tombol Report, serta blokir dua arah
                yang langsung memutus sesi.
              </p>
            </div>
            <div className="relative z-10 mt-6">
              <button
                type="button"
                onClick={() => setPolicyOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#091229] py-1 pl-4 pr-1.5 text-xs font-bold text-white hover:bg-[#16274A]"
              >
                <span>Lihat standar keamanan</span>
                <ArrowCircleIcon className="h-7 w-7" bgClass="bg-[#FACC15] text-[#091229]" />
              </button>
            </div>
          </article>
        </div>
      </section>

      <section id="cakupan-wilayah" className="bg-[#1D4ED8] py-16 text-white lg:py-22">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
              Atur sendiri seberapa jauh{' '}
              <span className="font-serif-accent font-normal text-[#FACC15]">jangkauan pencarian</span>{' '}
              setiap kali memulai sesi.
            </h2>
            <p className="mt-3 font-mono text-xs text-[#DBEAFE]">
              {loadingCountries ? 'Memuat katalog wilayah dari database...' : `${countries.length} negara aktif tersinkronisasi dari MySQL`}
            </p>
          </div>

          <div role="tablist" aria-label="Pilih cakupan wilayah" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SCOPES.map((item) => {
              const active = item.key === selectedScope;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedScope(item.key)}
                  className={`flex min-h-[76px] flex-col items-start justify-center rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                    active
                      ? 'border-[#FACC15] bg-[#091229] text-white shadow-lg'
                      : 'border-white/25 bg-[#153EA8] text-[#EFF6FF] hover:border-white/60'
                  }`}
                >
                  <span className="font-mono text-[11px] text-[#93C5FD]">{item.tag}</span>
                  <span className="mt-0.5 text-base font-bold">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div role="tabpanel" className="mt-6 rounded-[24px] border border-white/20 bg-[#091229] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold text-[#F8FAFC]">
                Mode Aktif: <span className="font-serif-accent font-normal text-[#FACC15]">{activeScope.label}</span>
              </h3>
              <span className="rounded-full bg-[#16274A] px-3 py-1 font-mono text-xs text-[#93C5FD]">
                {activeScope.tag}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#E2E8F0]">{activeScope.rule}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">{activeScope.detail}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-22">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-3xl font-extrabold leading-tight text-[var(--jilie-text)] sm:text-4xl">
              Lingkungan video chat yang{' '}
              <span className="relative inline-block px-2 font-serif-accent font-normal text-[var(--jilie-accent-text)]">
                aman
                <LoopHighlight color="#FACC15" className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[130%] w-[118%]" />
              </span>{' '}
              dan terverifikasi
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[var(--jilie-text-secondary)] sm:text-base">
              Berbeda dari chat anonim tanpa kendali, setiap pengguna Jilie melewati verifikasi email, batas usia 18+,
              dan persetujuan akses kamera/mikrofon eksplisit. Video serta audio tidak direkam oleh server.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#1D4ED8] py-1.5 pl-5 pr-2 text-sm font-bold text-white hover:bg-[#2563EB]"
              >
                <span>{isAuthenticated ? 'Lanjut ke Video Chat' : 'Daftar Akun Sekarang'}</span>
                <ArrowCircleIcon bgClass="bg-white text-[#091229]" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-[24px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5">
              <ScallopBadge bg="var(--jilie-accent-soft-bg)" className="h-12 w-12">
                <ShieldIcon className="h-5 w-5 text-[var(--jilie-accent-text)]" />
              </ScallopBadge>
              <h3 className="mt-4 text-base font-bold text-[var(--jilie-text)]">Verifikasi Usia 18+</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--jilie-text-muted)]">
                Akses antrean panggilan hanya terbuka setelah email diverifikasi, usia 18+ tercatat, dan kebijakan keamanan disetujui.
              </p>
            </div>
            <div className="rounded-[24px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5">
              <ScallopBadge bg="var(--jilie-accent-soft-bg)" className="h-12 w-12">
                <GlobePinIcon className="h-5 w-5 text-[var(--jilie-gold-text)]" />
              </ScallopBadge>
              <h3 className="mt-4 text-base font-bold text-[var(--jilie-text)]">Kontrol Privasi Wilayah</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--jilie-text-muted)]">
                Anda bebas menentukan apakah negara, provinsi, atau kota profil ditampilkan di layar partner.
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
            className="min-h-[44px] rounded-full bg-[#1D4ED8] px-6 text-sm font-semibold text-white hover:bg-[#2563EB]"
          >
            Saya mengerti
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
