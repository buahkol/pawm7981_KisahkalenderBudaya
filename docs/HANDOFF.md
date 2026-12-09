# Handoff: branch `feat/prd-stitch` (9 Des 2026)

Branch ini berangkat dari `main` (tema Stitch) dan membawa perbaikan dari `exp/glass` yang tidak bergantung tema, disesuaikan ke gaya Stitch. `exp/glass` (tema kaca indigo-emas) tidak dipakai lagi.

## Sudah selesai
- Navbar: tab bar pil padat, melengkung, lebar dan lengkung mengikuti perangkat (`src/hooks/useUkuranNavbar.js`, `src/navigation/TabBarPil.js`).
- Kalender: daftar minggu berjalan menyembunyikan acara yang sudah selesai; filter wilayah budaya (US-06).
- Kartu acara: penanda Berlangsung / Hari ini / Selesai.
- Alur PRD/DDD: Detail Kisah (ringkasan, sumber dan lisensi, label warga lokal), filter wilayah di Jelajah (US-05), saran AI di Kiriman Saya (US-02), tab "Tulis".
- Ketahanan: GET diulang 1 kali (jaringan, 502/503/504), timeout 5 detik untuk layanan lain, cache wilayah dan faskes SIGAP.
- Jest + RNTL: 35 test (`npm test`), ikon dan splash kawung palet Stitch, `eas.json` profil `release` (APK).

## Belum
1. Commit build (test, ikon, splash, eas.json) mungkin belum masuk: cek `git status`.
2. Push branch, lalu merge ke `main` (berangkat dari `main`, seharusnya tanpa konflik).
3. README belum diperbarui di branch ini: salin bagian Akun demo, Testing, Build APK dari README `exp/glass`, sesuaikan (filter wilayah sekarang di Jelajah, bukan Beranda).
4. Akun demo di README masih `GANTI`.
5. Build APK: `npx eas-cli@latest login`, lalu `npx eas-cli@latest build -p android --profile release`.
6. Laporan testing PDF (PW-6) belum ada; bahan di README dan `docs/E2E-TEST-PLAN.md`.
7. Belum dicoba di HP: navbar baru, pil wilayah, Detail Kisah.
8. Celah PRD yang butuh keputusan: peta (titik kisah), form Tulis bertahap, simpan/hapus draf, rentang tanggal bebas di Kalender.
9. Penyimpangan sengaja dari PRD (cukup dijelaskan saat presentasi): Sorotan berbayar, kontributor bisa mengajukan acara, integrasi langsung di aplikasi (Open-Meteo, Jelajah Rute, SIGAP) alih-alih layanan integrasi + NusaJalur.
