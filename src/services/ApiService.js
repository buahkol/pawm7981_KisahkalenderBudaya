// ============================================================
// ApiService.js
// SATU-SATUNYA file yang tahu alamat API. Layar (screens) cukup
// memanggil fungsi di sini, misalnya ApiService.getStories().
//
// Isi:
//   1. Helper request (fetch + token + timeout + pesan error)
//   2. API Kisah & Kalender Budaya (backend kita),
//      termasuk fitur kurator: antrean kurasi dan kelola acara
//   3. API Jelajah Rute  (cuaca di lokasi acara)
//   4. API SIGAP         (fasilitas kesehatan terdekat dari acara)
//   5. Data mock untuk mode USE_MOCK
// ============================================================
import {
  USE_MOCK, KKB_BASE_URL, JELAJAH_RUTE_BASE_URL, SIGAP_BASE_URL, REQUEST_TIMEOUT,
} from '../config';
import mock from '../mock/data.json';
import { dariISO, keISO, tambahHari } from '../utils/tanggal';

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

// Ubah isi error FastAPI menjadi kalimat yang bisa ditampilkan
function bacaPesanError(data, status) {
  const d = data && data.detail;
  if (typeof d === 'string') return { pesan: d, rincian: [] };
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
async function request(baseUrl, path, { method = 'GET', body, params, auth = false } = {}) {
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
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Cek internet atau alamat API.', 0);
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

// Pura-pura menunggu jaringan di mode mock, supaya loading terlihat
const jeda = (ms = 400) => new Promise((r) => setTimeout(r, ms));

// ============================================================
// 5. Mock (dipakai kalau USE_MOCK = true)
// ============================================================
const mockState = {
  saved: new Set(['sty_seed01']),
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
};

// Tanggal acara mock dihitung dari hari ini supaya kalender selalu ada isinya
function eventsMock() {
  const hariIni = new Date();
  const bawaan = mock.events.map((e) => {
    const mulai = tambahHari(hariIni, e.offset_days);
    return {
      ...e,
      start_date: keISO(mulai),
      end_date: keISO(tambahHari(mulai, e.duration_days)),
    };
  });
  return [...bawaan, ...mockState.acaraBaru]
    .filter((e) => !mockState.acaraDihapus.has(e.id))
    .map((e) => ({ status: 'published', ...e, ...(mockState.acaraDiubah[e.id] || {}) }))
    .map((e) => ({ ...e, featured: !!e.featured_until && e.featured_until >= keISO(new Date()) }));
}

// Bentuk data form acara -> bentuk acara yang dikembalikan backend (untuk mode mock)
function acaraDariForm(data) {
  const { lat, lon, ...lain } = data;
  return { ...lain, location: { lat, lon } };
}

function namaWilayah(code) {
  const r = mock.region_codes.find((x) => x.code === code);
  return r ? r.name : code;
}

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
      return { access_token: 'token-mock', user: mockState.user };
    }
    return kkb('/api/auth/login', { method: 'POST', body: { email, password } });
  },

  async register({ email, password, display_name }) {
    if (USE_MOCK) {
      await jeda();
      mockState.user = {
        id: 'usr_mock', email, display_name, role: 'contributor', home_region_code: null, published_count: 0,
      };
      return { access_token: 'token-mock', user: mockState.user };
    }
    return kkb('/api/auth/register', { method: 'POST', body: { email, password, display_name } });
  },

  async getMe() {
    if (USE_MOCK) return mockState.user;
    return kkb('/api/me', { auth: true });
  },

  // ---------- Kisah ----------
  // params: { q, type, region_code, sort: 'popular' | 'latest', limit, offset }
  async getStories(params = {}) {
    if (USE_MOCK) {
      await jeda();
      let items = mock.stories.map(({ body, sources, related_story_ids, ...ringkas }) => ringkas);
      if (params.type) items = items.filter((s) => s.type === params.type);
      if (params.q) {
        const q = params.q.toLowerCase();
        items = items.filter((s) => (s.title + s.summary).toLowerCase().includes(q));
      }
      items.sort((a, b) => b.popularity - a.popularity);
      return { total: items.length, items };
    }
    return kkb('/api/stories', { params: { sort: 'popular', ...params } });
  },

  async getStory(id) {
    if (USE_MOCK) {
      await jeda();
      const s = mock.stories.find((x) => x.id === id);
      if (!s) throw new ApiError('Kisah tidak ditemukan', 404);
      return { ...s, saved_by_me: mockState.saved.has(id) };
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

  async getSavedStories() {
    if (USE_MOCK) {
      await jeda();
      const items = mock.stories.filter((s) => mockState.saved.has(s.id));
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
  // data: { region_code, type, title, body, sources: [{kind, url_or_ref}], oral_knowledge }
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
    return kkb(`/api/submissions/${id}/submit`, { method: 'POST', auth: true });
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

  // ---------- Kalender acara ----------
  // from, to: 'YYYY-MM-DD'
  async getEvents({ from, to }) {
    if (USE_MOCK) {
      await jeda();
      const items = eventsMock()
        .filter((e) => e.status === 'published' && e.end_date >= from && e.start_date <= to)
        .sort((a, b) => a.start_date.localeCompare(b.start_date));
      return { from, to, items };
    }
    const data = await kkb('/api/events', { params: { from, to } });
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
  //         location_text, setting, expected_attendance, recurrence, source_url }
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
      // Perubahan dari penyelenggara (bukan kurator) dicek ulang kurator
      const tinjauUlang = mockState.user?.role !== 'curator' ? { status: 'in_review', review_note: null } : {};
      mockState.acaraDiubah[id] = { ...(mockState.acaraDiubah[id] || {}), ...acaraDariForm(data), ...tinjauUlang };
      return eventsMock().find((x) => x.id === id);
    }
    return kkb(`/api/events/${id}`, { method: 'PATCH', body: data, auth: true });
  },

  async deleteEvent(id) {
    if (USE_MOCK) { await jeda(300); mockState.acaraDihapus.add(id); return null; }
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

  // Kurator: acara ajuan pengguna yang menunggu keputusan
  async getEventQueue() {
    if (USE_MOCK) { await jeda(); return { items: eventsMock().filter((e) => e.status === 'in_review') }; }
    return kkb('/api/event-queue', { auth: true });
  },

  // keputusan: { decision: 'published' | 'rejected', reason, expected_attendance }
  async decideEvent(id, keputusan) {
    if (USE_MOCK) {
      await jeda(400);
      if (keputusan.decision === 'rejected' && !keputusan.reason?.trim()) {
        throw new ApiError('Alasan wajib diisi saat menolak', 422);
      }
      const perubahan = { status: keputusan.decision, review_note: keputusan.reason || null };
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
      const decision = keputusan.duplicate_resolution?.kind === 'duplicate' ? 'rejected' : keputusan.decision;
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
  // 3. Jelajah Rute: prakiraan cuaca di lokasi dan tanggal acara
  //    GET {JELAJAH_RUTE_BASE_URL}/weather?lat&lon&date
  // ============================================================
  async getCuacaAcara({ lat, lon, date }) {
    if (USE_MOCK || !JELAJAH_RUTE_BASE_URL) {
      await jeda(300);
      return { ...mock.cuaca, sumber: 'contoh' };
    }
    const data = await request(JELAJAH_RUTE_BASE_URL, '/weather', { params: { lat, lon, date } });
    return keCuaca(data);
  },

  // ============================================================
  // 4. SIGAP: fasilitas kesehatan di sekitar lokasi acara
  //    GET {SIGAP_BASE_URL}/api/faskes?lat&lon&radius_m
  // ============================================================
  async getFaskesSekitar({ lat, lon, radius_m = 2000 }) {
    if (USE_MOCK || !SIGAP_BASE_URL) {
      await jeda(300);
      return { items: mock.faskes, sumber: 'contoh' };
    }
    const data = await request(SIGAP_BASE_URL, '/api/faskes', { params: { lat, lon, radius_m } });
    return { items: keFaskes(data), sumber: 'SIGAP' };
  },
};

// ------------------------------------------------------------
// Penerjemah (Anti-Corruption Layer kecil):
// bentuk JSON kelompok lain diubah ke bentuk yang dipakai layar kita.
// Kalau kontrak mereka berubah, cukup ubah fungsi di bawah ini.
// ------------------------------------------------------------
// Kode cuaca WMO (dipakai Open-Meteo, sumber data Jelajah Rute) -> teks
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

// Contoh respons Jelajah Rute:
// { date, precipitation_probability, precipitation_mm, temp_min, temp_max, weather_code, source }
function keCuaca(d) {
  const x = (d && (d.forecast || d.data || d)) || {};
  return {
    kondisi: x.summary || x.condition || teksCuaca(x.weather_code) || '-',
    suhu_min: x.temp_min ?? x.temperature_min ?? null,
    suhu_max: x.temp_max ?? x.temperature_max ?? null,
    peluang_hujan: x.precipitation_probability ?? x.rain_probability ?? null,
    sumber: 'Jelajah Rute',
  };
}

function keFaskes(d) {
  const list = Array.isArray(d) ? d : (d && (d.items || d.data)) || [];
  return list.map((f, i) => ({
    id: f.id || String(i),
    nama: f.nama || f.name || 'Faskes',
    jenis: f.jenis || f.type || '',
    jarak_m: f.jarak_m ?? f.distance_m ?? null,
    buka_24_jam: Boolean(f.buka_24_jam ?? f.open_24h),
    jam_buka: f.jam_buka || f.opening_hours || '',
  }));
}

export default ApiService;
