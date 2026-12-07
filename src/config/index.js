// ============================================================
// KONFIGURASI ALAMAT API
// Ganti nilai di bawah ini kalau URL layanan sudah online.
// ============================================================

// true  = semua data diambil dari src/mock/data.json (backend belum online)
// false = ambil dari backend asli Kisah & Kalender Budaya
export const USE_MOCK = false;

// Backend kita sendiri (FastAPI di STB, lewat Cloudflare Tunnel).
// Contoh: 'https://kisahbudaya.stei.fun'
// Saat develop lokal bisa pakai IP laptop: 'http://192.168.1.10:8080'
export const KKB_BASE_URL = 'https://ciciclaypot.stei.fun';

// API kelompok lain. Kosongkan ('') kalau belum online,
// nanti otomatis memakai data contoh supaya layar tetap jalan.
// Jelajah Rute: Katalog Tempat, GET {URL}/places (publik).
// Alamat asli mereka: https://bertigasamatitut.stei.fun/api/places, jadi URL di sini diakhiri /api
export const JELAJAH_RUTE_BASE_URL = 'https://bertigasamatitut.stei.fun/api';

// Open-Meteo: prakiraan cuaca harian, publik tanpa API key.
// Diambil langsung (bukan lewat Jelajah Rute) karena Open-Meteo pemilik data cuacanya.
export const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1';

// SIGAP: Direktori Faskes GET {URL}/faskes dan Rute Aman POST {URL}/rute-aman/hitung (publik).
// Alamat asli mereka: https://coffee.stei.fun/api/faskes, jadi URL di sini diakhiri /api
export const SIGAP_BASE_URL = 'https://coffee.stei.fun/api';

// Batas waktu request (ms) sebelum dianggap gagal
export const REQUEST_TIMEOUT = 10000;

// Sorotan: listing acara berbayar (MVP: transfer manual, kurator menandai setelah dana masuk).
// Isi rekening dan kontak tim sebelum dipakai sungguhan. Selama masih null, layar Acara Saya
// tidak menampilkan langkah pembayaran (hanya "hubungi kurator"), supaya tidak ada teks contoh yang bocor.
export const SOROTAN = {
  harga: 'Rp99.000 per minggu',
  rekening: null, // contoh: 'Bank ABC 1234567890 a.n. Tim KKB'
  kontak: null, // contoh: 'WhatsApp kurator 0812-xxxx-xxxx'
};
