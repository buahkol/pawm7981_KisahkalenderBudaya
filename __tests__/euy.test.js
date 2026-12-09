// Uji Euy Points: tingkat kepercayaan (disamakan dengan backend), suara optimistis, dan request API.
import ApiService, { setAuthToken } from '../src/services/ApiService';
import { KKB_BASE_URL } from '../src/config';
import {
  alasanTidakBisaSuara, progresTingkat, suaraBaru, terapkanSuara, tingkatKepercayaan,
} from '../src/utils/euy';

const balas = (status, isi) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof isi === 'string' ? isi : JSON.stringify(isi)),
});

beforeEach(() => {
  global.fetch = jest.fn();
  setAuthToken(null);
});

describe('tingkat kepercayaan', () => {
  test('ambang sama dengan backend', () => {
    expect(tingkatKepercayaan(0)).toEqual({ level: 1, name: 'Pendatang', next_at: 10 });
    expect(tingkatKepercayaan(-3).level).toBe(1);
    expect(tingkatKepercayaan(10)).toEqual({ level: 2, name: 'Warga', next_at: 50 });
    expect(tingkatKepercayaan(149).name).toBe('Penutur');
    expect(tingkatKepercayaan(400)).toEqual({ level: 5, name: 'Sesepuh', next_at: null });
  });

  test('progres menuju tingkat berikutnya', () => {
    expect(progresTingkat(30, tingkatKepercayaan(30))).toBeCloseTo(0.5);
    expect(progresTingkat(500, tingkatKepercayaan(500))).toBe(1);
  });
});

describe('suara', () => {
  test('tekan tombol yang sama mencabut suara', () => {
    expect(suaraBaru(0, 1)).toBe(1);
    expect(suaraBaru(1, 1)).toBe(0);
    expect(suaraBaru(1, -1)).toBe(-1);
  });

  test('terapkanSuara memindahkan hitungan', () => {
    const k = { upvotes: 3, downvotes: 1, my_vote: 1 };
    expect(terapkanSuara(k, -1)).toMatchObject({ upvotes: 2, downvotes: 2, score: 0, my_vote: -1 });
    expect(terapkanSuara(k, 0)).toMatchObject({ upvotes: 2, downvotes: 1, score: 1, my_vote: 0 });
    expect(terapkanSuara({}, 1)).toMatchObject({ upvotes: 1, downvotes: 0, score: 1 });
  });

  test('alasan tombol suara dimatikan', () => {
    const fmt = (iso) => iso.slice(0, 10);
    const kisah = { author_id: 'usr_a' };
    expect(alasanTidakBisaSuara(kisah, { id: 'usr_a', can_vote: true }, fmt)).toMatch(/sendiri/);
    expect(alasanTidakBisaSuara(kisah, { id: 'usr_b', can_vote: true }, fmt)).toBeNull();
    expect(alasanTidakBisaSuara(kisah, { id: 'usr_b' }, fmt)).toBeNull(); // sesi lama tanpa can_vote
    expect(alasanTidakBisaSuara(kisah, { id: 'usr_b', can_vote: false, vote_allowed_from: '2026-12-24T03:00:00+00:00' }, fmt))
      .toBe('Akun baru bisa memberi suara setelah berumur 14 hari mulai 2026-12-24');
  });

  test('error akun terlalu baru menampilkan pesan dari backend', async () => {
    setAuthToken('t');
    fetch.mockResolvedValueOnce(balas(403, {
      detail: { code: 'account_too_new', message: 'Akun baru bisa memberi suara setelah berumur 14 hari' },
    }));
    await expect(ApiService.voteStory('sty_1', 1)).rejects.toMatchObject({
      status: 403, message: 'Akun baru bisa memberi suara setelah berumur 14 hari',
    });
  });

  test('voteStory mengirim PUT dengan token', async () => {
    setAuthToken('t');
    fetch.mockResolvedValueOnce(balas(200, { story_id: 'sty_1', my_vote: 1, upvotes: 1, downvotes: 0, score: 1 }));
    const hasil = await ApiService.voteStory('sty_1', 1);
    const [url, opsi] = fetch.mock.calls[0];
    expect(url).toBe(`${KKB_BASE_URL}/api/stories/sty_1/vote`);
    expect(opsi.method).toBe('PUT');
    expect(opsi.headers.Authorization).toBe('Bearer t');
    expect(JSON.parse(opsi.body)).toEqual({ value: 1 });
    expect(hasil.score).toBe(1);
  });

  test('getUserProfile membaca profil publik', async () => {
    fetch.mockResolvedValueOnce(balas(200, { id: 'usr_1', euy_points: 12 }));
    expect((await ApiService.getUserProfile('usr_1')).euy_points).toBe(12);
    expect(fetch.mock.calls[0][0]).toBe(`${KKB_BASE_URL}/api/users/usr_1`);
  });
});
