# Konfigurasi STUN & TURN Server (WebRTC Connectivity)

Platform menggunakan WebRTC peer-to-peer antara dua browser. Untuk memastikan koneksi berhasil di jaringan lokal (LAN/Wi-Fi rumah) maupun jaringan dengan firewall/NAT simetris (seluler 4G/5G, jaringan kantor/kampus), tersedia dua lapisan ICE server:

1. **STUN Server**: Membantu browser mengetahui alamat IP publik dan port yang dipetakan oleh NAT (gratis dan ringan).
2. **TURN Server**: Bertindak sebagai relay terenkripsi jika koneksi P2P langsung gagal menembus NAT simetris.

## 1. Konfigurasi Lingkungan (`backend/.env`)

Konfigurasi ICE server dikelola dari backend Laravel dan dikirim ke frontend melalui endpoint `GET /api/v1/webrtc/ice-servers` (hanya untuk pengguna terautentikasi):

```env
WEBRTC_STUN_URLS=stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302
WEBRTC_TURN_URLS=turn:turn.domainanda.com:3478,turns:turn.domainanda.com:5349
WEBRTC_TURN_USERNAME=jilie_turn_user
WEBRTC_TURN_CREDENTIAL=ganti_dengan_secret_kuat
# Opsional: aktifkan kredensial sementara berbasis HMAC-SHA1 (Coturn use-auth-secret)
WEBRTC_TURN_AUTH_SECRET=
WEBRTC_TURN_TTL=3600
```

Jika `WEBRTC_TURN_AUTH_SECRET` diisi, Laravel otomatis menghasilkan kredensial TURN sementara (`<expiry_timestamp>:<user_id>` + HMAC-SHA1) agar kredensial TURN tidak bersifat permanen di browser.

## 2. Pengujian Lokal (2 Browser di Komputer / LAN yang Sama)

- Browser mengizinkan akses kamera & mikrofon (`navigator.mediaDevices.getUserMedia`) pada `http://localhost` dan `http://127.0.0.1` tanpa sertifikat SSL.
- Untuk pengujian antar 2 perangkat berbeda (misalnya laptop + smartphone di Wi-Fi lokal), browser **mewajibkan HTTPS**. Aktifkan Auto-SSL di Laragon atau jalankan Vite dengan sertifikat lokal (`mkcert`).
- Jika hanya menguji di komputer yang sama dengan 1 webcam fisik, buka dua profil/jendela browser terpisah (atau gunakan kamera virtual / 2 perangkat di jaringan yang sama) karena Windows hanya mengizinkan satu proses mengakses webcam fisik tertentu secara bersamaan tergantung driver kamera.

## 3. Deploy Self-Hosted TURN dengan Coturn (Ubuntu/Debian Produksi)

```bash
sudo apt update && sudo apt install -y coturn
```

Aktifkan daemon di `/etc/default/coturn`:

```ini
TURNSERVER_ENABLED=1
```

Konfigurasi `/etc/turnserver.conf`:

```ini
listening-port=3478
tls-listening-port=5349
fingerprint
use-auth-secret
static-auth-secret=GANTI_DENGAN_WEBRTC_TURN_AUTH_SECRET_YANG_SAMA
realm=turn.domainanda.com
total-quota=100
stale-nonce=600
cert=/etc/letsencrypt/live/turn.domainanda.com/fullchain.pem
pkey=/etc/letsencrypt/live/turn.domainanda.com/privkey.pem
no-multicast-peers
no-loopback-peers
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
```

Buka port firewall:
- `3478/udp` dan `3478/tcp` (STUN/TURN)
- `5349/tcp` dan `5349/udp` (TURNS/TLS)
- `49152-65535/udp` (relay media port range)

Jalankan ulang service:

```bash
sudo systemctl restart coturn
sudo systemctl enable coturn
```
