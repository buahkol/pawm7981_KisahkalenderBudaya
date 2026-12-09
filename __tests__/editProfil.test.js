// Uji layar Edit Profil: validasi di app, data yang dikirim, dan pesan saat kata sandi lama salah.
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import EditProfilScreen from '../src/screens/EditProfilScreen';
import ApiService, { ApiError } from '../src/services/ApiService';

const mockUpdateProfil = jest.fn();
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }) }));
jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 'warga@test.id', display_name: 'Warga Lama', home_region_code: '32.04.32' },
    updateProfil: mockUpdateProfil,
  }),
}));
jest.mock('../src/services/ApiService', () => {
  class ApiError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }
  return {
    __esModule: true,
    ApiError,
    default: { searchRegionCodes: jest.fn(), gantiKataSandi: jest.fn(), regionName: (c) => `Kec ${c}` },
  };
});

const navigation = { goBack: jest.fn() };

beforeEach(() => jest.clearAllMocks());

test('menyimpan nama baru dan menghapus kecamatan asal', async () => {
  mockUpdateProfil.mockResolvedValueOnce({});
  await render(<EditProfilScreen navigation={navigation} />);
  expect(screen.getByText('Kec 32.04.32')).toBeTruthy();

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
  expect(ApiService.gantiKataSandi).not.toHaveBeenCalled();

  ApiService.gantiKataSandi.mockRejectedValueOnce(new ApiError('Kata sandi lama salah', 403));
  await fireEvent.changeText(screen.getByLabelText('Ulangi kata sandi baru'), 'baru-12345');
  await fireEvent.press(screen.getAllByText('Ganti Kata Sandi')[1]);
  await waitFor(() => expect(screen.getByText('Kata sandi lama salah')).toBeTruthy());
  expect(ApiService.gantiKataSandi).toHaveBeenCalledWith('lama-12345', 'baru-12345');
});
