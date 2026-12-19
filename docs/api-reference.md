# Dokumentasi API & Kontrak Real-Time

Base URL default lokal (Laravel): `http://127.0.0.1:8000/api/v1`  
Signaling Server default lokal (Node.js Socket.IO): `http://127.0.0.1:3001`

Semua endpoint terproteksi menggunakan header:
```http
Authorization: Bearer <sanctum_token>
Accept: application/json
```

---

## 1. Autentikasi & Verifikasi Keamanan

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Registrasi akun baru (`name`, `username`, `email`, `password`, `password_confirmation`, `date_of_birth`, `accept_safety_policy`, `country_id`, `province_id`, `city_id`) |
| `POST` | `/auth/login` | Public | Login dengan email/username dan password, mengembalikan Sanctum token |
| `POST` | `/auth/logout` | Sanctum | Revokasi token aktif dan reset status online |
| `GET` | `/auth/me` | Sanctum | Data pengguna aktif, profil wilayah, status verifikasi, dan kelayakan video chat |
| `GET` | `/auth/google/redirect` | Public | Mendapatkan URL redirect Google OAuth |
| `GET` | `/auth/google/callback` | Public | Callback Google OAuth, menerbitkan Sanctum token dan redirect ke frontend |
| `POST` | `/auth/email/resend` | Sanctum | Kirim ulang tautan/kode verifikasi email |
| `GET` | `/auth/email/verify/{id}/{hash}` | Signed | Verifikasi akun email melalui tautan bertanda tangan |
| `POST` | `/auth/safety-verification` | Sanctum | Menyelesaikan pemeriksaan usia (>= 18) dan persetujuan kebijakan keamanan (wajib bagi akun Google baru atau akun yang belum lengkap) |

---

## 2. Profil, Privasi, & Persetujuan Media

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/profile` | Sanctum | Ambil profil lengkap beserta wilayah dan pengaturan privasi |
| `PUT` | `/profile` | Sanctum | Perbarui `display_name`, `bio`, `gender`, `country_id`, `province_id`, `city_id`, `preferred_scope` |
| `POST` | `/profile/avatar` | Sanctum | Upload foto profil (`multipart/form-data`, field `avatar`, max 2 MB, jpg/png/webp) |
| `DELETE` | `/profile/avatar` | Sanctum | Hapus foto profil saat ini |
| `PUT` | `/profile/privacy` | Sanctum | Perbarui `show_country`, `show_province`, `show_city`, `allow_text_chat` |
| `POST` | `/profile/media-consent` | Sanctum | Mencatat persetujuan pengguna sebelum akses kamera & mikrofon |

---

## 3. Data Wilayah (Publik)

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/regions/countries` | Public | Daftar negara aktif |
| `GET` | `/regions/countries/{country}/provinces` | Public | Daftar provinsi aktif berdasarkan negara |
| `GET` | `/regions/provinces/{province}/cities` | Public | Daftar kabupaten/kota aktif berdasarkan provinsi |

---

## 4. Keamanan, Laporan, & Blokir

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/reports` | Sanctum | Melaporkan pengguna lain (`reported_user_id`, `video_session_id`, `reason`, `description`). Otomatis memutus sesi jika sedang berlangsung |
| `GET` | `/blocks` | Sanctum | Daftar pengguna yang diblokir oleh akun aktif |
| `POST` | `/blocks` | Sanctum | Memblokir pengguna (`blocked_user_id`, `reason`). Sinkron real-time ke server signaling |
| `DELETE` | `/blocks/{blockedUser}` | Sanctum | Membuka blokir pengguna |

---

## 5. WebRTC & Riwayat Sesi

| Method | Endpoint | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/webrtc/ice-servers` | Sanctum + Verified | Mengambil konfigurasi STUN/TURN server (termasuk kredensial sementara HMAC bila TURN aktif) |
| `GET` | `/sessions/recent` | Sanctum | Daftar sesi video terakhir milik pengguna (metadata sesi, tanpa rekaman media) |

---

## 6. Dashboard Admin & Moderasi

Wajib role `admin` (atau `moderator` untuk endpoint laporan).

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/admin/stats` | Total pengguna, aktif, online, total sesi, total laporan, akun diblokir/banned, breakdown per negara |
| `GET` | `/admin/users` | Daftar pengguna dengan filter pencarian, status akun, peran, dan negara |
| `PATCH` | `/admin/users/{user}/status` | Ubah status akun (`active`, `suspended`, `banned`), `suspended_until`, `ban_reason`. Memutus koneksi aktif seketika |
| `GET` | `/admin/reports` | Daftar laporan dengan filter status (`pending`, `reviewing`, `resolved`, `dismissed`) dan kategori |
| `PATCH` | `/admin/reports/{report}` | Tindak lanjuti laporan (`status`, `action_taken`, `moderator_notes`, opsi suspend/ban langsung) |
| `GET/POST/PUT/DELETE` | `/admin/regions/countries` | Kelola master data negara |
| `GET/POST/PUT/DELETE` | `/admin/regions/provinces` | Kelola master data provinsi |
| `GET/POST/PUT/DELETE` | `/admin/regions/cities` | Kelola master data kabupaten/kota |

---

## 7. Endpoint Internal Signaling Server

Hanya dapat diakses oleh Node.js signaling server menggunakan header `X-Internal-Secret`.

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `POST` | `/internal/socket-auth` | Validasi token Sanctum user, kembalikan konteks wilayah, daftar blokir dua arah, dan kelayakan chat |
| `PATCH` | `/internal/users/{user}/status` | Perbarui status `offline`, `online`, `searching`, `connecting`, `in_call` dan `socket_id` |
| `POST` | `/internal/sessions` | Buat rekaman `video_sessions` baru saat match ditemukan |
| `PATCH` | `/internal/sessions/{sessionUuid}/connected` | Tandai sesi WebRTC sudah terhubung (`status = active`, `connected_at`) |
| `PATCH` | `/internal/sessions/{sessionUuid}/end` | Tutup sesi (`status = ended/failed`, `ended_at`, `duration_seconds`, `end_reason`) |
| `POST` | `/internal/sessions/{sessionUuid}/messages` | Simpan pesan teks selama sesi beserta hasil flag moderasi |
