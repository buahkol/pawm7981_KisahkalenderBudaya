# Rencana Tes End-to-End — Aplikasi Mobile Kisah & Kalender Budaya

## 1. Prasyarat lingkungan
- Backend lokal (jangan tes ke produksi, karena tes menulis data): jalankan FastAPI dengan DB sementara, `SOROTAN_*` terisi, `SEED_SOROTAN=1`, kurator `kurator@e2e.id`. Lihat `tst7981.../tests/e2e_live.py` untuk env yang dipakai.
- Ubah `KKB_BASE_URL` di `src/config/index.js` ke `http://<ip-laptop>:8000` (emulator Android: `http://10.0.2.2:8000`).
- Layanan pihak ketiga (Jelajah Rute, SIGAP, Open-Meteo) di luar kendali kita. Tes harus lolos dengan layanan itu hidup MAUPUN mati (fallback ke data contoh).
- Akun: `warga` (kontributor), `penyelenggara` (kontributor lain), `kurator` (bootstrap), `kurator2` (untuk tes "tak bisa putuskan milik sendiri").
- Perangkat: 1 Android fisik/emulator + 1 build web (`expo start --web`).

## 2. Skenario (prioritas P0 = wajib sebelum demo)
| ID | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| A1 | P0 | Daftar akun baru (wilayah asal opsional) | Masuk ke tab Beranda, token tersimpan |
| A2 | P0 | Tutup paksa app, buka lagi | Tetap login (AsyncStorage) |
| A3 | P0 | Login salah password | Pesan error terbaca, tetap di Login |
| A4 | P1 | Daftar email dobel / password <8 / wilayah salah | Pesan sesuai (409/422) |
| A5 | P1 | Token kedaluwarsa/dicabut (ganti `JWT_SECRET`, restart server), buka layar apa pun | 401 → otomatis ke Login |
| A6 | P0 | Logout | Kembali ke Login, tab bawah hilang |
| B1 | P0 | Beranda memuat kisah populer + Sorotan | 20 kisah seed, kartu Sorotan tampil berlabel sponsor |
| B2 | P0 | Cari kisah ("sangkuriang"), filter wilayah/jenis | Hasil sesuai, kosong → empty state |
| B3 | P0 | Buka detail kisah, simpan, lepas simpan | Ikon berubah, muncul/hilang di Profil > Tersimpan |
| B4 | P1 | Detail kisah: tempat terdekat (Jelajah Rute) | Kartu tempat; bila API mati, data contoh/pesan wajar |
| B5 | P1 | Buka kisah tanpa login-state lama / tanpa jaringan | Pesan "tidak bisa terhubung", bisa coba lagi |
| C1 | P0 | Kalender: pilih rentang tanggal, filter | Acara sesuai; acara tahunan berlabel "perkiraan tanggal" |
| C2 | P0 | Detail acara: cuaca (Open-Meteo), faskes terdekat (SIGAP) | Tampil; gagal satu tidak merusak layar |
| C3 | P1 | Acara outdoor vs indoor | Cuaca hanya relevan untuk outdoor |
| D1 | P0 | Kirim kisah valid dengan sumber / "pengetahuan lisan" | Status `in_review` di Kiriman Saya |
| D2 | P0 | Isi <150 / >3000 karakter, tanpa sumber | Pesan validasi jelas, tombol tidak crash |
| D3 | P1 | Simpan draf, edit, kirim; hapus draf | Sesuai state machine |
| D4 | P1 | Kiriman ke-6 dalam 24 jam | Pesan batas harian (429) |
| D5 | P0 | Kurator minta revisi → warga buka "Revisi", edit, kirim ulang | Kembali `in_review`, alasan revisi terlihat |
| E1 | P0 | Kurator: Antrean Kurasi → tinjau → terbitkan | Kisah muncul di Beranda akun warga; `published_count` naik |
| E2 | P0 | Kurator tolak tanpa alasan | Ditolak validasi; dengan alasan → warga lihat alasannya |
| E3 | P1 | Kurator buka kiriman miliknya sendiri | Tidak bisa memutuskan (403 ditangani rapi) |
| E4 | P1 | Kandidat duplikat (butuh AI aktif; tanpa AI lewati) | Wajib pilih resolusi |
| F1 | P0 | Warga ajukan acara → kurator setujui (+koreksi pengunjung) | Tampil di Kalender setelah disetujui, tidak sebelumnya |
| F2 | P1 | Penyelenggara edit acara terbit | Kembali `in_review`, hilang dari Kalender |
| F3 | P0 | Pesan Sorotan: pilih minggu → nominal+kode unik → "Sudah transfer" → kurator setujui | Acara tampil `featured`/di Beranda |
| F4 | P1 | Pesan Sorotan saat rekening belum diisi | Pesan "pembayaran belum dibuka" |
| F5 | P1 | Batalkan pesanan sebelum konfirmasi; coba batalkan sesudahnya | Ok / ditolak |
| G1 | P1 | Putar layar, keyboard menutupi form (iOS padding) | Input tetap terlihat |
| G2 | P1 | Mode pesawat di tengah submit | Error + data form tidak hilang |
| G3 | P2 | Layar kecil (360dp) & font besar | Tidak terpotong |
| G4 | P2 | Aksesibilitas: label tombol utama | Hanya 2 `accessibilityLabel` ada sekarang (lihat §4) |

## 3. Kriteria lulus
Semua P0 lulus di Android; P0 B/C/D/E/F juga lulus di web. Nol crash/layar putih. Setiap error jaringan menghasilkan pesan bahasa Indonesia, bukan stack trace.

## 4. Temuan yang menghambat otomasi
- Hampir tidak ada `testID` (hanya 2 `accessibilityLabel` di seluruh `src/`). Otomasi UI akan rapuh berbasis teks. Tambahkan `testID` ke tombol Login, field form, tab, dan kartu.
- `konfirmasi.js` memakai `window.confirm` di web dan `Alert` di native; otomasi harus menangani keduanya.
- `react-native-web`/`react-dom` belum ada di `package.json`, jadi `expo start --web` perlu `npx expo install react-native-web react-dom @expo/metro-runtime` dulu.
- Tidak ada `adb`, emulator, maupun Maestro di mesin ini. Jest dan React Native Testing Library sudah terpasang (`npm test`, 35 unit test, lihat README bagian Testing).

## 5. Saran otomasi
| Opsi | Cakupan | Bisa saya jalankan? | Catatan |
|---|---|---|---|
| **Backend contract test** (`tests/e2e_live.py`, sudah ada) | semua API yang dipakai app | **Ya, sekarang** | Fondasi: kalau ini hijau, kegagalan UI hampir pasti di sisi app |
| **Web build + Claude in Chrome** | B, C, D, E, F via UI nyata (viewport 390×844) | **Ya**, setelah pasang `react-native-web` | Paling cepat; tak butuh emulator. Tidak menguji perilaku native (keyboard, Alert, AsyncStorage native) |
| **Maestro** (YAML flow) | Android/iOS asli | **Ya, jika** ada emulator/HP via `adb` | Terbaik untuk mobile; flow mudah dibaca. Perlu `testID` |
| **Jest + React Native Testing Library** | logika layar, validasi form, utils (`diffKata`, `tanggal`, `uang`) dengan ApiService di-mock | **Sudah dipasang** (`__tests__/`) | Cepat, cocok CI; bukan E2E sungguhan |
| Detox | native | Berat | Tidak disarankan untuk Expo managed |
| Manual | G1–G4, ikon/layout | Tidak | Tetap perlu 1 putaran di HP asli |

Urutan yang disarankan: (1) jalankan `e2e_live.py` tiap perubahan backend; (2) web + Chrome untuk P0; (3) Maestro bila ada emulator Android; (4) manual untuk G.

## 6. Hasil eksekusi (web + Chrome, backend lokal, 8 Des 2026)
Lulus: A2, A3, A6, login, B1, B3, B4, C2, D1, D2, E1, E2, F1 (ajukan lalu setujui + koreksi pengunjung 300 jadi 450), F3 (pesan Sorotan 2 minggu, transfer, kurator aktifkan, `featured: true`).
Dialog `window.alert/confirm` diganti modal (`DialogHost`), jadi tab tidak lagi terblokir.
Putaran kedua (web + Chrome): lulus B2 (cari "batagor"), D5 (revisi, edit, kirim ulang; `PATCH` lalu `submit` 200), E2 (tolak dan minta revisi dengan alasan; warga melihat status dan catatan kurator di Kiriman Saya), F5 (pesan Sorotan lalu batalkan, tampil "Dibatalkan"), dan validasi alasan di layar tinjau (pesan hilang saat alasan diketik).
Belum dijalankan lewat UI: A4, A5, C1, C3, D3-D4, E3-E4, F2, F4, G1-G4.
Temuan (sudah diperbaiki): Enter tidak mengirim form login/daftar (kini `onSubmitEditing`, terverifikasi); kartu acara setahun penuh kini menampilkan "s.d." tanggal akhir (terverifikasi); pesan validasi "alasan wajib" kini hilang saat alasan diketik atau aksi valid (terverifikasi).
