// ============================================================
// ApiService.js
// SATU-SATUNYA file yang tahu alamat API. Layar (screens) cukup
// memanggil fungsi di sini, misalnya ApiService.getStories().
//
// Isi:
//   1. Helper request (fetch + token + timeout + pesan error)
//   2. API Kisah & Kalender Budaya (backend kita),
//      termasuk fitur kurator: antrean kurasi dan kelola acara
//   3. API Jelajah Rute  (Katalog Tempat: tempat di sekitar acara/kisah)
//      dan Open-Meteo    (prakiraan cuaca di lokasi acara)
//   4. API SIGAP         (faskes terdekat dari acara + rute aman ke faskes)
//   5. Data mock untuk mode USE_MOCK
// ============================================================
import {
  USE_MOCK, KKB_BASE_URL, JELAJAH_RUTE_BASE_URL, OPEN_METEO_BASE_URL, SIGAP_BASE_URL, REQUEST_TIMEOUT,
  TIMEOUT_LAYANAN_LAIN,
} from '../config';
import mock from '../mock/data.json';
import { dariISO, keISO, tambahHari } from '../utils/tanggal';
import { jarakKm, tempatTerdekat, tempatUntukKisah } from '../utils/lokasi';
import { POIN_PER_KISAH, tingkatKepercayaan } from '../utils/euy';

// Token disimpan di sini oleh AuthContext setelah login,
// supaya setiap request ke backend otomatis membawa header Authorization.
let authToken = null;
export function setAuthToken(token) {
  authToken = token;
}

// Dipanggil saat backend menolak token (401): token kedaluwarsa atau akun sudah tidak ada.
// AuthContext mendaftarkan fungsi logout di sini supaya user diarahkan login ulang.
let onUnauthorized = null;
export function setOnUnauthorized(fn) {
  onUnauthorized = fn;
}

// Error khusus supaya layar bisa membaca pesan dan status HTTP-nya
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details || [];
  }
}

// Ubah isi error menjadi kalimat yang bisa ditampilkan
function bacaPesanError(data, status) {
  const d = data && data.detail;
  if (typeof d === 'string') return { pesan: d, rincian: [] };
  // Jelajah Rute: { error, message }. Open-Meteo: { error: true, reason }
  if (data && typeof data.message === 'string') return { pesan: data.message, rincian: [] };
  if (data && typeof data.reason === 'string') return { pesan: data.reason, rincian: [] };
  // Backend kita: { detail: { code, message } } (mis. daily_limit 429, duplicate_unresolved 422, account_too_new 403)
  if (d && typeof d.message === 'string') return { pesan: d.message, rincian: [] };
  if (d && Array.isArray(d.errors)) return { pesan: d.errors[0], rincian: d.errors };
  if (Array.isArray(d)) {
    // Error validasi Pydantic: [{loc: [...], msg: '...'}]
    const rincian = d.map((e) => `${(e.loc || []).slice(-1)[0]}: ${e.msg}`);
    return { pesan: rincian[0], rincian };
  }
  return { pesan: `Terjadi kesalahan (HTTP ${status})`, rincian: [] };
}

// Pesan untuk balasan error yang bukan JSON (halaman HTML dari nginx atau Cloudflare)
function pesanHttp(status) {
  if (status === 429) return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.';
  if (status === 502 || status === 503 || status === 504) return 'Server sedang tidak bisa dihubungi. Coba lagi nanti.';
  return `Terjadi kesalahan (HTTP ${status})`;
}

// 1. Helper request umum
// Status yang layak dicoba sekali lagi: jaringan putus/timeout (0) dan gateway/server sedang bermasalah.
const BISA_DIULANG = new Set([0, 502, 503, 504]);
const JEDA_ULANG = 600; // ms sebelum mencoba lagi

// GET dicoba ulang 1 kali kalau gagal karena jaringan atau server (aturan ketahanan PRD:
// timeout, retry 1 kali, lalu pesan). POST/PATCH/DELETE tidak diulang supaya tidak tercatat dua kali.
async function request(baseUrl, path, opts = {}) {
  const { method = 'GET', ulang = method === 'GET' ? 1 : 0 } = opts;
  for (let sisa = ulang; ; sisa -= 1) {
    try {
      return await requestSekali(baseUrl, path, opts);
    } catch (err) {
      if (sisa <= 0 || !(err instanceof ApiError) || !BISA_DIULANG.has(err.status)) throw err;
      await new Promise((r) => setTimeout(r, JEDA_ULANG));
    }
  }
}

async function requestSekali(baseUrl, path, { method = 'GET', body, params, auth = false, timeout = REQUEST_TIMEOUT } = {}) {
  let url = baseUrl + path;
  if (params) {
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  // AbortController untuk membatalkan request yang terlalu lama
  const controller = new AbortController();
  let habisWaktu = false;
  const timer = setTimeout(() => { habisWaktu = true; controller.abort(); }, timeout);

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(habisWaktu
      ? 'Server terlalu lama menjawab. Coba lagi sebentar lagi.'
      : 'Tidak bisa terhubung ke server. Cek internet atau alamat API.', 0);
  } finally {
    clearTimeout(timer);
  }

  // Balasan error dari nginx (429 rate limit) atau Cloudflare (502/504) berupa HTML, bukan JSON.
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    if (res.status === 401 && auth && authToken && onUnauthorized) onUnauthorized();
    if (!data) throw new ApiError(pesanHttp(res.status), res.status);
    const { pesan, rincian } = bacaPesanError(data, res.status);
    throw new ApiError(pesan, res.status, rincian);
  }
  if (text && data === null) throw new ApiError('Balasan server tidak bisa dibaca.', res.status);
  return data;
}

const kkb = (path, opts) => request(KKB_BASE_URL, path, opts);
// Layanan kelompok lain dan Open-Meteo: batas waktu lebih pendek (PRD: 5 detik), supaya layar
// tidak lama menunggu data pelengkap. Bagian terkait disembunyikan atau diberi keterangan kalau gagal.
const luar = (base, path, opts = {}) => request(base, path, { timeout: TIMEOUT_LAYANAN_LAIN, ...opts });

// Pura-pura menunggu jaringan di mode mock, supaya loading terlihat
const jeda = (ms = 400) => new Promise((r) => setTimeout(r, ms));

// ============================================================
// 5. Mock (dipakai kalau USE_MOCK = true)
// ============================================================
const mockState = {
  saved: new Set(['sty_seed01']),
  votes: new Map(), // story_id -> 1 | -1 (suara user mock)
  submissions: [],
  user: null,
  // Untuk mencoba fitur kurator tanpa backend: login dengan email yang mengandung "kurator"
  antrean: [
    {
      id: 'sub_mock01', author_id: 'usr_warga', author_name: 'Dewi Warga', region_code: '32.73.19',
      type: 'tradisi', title: 'Tradisi Ngabuburit di Alun-Alun Bandung',
      // Isi sengaja memuat salah ketik supaya tampilan perapian AI bisa dicoba dalam mode mock
      body: 'setiap bulan puasa ,warga bandung berkumpul di sekitar Alun-Alun dan Masjid Raya menjelang magrib. '
        + 'Kegiatan ini di sebut ngabuburit, berasal dari kata burit yg artinya sore dlm bahasa Sunda.'
        + 'anak anak bermain, pedagang takjil berjajar, dan keluarga duduk bersama menunggu azan.',
      sources: [{ kind: 'wawancara_warga', url_or_ref: 'Wawancara pedagang Alun-Alun, 2026' }],
      oral_knowledge: false, status: 'in_review', ai_status: 'done',
      ai_assist: {
        summary: 'Ngabuburit adalah tradisi warga Bandung menunggu magrib di Alun-Alun saat bulan puasa.',
        tidied_body: 'Setiap bulan puasa, warga Bandung berkumpul di sekitar Alun-Alun dan Masjid Raya menjelang magrib. '
          + 'Kegiatan ini disebut ngabuburit, berasal dari kata burit yang artinya sore dalam bahasa Sunda. '
          + 'Anak-anak bermain, pedagang takjil berjajar, dan keluarga duduk bersama menunggu azan.',
        tidy_rejected_reason: null, flags: [], duplicate_candidates: [], engine: 'local',
      },
      submitted_at: new Date().toISOString(),
    },
    {
      id: 'sub_mock02', author_id: 'usr_warga2', author_name: 'Asep', region_code: '32.17.11',
      type: 'legenda', title: 'Sangkuriang versi kampung saya',
      body: 'Di kampung kami, orang tua bercerita bahwa Sangkuriang menendang perahu sampai terbalik dan menjadi '
        + 'Gunung Tangkuban Parahu. Versi ini sedikit berbeda karena Dayang Sumbi disebut meminta bantuan ayam jago '
        + 'yang berkokok lebih awal supaya fajar tampak datang sebelum danau selesai dibuat.',
      sources: [], oral_knowledge: true, status: 'in_review', ai_status: 'done',
      ai_assist: {
        summary: 'Versi lisan legenda Sangkuriang dari warga, dengan peran ayam jago.',
        tidied_body: null, flags: [],
        duplicate_candidates: [{ story_id: 'sty_seed01', title: 'Sangkuriang dan Lahirnya Tangkuban Parahu', similarity: 0.42 }],
        engine: 'contoh',
      },
      submitted_at: new Date().toISOString(),
    },
  ],
  acaraBaru: [],     // acara buatan kurator atau ajuan pengguna (mode mock); punya field status
  acaraDiubah: {},
  acaraDihapus: new Set(),
  pesananSorotan: [],
};

// ---------- Sorotan dalam mode mock: aturan disamakan dengan backend (routers/sorotan.py) ----------
const SOROTAN_MOCK_INFO = {
  open: true, price_per_week: 99000, max_weeks: 4, payment_hours: 24, max_per_region: 3,
  payment: { bank: 'Bank Contoh (mode mock)', account_number: '0000000000', account_name: 'Tim KKB' },
};
const PESANAN_BERJALAN = ['awaiting_payment', 'awaiting_verification'];
const SEHARI = 24 * 3600 * 1000;
const selisihHari = (a, b) => Math.round((dariISO(b) - dariISO(a)) / SEHARI);

// Sama dengan sorotan_window di backend (app/domain.py): Sorotan mulai hari ini, atau sehari setelah
// Sorotan yang berjalan habis, dan tidak berguna melewati akhir acara. -> { max_weeks, event_end }
function jendelaSorotan(e) {
  const hariIni = keISO(new Date());
  const mulai = e.featured ? keISO(tambahHari(dariISO(e.featured_until), 1)) : hariIni;
  let akhir = e.end_date;
  if (e.recurrence === 'annual' && akhir < mulai) akhir = keISO(tambahHari(dariISO(akhir), 365));
  if (akhir < mulai) return { max_weeks: 0, event_end: null };
  const minggu = Math.ceil((selisihHari(mulai, akhir) + 1) / 7);
  return { max_weeks: Math.min(Math.max(minggu, 1), SOROTAN_MOCK_INFO.max_weeks), event_end: akhir };
}

// Sama dengan resume_feature di backend: sisa hari Sorotan saat dijeda dihitung lagi mulai hari ini
function lanjutkanSorotan(until, sejak) {
  const sisa = selisihHari(sejak, until) + 1;
  if (sisa <= 0) return until;
  const baru = keISO(tambahHari(new Date(), sisa - 1));
  return baru > until ? baru : until;
}

function pesananMock(id) {
  const o = mockState.pesananSorotan.find((x) => x.id === id);
  if (!o) throw new ApiError('Pesanan Sorotan tidak ditemukan', 404);
  if (o.status === 'awaiting_payment' && o.expires_at < new Date().toISOString()) o.status = 'expired';
  const e = eventsMock().find((x) => x.id === o.event_id);
  return {
    ...o,
    event_name: e ? e.name : o.event_name_saved || '-',
    event_status: mockState.acaraDihapus.has(o.event_id) ? 'deleted' : (e?.status || 'published'),
    ...(o.status === 'awaiting_payment' ? { payment: SOROTAN_MOCK_INFO.payment } : {}),
  };
}

// Kisah mock dengan suara: data.json tidak menyimpan suara, jadi suara user mock ditambahkan di sini
function kisahMock(s) {
  const v = mockState.votes.get(s.id) || 0;
  const upvotes = (s.upvotes || 0) + (v === 1 ? 1 : 0);
  const downvotes = (s.downvotes || 0) + (v === -1 ? 1 : 0);
  return { author_id: null, ...s, upvotes, downvotes, score: upvotes - downvotes };
}

// Euy Points user mock: 10 per kisah terbit (published_count), tanpa suara karena kisahnya fiktif
function denganEuy(user) {
  if (!user) return user;
  const poin = POIN_PER_KISAH * (user.published_count || 0);
  return {
    ...user, euy_points: poin, trust: tingkatKepercayaan(poin),
    published_stories: user.published_count || 0, upvotes_received: 0, downvotes_received: 0,
    can_vote: true, // mode mock: aturan umur akun 14 hari tidak disimulasikan
  };
}

// Tanggal acara mock dihitung dari hari ini supaya kalender selalu ada isinya
function eventsMock() {
  const hariIni = new Date();
  const bawaan = mock.events.map((e) => {
    const mulai = tambahHari(hariIni, e.offset_days);
    return {
      ...e,
      start_date: keISO(mulai),
      end_date: keISO(tambahHari(mulai, e.duration_days)),
      // Contoh Sorotan (seperti app/seed/sorotan.json di backend): aktif featured_days hari sejak hari ini
      ...(e.featured_days ? { featured_until: keISO(tambahHari(hariIni, e.featured_days - 1)) } : {}),
    };
  });
  return [...bawaan, ...mockState.acaraBaru]
    .filter((e) => !mockState.acaraDihapus.has(e.id))
    .map((e) => ({ status: 'published', ...e, ...(mockState.acaraDiubah[e.id] || {}) }))
    // Sorotan yang dijeda (acara sedang ditinjau ulang) tidak tampil
    .map((e) => ({
      ...e, featured: !!e.featured_until && e.featured_until >= keISO(new Date()) && !e.featured_paused_since,
    }));
}

// Bentuk data form acara -> bentuk acara yang dikembalikan backend (untuk mode mock)
function acaraDariForm(data) {
  const { lat, lon, ...lain } = data;
  return { ...lain, location: { lat, lon } };
}

// Daftar kecamatan di data mock sama dengan app/seed/region_codes.json di backend (77 kecamatan),
// jadi dipakai juga di mode sungguhan untuk menampilkan nama tanpa memanggil API.
function namaWilayah(code) {
  const r = mock.region_codes.find((x) => x.code === code);
  return r ? r.name : code;
}

// Kode kecamatan -> { code, name, kabkota }, untuk menampilkan kecamatan yang sudah tersimpan
function infoWilayah(code) {
  if (!code) return null;
  const r = mock.region_codes.find((x) => x.code === code);
  return { code, name: r ? r.name : code, kabkota: r ? r.kabkota : '' };
}

// Mode mock: kode kecamatan -> id wilayah budaya, untuk filter cultural_region
const wilayahBudayaDari = (code) => mock.region_codes.find((x) => x.code === code)?.cultural_region_id;

// Direktori Faskes SIGAP jarang berubah: disimpan 5 menit, supaya membuka beberapa acara
// tidak memanggil SIGAP berulang kali.
let cacheFaskes = null; // { waktu, data }
async function faskesSigap() {
  if (cacheFaskes && Date.now() - cacheFaskes.waktu < 5 * 60 * 1000) return cacheFaskes.data;
  const data = await luar(SIGAP_BASE_URL, '/faskes');
  cacheFaskes = { waktu: Date.now(), data };
  return data;
}

// Wilayah budaya adalah data rujukan yang jarang berubah: disimpan 5 menit (standar ekosistem)
let cacheWilayah = null; // { waktu, items }
const UMUR_CACHE_WILAYAH = 5 * 60 * 1000;

// ============================================================
// 2. API Kisah & Kalender Budaya
// ============================================================
const ApiService = {
  // ---------- Akun ----------
  async login(email, password) {
    if (USE_MOCK) {
      await jeda();
      if (password.length < 8) throw new ApiError('Email atau kata sandi salah', 401);
      mockState.user = {
        id: 'usr_mock', email, display_name: email.split('@')[0],
        role: email.includes('kurator') ? 'curator' : 'contributor',
        home_region_code: null, published_count: 1,
      };
      return { access_token: 'token-mock', user: denganEuy(mockState.user) };
    }
    return kkb('/api/auth/login', { method: 'POST', body: { email, password } });
  },

  // home_region_code opsional: kecamatan asal penulis, dasar label "Penulis setempat" di kisahnya
  async register({ email, password, display_name, home_region_code = null }) {
    if (USE_MOCK) {
      await jeda();
      mockState.user = {
        id: 'usr_mock', email, display_name, role: 'contributor', home_region_code, published_count: 0,
      };
      return { access_token: 'token-mock', user: denganEuy(mockState.user) };
    }
    return kkb('/api/auth/register', { method: 'POST', body: { email, password, display_name, home_region_code } });
  },

  async getMe() {
    if (USE_MOCK) return denganEuy(mockState.user);
    return kkb('/api/me', { auth: true });
  },

  // data: { display_name?, home_region_code? } (home_region_code null = hapus). Mengembalikan user terbaru.
  async updateProfil(data) {
    if (USE_MOCK) {
      await jeda();
      mockState.user = { ...mockState.user, ...data };
      return denganEuy(mockState.user);
    }
    return kkb('/api/me', { method: 'PATCH', body: data, auth: true });
  },

  // Foto profil: base64 JPEG yang sudah dikompres <= 500 KB (utils/fotoProfil.js).
  // Mengembalikan { avatar_url }. Backend: 413 kalau terlalu besar, 422 kalau bukan JPEG.
  async unggahFotoProfil(base64) {
    if (USE_MOCK) {
      await jeda();
      mockState.user = { ...mockState.user, avatar_url: `data:image/jpeg;base64,${base64}` };
      return { avatar_url: mockState.user.avatar_url };
    }
    return kkb('/api/me/avatar', { method: 'PUT', body: { image_base64: base64 }, auth: true, timeout: 30000 });
  },

  async hapusFotoProfil() {
    if (USE_MOCK) { await jeda(200); mockState.user = { ...mockState.user, avatar_url: null }; return { avatar_url: null }; }
    return kkb('/api/me/avatar', { method: 'DELETE', auth: true });
  },

  // Backend menjawab 403 kalau kata sandi lama salah. Kalau berhasil, semua sesi lama (perangkat lain)
  // dicabut dan balasannya { access_token } baru untuk perangkat ini; AuthContext yang menyimpannya.
  async gantiKataSandi(old_password, new_password) {
    if (USE_MOCK) {
      await jeda();
      if (old_password.length < 8) throw new ApiError('Kata sandi lama salah', 403);
      return { access_token: 'token-mock', token_type: 'bearer' };
    }
    return kkb('/api/me/password', { method: 'POST', body: { old_password, new_password }, auth: true });
  },

  // ---------- Kisah ----------
  // params: { q, type, cultural_region, origin, local_only, sort: 'popular' | 'newest' | 'top', limit, offset }
  //   popular = skor populer (dibaca 7 hari + 3 × disimpan + 5 × suara bersih), newest = tanggal terbit terbaru,
  //   top = suara naik - turun. Server menambah dorongan tingkat penulis di popular dan top (mock tidak).
  async getStories(params = {}) {
    if (USE_MOCK) {
      await jeda();
      let items = mock.stories.map(({ body, sources, related_story_ids, ...ringkas }) => kisahMock(ringkas));
      if (params.type) items = items.filter((s) => s.type === params.type);
      if (params.cultural_region) items = items.filter((s) => wilayahBudayaDari(s.region_code) === params.cultural_region);
      if (params.origin === 'community') items = items.filter((s) => s.origin === 'community');
      if (params.origin === 'seed') items = items.filter((s) => s.origin !== 'community');
      if (params.local_only) items = items.filter((s) => s.local_label);
      if (params.q) {
        const q = params.q.toLowerCase();
        items = items.filter((s) => (s.title + s.summary).toLowerCase().includes(q));
      }
      if (params.sort === 'newest') {
        items.sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
      } else if (params.sort === 'top') {
        items.sort((a, b) => b.score - a.score);
      } else {
        items.sort((a, b) => (b.popularity + 5 * b.score) - (a.popularity + 5 * a.score));
      }
      return { total: items.length, items: params.limit ? items.slice(0, params.limit) : items };
    }
    return kkb('/api/stories', { params: { sort: 'popular', ...params } });
  },

  async getStory(id) {
    if (USE_MOCK) {
      await jeda();
      const s = mock.stories.find((x) => x.id === id);
      if (!s) throw new ApiError('Kisah tidak ditemukan', 404);
      const related = (s.related_story_ids || []).map((rid) => mock.stories.find((x) => x.id === rid))
        .filter(Boolean).map((x) => ({ id: x.id, title: x.title, type: x.type }));
      return { ...kisahMock(s), related, saved_by_me: mockState.saved.has(id), my_vote: mockState.votes.get(id) || 0 };
    }
    return kkb(`/api/stories/${id}`, { auth: true });
  },

  async saveStory(id) {
    if (USE_MOCK) { await jeda(200); mockState.saved.add(id); return { story_id: id, saved: true }; }
    return kkb(`/api/stories/${id}/save`, { method: 'POST', auth: true });
  },

  async unsaveStory(id) {
    if (USE_MOCK) { await jeda(200); mockState.saved.delete(id); return { story_id: id, saved: false }; }
    return kkb(`/api/stories/${id}/save`, { method: 'DELETE', auth: true });
  },

  // Suara pembaca: value 1 (naik), -1 (turun), 0 (cabut). Backend menolak (403) suara pada kisah sendiri.
  // Mengembalikan { story_id, my_vote, upvotes, downvotes, score }.
  async voteStory(id, value) {
    if (USE_MOCK) {
      await jeda(200);
      const s = mock.stories.find((x) => x.id === id);
      if (!s) throw new ApiError('Kisah tidak ditemukan', 404);
      if (value === 0) mockState.votes.delete(id); else mockState.votes.set(id, value);
      const k = kisahMock(s);
      return { story_id: id, my_vote: value, upvotes: k.upvotes, downvotes: k.downvotes, score: k.score };
    }
    return kkb(`/api/stories/${id}/vote`, { method: 'PUT', body: { value }, auth: true });
  },

  // Profil publik penulis: Euy Points, tingkat kepercayaan, dan kisah terbitnya (tanpa email)
  // Penulis dengan Euy Points tertinggi: [{ id, display_name, role, euy_points, trust, published_stories }]
  async getTopAuthors(limit = 10) {
    if (USE_MOCK) { await jeda(200); return { items: [] }; } // kisah mock tidak punya akun penulis
    return kkb('/api/users/top', { params: { limit } });
  },

  async getUserProfile(id) {
    if (USE_MOCK) {
      await jeda();
      const u = mockState.user && mockState.user.id === id ? mockState.user : null;
      if (!u) throw new ApiError('Pengguna tidak ditemukan', 404);
      const { email, ...publik } = denganEuy(u);
      return { ...publik, joined_at: new Date().toISOString(), stories: [] };
    }
    return kkb(`/api/users/${encodeURIComponent(id)}`);
  },

  async getSavedStories() {
    if (USE_MOCK) {
      await jeda();
      const items = mock.stories.filter((s) => mockState.saved.has(s.id)).map(kisahMock);
      return { items };
    }
    return kkb('/api/me/saved', { auth: true });
  },

  // Kurator: turunkan kisah yang sudah terbit (mis. ternyata memuat data pribadi)
  async takedownStory(id, reason) {
    if (USE_MOCK) { await jeda(300); return { story_id: id, unpublished: true }; }
    return kkb(`/api/stories/${id}/takedown`, { method: 'POST', body: { reason }, auth: true });
  },

  // ---------- Kiriman (kontributor) ----------
  // data: { region_code, type, title, body, lat?, lon?, sources: [{kind, url_or_ref}], oral_knowledge,
  //         image_url?, image_credit?, image_license? }
  async submitStory(data) {
    if (USE_MOCK) {
      await jeda(700);
      const sub = {
        id: `sub_${Date.now()}`, ...data, status: 'in_review', ai_status: 'queued',
        created_at: new Date().toISOString(),
      };
      mockState.submissions.unshift(sub);
      return sub;
    }
    // submit=true artinya langsung dikirim ke kurator (bukan disimpan sebagai draf)
    return kkb('/api/submissions', { method: 'POST', body: data, params: { submit: true }, auth: true });
  },

  // Ubah kiriman draft/perlu revisi lalu kirim lagi ke kurator (PATCH lalu /submit)
  async resubmitStory(id, data) {
    if (USE_MOCK) {
      await jeda(700);
      const s = mockState.submissions.find((x) => x.id === id);
      if (!s) throw new ApiError('Kiriman tidak ditemukan', 404);
      Object.assign(s, data, { status: 'in_review', ai_status: 'queued', review: null });
      return s;
    }
    await kkb(`/api/submissions/${id}`, { method: 'PATCH', body: data, auth: true });
    try {
      return await kkb(`/api/submissions/${id}/submit`, { method: 'POST', auth: true });
    } catch (err) {
      // PATCH sudah berhasil, jadi perubahan tersimpan dan kiriman kini berstatus draf
      err.tersimpanSebagaiDraf = true;
      throw err;
    }
  },

  async getMySubmissions() {
    if (USE_MOCK) { await jeda(); return { items: mockState.submissions }; }
    return kkb('/api/submissions', { auth: true });
  },

  // ---------- Wilayah ----------
  async searchRegionCodes(q) {
    if (USE_MOCK) {
      const s = (q || '').toLowerCase();
      return { items: mock.region_codes.filter((r) => (r.name + r.kabkota).toLowerCase().includes(s)) };
    }
    return kkb('/api/regions/codes', { params: { q } });
  },

  regionName: namaWilayah,
  wilayah: infoWilayah,

  // Wilayah budaya (mis. Bandung Kota, Bandung Barat) untuk filter "per wilayah" di Beranda dan Kalender
  async getRegions() {
    if (USE_MOCK) return { items: mock.cultural_regions };
    if (cacheWilayah && Date.now() - cacheWilayah.waktu < UMUR_CACHE_WILAYAH) return { items: cacheWilayah.items };
    const data = await kkb('/api/regions');
    cacheWilayah = { waktu: Date.now(), items: data.items || [] };
    return { items: cacheWilayah.items };
  },

  // ---------- Kalender acara ----------
  // from, to: 'YYYY-MM-DD'; cultural_region: id wilayah budaya (opsional)
  async getEvents({ from, to, cultural_region }) {
    if (USE_MOCK) {
      await jeda();
      const items = eventsMock()
        .filter((e) => e.status === 'published' && e.end_date >= from && e.start_date <= to)
        .filter((e) => !cultural_region || wilayahBudayaDari(e.region_code) === cultural_region)
        .sort((a, b) => a.start_date.localeCompare(b.start_date));
      return { from, to, items };
    }
    const data = await kkb('/api/events', { params: { from, to, cultural_region } });
    // Backend bisa mengirim acara yang sama dua kali kalau rentang melintasi
    // pergantian tahun, jadi buang id ganda supaya key di daftar tetap unik.
    const items = [...new Map((data.items || []).map((e) => [e.id, e])).values()];
    return { ...data, items };
  },

  async getEvent(id) {
    if (USE_MOCK) {
      await jeda();
      const e = eventsMock().find((x) => x.id === id);
      if (!e) throw new ApiError('Acara tidak ditemukan', 404);
      return e;
    }
    // auth: penyelenggara dan kurator bisa melihat acara yang belum terbit
    return kkb(`/api/events/${id}`, { auth: true });
  },

  // ---------- Kelola acara (kurator; updateEvent juga untuk penyelenggara atas acaranya sendiri) ----------
  // data: { region_code, name, description, start_date, end_date, lat, lon,
  //         location_text, setting, expected_attendance, recurrence, source_url, image_url }
  async createEvent(data) {
    if (USE_MOCK) {
      await jeda(500);
      const e = { id: `evt_${Date.now()}`, ...acaraDariForm(data) };
      mockState.acaraBaru.push(e);
      return e;
    }
    return kkb('/api/events', { method: 'POST', body: data, auth: true });
  },

  async updateEvent(id, data) {
    if (USE_MOCK) {
      await jeda(500);
      // Sama dengan backend: perubahan penyelenggara atas acara terbit disimpan di pending_changes,
      // acaranya tetap tampil dengan data lama. Acara ditolak kembali in_review.
      const lama = eventsMock().find((x) => x.id === id);
      const kurator = mockState.user?.role === 'curator';
      if (!kurator && lama?.status === 'published') {
        const nilaiLama = (k) => (k === 'lat' || k === 'lon' ? lama.location?.[k] : lama[k]);
        const gabung = { ...(lama.pending_changes || {}), ...data };
        const beda = Object.fromEntries(Object.entries(gabung).filter(([k, v]) => v !== nilaiLama(k)));
        const ada = Object.keys(beda).length > 0;
        mockState.acaraDiubah[id] = {
          ...(mockState.acaraDiubah[id] || {}), pending_changes: ada ? beda : null, review_note: null,
          pending_since: ada ? (lama.pending_since || new Date().toISOString()) : null,
        };
        return eventsMock().find((x) => x.id === id);
      }
      const tinjauUlang = !kurator && lama?.status === 'rejected'
        ? { status: 'in_review', review_note: null } : {};
      mockState.acaraDiubah[id] = { ...(mockState.acaraDiubah[id] || {}), ...acaraDariForm(data), ...tinjauUlang };
      return eventsMock().find((x) => x.id === id);
    }
    return kkb(`/api/events/${id}`, { method: 'PATCH', body: data, auth: true });
  },

  async deleteEvent(id) {
    if (USE_MOCK) {
      await jeda(300);
      // Hapus lunak seperti backend: pesanan tetap tercatat, yang belum dibayar dibatalkan
      mockState.acaraDihapus.add(id);
      mockState.pesananSorotan
        .filter((o) => o.event_id === id && o.status === 'awaiting_payment')
        .forEach((o) => { o.status = 'cancelled'; });
      return null;
    }
    return kkb(`/api/events/${id}`, { method: 'DELETE', auth: true });
  },

  // ---------- Listing acara oleh penyelenggara ----------
  // Pengguna biasa mengajukan acara; acara baru tampil di Kalender setelah disetujui kurator.
  async submitEvent(data) {
    if (USE_MOCK) {
      await jeda(500);
      const e = { id: `evt_${Date.now()}`, ...acaraDariForm(data), status: 'in_review', created_by: mockState.user?.id };
      mockState.acaraBaru.push(e);
      return e;
    }
    return kkb('/api/events/submit', { method: 'POST', body: data, auth: true });
  },

  // Acara yang saya ajukan beserta status, catatan kurator, dan masa Sorotan
  async getMyEvents() {
    if (USE_MOCK) {
      await jeda();
      return { items: eventsMock().filter((e) => e.created_by && e.created_by === mockState.user?.id).reverse() };
    }
    return kkb('/api/events/mine', { auth: true });
  },

  // Semua pesanan Sorotan saya, termasuk untuk acara yang sudah dihapus kurator (event_status 'deleted'):
  // acara itu tidak muncul lagi di daftar acara, jadi keputusan kurator dan refund-nya dibaca dari sini.
  async getPesananSorotanSaya() {
    if (USE_MOCK) {
      await jeda(200);
      return { items: mockState.pesananSorotan.map((o) => pesananMock(o.id)).reverse() };
    }
    return kkb('/api/me/sorotan-orders', { auth: true });
  },

  // Kurator: acara baru dan perubahan acara terbit yang menunggu keputusan, paling mendesak dulu.
  // Tiap item: review_kind 'new' | 'edit', urgency { featured, days_until, waiting_since }.
  // Mock hanya mendahulukan Sorotan; urutan lengkap (14 hari, lama menunggu) ada di backend.
  async getEventQueue() {
    if (USE_MOCK) {
      await jeda();
      const items = eventsMock()
        .filter((e) => e.status === 'in_review' || (e.status === 'published' && e.pending_changes))
        .map((e) => ({
          ...e, review_kind: e.status === 'published' ? 'edit' : 'new',
          urgency: { featured: !!e.featured, days_until: null, waiting_since: e.pending_since || null },
        }))
        .sort((a, b) => Number(b.urgency.featured) - Number(a.urgency.featured));
      return { items };
    }
    return kkb('/api/event-queue', { auth: true });
  },

  // keputusan: { decision: 'published' | 'rejected', reason, expected_attendance }
  async decideEvent(id, keputusan) {
    if (USE_MOCK) {
      await jeda(400);
      if (keputusan.decision === 'rejected' && !keputusan.reason?.trim()) {
        throw new ApiError('Alasan wajib diisi saat menolak', 422);
      }
      const e = eventsMock().find((x) => x.id === id);
      if (e?.status === 'published' && e.pending_changes) {
        // Perubahan acara terbit: setuju = diterapkan, tolak = dibuang (acara tetap dengan data lama)
        const setuju = keputusan.decision === 'published';
        const p = { ...e.pending_changes };
        if (setuju && keputusan.expected_attendance != null) p.expected_attendance = keputusan.expected_attendance;
        const { lat, lon, ...lain } = p;
        mockState.acaraDiubah[id] = {
          ...(mockState.acaraDiubah[id] || {}),
          ...(setuju ? { ...lain, location: { lat: lat ?? e.location?.lat, lon: lon ?? e.location?.lon } } : {}),
          pending_changes: null, pending_since: null, review_note: setuju ? null : keputusan.reason,
        };
        return eventsMock().find((x) => x.id === id);
      }
      const perubahan = { status: keputusan.decision, review_note: keputusan.reason || null };
      if (keputusan.decision === 'published' && e?.featured_paused_since) {
        perubahan.featured_until = lanjutkanSorotan(e.featured_until, e.featured_paused_since);
        perubahan.featured_paused_since = null;
      }
      if (keputusan.expected_attendance != null) perubahan.expected_attendance = keputusan.expected_attendance;
      mockState.acaraDiubah[id] = { ...(mockState.acaraDiubah[id] || {}), ...perubahan };
      return eventsMock().find((x) => x.id === id);
    }
    return kkb(`/api/event-queue/${id}/decision`, { method: 'POST', body: keputusan, auth: true });
  },

  // Kurator: jadikan Sorotan setelah pembayaran penyelenggara diterima
  async featureEvent(id, weeks = 1) {
    if (USE_MOCK) {
      await jeda(400);
      const e = eventsMock().find((x) => x.id === id);
      const mulai = e.featured ? tambahHari(dariISO(e.featured_until), 1) : new Date();
      mockState.acaraDiubah[id] = {
        ...(mockState.acaraDiubah[id] || {}), featured_until: keISO(tambahHari(mulai, 7 * weeks - 1)),
      };
      return eventsMock().find((x) => x.id === id);
    }
    return kkb(`/api/events/${id}/feature`, { method: 'POST', body: { weeks }, auth: true });
  },

  // ---------- Sorotan: pemesanan oleh penyelenggara, verifikasi oleh kurator ----------
  // Harga, batas minggu, dan rekening tujuan. open=false: pembayaran belum dibuka.
  async getSorotanInfo() {
    if (USE_MOCK) { await jeda(200); return SOROTAN_MOCK_INFO; }
    return kkb('/api/sorotan/info');
  },

  // Status Sorotan satu acara milik saya: { featured, featured_until, featured_paused_since,
  //   max_weeks, event_end, slot_available, open_order, history }
  async getSorotanAcara(eventId) {
    if (USE_MOCK) {
      await jeda(300);
      const e = eventsMock().find((x) => x.id === eventId);
      if (!e) throw new ApiError('Acara tidak ditemukan', 404);
      const semua = mockState.pesananSorotan.filter((o) => o.event_id === eventId).map((o) => pesananMock(o.id)).reverse();
      const aktif = !!e.featured_until && e.featured_until >= keISO(new Date());
      return {
        event_id: eventId, event_status: e.status, featured: e.featured,
        featured_until: aktif ? e.featured_until : null, featured_paused_since: e.featured_paused_since || null,
        ...jendelaSorotan(e), slot_available: true,
        open_order: semua.find((o) => PESANAN_BERJALAN.includes(o.status)) || null,
        history: semua.filter((o) => !PESANAN_BERJALAN.includes(o.status)),
      };
    }
    return kkb(`/api/events/${eventId}/sorotan`, { auth: true });
  },

  async pesanSorotan(eventId, weeks) {
    if (USE_MOCK) {
      await jeda(500);
      if (mockState.user?.role === 'curator') throw new ApiError('Kurator tidak bisa memesan Sorotan', 403);
      const acara = eventsMock().find((x) => x.id === eventId) || {};
      const { max_weeks, event_end } = jendelaSorotan(acara);
      if (!max_weeks) throw new ApiError('Acara sudah selesai, Sorotan tidak bisa dipasang', 409);
      if (weeks > max_weeks) {
        throw new ApiError(`Acara selesai ${event_end}, jadi Sorotan paling lama ${max_weeks} minggu`, 422);
      }
      const kode = 1 + Math.floor(Math.random() * 999);
      const sekarang = new Date();
      const o = {
        id: `srt_${Date.now()}`, event_id: eventId, weeks, price_per_week: SOROTAN_MOCK_INFO.price_per_week,
        unique_code: kode, amount: weeks * SOROTAN_MOCK_INFO.price_per_week + kode, status: 'awaiting_payment',
        sender_name: null, transfer_note: null, decision_note: null, featured_until: null,
        user_display: mockState.user?.display_name || 'Penyelenggara', event_name_saved: acara.name,
        expires_at: new Date(sekarang.getTime() + 24 * 3600 * 1000).toISOString(), created_at: sekarang.toISOString(),
      };
      mockState.pesananSorotan.push(o);
      return pesananMock(o.id);
    }
    return kkb(`/api/events/${eventId}/sorotan-orders`, { method: 'POST', body: { weeks }, auth: true });
  },

  // data: { sender_name, note }
  async konfirmasiTransfer(orderId, data) {
    if (USE_MOCK) {
      await jeda(500);
      const o = mockState.pesananSorotan.find((x) => x.id === orderId);
      if (!o || pesananMock(orderId).status !== 'awaiting_payment') throw new ApiError('Pesanan ini tidak sedang menunggu pembayaran', 409);
      Object.assign(o, { status: 'awaiting_verification', sender_name: data.sender_name, transfer_note: data.note || null });
      return pesananMock(orderId);
    }
    return kkb(`/api/sorotan-orders/${orderId}/paid`, { method: 'POST', body: data, auth: true });
  },

  async batalkanSorotan(orderId) {
    if (USE_MOCK) {
      await jeda(300);
      const o = mockState.pesananSorotan.find((x) => x.id === orderId);
      if (o) o.status = 'cancelled';
      return pesananMock(orderId);
    }
    return kkb(`/api/sorotan-orders/${orderId}/cancel`, { method: 'POST', auth: true });
  },

  // Kurator: pesanan yang sudah dikonfirmasi transfer dan menunggu dicocokkan dengan mutasi rekening
  async getAntreanSorotan() {
    if (USE_MOCK) {
      await jeda();
      return { items: mockState.pesananSorotan.filter((o) => o.status === 'awaiting_verification').map((o) => pesananMock(o.id)) };
    }
    return kkb('/api/sorotan-queue', { auth: true });
  },

  // keputusan: { decision: 'approved' | 'rejected', reason }
  async putuskanSorotan(orderId, keputusan) {
    if (USE_MOCK) {
      await jeda(400);
      if (keputusan.decision === 'rejected' && !keputusan.reason?.trim()) {
        throw new ApiError('Alasan wajib diisi saat menolak (mis. dana belum masuk)', 422);
      }
      const o = mockState.pesananSorotan.find((x) => x.id === orderId);
      if (keputusan.decision === 'approved' && mockState.acaraDihapus.has(o.event_id)) {
        throw new ApiError('Acara sudah dihapus. Tolak pesanan ini dan kembalikan dananya.', 409);
      }
      let until = null;
      if (keputusan.decision === 'approved') until = (await ApiService.featureEvent(o.event_id, o.weeks)).featured_until;
      Object.assign(o, { status: keputusan.decision, decision_note: keputusan.reason || null, featured_until: until });
      return pesananMock(orderId);
    }
    return kkb(`/api/sorotan-queue/${orderId}/decision`, { method: 'POST', body: keputusan, auth: true });
  },

  // Beranda: acara Sorotan yang sedang aktif, urut dari yang paling dekat tanggalnya
  async getAcaraSorotan() {
    if (USE_MOCK) {
      await jeda(300);
      const hariIni = keISO(new Date());
      const items = eventsMock()
        .filter((e) => e.status === 'published' && e.featured && e.end_date >= hariIni)
        .sort((a, b) => a.start_date.localeCompare(b.start_date));
      return { items };
    }
    return kkb('/api/events/featured');
  },

  // ---------- Kurasi (khusus kurator) ----------
  // Kiriman berstatus in_review, urut dari yang paling lama menunggu
  async getReviewQueue() {
    if (USE_MOCK) {
      await jeda();
      return { items: mockState.antrean.filter((s) => s.status === 'in_review') };
    }
    return kkb('/api/review-queue', { auth: true });
  },

  async getSubmission(id) {
    if (USE_MOCK) {
      await jeda();
      const s = mockState.antrean.find((x) => x.id === id) || mockState.submissions.find((x) => x.id === id);
      if (!s) throw new ApiError('Kiriman tidak ditemukan', 404);
      return s;
    }
    return kkb(`/api/submissions/${id}`, { auth: true });
  },

  // keputusan: { decision: 'published' | 'needs_revision' | 'rejected', reason,
  //              use_tidied_body, duplicate_resolution: { kind: 'distinct' | 'linked' | 'duplicate', story_id } }
  async decideSubmission(id, keputusan) {
    if (USE_MOCK) {
      await jeda(500);
      const s = mockState.antrean.find((x) => x.id === id);
      if (!s) throw new ApiError('Kiriman tidak ditemukan', 404);
      if (keputusan.decision !== 'published' && !keputusan.reason?.trim()) {
        throw new ApiError('Alasan wajib diisi untuk tolak atau minta revisi', 422);
      }
      const decision = keputusan.duplicate_resolution?.kind === 'duplicate' && keputusan.decision === 'published'
        ? 'rejected' : keputusan.decision;
      s.status = decision;
      s.review = { decision, reason: keputusan.reason, decided_at: new Date().toISOString() };
      return s;
    }
    return kkb(`/api/review-queue/${id}/decision`, { method: 'POST', body: keputusan, auth: true });
  },

  // Minta AI memproses ulang kiriman (misal waktu mesin AI sempat mati)
  async retryAi(id) {
    if (USE_MOCK) { await jeda(300); return { id, ai_status: 'queued' }; }
    return kkb(`/api/review-queue/${id}/ai-retry`, { method: 'POST', auth: true });
  },

  // ============================================================
  // 3a. Open-Meteo: prakiraan cuaca di lokasi dan tanggal acara
  //     GET {OPEN_METEO_BASE_URL}/forecast?latitude&longitude&daily&start_date&end_date
  //     Hanya tersedia untuk hari ini s.d. 15 hari ke depan.
  // ============================================================
  async getCuacaAcara({ lat, lon, date }) {
    if (USE_MOCK || !OPEN_METEO_BASE_URL) {
      await jeda(300);
      return { ...mock.cuaca, sumber: 'contoh' };
    }
    const data = await luar(OPEN_METEO_BASE_URL, '/forecast', {
      params: {
        latitude: lat,
        longitude: lon,
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone: 'Asia/Jakarta',
        start_date: date,
        end_date: date,
      },
    });
    return keCuaca(data);
  },

  // ============================================================
  // 3b. Jelajah Rute: Katalog Tempat
  //     GET {JELAJAH_RUTE_BASE_URL}/places
  // ============================================================
  // Seluruh katalog (sudah diterjemahkan ke bentuk kita). Disimpan 10 menit di memori.
  getKatalogTempat() {
    return katalogTempat();
  },

  // Tempat dalam radius_km dari sebuah titik, urut dari yang terdekat.
  // Kalau titik tidak ada (misalnya kisah tanpa lokasi), pakai tempat di kecamatan yang sama.
  async getTempatSekitar({ lat, lon, region_code, radius_km = 5, limit = 3 }) {
    const semua = await katalogTempat();
    const items = lat != null && lon != null
      ? tempatTerdekat(semua, lat, lon, radius_km)
      : semua.filter((t) => region_code && t.region_code === region_code);
    return { items: items.slice(0, limit), sumber: sumberTempat() };
  },

  // Tempat yang berkaitan dengan sebuah kisah: { lokasi, lain, judulLain, dariKecamatan, sumber }.
  // Aturannya ada di tempatUntukKisah (utils/lokasi.js).
  async getTempatKisah(kisah) {
    const semua = await katalogTempat();
    return { ...tempatUntukKisah(semua, kisah), sumber: sumberTempat() };
  },

  // ============================================================
  // 4a. SIGAP Direktori Faskes: faskes terdekat dari lokasi acara
  //     GET {SIGAP_BASE_URL}/faskes
  //     SIGAP tidak punya filter lokasi, jadi jarak dihitung di sini.
  //     Faskes ditampilkan berapa pun jaraknya (datanya masih sedikit).
  // ============================================================
  async getFaskesSekitar({ lat, lon, limit = 3 }) {
    let mentah;
    if (USE_MOCK || !SIGAP_BASE_URL) {
      await jeda(300);
      mentah = mock.faskes;
    } else {
      const data = await faskesSigap();
      mentah = (data && data.data) || [];
    }
    const items = mentah
      .map(keFaskes)
      .filter((f) => f.lat != null && f.lon != null)
      .map((f) => ({ ...f, jarak_km: jarakKm(lat, lon, f.lat, f.lon) }))
      .sort((a, b) => a.jarak_km - b.jarak_km)
      .slice(0, limit);
    return { items, sumber: sumberSigap() };
  },

  // ============================================================
  // 4b. SIGAP Rute Aman (core domain SIGAP): rute dari lokasi acara ke faskes
  //     POST {SIGAP_BASE_URL}/rute-aman/hitung  body { faskesId, userLat, userLng }
  //     Hasil: rute tercepat vs teraman dengan skor aman 0-100.
  // ============================================================
  async getRuteAman({ faskesId, lat, lon }) {
    if (USE_MOCK || !SIGAP_BASE_URL) {
      await jeda(400);
      // Contoh rute yang sama untuk semua faskes, tujuannya disesuaikan dengan faskes yang dipilih
      const f = mock.faskes.find((x) => x.id === faskesId) || {};
      return {
        ...keRuteAman(mock.rute_aman),
        tujuan: { id: faskesId, nama: f.nama || '', telepon: f.telepon || '' },
        sumber: 'contoh',
      };
    }
    const data = await luar(SIGAP_BASE_URL, '/rute-aman/hitung', {
      method: 'POST',
      body: { faskesId, userLat: lat, userLng: lon },
    });
    const hasil = keRuteAman(data && data.data);
    // SIGAP diam-diam memakai faskes pertama kalau id tidak dikenal; jangan tampilkan rute ke faskes yang salah
    if (hasil.tujuan.id !== faskesId) throw new ApiError('Faskes tidak dikenal SIGAP', 404);
    return { ...hasil, sumber: 'SIGAP' };
  },
};

const sumberSigap = () => (USE_MOCK || !SIGAP_BASE_URL ? 'contoh' : 'SIGAP');

// ------------------------------------------------------------
// Katalog Tempat Jelajah Rute. Datanya jarang berubah, jadi hasilnya
// disimpan sebentar supaya Beranda dan layar detail tidak meminta ulang.
// ------------------------------------------------------------
const UMUR_KATALOG_MS = 10 * 60 * 1000;
const sumberTempat = () => (USE_MOCK || !JELAJAH_RUTE_BASE_URL ? 'contoh' : 'Jelajah Rute');
let katalog = { janji: null, waktu: 0 };

async function ambilKatalogTempat() {
  if (USE_MOCK || !JELAJAH_RUTE_BASE_URL) {
    await jeda(300);
    return mock.tempat.map(keTempat);
  }
  // Maksimal 100 tempat per halaman, jadi ambil halaman berikutnya kalau masih ada
  const semua = [];
  for (let page = 1; page <= 5; page += 1) {
    const data = await luar(JELAJAH_RUTE_BASE_URL, '/places', { params: { limit: 100, page } });
    const isi = (data && data.data) || [];
    semua.push(...isi);
    if (isi.length === 0 || semua.length >= (data.total ?? 0)) break;
  }
  return semua.map(keTempat);
}

function katalogTempat() {
  if (!katalog.janji || Date.now() - katalog.waktu > UMUR_KATALOG_MS) {
    const janji = ambilKatalogTempat().catch((err) => {
      if (katalog.janji === janji) katalog = { janji: null, waktu: 0 }; // gagal: coba lagi lain kali
      throw err;
    });
    katalog = { janji, waktu: Date.now() };
  }
  return katalog.janji;
}

// ------------------------------------------------------------
// Penerjemah (Anti-Corruption Layer kecil):
// bentuk JSON kelompok lain diubah ke bentuk yang dipakai layar kita.
// Kalau kontrak mereka berubah, cukup ubah fungsi di bawah ini.
// ------------------------------------------------------------
// Kode cuaca WMO (dipakai Open-Meteo) -> teks
function teksCuaca(kode) {
  if (kode == null) return null;
  if (kode === 0) return 'Cerah';
  if (kode <= 3) return 'Berawan';
  if (kode <= 48) return 'Berkabut';
  if (kode <= 57) return 'Gerimis';
  if (kode <= 67) return 'Hujan';
  if (kode <= 77) return 'Salju';
  if (kode <= 82) return 'Hujan lokal';
  return 'Badai petir';
}

// Contoh respons Open-Meteo (satu hari):
// { daily: { time: ['2026-12-08'], weather_code: [80], temperature_2m_max: [30.3],
//            temperature_2m_min: [19.8], precipitation_probability_max: [93] } }
function keCuaca(d) {
  const harian = (d && d.daily) || {};
  const ambil = (kunci) => (Array.isArray(harian[kunci]) ? harian[kunci][0] ?? null : null);
  const bulat = (x) => (x == null ? null : Math.round(x));
  return {
    kondisi: teksCuaca(ambil('weather_code')) || '-',
    suhu_min: bulat(ambil('temperature_2m_min')),
    suhu_max: bulat(ambil('temperature_2m_max')),
    peluang_hujan: ambil('precipitation_probability_max'),
    sumber: 'Open-Meteo',
  };
}

// Contoh satu tempat dari Jelajah Rute:
// { id, name, lat, lon, region_code, category: 'air-terjun', outdoor,
//   opening_hours: { mon: ['08:00', '17:00'], ..., sun: null }, photo: { url, credit, license, source } }
const HARI_JELAJAH_RUTE = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // urutan Date.getDay()
function keTempat(p) {
  const jam = p.opening_hours;
  const foto = p.photo && p.photo.url ? p.photo : null;
  return {
    id: p.id,
    nama: p.name,
    kategori: (p.category || '').replace(/-/g, ' '),
    lat: p.lat,
    lon: p.lon,
    region_code: p.region_code,
    outdoor: Boolean(p.outdoor),
    // indeks 0 = Minggu; tiap hari ['08:00', '17:00'] atau null (tutup)
    jam_buka: jam ? HARI_JELAJAH_RUTE.map((h) => (Array.isArray(jam[h]) ? jam[h] : null)) : null,
    foto: foto ? { url: foto.url, kredit: [foto.credit, foto.license].filter(Boolean).join(' · ') } : null,
  };
}

// Contoh satu faskes dari SIGAP:
// { id: 'faskes_3', nama, jenis: 'Rumah Sakit', alamat, lat, lng, telepon, jamBuka: '24 Jam (IGD Siaga)' }
function keFaskes(f) {
  const jam = f.jamBuka || '';
  return {
    id: f.id,
    nama: f.nama || 'Faskes',
    jenis: f.jenis || '',
    alamat: f.alamat || '',
    telepon: f.telepon || '',
    lat: f.lat,
    lon: f.lng, // SIGAP memakai lng
    jam_buka: jam,
    buka_24_jam: /24\s*jam/i.test(jam),
  };
}

// Contoh respons Rute Aman SIGAP (data):
// { tujuanFaskes: { id, nama, telepon }, opsiRute: { tercepat: {...}, teraman: {...} },
//   isSemuaOpsiBerisiko, rekomendasiTindakan }
// Tiap opsi: { label, skorAman, jarakKm, estimasiMenit, bahayaDiJalur: [{ jenis, lokasi }], adaPeringatan, catatan }
function keOpsiRute(o) {
  if (!o) return null;
  return {
    label: o.label || '',
    skor: o.skorAman ?? null,
    jarak_km: o.jarakKm ?? null,
    menit: o.estimasiMenit ?? null,
    peringatan: Boolean(o.adaPeringatan),
    catatan: o.catatan || '',
    bahaya: (o.bahayaDiJalur || []).map((b) => ({ jenis: b.jenis, lokasi: b.lokasi })),
  };
}

function keRuteAman(d) {
  const x = d || {};
  const tujuan = x.tujuanFaskes || {};
  const opsi = x.opsiRute || {};
  return {
    tujuan: { id: tujuan.id, nama: tujuan.nama || '', telepon: tujuan.telepon || '' },
    tercepat: keOpsiRute(opsi.tercepat),
    teraman: keOpsiRute(opsi.teraman),
    semua_berisiko: Boolean(x.isSemuaOpsiBerisiko),
    rekomendasi: x.rekomendasiTindakan || '',
  };
}

export default ApiService;
