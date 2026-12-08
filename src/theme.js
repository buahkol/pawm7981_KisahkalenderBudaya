// Desain Material 3: warna dibuat dari benih cokelat #7A5548 (peran warna M3, tema terang).
// Pakai peran M3 (`m3.warna`) untuk kode baru. Nama lama di `warna` dipetakan ke peran M3
// supaya layar yang belum dipindah tetap tampil serasi.
export const m3 = {
  warna: {
    primary: '#7A5548',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFDBCE',
    onPrimaryContainer: '#2E150C',
    secondary: '#765A4D',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#FCEBD5',
    onSecondaryContainer: '#2B1708',
    tertiary: '#6B5E2F',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#F4E3A8',
    onTertiaryContainer: '#221B00',
    surface: '#FFF8F4',
    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerLow: '#FCF1E8',
    surfaceContainer: '#F7EBE1',
    surfaceContainerHigh: '#F1E5DB',
    surfaceContainerHighest: '#EBDFD5',
    onSurface: '#201A17',
    onSurfaceVariant: '#52443D',
    outline: '#85736B',
    outlineVariant: '#D8C2B9',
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
  tan: '#D9A67A',
  krem: c.secondaryContainer,
  gelap: c.onSurface,
  redup: '#7A6A62',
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
