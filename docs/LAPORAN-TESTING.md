# Laporan Testing — Aplikasi Mobile Kisah & Kalender Budaya (PW-6)

- **Proyek:** II3140 PAWM — Kisah & Kalender Budaya
- **Branch:** `feat/prd-stitch`
- **Tanggal:** 9 Desember 2026

## 1. Ringkasan Pengujian

Pengujian dilakukan pada dua lapisan:
1. **Unit Test (Jest + React Native Testing Library):** 35 test di 4 berkas (`npm test`), berjalan offline dengan `fetch` tiruan.
2. **Uji End-to-End (E2E) Web + Chrome terhadap Backend Lokal:** memverifikasi alur utama pengguna (warga/kontributor dan kurator) serta integrasi layanan eksternal.

## 2. Unit Test (Jest + RNTL)

Perintah: `npm test` (total 35 test pada commit `de50240`).

| Berkas | Cakupan Pengujian |
|---|---|
| `__tests__/ApiService.test.js` | Penyusunan URL dan header `Authorization`, filter wilayah, penghapusan acara ganda, penanganan error 422 FastAPI, 429 HTML, 401 memicu logout, retry GET 1 kali saat jaringan/503 gagal, POST tidak diulang, timeout 5 detik layanan lain, cache wilayah |
| `__tests__/komponen.test.js` | Validasi form Tulis Kisah (US-01) dan payload yang dikirim, status Berlangsung/Hari ini/Selesai dan label Sorotan di `<KartuAcara />`, ukuran navbar per perangkat (`useUkuranNavbar`) |
| `__tests__/utils.test.js` | Perbandingan ejaan AI (`diffKata`), format rupiah, tautan aman, jarak dan pencocokan tempat Jelajah Rute, status buka tempat |
| `__tests__/tanggal.test.js` | Fungsi bantu tanggal (ISO lokal, awal minggu Senin, format Indonesia) |

## 3. Uji End-to-End (E2E)

Rencana lengkap tersedia di `docs/E2E-TEST-PLAN.md`. Uji E2E dijalankan pada build web + Chrome terhadap backend lokal (`8 Des 2026`, viewport `390×844`) dengan hasil berikut:

### Lulus
- **Autentikasi & Sesi:** Login, A2 (tetap login via penyimpanan lokal), A3 (login salah password menampilkan error), A6 (logout kembali ke Login).
- **Beranda & Detail Kisah:** B1 (kisah populer + Sorotan berlabel sponsor), B2 (pencarian kisah, mis. `"batagor"`), B3 (buka detail, simpan/lepas simpan), B4 (tempat terdekat dari Jelajah Rute beserta fallback).
- **Kalender & Detail Acara:** C2 (cuaca Open-Meteo dan faskes terdekat SIGAP; kegagalan satu layanan tidak merusak layar).
- **Kontribusi & Revisi (Kontributor):** D1 (kirim kisah valid ke `in_review`), D2 (validasi isi `<150` / `>3000` karakter dan sumber), D5 (revisi setelah diminta kurator, edit, kirim ulang ke `in_review`).
- **Kurasi (Kurator):** E1 (terbitkan kisah dari Antrean Kurasi), E2 (validasi alasan wajib saat tolak/revisi; alasan terlihat oleh warga di Kiriman Saya).
- **Acara & Sorotan:** F1 (ajukan acara → kurator setujui + koreksi perkiraan pengunjung), F3 (pesan Sorotan → transfer → kurator aktifkan → `featured: true`), F5 (batalkan pesanan Sorotan sebelum konfirmasi).

### Perbaikan yang Diverifikasi Selama E2E
- Dialog `window.alert`/`confirm` diganti modal (`DialogHost`) agar tab tidak terblokir.
- Tekan Enter pada form Login/Daftar mengirim form (`onSubmitEditing`).
- Kartu acara setahun penuh menampilkan rentang `"s.d."` tanggal akhir.
- Pesan validasi `"alasan wajib"` hilang saat alasan diketik atau aksi valid.

### Belum Dijalankan Lewat UI
- Skenario: A4, A5, C1, C3, D3–D4, E3–E4, F2, F4, G1–G4.
- Uji perangkat Android fisik pada branch `feat/prd-stitch`: navbar baru (`TabBarPil`), pil filter wilayah di Jelajah & Kalender, serta tampilan Detail Kisah.
