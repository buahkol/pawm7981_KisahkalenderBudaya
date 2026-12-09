# Skenario Uji Lengkap dan Temuan Ketidakkonsistenan

Dokumen ini melengkapi `docs/E2E-TEST-PLAN.md`. Isinya test case per alur pengguna (ganti kata sandi, edit profil, tulis kisah, tambah acara, Sorotan), lalu daftar ketidakkonsistenan antara layar, aturan backend, dan dokumentasi.

Dasar penyusunan: kode aplikasi di repo ini dan backend `tst7981_KisahKalenderBudaya` (commit `93fe0ca`, 9 Des 2026). Test case yang membuktikan sebuah temuan diberi tanda **[Temuan X]**.

**Pembaruan 9 Des 2026:** semua temuan di bagian 8 sudah diperbaiki di aplikasi dan backend. Keputusan yang diambil (pertanyaan, pilihan, dan jawaban) dicatat di bagian 9. Hasil yang diharapkan di test case bertanda temuan sudah ditulis ulang menurut perilaku setelah perbaikan. Perilaku lama disebut singkat sebagai "Sebelum perbaikan".

**Putaran kedua, 9 Des 2026:** uji ulang end-to-end semua alur pengguna dan kurator setelah perbaikan di atas menemukan 11 masalah baru, ditambah 2 saat pengecekan ulang (S13, R9). Temuan, cara mengujinya, keputusan, dan status perbaikannya ada di bagian 11. Semuanya sudah diperbaiki.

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

Layar: `src/screens/EditProfilScreen.js`. API: `POST /api/me/password` (200 dengan `access_token` baru, 403 sandi lama salah, 422 sandi baru sama).

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| PW-01 | Berhasil | Login W. Isi sandi sekarang (benar), sandi baru `sandiBaru123`, ulangi sama. Tekan Ganti Kata Sandi. | Dialog "Kata sandi diganti" yang menyebut perangkat lain sudah dikeluarkan. Ketiga kolom kosong lagi. Tetap di layar Edit Profil dan tetap masuk (token baru disimpan). |
| PW-02 | Sandi baru benar-benar berlaku | Lanjutan PW-01: Keluar, login dengan sandi lama, lalu dengan sandi baru. | Sandi lama: "Email atau kata sandi salah". Sandi baru: masuk ke Beranda. |
| PW-03 | Sandi lama salah | Isi sandi sekarang salah, sandi baru valid. | Pesan merah di kolom sandi sekarang: "Kata sandi lama salah" (dari 403). Sandi tidak berubah. |
| PW-04 | Sandi baru < 8 | Sandi baru `abc123`. | "Kata sandi baru minimal 8 karakter". Tidak ada request ke server. |
| PW-05 | Sandi baru sama dengan lama | Sandi baru = sandi sekarang. | "Kata sandi baru harus berbeda". Tidak ada request. |
| PW-06 | Ulangi tidak cocok | Kolom ulangi berbeda satu huruf. | "Kata sandi tidak sama". Tidak ada request. |
| PW-07 | Semua kolom kosong | Tekan Ganti Kata Sandi. | Pesan di kolom sandi sekarang dan sandi baru. |
| PW-08 | Alur keyboard | Isi kolom pertama, tekan Next, Next, lalu Go. | Fokus pindah ke kolom berikutnya; Go di kolom terakhir menjalankan simpan. |
| PW-09 | Jaringan putus | Matikan internet, tekan Ganti Kata Sandi. | Pesan "Tidak bisa terhubung ke server...". Isi kolom tidak hilang. POST tidak diulang otomatis. |
| PW-10 | Sesi lain setelah ganti sandi **[Temuan S4]** | Login W di sesi A dan sesi B. Ganti sandi di A. Di B, buka Profil dan tarik-segarkan Beranda. Lalu tutup dan buka lagi app di A. | Sesi B keluar ke layar Masuk (401 "Sesi berakhir karena kata sandi diganti"). Sesi A tetap masuk, juga setelah app dibuka lagi. Sebelum perbaikan: sesi B tetap masuk sampai token kedaluwarsa. |
| PW-11 | Batas panjang **[Temuan R3]** | Tempel teks 200 karakter di kolom sandi (Masuk, Daftar, Edit Profil). | Kolom berhenti di 128 karakter, sama dengan batas backend. |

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
| PR-08 | Tampilan kecamatan tersimpan **[Temuan R5]** | Buka lagi Edit Profil setelah PR-05. Cek juga Revisi Kisah, Ubah Acara, dan Tinjau Kiriman. | Kecamatan tampil dengan kabupaten/kotanya, mis. "Coblong, Kota Bandung". |
| PR-09 | Nama di kisah lama | W punya kisah terbit (lihat KS-06), lalu ganti nama. Buka Detail Kisah itu. | Nama penulis di kisah lama tetap nama lama, sesuai pesan "Kisah yang sudah terbit tetap memakai nama dan label penulis setempat yang lama". |
| PR-10 | Label penulis setempat **[Temuan S5]** | W (kecamatan asal kosong) buka Tulis Kisah. Kirim kisah di Coblong, kurator terbitkan. Lalu W set kecamatan asal Coblong. Kirim dan terbitkan kisah kedua di Coblong. | Tulis Kisah menampilkan pengingat "Kecamatan asalmu belum diisi..." yang membuka Edit Profil. Kisah pertama tanpa label dan tetap tanpa label setelah profil diubah (pesan Edit Profil menyebutnya). Kisah kedua berlabel "Penulis setempat" di Detail Kisah (dengan keterangan bahwa ini menurut profil penulis) dan di baris kisah Beranda dan Jelajah. |
| PR-11 | Kecamatan asal saat daftar **[Temuan S5, R4]** | Daftar akun baru, pilih kecamatan asal Coblong dari saran. Lalu daftar akun lain tanpa memilih kecamatan. | Akun pertama: `GET /api/me` berisi kode Coblong. Akun kedua: `home_region_code` null, daftar tetap berhasil. |

## 4. Tulis kisah sampai terbit (tab Tulis, Kiriman Saya, Antrean Kurasi)

Layar: `KirimKisahScreen.js`, `KirimanSayaScreen.js`, `TinjauKirimanScreen.js`. API: `POST /api/submissions?submit=true`, `PATCH` + `POST /submit` untuk revisi, `POST /api/review-queue/{id}/decision`.

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| KS-01 | Kirim dengan sumber link | W: judul, jenis Legenda, kecamatan (pilih dari saran), isi 200 karakter, sumber `https://id.wikipedia.org/wiki/Sangkuriang`. Kirim ke Kurator. | Dialog "Terkirim" dengan tombol "Lihat kiriman". Form kosong lagi. Di Kiriman Saya: status "Dicek kurator". Body request: `sources: [{kind: "wikipedia", ...}]`. |
| KS-02 | Kirim sebagai pengetahuan lisan | Sumber kosong, saklar "pengetahuan lisan warga" aktif. | Terkirim. `oral_knowledge: true`, `sources: []`. |
| KS-03 | Saran AI tampil | Tunggu AI selesai (atau `ai-retry` oleh kurator), buka Kiriman Saya. | Ringkasan dan "Perlu dicek: ..." tampil kalau ada. Tanpa AI: status menunggu AI, kiriman tetap masuk antrean. |
| KS-04 | Validasi form | Kirim form kosong. Lalu: kecamatan diketik tanpa dipilih; isi 149 karakter; sumber kosong dan saklar mati. | Pesan per kolom: judul wajib, pilih jenis, kecamatan wajib dipilih dari daftar, "Isi kisah 150 sampai 3000 karakter (sekarang N)", sumber atau pengetahuan lisan. Tidak ada request. |
| KS-05 | Spasi di ujung isi | Isi 148 huruf + 5 spasi di akhir. | Dihitung 148 (di-trim), ditolak lokal. Sama dengan backend. |
| KS-06 | Kurator menerbitkan | K1: Profil > Antrean Kurasi > buka kiriman KS-01 > Terbitkan (coba juga "pakai versi rapi AI"). | W: status "Terbit". Kisah muncul di Jelajah dan paling atas di Kisah Terbaru Beranda. `published_count` W naik 1. Detail Kisah menampilkan nama W dan sumbernya. |
| KS-07 | Foto kisah warga **[Temuan T1]** | W tulis kisah dengan link foto https. Coba kirim tanpa pemilik foto, lalu isi pemilik "Dede Suhendar" dan lisensi "Foto sendiri". K1 buka Tinjau Kiriman lalu terbitkan. Buka Detail Kisah. | Tanpa pemilik foto: "Tulis siapa yang memotret atau pemilik foto", tidak ada request. Pratinjau foto tampil di form dan di Tinjau Kiriman (dengan pemilik dan lisensinya). Detail Kisah memakai foto itu sebagai sampul dengan kredit "Foto sampul: Dede Suhendar · Foto sendiri" (tanpa "Wikimedia Commons"). |
| KS-07b | Populer murni skor **[Temuan T1]** | Kisah tanpa foto (kisah W dari KS-01) dibaca dan disimpan dari beberapa akun sampai skornya masuk 5 teratas. Buka Beranda. | Kisah W masuk carousel "Populer Minggu Ini" sesuai skornya. Kartunya berlatar navy dengan ikon jenis kisah besar. Baris kisah tanpa foto di Kisah Terbaru dan Jelajah memakai kotak berikon jenis. Sebelum perbaikan: hanya kisah berfoto yang masuk Populer. |
| KS-08 | Minta revisi | K1 pilih Minta revisi dengan alasan. W buka Kiriman Saya > "Revisi dan kirim ulang". | Form "Revisi Kisah" terisi (judul, jenis, kecamatan dengan kabupaten/kota, isi, semua sumber dengan jenisnya, titik lokasi, foto) dan menampilkan catatan kurator. Kirim Revisi: status kembali "Dicek kurator". |
| KS-09 | Tolak tanpa alasan | K1 pilih Tolak dengan alasan kosong. | Ditolak validasi. Dengan alasan: W melihat "Ditolak" dan alasannya, kartu tidak bisa direvisi. |
| KS-10 | Kurator dan kirimannya sendiri | K1 menulis kisah lalu membuka antrean. | K1 tidak bisa memutuskan (403, pesan terbaca). K2 bisa. |
| KS-11 | Kandidat duplikat (butuh AI atau FTS) | W kirim kisah yang mirip kisah terbit di wilayah budaya yang sama (mis. Sangkuriang di Lembang). | Kandidat duplikat tampil di layar tinjau. Terbitkan wajib memilih "Berbeda" atau "Tautkan"; "Duplikat, tolak" membuat status ditolak. |
| KS-12 | Batas 5 kiriman per hari **[Temuan T5]** | W kirim kisah ke-6 dalam 24 jam. | Pesan dari server tampil apa adanya (isi `detail.message`, mis. batas 5 kiriman per 24 jam). Sebelum perbaikan: "Terjadi kesalahan (HTTP 429)". |
| KS-13 | Revisi saat batas harian habis **[Temuan S6]** | Lanjutan KS-12: revisi kiriman yang berstatus Perlu revisi. | Pesan "Perubahanmu sudah tersimpan sebagai draf, tapi belum terkirim ke kurator." diikuti alasan dari server. Di Kiriman Saya kiriman berstatus "Draf" dan bisa dikirim ulang besok. |
| KS-14 | Titik lokasi kisah **[Temuan S2]** | W tulis kisah dengan "Titik lokasi (opsional)" `-6.8143, 107.6510`, lalu satu kisah lain tanpa titik. Coba juga `abc`. Terbitkan keduanya. Panggil `GET /api/stories/nearby?lat=-6.81&lon=107.65`. | `abc` ditolak lokal dengan contoh format. Kisah bertitik: tombol peta di Detail Kisah, wisata dihitung dari titiknya, dan muncul di `nearby`. Kisah tanpa titik tetap terkirim, wisata memakai cadangan kecamatan. Kurator melihat titiknya di Tinjau Kiriman. |
| KS-15 | Banyak sumber dengan jenis **[Temuan S3]** | Sumber 1: link Wikipedia (jenis terpilih otomatis Wikipedia). Tambah sumber: "Babad Sunda, 1990", pilih Buku. Tambah sampai 10 sumber. Isi satu sumber dengan 2 huruf. | Tombol "Tambah sumber" hilang di sumber ke-10. Sumber 2 huruf ditolak: "Setiap sumber minimal 3 karakter". Setelah terbit, Detail Kisah menampilkan "Wikipedia: ..." dan "Buku: Babad Sunda, 1990". Lisensi sumber tidak diminta (keputusan S3). |
| KS-16 | Turunkan kisah | K1 buka kisah W > Turunkan kisah + alasan. | Kisah hilang dari Beranda, Jelajah, dan Tersimpan. W melihat "Ditolak" dengan alasan "Diturunkan kurator setelah terbit: ...". |

## 5. Tambah acara (Kalender +, Profil > Acara Saya, Antrean Acara)

Layar: `FormAcaraScreen.js`, `AcaraSayaScreen.js`, `AntreanAcaraScreen.js`, `DetailAcaraScreen.js`. API: `POST /api/events/submit` (kontributor), `POST /api/events` (kurator), `PATCH /api/events/{id}`, `POST /api/event-queue/{id}/decision`.

| ID | Kasus | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| AC-01 | Ajukan acara | P: Kalender > + (atau Acara Saya > Ajukan Acara Baru). Isi nama, deskripsi, kecamatan, tanggal mulai 20 Desember 2026 lewat kalender, selesai kosong, nama tempat, koordinat `-6.9211, 107.6094`, Outdoor, pengunjung 2000, Sekali, link foto https. Ajukan. | Pratinjau foto tampil sebelum kirim. Dialog "Acara diajukan". Acara Saya: status menunggu. **Tidak** tampil di Kalender. `end_date` = `start_date`. |
| AC-02 | Validasi form | Nama `ab`; kecamatan tidak dipilih; tanggal mulai kosong; selesai sebelum mulai (di web: tanggal `20-12-2026` dan `2026-02-30`); koordinat `abc` dan `100, 200`; pengunjung `2 ribu`; link sumber `www.x.com`; link foto `http://...`. | Pesan per kolom sesuai. Tidak ada request. |
| AC-03 | Batas durasi dan tahun **[Temuan R2]** | Tanggal mulai `2026-01-01`, selesai `2026-04-05` (95 hari). Lalu di web, tahun `1999`. | Ditolak lokal di kolom tanggal selesai: "Acara paling lama 90 hari"; tahun: "Tahun acara harus di antara 2000 dan 2100". Tidak ada request. Di HP, kalender tidak bisa memilih tanggal di luar 2000–2100. Batas 90 hari tertulis di bawah kolom tanggal. |
| AC-04 | Batas 5 ajuan menunggu | P punya 5 acara menunggu, ajukan yang ke-6. | "Maksimal 5 acara menunggu tinjauan". |
| AC-05 | Kurator menyetujui | K1: Antrean Acara > setujui, koreksi pengunjung jadi 2500. | Acara tampil di Kalender pada tanggalnya. Detail Acara: cuaca (outdoor), tempat menarik di sekitar, faskes terdekat. Pengunjung 2500. |
| AC-06 | Kurator menolak | K1 tolak tanpa alasan, lalu dengan alasan. | Tanpa alasan ditolak validasi. Dengan alasan: P melihat status ditolak dan "Catatan kurator: ...". |
| AC-07 | Penyelenggara mengubah acara terbit | P: Detail Acara > Ubah (acara tanpa Sorotan). | Dialog "Acara akan disembunyikan dari Kalender sampai kurator menyetujui perubahannya". Setelah kirim: status menunggu, hilang dari Kalender, kembali setelah disetujui. Untuk acara bersorotan lihat SR-12. |
| AC-08 | Acara orang lain yang belum terbit | W membuka Detail Acara milik P yang masih menunggu (lewat id). | 404 "Acara tidak ditemukan". |
| AC-09 | Kurator menambah acara langsung | K1: Kalender > Tambah Acara. | Langsung terbit dan tampil di Kalender, tanpa antrean. |
| AC-10 | Acara tahunan | Ajukan dengan "Setiap tahun", setujui. Buka Kalender di tahun berikutnya. | Acara muncul di tanggal yang sama dengan penanda tanggal perkiraan. |
| AC-11 | Foto rusak | Link foto https yang bukan gambar atau 404. | Pratinjau dan kartu kembali ke placeholder, tata letak tidak rusak. |
| AC-12 | Hapus acara tahunan **[Temuan S7, T3]** | K1: Detail Acara > Hapus. Lalu panggil `GET /api/feed` dan `GET /api/events/{id}`. | Peringatan "hilang dari semua tahun" dan penjelasan pesanan Sorotan. Acara hilang dari Kalender, Acara Saya P, dan `GET /api/events/{id}` (404). Feed berisi `EventUnpublished` dengan `reason: "deleted"`. Sebelum perbaikan: tidak ada event di feed. |
| AC-13 | Pemilih tanggal **[Temuan R1]** | Di Android: ketuk Tanggal mulai. Di iOS: ketuk kolomnya. Di web: ketik tanggal. Isi Tanggal selesai, lalu tekan x untuk mengosongkannya. | Android: dialog kalender sistem. iOS: kalender muncul di bawah kolom. Web: kolom teks `TTTT-BB-HH` (paket pemilih tanggal tidak mendukung web). Tanggal tampil sebagai "20 Desember 2026". Kalender tanggal selesai dibuka di tanggal mulai. Foto tetap lewat link https dan lokasi tetap salin koordinat (keputusan R1). |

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
| SR-09 | Kurator dan Sorotan **[Temuan R6]** | K1 membuat acara, buka Detail Acaranya, lalu pesan Sorotan lewat API. | Detail Acara tidak menampilkan tombol Pasang Sorotan untuk kurator. API: 403 "Kurator tidak bisa memesan Sorotan", karena kurator yang memverifikasi pembayaran. Sebelum perbaikan: API menerima pesanan kurator (hanya verifikasinya yang harus oleh kurator lain). |
| SR-10 | Batas 3 pesanan berjalan per pengguna | P buat pesanan untuk 4 acara berbeda tanpa membayar. | Pesanan ke-4: "Maksimal 3 pesanan Sorotan berjalan sekaligus". |
| SR-11 | Nama pengirim kosong | Tekan Saya Sudah Transfer dengan nama kosong atau 1 huruf. | "Isi nama pemilik rekening pengirim". Tidak ada request. |
| SR-12 | Ubah acara saat Sorotan aktif **[Temuan T2]** | Setelah SR-01, P mengubah deskripsi acara. Tunggu 3 hari (atau ubah `featured_paused_since` di DB), lalu kurator menyetujui perubahannya. | Dialog ubah menyebut Sorotan dijeda dan sisa harinya dilanjutkan. Selama ditinjau: acara hilang dari Sorotan Beranda dan Kalender, Acara Saya menulis "Sorotan dijeda...", slot wilayahnya tetap dipegang. Setelah disetujui: `featured_until` bergeser 3 hari, jadi tidak ada hari yang hilang. Sebelum perbaikan: masa Sorotan tetap berjalan selama ditinjau. |
| SR-13 | Sorotan lebih panjang dari acaranya **[Temuan T4]** | Acara yang selesai 2 hari lagi: buka Pasang Sorotan. Lewat API, pesan 4 minggu. Lalu acara yang sudah lewat. | Layar hanya menawarkan "1 minggu" dan menulis "Acara selesai ..., jadi Sorotan paling lama 1 minggu". API: 422 "...paling lama 1 minggu". Acara yang sudah lewat: "Acara ini sudah selesai" tanpa tombol pesan; API 409. Acara tahunan dihitung dari kemunculan berikutnya. |
| SR-14 | Acara dengan Sorotan dihapus **[Temuan T3]** | Setelah SR-01, P membuat satu pesanan lagi tanpa membayar. K1 menghapus acara. Cek `GET /api/me/sorotan-orders` akun P. | Pesanan yang sudah disetujui tetap ada beserta nominal dan nama pengirimnya. Pesanan yang belum dibayar berstatus `cancelled`. Pesanan yang menunggu verifikasi tetap di antrean dan hanya bisa ditolak. Sebelum perbaikan: semua pesanan ikut terhapus. |
| SR-15 | Sorotan tanpa pesanan **[Temuan S1]** | K1 buka Detail Acara mana pun. | Menu kurator hanya berisi Ubah dan Hapus. Tidak ada tombol "Jadikan Sorotan"; Sorotan hanya lewat pesanan. `POST /api/events/{id}/feature` tetap ada untuk keadaan darurat lewat API. |
| SR-16 | Pesanan menunggu verifikasi lalu acara diubah | P konfirmasi transfer, lalu mengubah acara. K1 mencoba menyetujui pesanan. | 409 "Hanya acara yang sudah terbit yang bisa dijadikan Sorotan". Kurator harus menyetujui perubahan acara dulu, baru pesanan. |

## 7. Satu putaran alur lengkap (urutan demo)

1. W daftar akun dengan kecamatan asal Coblong (PR-11). Kecamatan bisa juga diisi nanti di Edit Profil (PR-05).
2. W ganti kata sandi, keluar, masuk lagi dengan sandi baru (PW-01, PW-02). Sesi W di perangkat lain keluar (PW-10).
3. W tulis kisah di Coblong dengan foto, titik lokasi, dan dua sumber (KS-01, KS-07, KS-14, KS-15). K1 minta revisi (KS-08). W revisi. K1 terbitkan (KS-06). Kisah berlabel "Penulis setempat".
4. P ajukan acara dengan pemilih tanggal (AC-01, AC-13). K1 setujui (AC-05).
5. P pasang Sorotan 2 minggu, transfer, K1 verifikasi (SR-01).
6. W buka Beranda: Sorotan Acara menampilkan acara P; kisah W ada di Kisah Terbaru, dan di Populer kalau skornya masuk 5 teratas (KS-07b).

## 8. Temuan ketidakkonsistenan

Tingkat: **Tinggi** = data atau uang pengguna hilang, atau aturan inti dilanggar. **Sedang** = fitur tidak berlaku sama untuk semua pengguna atau pengguna bingung. **Rendah** = kenyamanan.

Uraian temuan di bawah menggambarkan keadaan sebelum perbaikan. Baris **Status** di tiap temuan menjelaskan apa yang sudah diubah.

### Tinggi

**T1. Kisah warga tidak pernah punya foto, sehingga tidak bisa masuk "Populer Minggu Ini".**
- Form Tulis Kisah tidak punya kolom foto. Backend juga tidak menerimanya: `SubmissionIn` (`app/schemas.py`) tidak punya `image_url`, dan saat terbit (`decide()` di `app/routers/curation.py`) kolom foto tidak diisi. Foto hanya ada di kisah seed (Wikimedia Commons).
- `src/screens/BerandaScreen.js:87` mengambil carousel Populer hanya dari kisah yang punya `image_url`.
- Akibat: kisah warga, yang merupakan core layanan, tidak pernah tampil di Populer walaupun skornya paling tinggi. Ini bertentangan dengan aturan "urutan populer ditentukan skor populer" di README.
- **Status: diperbaiki (keputusan T1).**
  - Backend: kiriman menerima `image_url` (wajib https), `image_credit`, dan `image_license`. Pemilik foto wajib diisi kalau ada foto, dan ketiganya disalin ke kisah saat terbit.
  - Form Tulis Kisah punya kolom link foto, pemilik foto, lisensi atau izin, dan pratinjau. Kurator melihat foto dan kreditnya di Tinjau Kiriman.
  - Populer diambil murni dari 5 skor teratas. Kartu Populer tanpa foto memakai latar navy dengan ikon jenis besar, dan kotak pengganti foto di baris kisah memakai ikon jenis berwarna.
  - Kredit "Wikimedia Commons" di Detail Kisah hanya tampil untuk foto yang punya halaman Commons.

**T2. Mengubah acara saat Sorotan aktif menghanguskan hari Sorotan yang sudah dibayar.**
- `update_event()` (`app/routers/calendar.py`) mengembalikan acara ke `in_review`, sehingga acara hilang dari Beranda dan Kalender. `featured_until` tidak dihentikan atau digeser.
- Dialog di `DetailAcaraScreen.js:108` hanya menyebut "disembunyikan dari Kalender", tidak menyebut Sorotan.
- **Status: diperbaiki (keputusan T2).**
  - Saat penyelenggara mengubah acara bersorotan, backend mencatat `featured_paused_since`. Selama ditinjau, acara tidak dihitung tampil, tapi tetap memegang slot wilayahnya.
  - Saat kurator menyetujui lagi, sisa hari Sorotan dihitung ulang mulai hari itu (`resume_feature()`). Masa Sorotan tidak pernah diperpendek.
  - Dialog Ubah Acara menyebut jeda ini, dan Acara Saya menampilkan "Sorotan dijeda selama ditinjau".

**T3. Menghapus acara ikut menghapus pesanan Sorotan dan bukti pembayarannya.**
- Tabel `sorotan_orders` memakai `ON DELETE CASCADE` ke `cultural_events`, dan `PRAGMA foreign_keys=ON` aktif (`app/db.py`). `DELETE /api/events/{id}` menghapus semua pesanan acara itu, termasuk yang sudah dibayar dan disetujui.
- Dialog hapus di `DetailAcaraScreen.js` tidak menyebut Sorotan.
- **Status: diperbaiki (keputusan T3).**
  - Hapus menjadi hapus lunak: status acara menjadi `deleted`, dan acara hilang dari semua endpoint, Kalender, dan Acara Saya.
  - Pesanan dan bukti pembayarannya tetap ada. Pesanan yang belum dibayar dibatalkan, dan pesanan yang menunggu verifikasi tetap bisa ditolak kurator.
  - Dialog hapus menjelaskan hal ini.

**T4. Sorotan bisa dibeli melebihi tanggal acara.**
- `create_order()` (`app/routers/sorotan.py`) tidak memeriksa `end_date`. `featured_events()` menyembunyikan acara yang sudah lewat. Jadi pesanan 4 minggu untuk acara yang selesai 2 hari lagi tetap diterima, tapi hanya tampil 2 hari.
- `PesanSorotanScreen.js` tidak membatasi pilihan minggu dan tidak memberi peringatan.
- **Status: diperbaiki.**
  - `sorotan_window()` di `app/domain.py` menghitung minggu yang masih berguna. Hitungannya dimulai hari ini, atau sehari setelah Sorotan yang berjalan berakhir, sampai akhir kemunculan acara berikutnya, dengan batas 4 minggu.
  - `GET /api/events/{id}/sorotan` mengembalikan `max_weeks` dan `event_end`.
  - Pesanan yang melebihi batas ditolak 422, dan pesanan untuk acara yang sudah selesai ditolak 409.
  - Layar Pasang Sorotan hanya menawarkan pilihan minggu yang berguna dan menyebut tanggal selesai acara.

**T5. Pesan batas kiriman harian tidak terbaca.**
- Backend mengirim `429 {"detail": {"code": "daily_limit", "message": "..."}}` (`app/domain.py:46`). `bacaPesanError()` di `src/services/ApiService.js:47` tidak membaca `detail.message`, sehingga pengguna melihat "Terjadi kesalahan (HTTP 429)". Hal yang sama terjadi pada `duplicate_unresolved` (`app/domain.py:89`).
- Perbaikan: tambahkan satu baris di `bacaPesanError()`: kalau `d.message` berupa string, pakai itu. Tambahkan tes di `__tests__/ApiService.test.js`.
- **Status: diperbaiki**, beserta tesnya.

### Sedang

**S1. Ada dua jalur Sorotan, dan satu tanpa catatan pembayaran.** Tombol "Jadikan Sorotan" kurator di `DetailAcaraScreen.js:134` (`POST /api/events/{id}/feature`) mengaktifkan Sorotan tanpa pesanan, tiap tekan +1 minggu. Jalur pesanan sudah ada, jadi jalur ini membuat pendapatan tidak bisa diaudit. Usul: hapus tombol ini atau batasi untuk acara kurator sendiri, dengan alasan wajib. **Status: diperbaiki (keputusan S1).** Tombol dihapus dari Detail Acara. Endpoint `/feature` tetap ada di backend.

**S2. Kisah tidak punya lokasi, padahal acara wajib punya.** Backend menerima `lat`/`lon` di kiriman, tapi form Tulis Kisah tidak memintanya. Form acara justru mewajibkan koordinat. Akibat: kisah warga tidak muncul di `GET /api/stories/nearby` (dipakai layanan mitra), dan "Wisata di sekitar" hanya memakai cadangan kecamatan. README sudah menyebut celah ini ("kisah kiriman warga belum punya titik lokasi"). **Status: diperbaiki (keputusan S2).** Tulis Kisah punya kolom "Titik lokasi (opsional)" dengan format yang sama dengan form acara. Kolom ini bisa dikosongkan saat revisi, dan kurator melihat titiknya di Tinjau Kiriman. Kalimat celah ini di README sudah disesuaikan.

**S3. Sumber kisah lebih sempit dari model backend.** Backend menerima sampai 10 sumber dengan jenis `wikipedia`, `buku`, `wawancara_warga`, `artikel`, `lainnya` dan lisensi. Form hanya punya 1 kolom teks; jenisnya ditebak `wikipedia` kalau link-nya Wikipedia, selain itu `lainnya`. Jenis `buku`, `wawancara_warga`, dan `artikel` tidak pernah terisi dari aplikasi, dan lisensi tidak pernah terisi untuk kisah warga. **Status: diperbaiki (keputusan S3).** Tulis Kisah menerima sampai 10 sumber. Tiap sumber punya pilihan jenis, dan link Wikipedia otomatis berjenis Wikipedia. Lisensi sumber tidak diminta. Saat revisi, sumber lama dibawa utuh. Label "Lainnya" ditambahkan di Detail Kisah.

**S4. Ganti kata sandi tidak mengeluarkan sesi lain.** Docstring `change_password()` (`app/routers/account.py`) menyatakan token lama tetap berlaku. Kalau orang ganti sandi karena akunnya dipakai orang lain, orang itu tetap bisa masuk sampai token kedaluwarsa. Usul: simpan `password_changed_at` dan tolak token yang dibuat sebelum waktu itu. **Status: diperbaiki (keputusan S4).**
- Backend menyimpan `users.password_changed_at` sebagai versi kata sandi, dan setiap token membawa klaim `pwv`. Token yang versinya tidak cocok ditolak 401 "Sesi berakhir karena kata sandi diganti".
- `POST /api/me/password` membalas 200 dengan `access_token` baru, yang disimpan aplikasi (`gantiKataSandi` di AuthContext). Perangkat yang dipakai tetap masuk.
- Token lama tanpa `pwv` tetap berlaku sampai pemiliknya pertama kali mengganti sandi.

**S5. Label warga lokal dan kecamatan asal.**
- Layar Daftar Akun tidak meminta kecamatan asal, padahal API register menerimanya dan `docs/E2E-TEST-PLAN.md` (A1) menyebut "wilayah asal opsional" saat daftar.
- Label warga lokal dihitung sekali saat terbit. Mengubah kecamatan asal tidak mengubah label kisah lama. Pesan di Edit Profil hanya menyebut nama.
- Akibat: penulis baru yang belum mengisi profil tidak mendapat label lokal tanpa tahu sebabnya. Usul: tambah kolom kecamatan asal (opsional) di Daftar Akun, atau ingatkan di form Tulis Kisah kalau profil belum punya kecamatan asal.
- **Status: diperbaiki (keputusan S5, pilihan 1).**
  - Daftar Akun punya kolom kecamatan asal opsional.
  - Tulis Kisah menampilkan pengingat dengan tautan ke Edit Profil kalau kecamatan asal kosong.
  - Labelnya kini bertuliskan "Penulis setempat", karena ini pengakuan penulis yang tidak diverifikasi. Detail Kisah memberi keterangan "Menurut profilnya, penulis tinggal di wilayah budaya tempat kisah ini berasal", dan label juga tampil di baris kisah Beranda dan Jelajah.
  - Pesan Edit Profil menyebut bahwa label kisah lama tidak berubah.

**S6. Revisi yang gagal mengubah status diam-diam.** `resubmitStory()` memanggil `PATCH` lalu `/submit`. Kalau `/submit` gagal (batas harian, jaringan), isi revisi sudah tersimpan dan status sudah berubah dari "Perlu revisi" menjadi "Draf", tapi layar hanya menampilkan pesan gagal. Usul: setelah gagal, beri tahu bahwa perubahan tersimpan sebagai draf dan bisa dikirim ulang dari Kiriman Saya. **Status: diperbaiki.** `resubmitStory()` menandai error dengan `tersimpanSebagaiDraf` kalau PATCH berhasil tapi `/submit` gagal. Form Revisi lalu menampilkan "Perubahanmu sudah tersimpan sebagai draf, tapi belum terkirim ke kurator" beserta alasannya.

**S7. Menghapus acara tidak dikabarkan ke layanan mitra.** `delete_event()` (`app/routers/calendar.py`) tidak mencatat domain event, padahal mengubah acara terbit mencatat `EventUnpublished`. Layanan yang membaca `GET /api/feed` (misalnya Jelajah Rute) tidak tahu acaranya sudah dihapus. Usul: catat `EventUnpublished` dengan `reason: "deleted"` sebelum menghapus. **Status: diperbaiki.** Hapus acara yang sudah terbit mencatat `EventUnpublished` dengan `reason: "deleted"`.

### Rendah

**R1. Cara isi form acara.** Foto hanya lewat link https (tidak bisa unggah dari galeri), tanggal diketik `TTTT-BB-HH` tanpa pemilih tanggal, lokasi lewat salin koordinat dari Google Maps. Masih bisa dipakai, tapi menyulitkan penyelenggara di HP. **Status: diperbaiki sebagian (keputusan R1, pilihan a).**
- Tanggal dipilih lewat kalender bawaan HP memakai `@react-native-community/datetimepicker`. Paket ini termasuk di Expo Go SDK 58. Untuk web tetap kolom teks.
- Komponennya `src/components/PilihTanggal.js`.
- Foto tetap lewat link, dan lokasi tetap salin koordinat.

**R2. Batas yang hanya dicek server.** Durasi maksimal 90 hari dan tahun 2000–2100 hanya diperiksa backend. Pesannya baru muncul setelah tombol ditekan. Bisa ditambahkan ke `validasi()` di `FormAcaraScreen.js`. **Status: diperbaiki.** Form acara menolak durasi lebih dari 90 hari (termasuk hari mulai, sama dengan backend) dan tahun di luar 2000–2100, lalu menulis batas 90 hari di bawah kolom tanggal.

**R3. Batas panjang kata sandi.** Backend membatasi 128 karakter, form tidak. Kasus langka; pesan dari server tetap tampil. **Status: diperbaiki.** Kolom sandi di Masuk, Daftar, dan Edit Profil diberi `maxLength={128}`.

**R4. Daftar Akun dan dokumen tes.** `docs/E2E-TEST-PLAN.md` A1 menyebut wilayah asal saat daftar, tapi layar tidak punya kolom itu (lihat S5). Samakan dokumen atau layarnya. **Status: selesai.** Layar Daftar kini punya kolom itu (S5), jadi A1 sudah sesuai.

**R5. Kecamatan tersimpan tampil tanpa kabupaten/kota.** Di Edit Profil dan Revisi Kisah, kecamatan yang sudah tersimpan dibentuk dengan `kabkota: ''`, jadi hanya nama kecamatan yang tampil. Nama kecamatan yang sama di dua kabupaten tidak bisa dibedakan.
- **Status: diperbaiki.**
  - `ApiService.wilayah(code)` mengembalikan `{code, name, kabkota}`.
  - Pencarian kecamatan di Daftar, Edit Profil, Tulis Kisah, dan form acara kini memakai satu komponen, `src/components/CariKecamatan.js`.
  - Tinjau Kiriman juga menampilkan kabupaten/kota.

## 9. Keputusan perbaikan

Pertanyaan yang diajukan sebelum memperbaiki, pilihan yang ditawarkan, dan jawaban yang dipilih. Pilihan bertanda *(saran)* adalah rekomendasi saat ditanyakan.

| Temuan | Pertanyaan | Pilihan | Dipilih |
|---|---|---|---|
| T1 | Kisah warga tidak punya foto, dan carousel Populer hanya mengambil kisah berfoto. Perbaikan mana? | (1) Kartu tanpa foto *(saran)*: kisah tanpa foto dapat kartu berwarna jenis kisah, Populer diurutkan murni dari skor, hanya aplikasi yang diubah. (2) Tambah foto ke kiriman: kolom link foto https + kredit + lisensi di form dan backend. | **Keduanya**: tambah foto ke kiriman, dan Populer juga murni diurutkan dari skor (kisah tanpa foto tetap tampil baik). |
| T2 | Penyelenggara mengubah acara yang sedang Sorotan: acara masuk tinjauan ulang, tapi masa Sorotan yang dibayar tetap berjalan. Aturan mana? | (1) Geser masa Sorotan *(saran)*: saat disetujui ulang, `featured_until` diperpanjang sebanyak hari tertahan; dialog ubah menyebut Sorotan. (2) Perubahan kecil tanpa tinjauan: deskripsi, foto, link sumber langsung berlaku. (3) Peringatan saja. | **Geser masa Sorotan** |
| T3 | Menghapus acara ikut menghapus pesanan Sorotan dan bukti bayarnya. Perbaikan mana? | (1) Hapus lunak *(saran)*: status `deleted`, acara hilang dari mana-mana, baris acara dan pesanan tetap tersimpan. (2) Tolak hapus acara yang punya pesanan dibayar atau menunggu verifikasi. | **Hapus lunak** |
| S1 | Tombol kurator "Jadikan Sorotan" mengaktifkan Sorotan tanpa pesanan dan tanpa catatan pembayaran. Mau diapakan? | (1) Hapus tombolnya *(saran)*: Sorotan hanya lewat pesanan, endpoint `/feature` tetap ada untuk darurat. (2) Wajib alasan + dicatat sebagai pesanan Rp0. | **Hapus tombolnya** |
| S2 | Form Tulis Kisah tidak meminta lokasi, padahal backend menerima `lat`/`lon`. Perbaikan mana? | (1) Koordinat opsional *(saran)*, format sama dengan form acara. (2) Biarkan, dicatat sebagai keterbatasan. | **Koordinat opsional** |
| S3 | Form hanya punya 1 kolom sumber dan jenisnya ditebak. Perbaikan mana? | (1) Banyak sumber + pilih jenis *(saran)*: maks. 10, tiap sumber punya jenis, lisensi tidak diminta. (2) Satu sumber + pilih jenis. (3) Biarkan. | **Banyak sumber + pilih jenis** |
| S4 | Ganti kata sandi tidak mengeluarkan sesi di perangkat lain. Perbaiki? | (1) Cabut sesi lain *(saran)*: token yang dibuat sebelum ganti sandi ditolak, perangkat yang dipakai menerima token baru. (2) Biarkan. | **Cabut sesi lain** |
| S5 | Daftar Akun tidak meminta kecamatan asal, sehingga penulis baru tidak mendapat label lokal tanpa tahu sebabnya. Pilihan awal: kolom di Daftar Akun, pengingat di Tulis Kisah, penjelasan di Edit Profil. | Sebelum menjawab, ditanyakan dulu apa peran dan nilai label "warga lokal". Jawabannya: label ini menandai kisah yang diceritakan orang dari daerah itu sendiri, pembeda dari kisah seed Wikipedia. Kelemahannya: tidak terverifikasi, hampir tidak terlihat, dan cara mendapatkannya tidak jelas. Pilihan yang lalu ditawarkan: (1) Pertahankan dan perkuat *(saran)*: kolom opsional di Daftar Akun, pengingat di Tulis Kisah, label tampil di baris kisah Beranda dan Jelajah, teks jujur (bukan klaim terverifikasi). (2) Pertahankan apa adanya, cukup kolom di Daftar Akun. (3) Hapus labelnya. | **Pilihan 1.** Teks label: "Penulis setempat". |
| R1 | Form acara: foto lewat link, tanggal diketik, lokasi salin koordinat. | (a) Tambah pemilih tanggal (`@react-native-community/datetimepicker`, termasuk di Expo Go). (b) Biarkan. Unggah foto dari galeri dan pemilih lokasi di peta tidak disarankan dulu: unggah foto butuh penyimpanan file di STB, dan peta butuh modul native tambahan. | **a** |

Temuan T4, T5, S6, S7, R2, R3, R4, dan R5 diperbaiki tanpa pertanyaan karena perbaikannya jelas dari uraian temuan.

## 10. Status perbaikan dan pengujian

| Temuan | Status | Tempat perubahan utama |
|---|---|---|
| T1 | Diperbaiki | Backend: `schemas.py`, `routers/curation.py`, `domain.py`, migrasi `story_submissions`. Aplikasi: `KirimKisahScreen.js`, `TinjauKirimanScreen.js`, `BerandaScreen.js`, `KartuPopuler.js`, `Gambar.js`, `DetailKisahScreen.js` |
| T2 | Diperbaiki | Backend: `routers/calendar.py`, `domain.resume_feature()`, kolom `featured_paused_since`. Aplikasi: `DetailAcaraScreen.js`, `AcaraSayaScreen.js`, `PesanSorotanScreen.js` |
| T3 | Diperbaiki | Backend: `delete_event()` di `routers/calendar.py`. Aplikasi: dialog hapus di `DetailAcaraScreen.js` |
| T4 | Diperbaiki | Backend: `domain.sorotan_window()`, `routers/sorotan.py`. Aplikasi: `PesanSorotanScreen.js` |
| T5 | Diperbaiki | Aplikasi: `bacaPesanError()` di `ApiService.js` |
| S1 | Diperbaiki | Aplikasi: `DetailAcaraScreen.js` |
| S2 | Diperbaiki | Aplikasi: `KirimKisahScreen.js`, `utils/lokasi.bacaKoordinat()` |
| S3 | Diperbaiki | Aplikasi: `KirimKisahScreen.js`, `DetailKisahScreen.js` |
| S4 | Diperbaiki | Backend: `auth.py`, `routers/account.py`, kolom `users.password_changed_at`. Aplikasi: `AuthContext.js`, `EditProfilScreen.js` |
| S5 | Diperbaiki | Aplikasi: `RegisterScreen.js`, `KirimKisahScreen.js`, `BarisKisah.js`, `DetailKisahScreen.js`, `EditProfilScreen.js` |
| S6 | Diperbaiki | Aplikasi: `resubmitStory()` di `ApiService.js`, `KirimKisahScreen.js` |
| S7 | Diperbaiki | Backend: `delete_event()` |
| R1 | Diperbaiki sebagian (sesuai keputusan) | Aplikasi: `components/PilihTanggal.js`, `FormAcaraScreen.js`, `app.json` (config plugin) |
| R2 | Diperbaiki | Aplikasi: `FormAcaraScreen.js` |
| R3 | Diperbaiki | Aplikasi: `LoginScreen.js`, `RegisterScreen.js`, `EditProfilScreen.js` |
| R4 | Selesai lewat S5 | - |
| R5 | Diperbaiki | Aplikasi: `components/CariKecamatan.js`, `ApiService.wilayah()` |

Tes otomatis yang ditambahkan atau diubah:
- Backend: `tests/test_perbaikan.py`, mencakup T1, T2, T3, S7, dan T4. Selain itu `test_change_password` di `tests/test_flow.py` (S4). Hasil: 91 tes lulus.
- Aplikasi: `__tests__/ApiService.test.js` (T5, S4, S5, S6, R5), `__tests__/komponen.test.js` (T1, S2, S3, S5, S6), dan `__tests__/editProfil.test.js` (S4, R3, R5). Hasil: 49 tes lulus.
- Test case manual di bagian 2–7 belum dijalankan ulang di perangkat.

## 11. Putaran kedua: uji ulang end-to-end (9 Des 2026)

Dasar: aplikasi commit `e2697c8` dan backend commit `7220cab`. Setiap temuan dibuktikan dengan salah satu dari dua cara:
- skrip yang menjalankan alur W, P, K1, dan K2 langsung ke backend asli (FastAPI `TestClient`, DB sementara, Sorotan dibuka);
- membaca data dari server produksi, tanpa menulis apa pun.

Tingkat memakai arti yang sama dengan bagian 8. Kolom "Bukti" berisi hasil yang benar-benar keluar saat diuji.

### 11.1 Test case baru

| ID | Kasus | Langkah | Hasil yang diharapkan | Bukti (sebelum perbaikan) |
|---|---|---|---|---|
| SR-17 | Acara dihapus saat transfer menunggu verifikasi **[T6]** | P pesan Sorotan dan konfirmasi transfer. K1 hapus acaranya. K1 buka Verifikasi Sorotan. P buka Acara Saya. | Kurator melihat bahwa acaranya sudah dihapus dan hanya bisa menolak (refund). P tetap bisa melihat pesanannya beserta keputusan dan alasannya. | Kartu antrean menulis "Acara sedang dicek ulang... Setujui acaranya dulu di Antrean Acara". Aktifkan: 404 "Acara tidak ditemukan". Lihat acara: 404. P: acara hilang dari Acara Saya, Pasang Sorotan 404, dan tidak ada layar daftar pesanan. |
| SR-18 | Pesanan berjalan lalu acara diubah **[T7]** | P buat pesanan (belum klik "sudah transfer"), lalu ubah acara. Buka Pasang Sorotan. Ulangi dengan pesanan yang sudah dikonfirmasi transfer, lalu K1 tolak perubahan acaranya. | P tetap bisa menyelesaikan atau membatalkan pesanannya. Dialog ubah acara menyebut pesanan yang berjalan. | Layar hanya menulis "Tunggu acaramu disetujui kurator dulu" dan langkah transfer hilang, jadi pesanan kedaluwarsa 24 jam kemudian. API tetap menerima "sudah transfer" untuk acara yang ditolak (200). Aktifkan saat acara ditinjau: 409. |
| KS-20 | Terbit sebelum AI selesai **[T8]** | W kirim kisah yang isinya sama dengan kisah terbit. Saat status AI masih "antre" atau "berjalan", K1 tekan Terbitkan. | Kandidat duplikat sudah ada sejak kiriman masuk, dan Terbitkan wajib memilih berbeda, tautkan, atau duplikat. | 200, terbit tanpa `duplicate_resolution`. Ada 2 kisah dengan judul sama. Setelah AI selesai, kiriman yang sama punya 1 kandidat duplikat. |
| SR-19 | Acara bersorotan diubah lalu ditolak **[S8]** | Setelah SR-01, P ubah acara. K1 tolak dengan alasan. Buka Acara Saya dan Pasang Sorotan. | Jelas apa yang terjadi pada sisa hari Sorotan yang sudah dibayar. | `status=rejected`, `featured_paused_since` tetap terisi, `featured_until` beku. Acara Saya dan Pasang Sorotan menulis "dijeda selama ditinjau" padahal acara sudah ditolak. |
| SR-20 | Verifikasi terlambat **[S9]** | Acara 1–7 hari lagi (selesai 16 Des). P pesan 2 minggu dan transfer. K1 verifikasi 6 hari kemudian. | Hari Sorotan yang dibayar tidak jatuh setelah acara selesai. | Dipesan 2 minggu (8 hari tersisa dibulatkan ke atas). `featured_until` = 28 Des, jadi dari 14 hari yang dibayar hanya 2 hari acara masih tampil. |
| AC-20 | Acara tahunan dibuka dari luar Kalender **[S10]** | Buka acara tahunan dari Sorotan Beranda, Acara Saya, Antrean Acara, atau Verifikasi Sorotan. | Tanggal yang tampil adalah kemunculan berikutnya, sama dengan di Kalender. | Produksi: `evt_seed03` (Bandung Lautan Api) di Kalender 23 Mar 2027, sedangkan `GET /api/events/evt_seed03` tanpa tanggal memberi 23 Mar 2026. Detail menghitung cuaca dan tanggal header dari 2026. |
| KS-21 | Tautkan versi lain **[S11]** | K1 terbitkan kiriman dengan pilihan "Versi lain, tautkan". Buka kedua kisah. | Pembaca melihat tautan ke versi lain. | `related_story_ids` kisah baru = `[kisah lama]`, kisah lama = `[]`. Tidak ada layar yang menampilkannya. Setelah kisah lama diturunkan, tautannya tetap ada. |
| KS-22 | Pilih "Duplikat, tolak" lalu Terbitkan **[S12]** | K1 pilih "Duplikat, tolak" pada kandidat, kosongkan alasan, tekan Terbitkan. | Tombol dan dialog jelas bahwa ini menolak, dan alasan diminta sebelum dialog. | Dialog "Terbitkan kisah ini?", lalu 422 "Alasan wajib diisi untuk tolak atau minta revisi". |
| SR-21 | Kurator dan Sorotan untuk acaranya sendiri **[R6]** | K1 buat acara, buka Detail Acara. Lewat API, pesan Sorotan. | Aplikasi dan API sepakat. | API 201 (pesanan dibuat), tapi tombol Pasang Sorotan disembunyikan untuk kurator. |
| AC-21 | Alasan penolakan di Detail Acara **[R7]** | K1 tolak acara P dengan alasan. P buka acaranya dari Acara Saya. | Alasan tampil juga di Detail Acara. | Detail hanya menulis "Acara ditolak kurator."; alasan hanya ada di kartu Acara Saya. |
| KS-24 | Duplikat dipilih lalu Minta revisi **[S13]** | K1 pilih "Duplikat, tolak" pada kandidat, isi alasan, tekan Minta revisi. | Kiriman berstatus Perlu revisi, jadi W bisa memperbaikinya. | Kiriman berstatus Ditolak: backend mengubah keputusan apa pun menjadi tolak begitu `duplicate_resolution.kind = duplicate`. |
| SR-22 | Ajakan Sorotan untuk kurator **[R9]** | K1 buka Beranda (tanpa Sorotan aktif) dan Acara Saya berisi acara terbit. | Kurator tidak ditawari Pasang Sorotan, sesuai R6. | Beranda menampilkan "Punya acara budaya? Pasang Sorotan...", Acara Saya menampilkan kotak ajakan dan tombol Pasang Sorotan, dan Buat Pesanan berakhir dengan 403. |
| KS-23 | Kiriman terbit di Kiriman Saya **[R8]** | W ketuk kiriman berstatus Terbit. | Kisahnya terbuka. | Kartu tidak bisa diketuk (hanya draf dan perlu revisi). |

Yang diuji dan **tidak** bermasalah:
- Kurator yang diturunkan langsung ditolak 403 dengan token lamanya.
- Sesi lama ditolak setelah sandi diganti.
- Revisi tidak dihitung dua kali dalam batas 5 kiriman per hari.
- Kisah yang diturunkan hilang dari simpanan pembaca.
- Kiriman yang gagal validasi tidak meninggalkan draf.
- Memperpanjang Sorotan yang sedang dijeda ditolak dengan jelas (409).

### 11.2 Temuan

**Tinggi**

**T6. Acara dihapus saat transfer Sorotan menunggu verifikasi.** `AntreanSorotanScreen.js` menganggap setiap `event_status` selain `published` sebagai "sedang dicek ulang". `decide_order()` memanggil `_get_event()`, yang menolak acara berstatus `deleted`, jadi tombol Aktifkan dibalas 404. Penyelenggara tidak punya jalan melihat pesanannya. Acaranya hilang dari `/events/mine`, `GET /events/{id}/sorotan` dibalas 404, dan aplikasi tidak memakai `GET /api/me/sorotan-orders`. Akibatnya alasan penolakan dan kabar refund tidak sampai.

**T7. Pesanan Sorotan berjalan saat acaranya diubah.** `PesanSorotanScreen.js` memeriksa `acara.status !== 'published'` sebelum menampilkan langkah pesanan, sehingga langkah transfer tidak tampil. `confirm_transfer()` tidak memeriksa status acara. Dialog Ubah Acara di `DetailAcaraScreen.js` tidak menyebut pesanan.

**T8. Cek duplikat bergantung pada selesainya tugas AI.** `find_duplicates()` hanya dijalankan di dalam `run_assist()` (`app/ai.py`). `curation_check()` (`app/domain.py`) hanya memeriksa `ai_assist.duplicate_candidates`. Selama AI antre atau berjalan, aturan "duplikat wajib diputuskan" tidak berlaku. Perbaikan yang jelas: hitung kandidat duplikat secara langsung saat kiriman masuk (pencarian di database, tidak butuh AI), sehingga tidak bergantung pada AI.

**Sedang**

**S8. Acara bersorotan yang perubahannya ditolak.** `decide_event()` tidak menyentuh `featured_paused_since` saat menolak. Sisa hari Sorotan baru kembali kalau P mengajukan ulang dan disetujui, tapi tidak ada layar yang menjelaskan ini. Teks "dijeda selama ditinjau" di `AcaraSayaScreen.js` dan `PesanSorotanScreen.js` salah untuk acara yang ditolak.

**S9. Batas minggu dihitung saat memesan, masa tayang dihitung saat diverifikasi.** `create_order()` memakai `sorotan_window()` dari hari pesanan dibuat. `apply_feature()` mulai menghitung dari hari diverifikasi, tanpa batas akhir acara. Pembulatan ke atas juga memaksa membayar minggu penuh untuk sisa beberapa hari.

**S10. Detail acara tahunan tanpa tanggal kemunculan.** Hanya `KalenderScreen.js` yang mengirim `start_date` dan `end_date` ke DetailAcara. `BerandaScreen.js` (Sorotan), `AcaraSayaScreen.js`, `AntreanAcaraScreen.js`, dan `AntreanSorotanScreen.js` hanya mengirim `id`, sedangkan `GET /api/events/{id}` memberi tanggal tahun dasar.

**S11. "Versi lain, tautkan" tanpa efek yang terlihat.** `related_story_ids` diisi oleh `decide()`, tapi tidak pernah dipakai di aplikasi. Tautannya satu arah, dan tidak dibersihkan saat kisah diturunkan.

**S12. Duplikat dengan tombol Terbitkan.** Backend (`decide()`) mengubah `published` + `duplicate` menjadi `rejected` dan meminta alasan. `validasi()` di `TinjauKirimanScreen.js` tidak tahu aturan itu.

**Rendah**

**R6.** Kurator bisa memesan Sorotan untuk acaranya lewat API, tapi `milikSaya` di `DetailAcaraScreen.js` mengecualikan kurator.

**R7.** `review_note` tidak ditampilkan di Detail Acara.

**R8.** Kiriman berstatus Terbit di Kiriman Saya tidak membuka kisahnya (`story_id` sudah ada di data).

Dua temuan berikut ditemukan saat pengecekan ulang setelah perbaikan di atas:

**S13 (Sedang).** `decide()` mengubah keputusan menjadi `rejected` setiap kali kurator memilih "duplikat", juga saat kurator menekan Minta revisi. Penulis kehilangan kesempatan merevisi, padahal kurator tidak menolak.

**R9 (Rendah).** Sisa dari R6: Beranda dan Acara Saya masih mengajak kurator memasang Sorotan.

### 11.3 Keputusan perbaikan

Pilihan bertanda *(saran)* adalah rekomendasi saat ditanyakan.

| Temuan | Pertanyaan | Pilihan | Dipilih |
|---|---|---|---|
| T7 | Penyelenggara sudah memesan Sorotan (mungkin sudah transfer), lalu mengubah acaranya. Langkah transfer hilang dari layar dan pesanan kedaluwarsa dalam 24 jam. Aturan mana? | (1) Pesanan tetap terlihat *(saran)*: langkah transfer dan batal tetap tampil walau acara ditinjau, dialog Ubah Acara menyebut pesanannya, kurator mengaktifkan setelah acara disetujui, dan kalau acara ditolak pesanan yang sudah ditransfer ditolak dan dananya dikembalikan. (2) Tahan ubah acara: acara tidak bisa diubah selama ada pesanan berjalan (409). (3) Batalkan otomatis pesanan yang belum dikonfirmasi transfer. | **Pesanan tetap terlihat** |
| S8 | Acara bersorotan diubah lalu perubahannya ditolak. Sisa hari Sorotan membeku tanpa penjelasan. | (1) Tahan dan jelaskan *(saran)*: sisa hari disimpan dan dilanjutkan kalau acara diajukan ulang lalu disetujui, dan layar menjelaskannya. (2) Kembali ke versi lama: penolakan memulihkan versi terbit sebelumnya dan Sorotan langsung lanjut. (3) Hangus, diperingatkan di dialog Ubah Acara. | **Tahan dan jelaskan** |
| S9 | Batas minggu dihitung saat memesan, masa tayang mulai saat diverifikasi. Bayar 2 minggu bisa hanya tampil 2 hari. | (1) Per hari dan selisih *(saran)*: harga per hari, dibatasi sisa hari acara, dan antrean menulis selisih yang harus dikembalikan kalau verifikasi terlambat. (2) Per minggu dan wajib tolak: antrean memperingatkan, kurator menolak dan mengembalikan dana penuh. (3) Cukup peringatan di antrean kurator: "tayang sampai X, acara selesai Y". | **Cukup peringatan** |
| S11 | "Versi lain, tautkan" menyimpan tautan yang tidak tampil di mana pun. | (1) Tampilkan di Detail Kisah *(saran)*: bagian "Versi lain dari kisah ini", tautan dua arah, dibersihkan saat kisah diturunkan. (2) Hapus pilihan tautkan. | **Tampilkan di Detail Kisah** |
| R6 | Kurator bisa memesan Sorotan untuk acaranya sendiri lewat API (sesuai SR-09), tapi tombolnya disembunyikan di aplikasi. Mana yang benar? | (1) Tampilkan tombolnya *(saran)*: kurator lain yang memverifikasi. (2) Larang di backend: API 403, SR-09 diubah. | **Larang di backend.** SR-09 perlu ditulis ulang setelah perbaikan. |

T6, T8, S10, S12, R7, dan R8 diperbaiki tanpa pertanyaan karena perbaikannya jelas dari uraian temuan.

### 11.4 Status perbaikan dan pengujian

Kolom "Bukti" di 11.1 menggambarkan keadaan sebelum perbaikan. Hasil yang diharapkan di kolom sebelumnya adalah perilaku setelah perbaikan.

| Temuan | Perbaikan | Tempat perubahan utama |
|---|---|---|
| T6 | Antrean Sorotan memberi pesan per keadaan acara. Untuk acara yang dihapus: "Acara sudah dihapus. Tolak pesanan ini dan kembalikan dananya.", tombol Aktifkan mati, dan tombol Lihat acara disembunyikan. Backend membalas 409 dengan pesan yang sama. Setiap pesanan membawa `event_status`, dan Acara Saya menampilkan "Pesanan Sorotan untuk acara yang dihapus" beserta status dan catatan kurator. | Backend: `routers/sorotan.py`. Aplikasi: `AntreanSorotanScreen.js`, `AcaraSayaScreen.js`, `ApiService.getPesananSorotanSaya()` |
| T7 | Pasang Sorotan tetap menampilkan pesanan yang berjalan, sehingga transfer, konfirmasi, dan batal tetap bisa saat acara ditinjau atau ditolak, dengan keterangan kapan Sorotan bisa diaktifkan. Dialog Ubah Acara menyebut pesanan yang berjalan. Untuk acara yang ditolak, kurator mendapat pesan "tunggu diajukan ulang, atau tolak dan kembalikan dana". | Backend: `decide_order()`. Aplikasi: `PesanSorotanScreen.js`, `DetailAcaraScreen.js`, `AntreanSorotanScreen.js` |
| T8 | Kandidat duplikat dicari di database saat kiriman masuk (`_submit()`) dan disimpan di `ai_assist.duplicate_candidates` sebelum tugas AI berjalan. Kiriman lama yang belum punya kandidat dicek saat kurator memutuskan. Tinjau Kiriman memuat ulang kandidatnya kalau backend menolak dengan `duplicate_unresolved`. | Backend: `routers/curation.py`. Aplikasi: `TinjauKirimanScreen.js` |
| S8 | Sisa hari tetap ditahan. Acara Saya, Pasang Sorotan, Detail Acara (bagian Acara Saya), dan Antrean Acara menjelaskan: saat ditinjau "dijeda; sisa N hari dilanjutkan mulai hari disetujui", saat ditolak "berhenti; sisa N hari dilanjutkan setelah diajukan ulang dan disetujui". | Aplikasi: `utils/sorotan.js`, `AcaraSayaScreen.js`, `PesanSorotanScreen.js`, `DetailAcaraScreen.js`, `AntreanAcaraScreen.js` |
| S9 | Antrean Sorotan menulis "Kalau diaktifkan sekarang, tayang sampai X; acara selesai Y" dan memperingatkan kalau masa tayang lewat akhir acara. Aturan harga tidak berubah. | Backend: `event_end` dan `featured_until_if_approved` di antrean. Aplikasi: `AntreanSorotanScreen.js` |
| S10 | Detail Acara, Acara Saya, dan pratinjau Pasang Sorotan memakai kemunculan berikutnya untuk acara tahunan. Sorotan Beranda mengirim tanggal kemunculannya. | Aplikasi: `utils/tanggal.kemunculanBerikutnya()`, `DetailAcaraScreen.js`, `AcaraSayaScreen.js`, `PesanSorotanScreen.js`, `BerandaScreen.js` |
| S11 | Tautan "versi lain" dibuat dua arah dan dilepas saat salah satu kisah diturunkan. Detail kisah membawa `related` (id, judul, jenis), dan Detail Kisah menampilkan "Versi lain dari kisah ini". | Backend: `routers/curation.py`, `routers/archive.py`. Aplikasi: `DetailKisahScreen.js` |
| S12 | Setelah memilih "Duplikat, tolak", tombol Terbitkan menjadi "Tolak sebagai duplikat". Alasan diminta sebelum dialog, dan dialognya bertanya "Tolak sebagai duplikat?". | Aplikasi: `TinjauKirimanScreen.js` |
| R6 | Backend menolak pesanan Sorotan dari kurator (403). SR-09 sudah ditulis ulang. | Backend: `create_order()`. Aplikasi: mock `pesanSorotan` |
| R7 | Detail Acara menulis "Acara ditolak kurator. Alasan: ...". | Aplikasi: `DetailAcaraScreen.js` |
| R8 | Kiriman berstatus Terbit di Kiriman Saya bertuliskan "Buka kisah" dan membuka kisahnya. | Aplikasi: `KirimanSayaScreen.js` |
| S13 | Pilihan duplikat hanya mengubah Terbitkan menjadi tolak. Minta revisi dan Tolak tetap seperti yang ditekan. Mode mock disamakan. | Backend: `decide()`. Aplikasi: mock `decideSubmission` |
| R9 | Beranda tidak menampilkan "Pasang acaramu" dan ajakan Sorotan untuk kurator. Acara Saya menyembunyikan kotak ajakan dan tombol Pasang Sorotan untuk kurator. | Aplikasi: `BerandaScreen.js`, `AcaraSayaScreen.js` |

Tes otomatis:
- Backend: `tests/test_putaran2.py` mencakup T6, T7, T8 (kiriman baru dan kiriman lama), S9, S11, S13, dan R6. Selain itu `test_curator_cannot_order_sorotan` di `tests/test_sorotan.py` menggantikan tes lama yang membiarkan kurator memesan. Hasil: 99 tes lulus.
- Aplikasi: `__tests__/putaran2.test.js` mencakup S10, S8, S12 dengan T8 (kandidat tampil walau AI masih antre), T6, T7, S9, R8, dan daftar pesanan acara yang dihapus. `__tests__/beranda.test.js` mencakup R9. Hasil: 70 tes lulus.
- Skrip E2E backend `tests/e2e_live.py` terhadap server lokal (uvicorn, DB baru, Sorotan dibuka): 102/102 lolos.
- Skrip uji putaran kedua dijalankan ulang setelah perbaikan. Terbit tanpa memutuskan duplikat ditolak 422, tautan versi lain dua arah dan dilepas saat kisah diturunkan, keputusan Sorotan untuk acara yang ditinjau atau dihapus dibalas 409 dengan pesan yang benar, dan pesanan oleh kurator ditolak 403.
- Test case 11.1 belum dijalankan ulang secara manual di perangkat.

