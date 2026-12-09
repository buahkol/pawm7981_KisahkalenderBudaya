# Skenario Uji Lengkap dan Temuan Ketidakkonsistenan

Dokumen ini melengkapi `docs/E2E-TEST-PLAN.md`. Isinya test case per alur pengguna (ganti kata sandi, edit profil, tulis kisah, tambah acara, Sorotan), lalu daftar ketidakkonsistenan antara layar, aturan backend, dan dokumentasi.

Dasar penyusunan: kode aplikasi di repo ini dan backend `tst7981_KisahKalenderBudaya` (commit `93fe0ca`, 9 Des 2026). Hasil yang diharapkan ditulis menurut perilaku kode saat ini. Test case yang membuktikan sebuah temuan diberi tanda **[Temuan X]**: di test case itu, "hasil saat ini" adalah perilaku yang perlu diputuskan atau diperbaiki.

## 1. Prasyarat

- Backend lokal dengan DB sementara (jangan ke produksi, tes menulis data). `SOROTAN_BANK`, `SOROTAN_ACCOUNT_NUMBER`, `SOROTAN_ACCOUNT_NAME` terisi, `MAX_SUBMISSIONS_PER_DAY=5`, `SOROTAN_PRICE_PER_WEEK=99000`, `SOROTAN_PAYMENT_HOURS=24`.
- `KKB_BASE_URL` di `src/config/index.js` mengarah ke backend lokal, `USE_MOCK = false`.
- Akun:

| Kode | Peran | Keterangan |
|---|---|---|
| W | contributor | Warga penulis kisah, kecamatan asal **kosong** di awal |
| P | contributor | Penyelenggara acara |
| K1 | curator | Kurator bootstrap dari `.env` |
| K2 | curator | Kurator kedua (diangkat K1 lewat `POST /api/users/{id}/role?role=curator`), untuk aturan "tidak boleh memutuskan milik sendiri" |

- Perangkat: 1 HP/emulator Android, dan 1 sesi kedua (HP lain atau `expo start --web`) untuk tes multi-sesi.

## 2. Ganti kata sandi (Profil > Edit Profil > Ganti Kata Sandi)

Layar: `src/screens/EditProfilScreen.js`. API: `POST /api/me/password` (204, 403 sandi lama salah, 422 sandi baru sama).

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| PW-01 | Berhasil | Login W. Isi sandi sekarang (benar), sandi baru `sandiBaru123`, ulangi sama. Tekan Ganti Kata Sandi. | Dialog "Kata sandi diganti". Ketiga kolom kosong lagi. Tetap di layar Edit Profil. |
| PW-02 | Sandi baru benar-benar berlaku | Lanjutan PW-01: Keluar, login dengan sandi lama, lalu dengan sandi baru. | Sandi lama: "Email atau kata sandi salah". Sandi baru: masuk ke Beranda. |
| PW-03 | Sandi lama salah | Isi sandi sekarang salah, sandi baru valid. | Pesan merah di kolom sandi sekarang: "Kata sandi lama salah" (dari 403). Sandi tidak berubah. |
| PW-04 | Sandi baru < 8 | Sandi baru `abc123`. | "Kata sandi baru minimal 8 karakter". Tidak ada request ke server. |
| PW-05 | Sandi baru sama dengan lama | Sandi baru = sandi sekarang. | "Kata sandi baru harus berbeda". Tidak ada request. |
| PW-06 | Ulangi tidak cocok | Kolom ulangi berbeda satu huruf. | "Kata sandi tidak sama". Tidak ada request. |
| PW-07 | Semua kolom kosong | Tekan Ganti Kata Sandi. | Pesan di kolom sandi sekarang dan sandi baru. |
| PW-08 | Alur keyboard | Isi kolom pertama, tekan Next, Next, lalu Go. | Fokus pindah ke kolom berikutnya; Go di kolom terakhir menjalankan simpan. |
| PW-09 | Jaringan putus | Matikan internet, tekan Ganti Kata Sandi. | Pesan "Tidak bisa terhubung ke server...". Isi kolom tidak hilang. POST tidak diulang otomatis. |
| PW-10 | Sesi lain setelah ganti sandi **[Temuan S4]** | Login W di sesi A dan sesi B. Ganti sandi di A. Di B, buka Profil dan tarik-segarkan Beranda. | Yang diharapkan pengguna: sesi B keluar. **Hasil saat ini: sesi B tetap masuk**, token lama masih berlaku sampai kedaluwarsa. |

## 3. Edit profil (Profil > Edit Profil)

API: `PATCH /api/me`. Nama 2–60 karakter. `home_region_code` boleh dikosongkan (null).

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| PR-01 | Tombol simpan hanya aktif kalau ada perubahan | Buka Edit Profil tanpa mengubah apa pun. | Tombol Simpan Profil nonaktif. Email tampil, tidak bisa diubah. Peran tidak bisa diubah. |
| PR-02 | Ubah nama | Ganti nama menjadi `Warga Coblong`, simpan. | Dialog "Profil disimpan", kembali ke Profil dengan nama baru. |
| PR-03 | Nama tersimpan setelah app ditutup | Lanjutan PR-02: tutup paksa app, buka lagi. | Nama baru tetap tampil (AsyncStorage diperbarui). |
| PR-04 | Nama tidak valid | Nama `A`, lalu nama berisi spasi saja. | "Nama 2 sampai 60 karakter". Tidak ada request. |
| PR-05 | Pilih kecamatan asal | Ketik `cob`, pilih Coblong dari saran, simpan. | Saran muncul setelah 2 huruf (maks. 5). `GET /api/me` mengembalikan kode Coblong. |
| PR-06 | Hapus kecamatan asal | Tekan ikon x di kecamatan, simpan. | `home_region_code` menjadi null. |
| PR-07 | Kecamatan diketik tapi tidak dipilih | Ketik `coblong` tanpa memilih saran, ubah nama, simpan. | Hanya nama yang tersimpan; kecamatan tidak berubah. |
| PR-08 | Tampilan kecamatan tersimpan | Buka lagi Edit Profil setelah PR-05. | Kecamatan tampil. Catatan: hanya nama kecamatan tanpa kabupaten/kota (lihat Temuan R5). |
| PR-09 | Nama di kisah lama | W punya kisah terbit (lihat KS-06), lalu ganti nama. Buka Detail Kisah itu. | Nama penulis di kisah lama tetap nama lama, sesuai pesan "Kisah yang sudah terbit tetap memakai nama lama". |
| PR-10 | Label warga lokal **[Temuan S5]** | W (kecamatan asal kosong) kirim kisah di Coblong, kurator terbitkan. Lalu W set kecamatan asal Coblong. Kirim dan terbitkan kisah kedua di Coblong. | Kisah pertama: tanpa label warga lokal, dan **tetap tanpa label** setelah profil diubah. Kisah kedua: berlabel. Layar tidak memberi tahu hal ini. |

## 4. Tulis kisah sampai terbit (tab Tulis, Kiriman Saya, Antrean Kurasi)

Layar: `KirimKisahScreen.js`, `KirimanSayaScreen.js`, `TinjauKirimanScreen.js`. API: `POST /api/submissions?submit=true`, `PATCH` + `POST /submit` untuk revisi, `POST /api/review-queue/{id}/decision`.

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| KS-01 | Kirim dengan sumber link | W: judul, jenis Legenda, kecamatan (pilih dari saran), isi 200 karakter, sumber `https://id.wikipedia.org/wiki/Sangkuriang`. Kirim ke Kurator. | Dialog "Terkirim" dengan tombol "Lihat kiriman". Form kosong lagi. Di Kiriman Saya: status "Dicek kurator". Body request: `sources: [{kind: "wikipedia", ...}]`. |
| KS-02 | Kirim sebagai pengetahuan lisan | Sumber kosong, saklar "pengetahuan lisan warga" aktif. | Terkirim. `oral_knowledge: true`, `sources: []`. |
| KS-03 | Saran AI tampil | Tunggu AI selesai (atau `ai-retry` oleh kurator), buka Kiriman Saya. | Ringkasan dan "Perlu dicek: ..." tampil kalau ada. Tanpa AI: status menunggu AI, kiriman tetap masuk antrean. |
| KS-04 | Validasi form | Kirim form kosong. Lalu: kecamatan diketik tanpa dipilih; isi 149 karakter; sumber kosong dan saklar mati. | Pesan per kolom: judul wajib, pilih jenis, kecamatan wajib dipilih dari daftar, "Isi kisah 150 sampai 3000 karakter (sekarang N)", sumber atau pengetahuan lisan. Tidak ada request. |
| KS-05 | Spasi di ujung isi | Isi 148 huruf + 5 spasi di akhir. | Dihitung 148 (di-trim), ditolak lokal. Sama dengan backend. |
| KS-06 | Kurator menerbitkan | K1: Profil > Antrean Kurasi > buka kiriman KS-01 > Terbitkan (coba juga "pakai versi rapi AI"). | W: status "Terbit". Kisah muncul di Jelajah dan Rekomendasi Beranda. `published_count` W naik 1. Detail Kisah menampilkan nama W dan sumbernya. |
| KS-07 | Foto kisah warga **[Temuan T1]** | Lanjutan KS-06. Buka Beranda. Lalu baca dan simpan kisah itu dari beberapa akun sampai skornya di atas kisah seed. | Kartu kisah W memakai kotak placeholder, tidak ada foto. **Hasil saat ini: kisah W tidak pernah masuk carousel "Populer Minggu Ini"**, berapa pun skornya, karena carousel hanya mengambil kisah berfoto. |
| KS-08 | Minta revisi | K1 pilih Minta revisi dengan alasan. W buka Kiriman Saya > "Revisi dan kirim ulang". | Form "Revisi Kisah" terisi (judul, jenis, kecamatan, isi, sumber pertama) dan menampilkan catatan kurator. Kirim Revisi: status kembali "Dicek kurator". |
| KS-09 | Tolak tanpa alasan | K1 pilih Tolak dengan alasan kosong. | Ditolak validasi. Dengan alasan: W melihat "Ditolak" dan alasannya, kartu tidak bisa direvisi. |
| KS-10 | Kurator dan kirimannya sendiri | K1 menulis kisah lalu membuka antrean. | K1 tidak bisa memutuskan (403, pesan terbaca). K2 bisa. |
| KS-11 | Kandidat duplikat (butuh AI atau FTS) | W kirim kisah yang mirip kisah terbit di wilayah budaya yang sama (mis. Sangkuriang di Lembang). | Kandidat duplikat tampil di layar tinjau. Terbitkan wajib memilih "Berbeda" atau "Tautkan"; "Duplikat, tolak" membuat status ditolak. |
| KS-12 | Batas 5 kiriman per hari **[Temuan T5]** | W kirim kisah ke-6 dalam 24 jam. | Yang diharapkan: "Batas 5 kiriman per 24 jam tercapai". **Hasil saat ini: "Terjadi kesalahan (HTTP 429)"**. |
| KS-13 | Revisi saat batas harian habis **[Temuan S6]** | Lanjutan KS-12: revisi kiriman yang berstatus Perlu revisi. | Pesan error tampil, tapi kiriman sudah berubah menjadi "Draf" (PATCH berhasil, submit gagal). Kartu Draf tetap bisa dikirim ulang besok. |
| KS-14 | Kisah tanpa titik lokasi **[Temuan S2]** | Buka Detail Kisah W. Panggil `GET /api/stories/nearby?lat=..&lon=..` di sekitar kecamatannya. | Tidak ada "Lokasi kisah ini" kecuali nama tempat disebut di teks; wisata memakai cadangan "kecamatan yang sama". Kisah W **tidak** ada di hasil `nearby` (endpoint untuk layanan mitra). |
| KS-15 | Sumber dan lisensi **[Temuan S3]** | Kirim kisah dengan sumber "Buku Babad Sunda, 1990". Terbitkan, buka Detail Kisah. | Sumber tersimpan sebagai jenis `lainnya`, bukan `buku`, tanpa lisensi. Tidak ada cara memasukkan lebih dari 1 sumber. |
| KS-16 | Turunkan kisah | K1 buka kisah W > Turunkan kisah + alasan. | Kisah hilang dari Beranda, Jelajah, dan Tersimpan. W melihat "Ditolak" dengan alasan "Diturunkan kurator setelah terbit: ...". |

## 5. Tambah acara (Kalender +, Profil > Acara Saya, Antrean Acara)

Layar: `FormAcaraScreen.js`, `AcaraSayaScreen.js`, `AntreanAcaraScreen.js`, `DetailAcaraScreen.js`. API: `POST /api/events/submit` (kontributor), `POST /api/events` (kurator), `PATCH /api/events/{id}`, `POST /api/event-queue/{id}/decision`.

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| AC-01 | Ajukan acara | P: Kalender > + (atau Acara Saya > Ajukan Acara Baru). Isi nama, deskripsi, kecamatan, tanggal mulai `2026-12-20`, selesai kosong, nama tempat, koordinat `-6.9211, 107.6094`, Outdoor, pengunjung 2000, Sekali, link foto https. Ajukan. | Pratinjau foto tampil sebelum kirim. Dialog "Acara diajukan". Acara Saya: status menunggu. **Tidak** tampil di Kalender. `end_date` = `start_date`. |
| AC-02 | Validasi form | Nama `ab`; kecamatan tidak dipilih; tanggal `20-12-2026` dan `2026-02-30`; selesai sebelum mulai; koordinat `abc` dan `100, 200`; pengunjung `2 ribu`; link sumber `www.x.com`; link foto `http://...`. | Pesan per kolom sesuai. Tidak ada request. |
| AC-03 | Aturan yang hanya dicek server **[Temuan R2]** | Tanggal mulai `2026-01-01`, selesai `2026-04-05` (95 hari). Lalu tahun `1999`. | Pesan dari server tampil di atas tombol: "Durasi acara maksimal 90 hari" / "Tahun acara harus di antara 2000 dan 2100". Form tidak memberi tahu batas ini sebelumnya. |
| AC-04 | Batas 5 ajuan menunggu | P punya 5 acara menunggu, ajukan yang ke-6. | "Maksimal 5 acara menunggu tinjauan". |
| AC-05 | Kurator menyetujui | K1: Antrean Acara > setujui, koreksi pengunjung jadi 2500. | Acara tampil di Kalender pada tanggalnya. Detail Acara: cuaca (outdoor), tempat menarik di sekitar, faskes terdekat. Pengunjung 2500. |
| AC-06 | Kurator menolak | K1 tolak tanpa alasan, lalu dengan alasan. | Tanpa alasan ditolak validasi. Dengan alasan: P melihat status ditolak dan "Catatan kurator: ...". |
| AC-07 | Penyelenggara mengubah acara terbit | P: Detail Acara > Ubah. | Dialog "Acara akan disembunyikan dari Kalender sampai kurator menyetujui perubahannya". Setelah kirim: status menunggu, hilang dari Kalender, kembali setelah disetujui. |
| AC-08 | Acara orang lain yang belum terbit | W membuka Detail Acara milik P yang masih menunggu (lewat id). | 404 "Acara tidak ditemukan". |
| AC-09 | Kurator menambah acara langsung | K1: Kalender > Tambah Acara. | Langsung terbit dan tampil di Kalender, tanpa antrean. |
| AC-10 | Acara tahunan | Ajukan dengan "Setiap tahun", setujui. Buka Kalender di tahun berikutnya. | Acara muncul di tanggal yang sama dengan penanda tanggal perkiraan. |
| AC-11 | Foto rusak | Link foto https yang bukan gambar atau 404. | Pratinjau dan kartu kembali ke placeholder, tata letak tidak rusak. |
| AC-12 | Hapus acara tahunan **[Temuan S7]** | K1: Detail Acara > Hapus. Lalu panggil `GET /api/feed`. | Peringatan "hilang dari semua tahun". Acara hilang dari Kalender. **Hasil saat ini: tidak ada event `EventUnpublished` di feed** untuk acara yang dihapus. |
| AC-13 | Cara mengisi foto, tanggal, lokasi **[Temuan R1]** | Coba isi foto dari galeri, tanggal lewat kalender, lokasi lewat peta. | Tidak tersedia: foto harus link https, tanggal diketik `TTTT-BB-HH`, koordinat disalin dari Google Maps. |

## 6. Sorotan (Acara Saya > Pasang Sorotan, Profil > Verifikasi Sorotan)

Layar: `PesanSorotanScreen.js`, `AntreanSorotanScreen.js`, `DetailAcaraScreen.js`. API: `/api/sorotan/info`, `/api/events/{id}/sorotan`, `POST /api/events/{id}/sorotan-orders`, `/paid`, `/cancel`, `/api/sorotan-queue/{id}/decision`.

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| SR-01 | Alur lengkap | P: Acara Saya > Pasang Sorotan pada acara terbit. Pilih 2 minggu (total Rp198.000). Buat Pesanan. Salin nominal dan rekening. Isi nama pengirim, Saya Sudah Transfer. K1: Verifikasi Sorotan > Setujui. | Langkah 2: nominal = 198.000 + kode unik 3 digit, batas transfer 24 jam. Langkah 3: menunggu verifikasi. Setelah disetujui: "Sorotan aktif sampai" hari ini + 13 hari. Acara tampil di bagian Sorotan Acara Beranda dengan label berbayar, dan paling atas di harinya di Kalender. |
| SR-02 | Perpanjang | Saat Sorotan aktif, pesan 1 minggu lagi, kurator setujui. | Tombol bertuliskan "Perpanjang Sorotan". Masa aktif bertambah 7 hari dihitung dari akhir masa lama. Perpanjangan tidak terhalang slot penuh. |
| SR-03 | Batalkan | Buat pesanan, Batalkan Pesanan. Buat lagi, konfirmasi transfer, coba batalkan. | Pertama: riwayat "Dibatalkan". Kedua: tombol batal tidak ada lagi; lewat API 409. |
| SR-04 | Kedaluwarsa | Buat pesanan, ubah `expires_at` di DB ke waktu lampau (atau `SOROTAN_PAYMENT_HOURS` kecil), buka lagi. | "Pesanan terakhir kedaluwarsa karena belum dikonfirmasi transfer". Slot dilepas. |
| SR-05 | Kurator menolak | K1 tolak tanpa alasan, lalu dengan alasan "dana belum masuk". | Tanpa alasan ditolak validasi. Dengan alasan: P melihat "Pesanan terakhir ditolak kurator: dana belum masuk". |
| SR-06 | Slot wilayah penuh | 3 acara di wilayah budaya yang sama sudah Sorotan atau punya pesanan berjalan. Pesan untuk acara ke-4. | "Slot Sorotan wilayah ini penuh (maks. 3)". |
| SR-07 | Pembayaran belum dibuka | Kosongkan `SOROTAN_BANK`, restart, buka Pasang Sorotan. | Kotak "Pembayaran Sorotan belum dibuka". Tidak ada tombol pesan. |
| SR-08 | Acara belum terbit | Lihat Acara Saya untuk acara yang menunggu. | Tombol Pasang Sorotan tidak muncul. |
| SR-09 | Kurator memesan untuk acaranya | K1 membuat acara, memesan Sorotan, konfirmasi transfer, lalu membuka Verifikasi Sorotan. | K1 tidak bisa memverifikasi pesanannya sendiri (403). K2 bisa. |
| SR-10 | Batas 3 pesanan berjalan per pengguna | P buat pesanan untuk 4 acara berbeda tanpa membayar. | Pesanan ke-4: "Maksimal 3 pesanan Sorotan berjalan sekaligus". |
| SR-11 | Nama pengirim kosong | Tekan Saya Sudah Transfer dengan nama kosong atau 1 huruf. | "Isi nama pemilik rekening pengirim". Tidak ada request. |
| SR-12 | Ubah acara saat Sorotan aktif **[Temuan T2]** | Setelah SR-01, P mengubah deskripsi acara. Tunggu 3 hari, lalu kurator menyetujui perubahannya. | Dialog peringatan tidak menyebut Sorotan. Acara hilang dari Sorotan Beranda dan Kalender selama ditinjau, **tapi masa Sorotan tetap berjalan**. Hari yang hilang tidak diganti. |
| SR-13 | Sorotan lebih panjang dari acaranya **[Temuan T4]** | Acara yang selesai 2 hari lagi: pesan 4 minggu, transfer, setujui. Majukan tanggal perangkat/server 3 hari. | Server menerima pesanan tanpa peringatan. Setelah acara selesai, kartu hilang dari Sorotan Beranda padahal masa Sorotan masih sekitar 3,5 minggu. |
| SR-14 | Acara dengan Sorotan dihapus **[Temuan T3]** | Setelah SR-01, K1 menghapus acara. Cek `GET /api/me/sorotan-orders` akun P. | **Pesanan dan bukti pembayarannya ikut terhapus** dari database. |
| SR-15 | Sorotan tanpa pesanan **[Temuan S1]** | K1: Detail Acara (acara apa pun) > Jadikan Sorotan, tekan dua kali. | Sorotan aktif 2 minggu tanpa pesanan dan tanpa catatan pembayaran. Riwayat Sorotan penyelenggara kosong. |
| SR-16 | Pesanan menunggu verifikasi lalu acara diubah | P konfirmasi transfer, lalu mengubah acara. K1 mencoba menyetujui pesanan. | 409 "Hanya acara yang sudah terbit yang bisa dijadikan Sorotan". Kurator harus menyetujui perubahan acara dulu, baru pesanan. |

## 7. Satu putaran alur lengkap (urutan demo)

1. W daftar akun (tanpa kecamatan asal, layar Daftar tidak memintanya), lalu Edit Profil: isi kecamatan asal Coblong (PR-05).
2. W ganti kata sandi, keluar, masuk lagi dengan sandi baru (PW-01, PW-02).
3. W tulis kisah di Coblong (KS-01). K1 minta revisi (KS-08). W revisi. K1 terbitkan (KS-06). Kisah berlabel warga lokal.
4. P ajukan acara (AC-01). K1 setujui (AC-05).
5. P pasang Sorotan 2 minggu, transfer, K1 verifikasi (SR-01).
6. W buka Beranda: Sorotan Acara menampilkan acara P; kisah W ada di Rekomendasi (bukan di Populer, lihat Temuan T1).

## 8. Temuan ketidakkonsistenan

Tingkat: **Tinggi** = data atau uang pengguna hilang, atau aturan inti dilanggar. **Sedang** = fitur tidak berlaku sama untuk semua pengguna atau pengguna bingung. **Rendah** = kenyamanan.

### Tinggi

**T1. Kisah warga tidak pernah punya foto, sehingga tidak bisa masuk "Populer Minggu Ini".**
- Form Tulis Kisah tidak punya kolom foto. Backend juga tidak menerimanya: `SubmissionIn` (`app/schemas.py`) tidak punya `image_url`, dan saat terbit (`decide()` di `app/routers/curation.py`) kolom foto tidak diisi. Foto hanya ada di kisah seed (Wikimedia Commons).
- `src/screens/BerandaScreen.js:87` mengambil carousel Populer hanya dari kisah yang punya `image_url`.
- Akibat: kisah warga, yang merupakan core layanan, tidak pernah tampil di Populer walaupun skornya paling tinggi. Ini bertentangan dengan aturan "urutan populer ditentukan skor populer" di README.
- Pilihan perbaikan: (a) kartu Populer punya tampilan tanpa foto (misalnya warna jenis kisah dan ikon), dan filter `image_url` dihapus; atau (b) tambah foto ke kiriman (unggah atau link + kredit + lisensi) di backend dan form. Opsi (a) lebih ringan untuk STB.

**T2. Mengubah acara saat Sorotan aktif menghanguskan hari Sorotan yang sudah dibayar.**
- `update_event()` (`app/routers/calendar.py`) mengembalikan acara ke `in_review`, sehingga acara hilang dari Beranda dan Kalender. `featured_until` tidak dihentikan atau digeser.
- Dialog di `DetailAcaraScreen.js:108` hanya menyebut "disembunyikan dari Kalender", tidak menyebut Sorotan.
- Pilihan perbaikan: peringatan khusus kalau acara sedang Sorotan; atau perubahan kecil (deskripsi, foto) tidak perlu ditinjau ulang; atau geser `featured_until` sebanyak hari tertahan saat disetujui lagi.

**T3. Menghapus acara ikut menghapus pesanan Sorotan dan bukti pembayarannya.**
- Tabel `sorotan_orders` memakai `ON DELETE CASCADE` ke `cultural_events`, dan `PRAGMA foreign_keys=ON` aktif (`app/db.py`). `DELETE /api/events/{id}` menghapus semua pesanan acara itu, termasuk yang sudah dibayar dan disetujui.
- Dialog hapus di `DetailAcaraScreen.js` tidak menyebut Sorotan.
- Pilihan perbaikan: tolak hapus acara yang punya pesanan `approved`/`awaiting_verification`, atau pakai hapus lunak (status `deleted`) supaya catatan keuangan tetap ada.

**T4. Sorotan bisa dibeli melebihi tanggal acara.**
- `create_order()` (`app/routers/sorotan.py`) tidak memeriksa `end_date`. `featured_events()` menyembunyikan acara yang sudah lewat. Jadi pesanan 4 minggu untuk acara yang selesai 2 hari lagi tetap diterima, tapi hanya tampil 2 hari.
- `PesanSorotanScreen.js` tidak membatasi pilihan minggu dan tidak memberi peringatan.
- Pilihan perbaikan: batasi jumlah minggu sampai tanggal selesai acara (atau kemunculan berikutnya untuk acara tahunan) di server dan di layar.

**T5. Pesan batas kiriman harian tidak terbaca.**
- Backend mengirim `429 {"detail": {"code": "daily_limit", "message": "..."}}` (`app/domain.py:46`). `bacaPesanError()` di `src/services/ApiService.js:47` tidak membaca `detail.message`, sehingga pengguna melihat "Terjadi kesalahan (HTTP 429)". Hal yang sama terjadi pada `duplicate_unresolved` (`app/domain.py:89`).
- Perbaikan: tambahkan satu baris di `bacaPesanError()`: kalau `d.message` berupa string, pakai itu. Tambahkan tes di `__tests__/ApiService.test.js`.

### Sedang

**S1. Ada dua jalur Sorotan, dan satu tanpa catatan pembayaran.** Tombol "Jadikan Sorotan" kurator di `DetailAcaraScreen.js:134` (`POST /api/events/{id}/feature`) mengaktifkan Sorotan tanpa pesanan, tiap tekan +1 minggu. Jalur pesanan sudah ada, jadi jalur ini membuat pendapatan tidak bisa diaudit. Usul: hapus tombol ini atau batasi untuk acara kurator sendiri, dengan alasan wajib.

**S2. Kisah tidak punya lokasi, padahal acara wajib punya.** Backend menerima `lat`/`lon` di kiriman, tapi form Tulis Kisah tidak memintanya. Form acara justru mewajibkan koordinat. Akibat: kisah warga tidak muncul di `GET /api/stories/nearby` (dipakai layanan mitra), dan "Wisata di sekitar" hanya memakai cadangan kecamatan. README sudah menyebut celah ini ("kisah kiriman warga belum punya titik lokasi").

**S3. Sumber kisah lebih sempit dari model backend.** Backend menerima sampai 10 sumber dengan jenis `wikipedia`, `buku`, `wawancara_warga`, `artikel`, `lainnya` dan lisensi. Form hanya punya 1 kolom teks; jenisnya ditebak `wikipedia` kalau link-nya Wikipedia, selain itu `lainnya`. Jenis `buku`, `wawancara_warga`, dan `artikel` tidak pernah terisi dari aplikasi, dan lisensi tidak pernah terisi untuk kisah warga.

**S4. Ganti kata sandi tidak mengeluarkan sesi lain.** Docstring `change_password()` (`app/routers/account.py`) menyatakan token lama tetap berlaku. Kalau orang ganti sandi karena akunnya dipakai orang lain, orang itu tetap bisa masuk sampai token kedaluwarsa. Usul: simpan `password_changed_at` dan tolak token yang dibuat sebelum waktu itu.

**S5. Label warga lokal dan kecamatan asal.**
- Layar Daftar Akun tidak meminta kecamatan asal, padahal API register menerimanya dan `docs/E2E-TEST-PLAN.md` (A1) menyebut "wilayah asal opsional" saat daftar.
- Label warga lokal dihitung sekali saat terbit. Mengubah kecamatan asal tidak mengubah label kisah lama. Pesan di Edit Profil hanya menyebut nama.
- Akibat: penulis baru yang belum mengisi profil tidak mendapat label lokal tanpa tahu sebabnya. Usul: tambah kolom kecamatan asal (opsional) di Daftar Akun, atau ingatkan di form Tulis Kisah kalau profil belum punya kecamatan asal.

**S6. Revisi yang gagal mengubah status diam-diam.** `resubmitStory()` memanggil `PATCH` lalu `/submit`. Kalau `/submit` gagal (batas harian, jaringan), isi revisi sudah tersimpan dan status sudah berubah dari "Perlu revisi" menjadi "Draf", tapi layar hanya menampilkan pesan gagal. Usul: setelah gagal, beri tahu bahwa perubahan tersimpan sebagai draf dan bisa dikirim ulang dari Kiriman Saya.

**S7. Menghapus acara tidak dikabarkan ke layanan mitra.** `delete_event()` (`app/routers/calendar.py`) tidak mencatat domain event, padahal mengubah acara terbit mencatat `EventUnpublished`. Layanan yang membaca `GET /api/feed` (misalnya Jelajah Rute) tidak tahu acaranya sudah dihapus. Usul: catat `EventUnpublished` dengan `reason: "deleted"` sebelum menghapus.

### Rendah

**R1. Cara isi form acara.** Foto hanya lewat link https (tidak bisa unggah dari galeri), tanggal diketik `TTTT-BB-HH` tanpa pemilih tanggal, lokasi lewat salin koordinat dari Google Maps. Masih bisa dipakai, tapi menyulitkan penyelenggara di HP.

**R2. Batas yang hanya dicek server.** Durasi maksimal 90 hari dan tahun 2000–2100 hanya diperiksa backend. Pesannya baru muncul setelah tombol ditekan. Bisa ditambahkan ke `validasi()` di `FormAcaraScreen.js`.

**R3. Batas panjang kata sandi.** Backend membatasi 128 karakter, form tidak. Kasus langka; pesan dari server tetap tampil.

**R4. Daftar Akun dan dokumen tes.** `docs/E2E-TEST-PLAN.md` A1 menyebut wilayah asal saat daftar, tapi layar tidak punya kolom itu (lihat S5). Samakan dokumen atau layarnya.

**R5. Kecamatan tersimpan tampil tanpa kabupaten/kota.** Di Edit Profil dan Revisi Kisah, kecamatan yang sudah tersimpan dibentuk dengan `kabkota: ''`, jadi hanya nama kecamatan yang tampil. Nama kecamatan yang sama di dua kabupaten tidak bisa dibedakan.

## 9. Ringkasan prioritas

| Prioritas | Temuan | Perkiraan usaha |
|---|---|---|
| 1 | T5 pesan 429 | Sangat kecil (1 baris + tes) |
| 2 | T1 Populer tanpa kisah warga | Kecil kalau memakai kartu tanpa foto |
| 3 | T3 hapus acara menghapus pesanan | Kecil (tolak hapus atau hapus lunak) |
| 4 | T4 Sorotan melebihi tanggal acara | Kecil (batasi minggu di server dan layar) |
| 5 | T2 ubah acara saat Sorotan aktif | Sedang (perlu keputusan aturan bisnis) |
| 6 | S1–S7 | Bervariasi; S5, S6, dan S7 kecil |
