# Jilie - Random Video Chat Platform dengan Regional Matching

Platform random video chat real-time berbasis **Laravel 12 (REST API + Sanctum + Socialite)**, **Node.js + Socket.IO (Signaling & Regional Matching Engine)**, **WebRTC P2P (STUN/TURN)**, **React.js + Tailwind CSS**, dan **MySQL 8.0**.

## Fitur Utama

- **Pencocokan Wilayah (Regional Matching)**: Mendukung cakupan `Kabupaten/Kota`, `Provinsi`, `Negara`, dan `Global` dengan evaluasi kompatibilitas dua arah, pencegahan self-match, pengecualian pengguna yang sedang dalam panggilan, blokir dua arah, anti-repeat pasangan terakhir, skip cooldown, timeout pencarian, dan grace period reconnect.
- **Komunikasi Video & Audio WebRTC P2P**: Streaming nyata antar dua browser dengan `RTCPeerConnection`, Trickle ICE + buffering, ICE restart saat gangguan jaringan, serta dukungan STUN dan TURN (termasuk kredensial sementara HMAC Coturn). Rekaman video/audio tidak disimpan secara default.
- **Text Chat Real-Time**: Pesan teks selama panggilan dengan bubble chat, timestamp, badge pesan masuk, filter moderasi/rate-limit, serta opsi menonaktifkan text chat.
- **Autentikasi & Keamanan Wajib**: Register, Login, Logout, Google OAuth, Verifikasi Email, pemeriksaan usia minimal 18 tahun, persetujuan kebijakan keamanan, persetujuan eksplisit sebelum akses kamera/mikrofon, edit profil & upload avatar, pengaturan privasi label wilayah, Report user, dan Block user.
- **Dashboard Admin & Moderasi**: Statistik real-time (total pengguna, aktif, online, sesi video, laporan, akun dibatasi, distribusi per negara), manajemen pengguna (suspend/ban dengan pemutusan sesi real-time), peninjauan laporan beserta log pesan sesi, dan CRUD wilayah (negara, provinsi, kabupaten/kota).

## Struktur Proyek

```text
jilie/
├── backend/            # Laravel 12 REST API (MySQL, Sanctum, Socialite)
├── signaling-server/   # Node.js + Socket.IO Signaling & Regional Matching Engine
├── frontend/           # React.js + Vite + Tailwind CSS SPA
├── docs/
│   ├── api-reference.md
│   └── stun-turn-setup.md
└── README.md
```

## Prasyarat

- PHP >= 8.2 (diuji pada PHP 8.5.12) + Composer
- MySQL >= 8.0
- Node.js >= 20 (diuji pada Node.js v22.16.0) + npm

## Panduan Instalasi & Konfigurasi

### 1. Database MySQL

Buat database `jilie` (dan `jilie_test` untuk PHPUnit):

```sql
CREATE DATABASE IF NOT EXISTS jilie CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS jilie_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Laravel (`backend/`)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Sesuaikan `backend/.env` (terutama koneksi MySQL, `INTERNAL_API_SECRET`, Google OAuth bila diaktifkan, dan STUN/TURN):

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=jilie
DB_USERNAME=root
DB_PASSWORD=

INTERNAL_API_SECRET=ganti_dengan_secret_sama_dengan_signaling_server
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://127.0.0.1:8000/api/v1/auth/google/callback
```

Jalankan migrasi, seeder wilayah & akun admin, dan symlink storage:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

Akun administrator bawaan dari seeder (ubah pada produksi melalui `.env`):
- Email: `admin@jilie.local`
- Password: `Admin123!@#`

### 3. Signaling Server (`signaling-server/`)

```bash
cd signaling-server
npm install
cp .env.example .env
```

Pastikan `INTERNAL_API_SECRET` dan `LARAVEL_API_URL` di `signaling-server/.env` sama persis dengan `backend/.env`, lalu jalankan:

```bash
npm start
```

Server Socket.IO berjalan di `http://127.0.0.1:3001` (health check: `GET /health`).

### 4. Frontend React (`frontend/`)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Aplikasi web dapat diakses di `http://localhost:5173`.

## Cara Menguji Video Chat Antar Dua Browser

1. Jalankan ketiga layanan: Laravel (`:8000`), Signaling Server (`:3001`), dan Frontend (`:5173`).
2. Buka dua jendela/profil browser berbeda (misalnya Chrome Normal + Chrome Incognito, atau dua perangkat pada jaringan lokal dengan HTTPS).
3. Daftarkan dan verifikasi 2 akun dengan wilayah yang sama (misalnya Indonesia -> Jawa Barat -> Kota Bandung).
4. Buka halaman `/chat` pada kedua browser, setujui dialog kamera/mikrofon, pilih cakupan `Kabupaten / Kota`, lalu tekan **Start** di kedua browser.
5. Kedua browser akan dipasangkan real-time melalui Socket.IO, bertukar SDP Offer/Answer dan kandidat ICE via STUN/TURN, dan menampilkan aliran video serta text chat secara langsung.

## Menjalankan Pengujian Otomatis

```bash
# Backend Laravel PHPUnit (MySQL jilie_test)
cd backend && php artisan test

# Regional Matching Engine Unit Tests (Node.js)
cd signaling-server && npm test

# Verifikasi Build Produksi Frontend
cd frontend && npm run build
```

## Dokumentasi Tambahan

- Referensi REST API & Kontrak Internal: [docs/api-reference.md](docs/api-reference.md)
- Panduan Konfigurasi STUN & Self-Hosted Coturn (TURN): [docs/stun-turn-setup.md](docs/stun-turn-setup.md)
