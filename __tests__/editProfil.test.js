// Uji layar Edit Profil: validasi di app, data yang dikirim, dan pesan saat kata sandi lama salah.
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import EditProfilScreen from '../src/screens/EditProfilScreen';
import { ApiError } from '../src/services/ApiService';

const mockUpdateProfil = jest.fn();
const mockGantiKataSandi = jest.fn();
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }) }));
jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 'warga@test.id', display_name: 'Warga Lama', home_region_code: '32.04.32' },
    updateProfil: mockUpdateProfil,
    gantiKataSandi: mockGantiKataSandi,
  }),
}));
jest.mock('../src/services/ApiService', () => {
  class ApiError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }
  return {
    __esModule: true,
    ApiError,
    default: {
      searchRegionCodes: jest.fn(),
      wilayah: (c) => (c ? { code: c, name: `Kec ${c}`, kabkota: 'Kabupaten Uji' } : null),
    },
  };
});

const navigation = { goBack: jest.fn() };

beforeEach(() => jest.clearAllMocks());

test('menyimpan nama baru dan menghapus kecamatan asal', async () => {
  mockUpdateProfil.mockResolvedValueOnce({});
  await render(<EditProfilScreen navigation={navigation} />);
  // kecamatan tersimpan tampil lengkap dengan kabupaten/kotanya (R5)
  expect(screen.getByText('Kec 32.04.32, Kabupaten Uji')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Nama tampilan'), '  Warga Baru ');
  await fireEvent.press(screen.getByLabelText('Hapus kecamatan asal'));
  await fireEvent.press(screen.getByText('Simpan Profil'));

  await waitFor(() => expect(mockUpdateProfil).toHaveBeenCalledWith({ display_name: 'Warga Baru', home_region_code: null }));
  await waitFor(() => expect(navigation.goBack).toHaveBeenCalled());
});

test('nama terlalu pendek ditolak tanpa memanggil backend', async () => {
  await render(<EditProfilScreen navigation={navigation} />);
  await fireEvent.changeText(screen.getByLabelText('Nama tampilan'), ' a ');
  await fireEvent.press(screen.getByText('Simpan Profil'));
  expect(await screen.findByText('Nama 2 sampai 60 karakter')).toBeTruthy();
  expect(mockUpdateProfil).not.toHaveBeenCalled();
});

test('ganti kata sandi: validasi lokal lalu pesan khusus kalau sandi lama salah', async () => {
  await render(<EditProfilScreen navigation={navigation} />);
  await fireEvent.changeText(screen.getByLabelText('Kata sandi sekarang'), 'lama-12345');
  await fireEvent.changeText(screen.getByLabelText('Kata sandi baru'), 'baru-12345');
  await fireEvent.changeText(screen.getByLabelText('Ulangi kata sandi baru'), 'beda-12345');
  await fireEvent.press(screen.getAllByText('Ganti Kata Sandi')[1]); // [0] judul bagian, [1] tombol
  expect(await screen.findByText('Kata sandi tidak sama')).toBeTruthy();
  expect(mockGantiKataSandi).not.toHaveBeenCalled();

  mockGantiKataSandi.mockRejectedValueOnce(new ApiError('Kata sandi lama salah', 403));
  await fireEvent.changeText(screen.getByLabelText('Ulangi kata sandi baru'), 'baru-12345');
  await fireEvent.press(screen.getAllByText('Ganti Kata Sandi')[1]);
  await waitFor(() => expect(screen.getByText('Kata sandi lama salah')).toBeTruthy());
  expect(mockGantiKataSandi).toHaveBeenCalledWith('lama-12345', 'baru-12345');
});

test('kolom kata sandi dibatasi 128 karakter seperti backend (R3)', async () => {
  await render(<EditProfilScreen navigation={navigation} />);
  for (const label of ['Kata sandi sekarang', 'Kata sandi baru', 'Ulangi kata sandi baru']) {
    expect(screen.getByLabelText(label).props.maxLength).toBe(128);
  }
});
