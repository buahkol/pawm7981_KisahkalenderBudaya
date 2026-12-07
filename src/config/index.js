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
// Jelajah Rute: GET {URL}/weather?lat&lon&date (publik).
// Alamat asli mereka: https://bertigasamatitut.stei.fun/api/weather, jadi URL di sini diakhiri /api
export const JELAJAH_RUTE_BASE_URL = 'https://bertigasamatitut.stei.fun/api';
// SIGAP: GET /api/faskes?lat&lon&radius_m (publik)
export const SIGAP_BASE_URL = '';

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
