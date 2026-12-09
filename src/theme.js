// Warna dan font, mengikuti design system Stitch ("Project Rebuild", Des 2026)
export const warna = {
  primer: '#005AB5', // tombol, tautan, ikon aktif
  primerTerang: '#0072E2', // primary-container
  biruMuda: '#C7DBFE', // secondary-container
  es: '#EAF3FF', // ice-tint: latar kartu/chip terang, teks terang di atas navy
  navy: '#162A45', // navy-surface: kartu sorotan & panel pencarian
  sekunder: '#4C5F7D',
  aksen: '#BE5600', // tertiary-container: label jenis & sorotan
  amber: '#F59E0B', // bintang / rating
  gelap: '#191C1E', // on-surface
  redup: '#414753', // on-surface-variant
  garis: '#C1C6D6', // outline-variant
  latar: '#F7F9FC', // background
  abuInput: '#F2F4F7', // surface-container-low
  abuMenu: '#F2F4F7',
  putih: '#FFFFFF',
  merah: '#BA1A1A',
  hijau: '#16A34A',
  // Nama lama (palet cokelat), sementara sampai semua layar memakai nama baru
  cokelat: '#005AB5',
  tan: '#BE5600',
  krem: '#EAF3FF',
};

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  // Judul memakai Instrument Sans (display/headline/title di Stitch)
  judul: 'InstrumentSans_700Bold',
  judulSedang: 'InstrumentSans_600SemiBold',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// Bayangan lembut ala Stitch (shadow-sm / shadow-md); elevation untuk Android
export const bayangan = {
  kecil: { shadowColor: '#162A45', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  sedang: { shadowColor: '#162A45', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
};

export const JENIS_KISAH = [
  { value: 'legenda', label: 'Legenda', ikon: 'moon', warna: '#BE5600' },
  { value: 'sejarah', label: 'Sejarah', ikon: 'clock', warna: '#4C5F7D' },
  { value: 'tradisi', label: 'Tradisi', ikon: 'music', warna: '#005AB5' },
  { value: 'kuliner', label: 'Kuliner', ikon: 'coffee', warna: '#16A34A' },
];
