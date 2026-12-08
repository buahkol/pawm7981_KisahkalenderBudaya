// Desain Material 3. Palet "terakota dan hijau teh": primary terakota, secondary hijau teh,
// tertiary kunyit, di atas latar krem hangat. Semua pasangan teks/latar sudah dicek >= 4,5:1.
// Pakai peran M3 (`m3.warna`) untuk kode baru. Nama lama di `warna` dipetakan ke peran M3
// supaya layar yang belum dipindah tetap tampil serasi.
export const m3 = {
  warna: {
    primary: '#A94A2B',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFDBCF',
    onPrimaryContainer: '#3A0F00',
    secondary: '#4F6B4A',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D2E8C9',
    onSecondaryContainer: '#0D2008',
    tertiary: '#8A6100',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FFDF9E',
    onTertiaryContainer: '#2B1D00',
    surface: '#FBF4E8',
    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerLow: '#F7EFE1',
    surfaceContainer: '#F1E8D9',
    surfaceContainerHigh: '#EBE1D1',
    surfaceContainerHighest: '#E5DBCA',
    onSurface: '#1F1B16',
    onSurfaceVariant: '#4E463B',
    outline: '#80766A',
    outlineVariant: '#D1C7B7',
    error: '#BA1A1A',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#410002',
    scrim: '#000000',
  },
  // Skala bentuk (dp)
  bentuk: { xs: 4, sm: 8, md: 12, lg: 16, xl: 28, penuh: 999 },
  // Elevasi: bayangan lembut + elevation untuk Android
  elevasi: {
    0: {},
    1: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
    2: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
    3: { shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  },
  // Lapisan keadaan (state layer): opasitas warna isi di atas wadah
  keadaan: { hover: 0.08, fokus: 0.1, tekan: 0.1 },
  // Skala tipografi M3 (ukuran/tinggi baris/bobot font)
  tipe: {
    displaySmall: { ukuran: 32, baris: 40, tebal: 'extrabold' },
    headlineMedium: { ukuran: 26, baris: 34, tebal: 'extrabold' },
    headlineSmall: { ukuran: 22, baris: 28, tebal: 'extrabold' },
    titleLarge: { ukuran: 20, baris: 28, tebal: 'bold' },
    titleMedium: { ukuran: 16, baris: 24, tebal: 'bold' },
    titleSmall: { ukuran: 14, baris: 20, tebal: 'bold' },
    bodyLarge: { ukuran: 16, baris: 24, tebal: 'regular' },
    bodyMedium: { ukuran: 14, baris: 20, tebal: 'regular' },
    bodySmall: { ukuran: 12, baris: 16, tebal: 'regular' },
    labelLarge: { ukuran: 14, baris: 20, tebal: 'semibold' },
    labelMedium: { ukuran: 12, baris: 16, tebal: 'semibold' },
    labelSmall: { ukuran: 11, baris: 16, tebal: 'semibold' },
  },
};

const c = m3.warna;
export const warna = {
  cokelat: c.primary,
  tan: '#E0A526',
  krem: '#FBEBDD',
  gelap: c.onSurface,
  redup: '#6F6559',
  abuInput: c.surfaceContainerHighest,
  abuMenu: c.surfaceContainerLow,
  putih: '#FFFFFF',
  merah: c.error,
  hijau: '#15803D',
};

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const JENIS_KISAH = [
  { value: 'legenda', label: 'Legenda' },
  { value: 'sejarah', label: 'Sejarah' },
  { value: 'tradisi', label: 'Tradisi' },
  { value: 'kuliner', label: 'Kuliner' },
];
