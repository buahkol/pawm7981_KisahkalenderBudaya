# Kisah & Kalender Budaya (Aplikasi Mobile)

Aplikasi React Native (Expo) untuk Tugas Besar II3140 PAWM. Aplikasi ini memakai API **Kisah & Kalender Budaya** (layanan kelompok kami), API dua kelompok lain, yaitu **Jelajah Rute** dan **SIGAP**, serta **Open-Meteo** untuk prakiraan cuaca.

## Fitur dan layar

| Layar | Navigasi | Isi |
|---|---|---|
| Login | Stack (sebelum login) | Validasi email dan kata sandi, simpan token JWT |
| Daftar Akun | Stack (sebelum login) | Form dengan validasi, akun baru jadi kontributor |
| Beranda | Tab | Populer Minggu Ini, **Sorotan Acara** (acara berbayar, berlabel), **Kisah Terbaru** (5 kisah terakhir terbit), penanda **"Ada wisata terdekat"** (Jelajah Rute) |
| Jelajah | Stack di tab Beranda | Pencarian kisah, urutan Populer atau Terbaru, filter wilayah budaya, filter jenis |
| Detail Kisah | Stack di tab Beranda | Ringkasan, isi kisah, sumber dan lisensi, kontributor dan label penulis setempat, jumlah dibaca dan disimpan, simpan atau hapus simpanan, **"Lokasi kisah ini"** dan **"Wisata lain di sekitar"** (Jelajah Rute) |
| Kalender | Tab | Acara budaya per minggu dan per wilayah budaya, pilih hari, penanda Berlangsung/Hari ini/Selesai |
| Detail Acara | Stack di tab Kalender | Info acara + **cuaca dari Open-Meteo** + **tempat menarik di sekitar dari Jelajah Rute** + **faskes terdekat dan rute aman ke faskes dari SIGAP** |
| Tulis Kisah | Tab Tulis | Form dengan validasi (judul, jenis, kecamatan, isi 150 sampai 3000 karakter, sumber) |
| Profil | Tab | Data akun, statistik, keluar |
| Edit Profil | Stack di tab Profil | Ubah nama tampilan dan kecamatan asal, ganti kata sandi |
| Kisah Tersimpan | Stack di tab Profil | Daftar kisah yang disimpan |
| Kiriman Saya | Stack di tab Profil | Status kiriman (dicek kurator, terbit, ditolak, perlu revisi), saran AI (ringkasan, hal yang perlu dicek), revisi |
| Ajukan Acara | Tombol + di Kalender, atau Acara Saya | Penyelenggara mengajukan acara (gratis), tampil setelah disetujui kurator |
| Acara Saya | Stack di tab Profil | Status acara yang diajukan, catatan kurator, tombol Pasang Sorotan |
| Pesan Sorotan | Dari Acara Saya / Detail Acara | Pilih durasi, transfer sesuai nominal + kode unik, konfirmasi, tunggu verifikasi kurator |
| Verifikasi Sorotan | Menu kurator di Profil | Cocokkan nominal dan nama pengirim dengan mutasi, lalu aktifkan atau tolak |
| Antrean Acara | Stack di tab Profil (kurator) | Setujui/tolak acara ajuan, tetapkan perkiraan pengunjung |

## Cara menjalankan

Butuh Node.js 20 ke atas dan aplikasi **Expo Go** di HP.

```bash
npm install
npx expo start          # scan QR pakai Expo Go
npx expo start --tunnel # kalau HP dan laptop beda jaringan
```

Akun untuk mode mock: email apa saja dengan kata sandi minimal 8 karakter.

### Akun demo (backend asli `https://ciciclaypot.stei.fun`)

| Peran | Email | Kata sandi | Untuk mencoba |
|---|---|---|---|
| Kontributor | `GANTI: email demo kontributor` | `GANTI` | Tulis kisah, Kiriman Saya (status dan saran AI), simpan kisah, ajukan acara |
| Kurator | `GANTI: email demo kurator` | `GANTI` | Antrean Kurasi (terbit, revisi, tolak), Antrean Acara, Verifikasi Sorotan |

Atau daftar akun baru lewat layar Daftar Akun; akun baru otomatis menjadi kontributor.

## Testing

Unit test memakai Jest (`jest-expo`) dan React Native Testing Library, tanpa jaringan: `fetch` diganti tiruan.

```bash
npm test               # jalankan semua test sekali
npm run test:watch     # ulangi otomatis saat file berubah
npm run test:coverage  # dengan laporan cakupan
```

| File | Yang diuji |
|---|---|
| `__tests__/ApiService.test.js` | Menyusun URL dan header `Authorization`, filter wilayah, buang acara ganda, error 422 FastAPI, 429 berupa HTML, 401 memicu logout, GET diulang 1 kali saat jaringan atau 503 gagal, POST tidak diulang, timeout 5 detik layanan lain, cache wilayah |
| `__tests__/komponen.test.js` | Validasi form Tulis Kisah (US-01) dan data yang dikirim, status Berlangsung/Hari ini/Selesai dan label Sorotan di kartu acara, ukuran navbar per perangkat |
| `__tests__/utils.test.js` | Perbandingan ejaan AI (`diffKata`), format rupiah, tautan aman, jarak dan pencocokan tempat Jelajah Rute, status buka tempat |
| `__tests__/tanggal.test.js` | Fungsi tanggal (ISO lokal, awal minggu Senin, format Indonesia) |

Uji fungsional dan uji integrasi API terhadap backend asli ada di `docs/E2E-TEST-PLAN.md`.

## Build APK release

Ikon dan splash diatur di `assets/` dan `app.json` (latar `#162A45`, generator di `scripts/buat_logo.py`).
Profil build ada di `eas.json`: profil `release` menghasilkan APK release yang bisa langsung diinstal.

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile release
```

Unduh APK dari tautan yang diberikan EAS, lalu simpan sebagai `Aplikasi_Release.apk`.

## Mengatur alamat API

Semua alamat ada di `src/config/index.js`.

```js
export const USE_MOCK = false;                      // true = pakai data contoh
export const KKB_BASE_URL = 'https://ciciclaypot.stei.fun';
export const JELAJAH_RUTE_BASE_URL = 'https://bertigasamatitut.stei.fun/api'; // kosong = data contoh
export const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1';           // publik, tanpa API key
export const SIGAP_BASE_URL = 'https://coffee.stei.fun/api';                 // kosong = data contoh
```

Harga dan rekening Sorotan (listing acara berbayar) diatur di backend (`SOROTAN_*` di `.env` server), bukan di app.
Acara Sorotan yang aktif tampil di bagian "Sorotan Acara" di Beranda.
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
| Kisah & Kalender Budaya | `GET /api/regions` (cache 5 menit) | Filter wilayah budaya di Jelajah dan Kalender |
| Kisah & Kalender Budaya | `GET /api/events?from&to`, `GET /api/events/{id}` | Kalender, Detail Acara |
| Kisah & Kalender Budaya | `POST /api/events/submit`, `GET /api/events/mine` | Ajukan Acara, Acara Saya |
| Kisah & Kalender Budaya | `GET /api/event-queue`, `POST /api/event-queue/{id}/decision`, `POST /api/events/{id}/feature` | Antrean Acara, Detail Acara (kurator) |
| Jelajah Rute | `GET /api/places?limit=100` | Beranda, Detail Kisah, Detail Acara (tempat wisata terdekat) |
| Open-Meteo | `GET /v1/forecast?latitude&longitude&daily&start_date&end_date` | Detail Acara (cuaca) |
| SIGAP | `GET /api/faskes` | Detail Acara (3 faskes terdekat, berapa pun jaraknya) |
| SIGAP | `POST /api/rute-aman/hitung` | Detail Acara (rute aman dari lokasi acara ke faskes) |

Respons layanan lain diterjemahkan oleh fungsi `keTempat()`, `keCuaca()`, `keFaskes()`, dan `keRuteAman()` di `ApiService.js`. Kalau bentuk JSON mereka berubah, cukup ubah fungsi-fungsi itu.

## Lingkup bisnis dan integrasi

### Subdomain Kisah & Kalender Budaya

| Subdomain | Isi | Jenis |
|---|---|---|
| Kontribusi + Kurasi | Warga mengirim kisah, AI memberi saran, kurator memutuskan terbit, minta revisi, atau tolak | **Core**: pembeda utama layanan kami |
| Arsip Kisah | Kisah yang sudah terbit, pencarian, skor populer (dibaca 7 hari + 3 × disimpan), simpan kisah | Hasil dari core |
| Kalender Budaya | Acara budaya Bandung Raya yang diinput kurator, termasuk acara tahunan | Supporting |
| Wilayah | Kode kecamatan Kemendagri dan wilayah budaya | Supporting |
| Akun, mesin AI | Login, peran, model bahasa untuk saran kurasi | Generic |

### Hubungan dengan layanan lain

| Layanan | Yang kami pakai | Untuk apa | Peran |
|---|---|---|---|
| Jelajah Rute | Katalog Tempat (`/api/places`) | Menampilkan tempat wisata di sekitar kisah dan acara | Mereka upstream (pemilik data tempat), kami downstream |
| Open-Meteo | Prakiraan cuaca harian | Cuaca di lokasi dan tanggal acara | Penyedia data cuaca (generic subdomain) |
| SIGAP | Direktori Faskes (supporting) dan Rute Aman (**core** SIGAP) | Faskes terdekat dari acara dan rute teraman ke sana (skor aman 0–100, menghindari laporan banjir/longsor) | Mereka upstream, kami downstream |

Sebaliknya, layanan lain juga memakai data kami, misalnya Jelajah Rute membaca ringkasan kisah dan acara budaya untuk melengkapi itinerary mereka.

### Aturan integrasi yang kami pegang

1. **Ambil data dari pemiliknya.** Cuaca diambil langsung dari Open-Meteo, bukan lewat `/weather` Jelajah Rute, karena Jelajah Rute hanya meneruskan data Open-Meteo. Data tempat diambil dari Jelajah Rute karena merekalah pemilik Katalog Tempat. Begitu juga `/kondisi-jalan/cuaca` SIGAP tidak dipakai karena hanya meneruskan Open-Meteo.
2. **Data layanan lain hanya pelengkap tampilan.** Data tempat dari Jelajah Rute tidak disimpan di backend kami dan tidak mengubah aturan domain kami. Urutan Kisah Populer tetap ditentukan skor populer kami. Kisah yang tidak punya wisata terdekat tetap tampil seperti biasa.
3. **Ada lapisan penerjemah (anti-corruption layer).** Layar tidak tahu bentuk JSON layanan lain. `ApiService.js` mengubahnya ke bentuk yang kami pakai, jadi perubahan di pihak mereka cukup ditangani di satu tempat.
4. **Layanan lain mati, aplikasi tetap jalan.** Kalau Jelajah Rute, Open-Meteo, atau SIGAP gagal, bagian terkait disembunyikan atau diberi keterangan, sedangkan kisah dan acara tetap tampil. Panggilan ke layanan lain dibatasi 5 detik, GET yang gagal karena jaringan atau server (502/503/504) dicoba ulang 1 kali, dan data rujukan (Katalog Tempat, Direktori Faskes, wilayah budaya) disimpan sementara di memori.
5. **Kode kecamatan sebagai bahasa bersama.** Kami dan Jelajah Rute sama-sama memakai kode kecamatan Kemendagri (`region_code`), sehingga data kedua layanan bisa dicocokkan tanpa saling bergantung.

### Arti penanda dan bagian tempat

Aturan tempat untuk kisah ada di satu fungsi, `tempatUntukKisah()` di `src/utils/lokasi.js`, dan dipakai bersama oleh Beranda dan Detail Kisah.

- **"Lokasi kisah ini"** (Detail Kisah): maksimal 2 tempat yang **namanya disebut di judul atau isi kisah**, dicari di **seluruh** katalog tanpa batas jarak. Contoh: kisah Gua Jepang dan Gua Belanda menyebut "Taman Hutan Raya Ir. H. Djuanda", jadi tempat itu menjadi lokasi kisah, sedangkan Selasar Sunaryo yang hanya berdekatan masuk "Wisata lain di sekitar". Jarak tidak dipakai karena di pusat kota banyak tempat berdekatan, titik kisah di luar kota bisa beberapa kilometer dari tempatnya (misalnya Sangkuriang → Gunung Tangkuban Parahu, 2,9 km), dan titik lokasi di kisah kiriman warga opsional (banyak kisah hanya punya kecamatan).
- **"Wisata lain di sekitar"** (Detail Kisah): maksimal 3 tempat terdekat dalam radius 5 km dari **titik kisah**. Kalau kisah tidak punya titik, yang dipakai adalah titik lokasi kisah yang ditemukan dari nama. Kalau tidak ada lokasi kisah, judulnya menjadi "Wisata di sekitar". Kalau kisah tidak punya titik dan tidak menyebut tempat mana pun, yang dipakai adalah tempat di kecamatan yang sama dengan judul "Wisata di kecamatan yang sama". Semua kartu menampilkan status buka hari ini.
- **"Ada wisata terdekat"** (Beranda): muncul kalau kisah punya lokasi kisah atau wisata dalam radius 5 km menurut aturan di atas. Karena daftar kisah hanya berisi ringkasan, yang dicocokkan adalah judul dan ringkasan. Cadangan "kecamatan yang sama" tidak memunculkan penanda karena tempatnya belum tentu dekat.
- Pencocokan nama tidak membedakan huruf besar-kecil dan tanda baca, dan keterangan dalam kurung diabaikan. Kalau kisah menyebut tempat dengan nama lain (misalnya hanya "Tahura"), tempat itu tidak dikenali sebagai lokasi kisah. Menyebut nama juga belum tentu berarti kisahnya terjadi di sana.
- **"Tempat menarik di sekitar"** (Detail Acara): maksimal 3 tempat terdekat dalam radius 5 km, dengan status buka di hari acara (atau hari ini kalau acara sedang berlangsung atau sudah lewat).
- Menekan kartu tempat membuka lokasinya di Google Maps. Kredit foto ditampilkan sesuai lisensi Wikimedia Commons.

### Faskes dan rute aman (SIGAP)

- **"Faskes terdekat"** (Detail Acara): 3 faskes dari Direktori Faskes SIGAP yang paling dekat dengan lokasi acara, **berapa pun jaraknya**, karena data SIGAP masih sedikit (saat ini 6 faskes di sekitar Dago–Pasteur). SIGAP tidak punya filter lokasi, jadi jarak garis lurus dihitung di aplikasi. Setiap faskes punya tombol **Telepon** dan **Rute aman**.
- **"Rute aman"**: aplikasi mengirim lokasi acara dan id faskes ke Rute Aman SIGAP, lalu menampilkan rute teraman (disarankan) dan rute tercepat, masing-masing dengan skor aman 0–100, jarak, perkiraan waktu, dan titik bahaya (banjir, longsor, jalan rusak) yang dilewati. Kalau semua rute berisiko, rekomendasi SIGAP ditampilkan dengan warna merah. Perhitungan rute sepenuhnya milik SIGAP; tombol "Petunjuk arah di Google Maps" hanya untuk navigasi dan rutenya bisa berbeda dari rute SIGAP.
- Kami memakai endpoint publik `/api/faskes`, bukan `/api/public/faskes` yang membutuhkan X-API-Key, karena kunci yang disimpan di aplikasi mobile tidak bisa dirahasiakan dan isinya sama.

## Struktur folder

```
App.js                     pintu masuk: font, provider, navigasi
__tests__/                 unit test Jest
eas.json                   profil build EAS (APK release)
src/
  config/index.js          alamat API dan USE_MOCK
  theme.js                 warna, font, jenis kisah
  services/ApiService.js   semua pemanggilan API
  context/AuthContext.js   status login dan token
  navigation/
    AppNavigator.js        Tab + Stack
    TabBarPil.js           tab bar pil melengkung
  hooks/useUkuranNavbar.js lebar, lengkung, dan posisi navbar sesuai perangkat
  screens/                 19 layar
  components/              komponen UI yang dipakai ulang
  mock/data.json           data contoh (disalin dari seed backend)
  utils/tanggal.js         fungsi bantu tanggal
  utils/lokasi.js          jarak, tempat terdekat, status buka tempat
```

Desain UI: Figma "Kisah & Kalender Budaya – UI App".
