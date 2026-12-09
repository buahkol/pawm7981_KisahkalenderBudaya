// Uji kompres foto profil: kualitas diturunkan sampai <= 500 KB, potong persegi di tengah, alamat foto.
import { BATAS_FOTO, kotakTengah, pilihKualitas, ukuranBase64 } from '../src/utils/fotoProfil';
import { alamatFoto } from '../src/components/FotoProfil';
import ApiService, { setAuthToken } from '../src/services/ApiService';
import { KKB_BASE_URL } from '../src/config';

jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));

// base64 tiruan dengan ukuran byte tertentu
const b64 = (bytes) => 'A'.repeat(Math.ceil(bytes / 3) * 4);

describe('ukuran dan kualitas', () => {
  test('ukuranBase64 menghitung byte asli', () => {
    expect(ukuranBase64('QUJD')).toBe(3);
    expect(ukuranBase64('QUI=')).toBe(2);
    expect(ukuranBase64('QQ==')).toBe(1);
  });

  test('kualitas turun sampai muat di 500 KB', async () => {
    // kualitas 0.85 -> 900 KB, 0.75 -> 650 KB, 0.65 -> 420 KB
    const ukuran = { 0.85: 900, 0.75: 650, 0.65: 420 };
    const simpan = jest.fn(async (q) => ({ base64: b64(ukuran[q] * 1024) }));
    const hasil = await pilihKualitas(simpan);
    expect(simpan.mock.calls.map(([q]) => q)).toEqual([0.85, 0.75, 0.65]);
    expect(hasil.kualitas).toBe(0.65);
    expect(hasil.ukuran).toBeLessThanOrEqual(BATAS_FOTO);
  });

  test('foto kecil langsung memakai kualitas tertinggi', async () => {
    const simpan = jest.fn(async () => ({ base64: b64(120 * 1024) }));
    expect((await pilihKualitas(simpan)).kualitas).toBe(0.85);
    expect(simpan).toHaveBeenCalledTimes(1);
  });

  test('tidak pernah muat: null', async () => {
    expect(await pilihKualitas(async () => ({ base64: b64(600 * 1024) }))).toBeNull();
  });
});

test('kotakTengah memotong persegi di tengah', () => {
  expect(kotakTengah(4000, 3000)).toEqual({ originX: 500, originY: 0, width: 3000, height: 3000 });
  expect(kotakTengah(1080, 1920)).toEqual({ originX: 0, originY: 420, width: 1080, height: 1080 });
});

test('alamatFoto menambahkan host backend untuk path relatif', () => {
  expect(alamatFoto('/api/users/usr_1/avatar?v=1')).toBe(`${KKB_BASE_URL}/api/users/usr_1/avatar?v=1`);
  expect(alamatFoto('data:image/jpeg;base64,AAA')).toBe('data:image/jpeg;base64,AAA');
  expect(alamatFoto(null)).toBeNull();
});

test('unggahFotoProfil mengirim PUT /api/me/avatar', async () => {
  setAuthToken('t');
  global.fetch = jest.fn().mockResolvedValue({
    ok: true, status: 200, text: async () => JSON.stringify({ avatar_url: '/api/users/u/avatar?v=1' }),
  });
  await ApiService.unggahFotoProfil('QUJD');
  const [url, opsi] = fetch.mock.calls[0];
  expect(url).toBe(`${KKB_BASE_URL}/api/me/avatar`);
  expect(opsi.method).toBe('PUT');
  expect(JSON.parse(opsi.body)).toEqual({ image_base64: 'QUJD' });
});
