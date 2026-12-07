# Kisah & Kalender Budaya (Aplikasi Mobile)

Aplikasi React Native (Expo) untuk Tugas Besar II3140 PAWM. Aplikasi ini memakai API **Kisah & Kalender Budaya** (layanan kelompok kami) dan API dua kelompok lain, yaitu **Jelajah Rute** dan **SIGAP**.

## Fitur dan layar

| Layar | Navigasi | Isi |
|---|---|---|
| Login | Stack (sebelum login) | Validasi email dan kata sandi, simpan token JWT |
| Daftar Akun | Stack (sebelum login) | Form dengan validasi, akun baru jadi kontributor |
| Beranda | Tab | Kisah populer, pencarian, filter jenis |
| Detail Kisah | Stack di tab Beranda | Isi kisah, sumber, simpan atau hapus simpanan |
| Kalender | Tab | Acara budaya per minggu, pilih hari |
| Detail Acara | Stack di tab Kalender | Info acara + **cuaca dari Jelajah Rute** + **faskes terdekat dari SIGAP** |
| Kirim Kisah | Tab | Form dengan validasi (judul, jenis, kecamatan, isi 150 sampai 3000 karakter, sumber) |
| Profil | Tab | Data akun, statistik, keluar |
| Kisah Tersimpan | Stack di tab Profil | Daftar kisah yang disimpan |
| Kiriman Saya | Stack di tab Profil | Status kiriman (dicek kurator, terbit, ditolak, perlu revisi) |
| Ajukan Acara | Tombol + di Kalender, atau Acara Saya | Penyelenggara mengajukan acara (gratis), tampil setelah disetujui kurator |
| Acara Saya | Stack di tab Profil | Status acara yang diajukan, catatan kurator, cara memasang Sorotan |
| Antrean Acara | Stack di tab Profil (kurator) | Setujui/tolak acara ajuan, tetapkan perkiraan pengunjung |

## Cara menjalankan

Butuh Node.js 20 ke atas dan aplikasi **Expo Go** di HP.

```bash
npm install
npx expo start          # scan QR pakai Expo Go
npx expo start --tunnel # kalau HP dan laptop beda jaringan
```

Akun untuk mode mock: email apa saja dengan kata sandi minimal 8 karakter.

## Mengatur alamat API

Semua alamat ada di `src/config/index.js`.

```js
export const USE_MOCK = true;                       // true = pakai data contoh
export const KKB_BASE_URL = 'https://GANTI-SUBDOMAIN.stei.fun';
export const JELAJAH_RUTE_BASE_URL = '';            // kosong = data contoh
export const SIGAP_BASE_URL = '';                   // kosong = data contoh
```

Harga, rekening, dan kontak untuk Sorotan (listing acara berbayar) ada di `SOROTAN` pada file yang sama.
Ganti nilai `GANTI: ...` sebelum dipakai.

Kalau backend sudah online, ubah `USE_MOCK` menjadi `false` dan isi URL-nya.

## API yang dipakai

| Layanan | Endpoint | Dipakai di |
|---|---|---|
| Kisah & Kalender Budaya | `POST /api/auth/login`, `POST /api/auth/register` | Login, Daftar |
| Kisah & Kalender Budaya | `GET /api/stories`, `GET /api/stories/{id}` | Beranda, Detail Kisah |
| Kisah & Kalender Budaya | `POST/DELETE /api/stories/{id}/save`, `GET /api/me/saved` | Detail Kisah, Tersimpan |
| Kisah & Kalender Budaya | `POST /api/submissions?submit=true`, `GET /api/submissions` | Kirim Kisah, Kiriman Saya |
| Kisah & Kalender Budaya | `GET /api/regions/codes?q=` | Pilih kecamatan |
| Kisah & Kalender Budaya | `GET /api/events?from&to`, `GET /api/events/{id}` | Kalender, Detail Acara |
| Kisah & Kalender Budaya | `POST /api/events/submit`, `GET /api/events/mine` | Ajukan Acara, Acara Saya |
| Kisah & Kalender Budaya | `GET /api/event-queue`, `POST /api/event-queue/{id}/decision`, `POST /api/events/{id}/feature` | Antrean Acara, Detail Acara (kurator) |
| Jelajah Rute | `GET /weather?lat&lon&date` | Detail Acara (cuaca) |
| SIGAP | `GET /api/faskes?lat&lon&radius_m` | Detail Acara (faskes terdekat) |

Respons Jelajah Rute dan SIGAP diterjemahkan oleh fungsi `keCuaca()` dan `keFaskes()` di `ApiService.js`. Kalau bentuk JSON mereka berbeda, cukup ubah dua fungsi itu.

## Struktur folder

```
App.js                     pintu masuk: font, provider, navigasi
src/
  config/index.js          alamat API dan USE_MOCK
  theme.js                 warna, font, jenis kisah
  services/ApiService.js   semua pemanggilan API
  context/AuthContext.js   status login dan token
  navigation/AppNavigator.js  Tab + Stack
  screens/                 10 layar
  components/              komponen UI yang dipakai ulang
  mock/data.json           data contoh (disalin dari seed backend)
  utils/tanggal.js         fungsi bantu tanggal
```

Desain UI: Figma "Kisah & Kalender Budaya – UI App".
