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
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14 lg:pb-24 lg:pt-22">
          <div className="relative mx-auto max-w-3xl text-center">
            <div className="hidden lg:block">
              <div className="pointer-events-none absolute -left-16 top-6 flex flex-col items-center gap-2">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#2563EB] bg-[var(--jilie-accent-soft-bg)] text-[var(--jilie-accent-soft-text)]">
                  <VideoIcon className="h-7 w-7" />
                </span>
                <HandDrawnArrow className="h-12 w-16 text-[var(--jilie-accent-text)]" />
              </div>

              <div className="pointer-events-none absolute -right-16 top-2">
                <CircularStamp className="h-24 w-24" />
              </div>
            </div>

            <h1 className="text-[2rem] font-extrabold leading-[1.16] tracking-tight text-[var(--jilie-text)] sm:text-5xl lg:text-6xl lg:leading-[1.12]">
              Tempat seru untuk{' '}
              <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-accent-text)]">
                terhubung
                <SquiggleUnderline color="#3B82F6" className="absolute -bottom-1.5 left-0 h-2.5 w-full sm:-bottom-2 sm:h-3" />
              </span>{' '}
              dan{' '}
              <span className="relative inline-block font-serif-accent font-normal text-[var(--jilie-gold-text)]">
                ngobrol
                <SquiggleUnderline color="#FACC15" className="absolute -bottom-1.5 left-0 h-2.5 w-full sm:-bottom-2 sm:h-3" />
              </span>{' '}
              sesuai wilayahmu
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[var(--jilie-text-secondary)] sm:mt-7 sm:text-base lg:text-lg">
              Video chat langsung antar browser berbasis WebRTC dengan filter wilayah dari kabupaten/kota hingga global,
              lengkap dengan verifikasi akun 18+ dan moderasi aktif.
            </p>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex min-h-[52px] w-full items-center justify-between gap-3 rounded-full bg-[#1D4ED8] py-1.5 pl-6 pr-2 text-sm font-bold text-white shadow-lg shadow-[#1D4ED8]/20 transition-all hover:bg-[#2563EB] sm:w-auto sm:text-base"
              >
                <span>{isAuthenticated ? 'Buka Ruang Video Chat' : 'Mulai Video Chat'}</span>
                <ArrowCircleIcon className="h-9 w-9" bgClass="bg-white text-[#091229]" />
              </Link>
              <button
                type="button"
                onClick={() => setPolicyOpen(true)}
                className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full border border-[var(--jilie-border-strong)] bg-[var(--jilie-surface)] px-6 text-sm font-semibold text-[var(--jilie-text)] transition-colors hover:border-[#2563EB] sm:w-auto"
              >
                Aturan Keamanan 18+
              </button>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-2 sm:mt-9 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-2.5">
              {SCOPES.map((item, idx) => {
                const isSelected = selectedScope === item.key;
                const tiltClass = idx === 1 ? 'sm:rotate-1' : idx === 2 ? 'sm:-rotate-1' : '';
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSelectedScope(item.key);
                      document.getElementById('cakupan-wilayah')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`min-h-[44px] rounded-full border px-3 text-xs font-bold transition-transform hover:-translate-y-0.5 sm:px-4 sm:text-sm ${tiltClass} ${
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

      <section id="fitur-jilie" className="mx-auto max-w-6xl px-4 py-11 sm:px-6 sm:py-16 lg:py-22">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--jilie-text)] sm:text-4xl">
            Fitur{' '}
            <span className="font-serif-accent font-normal text-[var(--jilie-accent-text)]">interaktif</span>{' '}
            di Jilie
          </h2>
          <p className="max-w-md text-sm text-[var(--jilie-text-muted)]">
            Dirancang agar pencarian lawan bicara cepat, pilihan perangkat kamera fleksibel, dan sesi tetap aman.
          </p>
        </div>

        <div className="mt-7 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          <article className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#DBEAFE] p-5 text-[#091229] sm:rounded-[28px] sm:p-7">
            <ConcentricRings color="#2563EB" className="pointer-events-none absolute -right-7 -top-7 h-28 w-28 opacity-85 sm:h-32 sm:w-32" />
            <div className="relative z-10">
              <ScallopBadge bg="#FFFFFF" className="h-12 w-12 sm:h-14 sm:w-14">
                <GlobePinIcon className="h-5 w-5 text-[#1D4ED8] sm:h-6 sm:w-6" />
              </ScallopBadge>
              <h3 className="mt-6 text-xl font-extrabold leading-snug sm:mt-8 sm:text-2xl">
                Regional{' '}
                <span className="font-serif-accent font-normal text-[#1D4ED8]">Matching</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1E3A5F]">
                Prioritaskan pertemuan dari kabupaten/kota, provinsi, negara, atau global secara timbal balik tanpa
                menampilkan lokasi GPS.
              </p>
            </div>
            <div className="relative z-10 mt-5 sm:mt-6">
              <a
                href="#cakupan-wilayah"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#091229]/20 bg-white py-1 pl-4 pr-1.5 text-xs font-bold text-[#091229] hover:bg-[#EFF6FF]"
              >
                <span>Coba simulasi cakupan</span>
                <ArrowCircleIcon className="h-7 w-7" bgClass="bg-[#1D4ED8] text-white" />
              </a>
            </div>
          </article>

          <article className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#1D4ED8] p-5 text-white sm:rounded-[28px] sm:p-7">
            <WavyRibbon color="#93C5FD" className="pointer-events-none absolute -right-4 top-5 h-14 w-28 opacity-90 sm:h-16 sm:w-32" />
            <div className="relative z-10">
              <ScallopBadge bg="#3B82F6" className="h-12 w-12 sm:h-14 sm:w-14">
                <VideoIcon className="h-5 w-5 text-white sm:h-6 sm:w-6" />
              </ScallopBadge>
              <h3 className="mt-6 text-xl font-extrabold leading-snug sm:mt-8 sm:text-2xl">
                WebRTC{' '}
                <span className="font-serif-accent font-normal text-[#FACC15]">Live P2P</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#DBEAFE]">
                Aliran video dan audio terhubung langsung antar browser dengan STUN/TURN, tombol Next instan, serta ganti
                kamera (Integrated / OBS) langsung saat panggilan.
              </p>
            </div>
            <div className="relative z-10 mt-5 sm:mt-6">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white py-1 pl-4 pr-1.5 text-xs font-bold text-[#091229] hover:bg-[#EFF6FF]"
              >
                <span>Masuk ruang video</span>
                <ArrowCircleIcon className="h-7 w-7" bgClass="bg-[#091229] text-white" />
              </Link>
            </div>
          </article>

          <article className="relative flex flex-col justify-between overflow-hidden rounded-[24px] bg-[#FACC15] p-5 text-[#091229] sm:col-span-2 sm:rounded-[28px] sm:p-7 lg:col-span-1">
            <DotMatrixPattern color="#091229" className="pointer-events-none absolute -right-2 top-3 h-24 w-24 opacity-20 sm:h-28 sm:w-28" />
            <div className="relative z-10">
              <ScallopBadge bg="#FFFFFF" className="h-12 w-12 sm:h-14 sm:w-14">
                <ChatIcon className="h-5 w-5 text-[#091229] sm:h-6 sm:w-6" />
              </ScallopBadge>
              <h3 className="mt-6 text-xl font-extrabold leading-snug sm:mt-8 sm:text-2xl">
                Chat &{' '}
                <span className="font-serif-accent font-normal text-[#1D4ED8]">Moderasi</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1E293B]">
                Kirim pesan teks real-time dengan filter anti-spam, opsi matikan chat, tombol Report, serta blokir dua arah
                yang langsung memutus sesi.
              </p>
            </div>
            <div className="relative z-10 mt-5 sm:mt-6">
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

      <section id="cakupan-wilayah" className="bg-[#1D4ED8] py-12 text-white sm:py-16 lg:py-22">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="mx-auto max-w-2xl text-2xl font-extrabold leading-tight sm:text-4xl">
              Atur sendiri seberapa jauh{' '}
              <span className="font-serif-accent font-normal text-[#FACC15]">jangkauan pencarian</span>{' '}
              setiap kali memulai sesi.
            </h2>
            <p className="mt-2.5 font-mono text-xs text-[#DBEAFE]">
              {loadingCountries ? 'Memuat katalog wilayah dari database...' : `${countries.length} negara aktif tersinkronisasi dari MySQL`}
            </p>
          </div>

          <div role="tablist" aria-label="Pilih cakupan wilayah" className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-3 lg:grid-cols-4">
            {SCOPES.map((item) => {
              const active = item.key === selectedScope;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedScope(item.key)}
                  className={`flex min-h-[68px] flex-col items-start justify-center rounded-2xl border-2 px-3.5 py-2.5 text-left transition-all sm:min-h-[76px] sm:px-4 sm:py-3 ${
                    active
                      ? 'border-[#FACC15] bg-[#091229] text-white shadow-lg'
                      : 'border-white/25 bg-[#153EA8] text-[#EFF6FF] hover:border-white/60'
                  }`}
                >
                  <span className="font-mono text-[10px] text-[#93C5FD] sm:text-[11px]">{item.tag}</span>
                  <span className="mt-0.5 text-sm font-bold sm:text-base">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div role="tabpanel" className="mt-5 rounded-[22px] border border-white/20 bg-[#091229] p-5 sm:mt-6 sm:rounded-[24px] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#F8FAFC] sm:text-xl">
                Mode Aktif: <span className="font-serif-accent font-normal text-[#FACC15]">{activeScope.label}</span>
              </h3>
              <span className="rounded-full bg-[#16274A] px-3 py-1 font-mono text-xs text-[#93C5FD]">
                {activeScope.tag}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#E2E8F0]">{activeScope.rule}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8] sm:text-sm">{activeScope.detail}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-11 sm:px-6 sm:py-16 lg:py-22">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <h2 className="text-2xl font-extrabold leading-tight text-[var(--jilie-text)] sm:text-4xl">
              Lingkungan video chat yang{' '}
              <span className="relative inline-block px-2 font-serif-accent font-normal text-[var(--jilie-accent-text)]">
                aman
                <LoopHighlight color="#FACC15" className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[130%] w-[118%]" />
              </span>{' '}
              dan terverifikasi
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--jilie-text-secondary)] sm:mt-5 sm:text-base">
              Berbeda dari chat anonim tanpa kendali, setiap pengguna Jilie melewati verifikasi email, batas usia 18+,
              dan persetujuan akses kamera/mikrofon eksplisit. Video serta audio tidak direkam oleh server.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <Link
                to={isAuthenticated ? '/chat' : '/register'}
                className="inline-flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-full bg-[#1D4ED8] py-1.5 pl-5 pr-2 text-sm font-bold text-white hover:bg-[#2563EB] sm:w-auto"
              >
                <span>{isAuthenticated ? 'Lanjut ke Video Chat' : 'Daftar Akun Sekarang'}</span>
                <ArrowCircleIcon bgClass="bg-white text-[#091229]" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-[22px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5">
              <ScallopBadge bg="var(--jilie-accent-soft-bg)" className="h-12 w-12">
                <ShieldIcon className="h-5 w-5 text-[var(--jilie-accent-text)]" />
              </ScallopBadge>
              <h3 className="mt-4 text-base font-bold text-[var(--jilie-text)]">Verifikasi Usia 18+</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--jilie-text-muted)]">
                Akses antrean panggilan hanya terbuka setelah email diverifikasi, usia 18+ tercatat, dan kebijakan keamanan disetujui.
              </p>
            </div>
            <div className="rounded-[22px] border border-[var(--jilie-border)] bg-[var(--jilie-surface)] p-5">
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
            className="min-h-[44px] w-full rounded-full bg-[#1D4ED8] px-6 text-sm font-semibold text-white hover:bg-[#2563EB] sm:w-auto"
          >
            Saya mengerti
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
