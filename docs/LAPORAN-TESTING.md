# Laporan Testing — Aplikasi Mobile Kisah & Kalender Budaya (PW-6)

- **Proyek:** Tugas Besar II3140 PAWM — Kisah & Kalender Budaya
- **Repository:** `pawm7981_KisahKalenderBudaya`
- **Branch:** `main` (hasil penggabungan `feat/prd-stitch`)
- **Tanggal:** 9 Desember 2026

---

## 1. Tujuan & Strategi Pengujian

Pengujian dilakukan untuk memastikan seluruh alur utama aplikasi **Kisah & Kalender Budaya** berjalan sesuai PRD/DDD, tahan terhadap gangguan jaringan maupun layanan eksternal (Jelajah Rute, Open-Meteo, SIGAP), serta bebas dari crash atau error yang tidak tertangani.

Pengujian dibagi menjadi dua lapisan:
1. **Unit Test (Jest + React Native Testing Library):** berjalan offline tanpa jaringan dengan `fetch` tiruan untuk memverifikasi lapisan layanan (`ApiService`), komponen/layar utama, dan fungsi utilitas.
2. **Uji End-to-End (E2E) Web + Chrome:** menguji alur pengguna nyata (kontributor/warga dan kurator) pada build web (`viewport 390×844`) yang terhubung ke backend FastAPI lokal dan layanan integrasi.

---

## 2. Unit Test (Jest + React Native Testing Library)

- **Perintah:** `npm test` (juga tersedia `npm run test:watch` dan `npm run test:coverage`)
- **Total cakupan tercatat:** **35 test** pada 4 berkas uji (diverifikasi pada `feat/prd-stitch` commit `de50240`).

| Berkas | Kelompok Uji (`describe`) | Ringkasan Yang Diuji |
|---|---|---|
| `__tests__/ApiService.test.js` | `menyusun request`, `menangani error`, `ketahanan: retry dan timeout`, `cache data rujukan` | Penyusunan URL & header `Authorization`, filter wilayah, penghapusan acara ganda, error `422` FastAPI, `429` HTML, `401` memicu logout, retry `GET` 1× pada kegagalan jaringan/503, `POST` tidak di-retry, timeout 5 detik layanan eksternal, cache wilayah budaya |
| `__tests__/komponen.test.js` | `<KartuAcara /> status waktu acara`, `<KirimKisahScreen /> validasi form (US-01)`, `useUkuranNavbar: ukuran navbar mengikuti perangkat` | Penanda `Berlangsung`, `Hari ini`, `Selesai`, dan label Sorotan pada kartu acara; validasi form Tulis Kisah (judul, isi 150–3000 karakter, sumber) serta payload yang dikirim; ukuran & lengkung navbar adaptif |
| `__tests__/utils.test.js` | `utils/diffKata`, `utils/uang dan utils/tautan`, `utils/lokasi` | Perbandingan ejaan saran AI untuk kurator (`diffKata`), format rupiah, sanitasi tautan aman, perhitungan jarak, pencocokan tempat katalog Jelajah Rute, dan status buka tempat |
| `__tests__/tanggal.test.js` | `utils/tanggal` | Konversi tanggal ISO lokal, penentuan awal minggu (Senin), dan pemformatan tanggal bahasa Indonesia |

---

## 3. Uji End-to-End (E2E)

Mengacu pada rencana pengujian di `docs/E2E-TEST-PLAN.md` (pelaksanaan pada **8 Desember 2026**, build web + Chrome, backend lokal, viewport `390×844`).

### 3.1 Matriks Hasil Skenario

| ID | Prioritas | Skenario | Status | Catatan |
|---|---|---|---|---|
| A1 | P0 | Daftar akun baru | Belum dicatat ulang | Terverifikasi alur login/daftar dengan `onSubmitEditing` |
| A2 | P0 | Tutup paksa app, buka lagi (tetap login) | **Lulus** | Token tersimpan di penyimpanan lokal |
| A3 | P0 | Login salah password | **Lulus** | Pesan error terbaca, tetap di Login |
| A4 | P1 | Daftar email dobel / password `<8` / wilayah salah | Belum dijalankan via UI | Penanganan 422 sudah tercakup di unit test `ApiService` |
| A5 | P1 | Token kedaluwarsa/dicabut (`401`) | Belum dijalankan via UI | Penanganan `401` memicu logout tercakup di unit test |
| A6 | P0 | Logout | **Lulus** | Kembali ke Login, tab bawah hilang |
| B1 | P0 | Beranda: kisah populer + Sorotan | **Lulus** | 20 kisah seed, kartu Sorotan berlabel sponsor |
| B2 | P0 | Cari kisah & filter | **Lulus** | Diuji pencarian `"batagor"` |
| B3 | P0 | Detail kisah: simpan & lepas simpan | **Lulus** | Ikon berubah, sinkron dengan Profil > Tersimpan |
| B4 | P1 | Detail kisah: tempat terdekat (Jelajah Rute) | **Lulus** | Tampil kartu tempat beserta fallback |
| B5 | P1 | Tanpa jaringan / tidak bisa terhubung | Belum dijalankan via UI | Retry & pesan error jaringan diuji di unit test |
| C1 | P0 | Kalender: pilih rentang tanggal & filter | Belum dijalankan via UI | Kartu acara setahun penuh (`s.d.`) sudah terverifikasi |
| C2 | P0 | Detail acara: cuaca (Open-Meteo) & faskes (SIGAP) | **Lulus** | Gagal satu layanan tidak merusak layar |
| C3 | P1 | Acara outdoor vs indoor | Belum dijalankan via UI | — |
| D1 | P0 | Kirim kisah valid ke `in_review` | **Lulus** | Status `in_review` tampil di Kiriman Saya |
| D2 | P0 | Validasi isi `<150` / `>3000` & tanpa sumber | **Lulus** | Pesan validasi jelas, tidak crash |
| D3 | P1 | Simpan/edit/hapus draf | Belum dijalankan via UI | Masuk daftar celah PRD |
| D4 | P1 | Kiriman ke-6 dalam 24 jam (`429`) | Belum dijalankan via UI | Error `429` tercakup di unit test |
| D5 | P0 | Revisi kiriman setelah diminta kurator | **Lulus** | `PATCH` lalu `submit` `200`, kembali `in_review` |
| E1 | P0 | Kurator terbitkan kisah | **Lulus** | Kisah muncul di Beranda, `published_count` naik |
| E2 | P0 | Kurator tolak / minta revisi dengan alasan | **Lulus** | Alasan wajib divalidasi dan terlihat warga di Kiriman Saya |
| E3 | P1 | Kurator buka kiriman sendiri (`403`) | Belum dijalankan via UI | — |
| E4 | P1 | Kandidat duplikat AI | Belum dijalankan via UI | — |
| F1 | P0 | Ajukan acara → kurator setujui + koreksi pengunjung | **Lulus** | Diuji koreksi `300` menjadi `450` |
| F2 | P1 | Penyelenggara edit acara terbit | Belum dijalankan via UI | — |
| F3 | P0 | Pesan Sorotan → transfer → kurator setujui | **Lulus** | Diuji 2 minggu, `featured: true` tampil di Beranda |
| F4 | P1 | Pesan Sorotan saat rekening belum diisi | Belum dijalankan via UI | — |
| F5 | P1 | Batalkan pesanan Sorotan sebelum konfirmasi | **Lulus** | Status tampil `"Dibatalkan"` |
| G1–G4 | P1–P2 | Orientasi layar, mode pesawat saat submit, layar 360dp, aksesibilitas | Belum dijalankan | Membutuhkan uji manual di perangkat fisik |

### 3.2 Perbaikan yang Diverifikasi Selama E2E
- **Dialog modal (`DialogHost`):** menggantikan `window.alert`/`window.confirm` di web sehingga tab browser tidak terblokir.
- **Submit via keyboard:** menekan Enter pada form Login/Daftar mengirim form (`onSubmitEditing`).
- **Tampilan acara setahun penuh:** kartu acara menampilkan rentang `"s.d."` tanggal akhir.
- **Reset pesan validasi:** pesan `"alasan wajib"` pada layar tinjau kurator otomatis hilang saat alasan diketik atau aksi valid dilakukan.

---

## 4. Ketahanan Integrasi Layanan Eksternal

Berdasarkan implementasi di `src/services/ApiService.js` dan hasil unit test:
- **Timeout terpisah:** panggilan ke layanan eksternal (Jelajah Rute, Open-Meteo, SIGAP) dibatasi 5 detik agar layar kisah/acara tetap responsif.
- **Retry terbatas:** request `GET` yang gagal karena error jaringan atau status `502`/`503`/`504` diulang 1 kali; request `POST` tidak diulang untuk mencegah duplikasi transaksi.
- **Cache memori:** data rujukan wilayah budaya (`GET /api/regions`) dan direktori faskes SIGAP disimpan sementara di memori.
- **Graceful degradation:** bila salah satu layanan eksternal gagal, bagian terkait disembunyikan atau menampilkan keterangan wajar tanpa mengganggu konten utama kisah dan acara.

---

## 5. Rencana Tindak Lanjut

1. **Uji perangkat Android fisik** (Expo Go / APK `release`) untuk memverifikasi:
   - Tab bar pil baru (`TabBarPil`) dan ukuran adaptif (`useUkuranNavbar`).
   - Pil filter wilayah budaya di `Jelajah` dan `Kalender`.
   - Tampilan `DetailKisah`, logo/splash baru di `main`, serta skenario `G1`–`G4`.
2. **Menjalankan ulang `npm test`** pada branch `main` setelah penggabungan `feat/prd-stitch`.
3. **Ekspor dokumen ini ke PDF** untuk lampiran PW-6.
