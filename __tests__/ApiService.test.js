// Uji ApiService tanpa jaringan: fetch diganti tiruan, jadi yang diuji adalah cara aplikasi
// menyusun request dan menangani balasan (error, retry, timeout, 401, cache).
import ApiService, { ApiError, setAuthToken, setOnUnauthorized } from '../src/services/ApiService';
import { KKB_BASE_URL } from '../src/config';

const balas = (status, isi) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof isi === 'string' ? isi : JSON.stringify(isi)),
});

beforeEach(() => {
  global.fetch = jest.fn();
  setAuthToken(null);
  setOnUnauthorized(null);
});

describe('menyusun request', () => {
  test('parameter kosong tidak dikirim dan token dikirim sebagai Bearer', async () => {
    setAuthToken('token-uji');
    fetch.mockResolvedValueOnce(balas(200, { id: 'sty_1', title: 'Sangkuriang' }));
    await ApiService.getStory('sty_1');
    const [url, opsi] = fetch.mock.calls[0];
    expect(url).toBe(`${KKB_BASE_URL}/api/stories/sty_1`);
    expect(opsi.headers.Authorization).toBe('Bearer token-uji');

    fetch.mockResolvedValueOnce(balas(200, { total: 0, items: [] }));
    await ApiService.getStories({ q: '', type: 'legenda', cultural_region: 'reg_bandung_kota' });
    expect(fetch.mock.calls[1][0]).toBe(
      `${KKB_BASE_URL}/api/stories?sort=popular&type=legenda&cultural_region=reg_bandung_kota`,
    );
  });

  test('getEvents meneruskan filter wilayah dan membuang acara ganda', async () => {
    const acara = { id: 'evt_1', name: 'Pameran Wayang Golek' };
    fetch.mockResolvedValueOnce(balas(200, { items: [acara, acara, { id: 'evt_2' }] }));
    const hasil = await ApiService.getEvents({ from: '2026-12-07', to: '2026-12-13', cultural_region: 'reg_bandung_kota' });
    expect(fetch.mock.calls[0][0]).toContain('from=2026-12-07&to=2026-12-13&cultural_region=reg_bandung_kota');
    expect(hasil.items.map((e) => e.id)).toEqual(['evt_1', 'evt_2']);
  });
});

describe('profil', () => {
  test('updateProfil mengirim PATCH /api/me dan mengembalikan user terbaru', async () => {
    setAuthToken('t');
    const user = { id: 'usr_1', display_name: 'Nama Baru', home_region_code: null };
    fetch.mockResolvedValueOnce(balas(200, user));
    expect(await ApiService.updateProfil({ display_name: 'Nama Baru', home_region_code: null })).toEqual(user);
    const [url, opsi] = fetch.mock.calls[0];
    expect(url).toBe(`${KKB_BASE_URL}/api/me`);
    expect(opsi.method).toBe('PATCH');
    expect(JSON.parse(opsi.body)).toEqual({ display_name: 'Nama Baru', home_region_code: null });
  });

  test('gantiKataSandi: 204 tanpa isi berhasil, 403 diteruskan sebagai error', async () => {
    setAuthToken('t');
    fetch.mockResolvedValueOnce(balas(204, ''));
    await expect(ApiService.gantiKataSandi('lama-12345', 'baru-12345')).resolves.toBeNull();
    expect(fetch.mock.calls[0][0]).toBe(`${KKB_BASE_URL}/api/me/password`);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ old_password: 'lama-12345', new_password: 'baru-12345' });

    fetch.mockResolvedValueOnce(balas(403, { detail: 'Kata sandi lama salah' }));
    await expect(ApiService.gantiKataSandi('salah-123', 'baru-12345')).rejects.toMatchObject({ status: 403 });
  });
});

describe('menangani error', () => {
  test('error validasi 422 dari FastAPI jadi pesan yang bisa dibaca', async () => {
    setAuthToken('t');
    fetch.mockResolvedValueOnce(balas(422, { detail: [{ loc: ['body', 'title'], msg: 'Field required' }] }));
    const err = await ApiService.submitStory({}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(422);
    expect(err.message).toBe('title: Field required');
  });

  test('429 berupa halaman HTML nginx: pesan ramah dan tidak diulang', async () => {
    fetch.mockResolvedValue(balas(429, '<html>429 Too Many Requests</html>'));
    const err = await ApiService.getStories().catch((e) => e);
    expect(err.status).toBe(429);
    expect(err.message).toMatch(/Terlalu banyak permintaan/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('401 pada request ber-token memanggil logout otomatis', async () => {
    const logout = jest.fn();
    setOnUnauthorized(logout);
    setAuthToken('kedaluwarsa');
    fetch.mockResolvedValueOnce(balas(401, { detail: 'Token tidak valid' }));
    await expect(ApiService.getMySubmissions()).rejects.toMatchObject({ status: 401 });
    expect(logout).toHaveBeenCalledTimes(1);
  });
});

describe('ketahanan: retry dan timeout', () => {
  test('GET yang gagal karena jaringan dicoba sekali lagi', async () => {
    fetch
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(balas(200, { total: 1, items: [{ id: 'sty_1' }] }));
    const hasil = await ApiService.getStories();
    expect(hasil.items).toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('GET yang tetap gagal setelah diulang memberi pesan koneksi (status 0)', async () => {
    fetch.mockRejectedValue(new TypeError('Network request failed'));
    const err = await ApiService.getStories().catch((e) => e);
    expect(err.status).toBe(0);
    expect(err.message).toMatch(/Tidak bisa terhubung/);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('503 dari Cloudflare diulang, lalu berhasil', async () => {
    fetch
      .mockResolvedValueOnce(balas(503, '<html>Service Unavailable</html>'))
      .mockResolvedValueOnce(balas(200, { items: [] }));
    await expect(ApiService.getEvents({ from: '2026-12-07', to: '2026-12-13' })).resolves.toMatchObject({ items: [] });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test('POST tidak diulang supaya kiriman tidak tercatat dua kali', async () => {
    setAuthToken('t');
    fetch.mockRejectedValue(new TypeError('Network request failed'));
    await expect(ApiService.submitStory({ title: 'x' })).rejects.toMatchObject({ status: 0 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('layanan lain (Open-Meteo) dibatalkan setelah 5 detik, diulang sekali, lalu pesan timeout', async () => {
    jest.useFakeTimers();
    try {
      // fetch tiruan yang tidak pernah menjawab, hanya gagal kalau dibatalkan (AbortController)
      fetch.mockImplementation((url, { signal }) => new Promise((_, tolak) => {
        signal.addEventListener('abort', () => tolak(new Error('aborted')));
      }));
      const janji = ApiService.getCuacaAcara({ lat: -6.9, lon: 107.6, date: '2026-12-10' }).catch((e) => e);
      await jest.advanceTimersByTimeAsync(5000); // percobaan pertama habis waktu
      await jest.advanceTimersByTimeAsync(600); // jeda sebelum mencoba lagi
      await jest.advanceTimersByTimeAsync(5000); // percobaan kedua habis waktu
      const err = await janji;
      expect(err.status).toBe(0);
      expect(err.message).toMatch(/terlalu lama/);
      expect(fetch).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('cache data rujukan', () => {
  test('daftar wilayah budaya cukup diambil sekali dalam 5 menit', async () => {
    fetch.mockResolvedValue(balas(200, { items: [{ id: 'reg_bandung_kota', name: 'Bandung Kota' }] }));
    const a = await ApiService.getRegions();
    const b = await ApiService.getRegions();
    expect(a.items[0].name).toBe('Bandung Kota');
    expect(b).toEqual(a);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
