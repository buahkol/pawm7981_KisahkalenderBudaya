// Text dengan font Plus Jakarta Sans. Pakai: <Teks tebal="bold" ukuran={16}>Halo</Teks>
// atau dengan skala tipe M3: <Teks gaya="titleMedium">Halo</Teks>
import { Text } from 'react-native';
import { font, warna, m3 } from '../theme';

export default function Teks({ gaya, tebal = 'regular', ukuran = 14, warna: w = warna.gelap, style, ...props }) {
  const t = gaya ? m3.tipe[gaya] : null;
  const dasar = t
    ? { fontFamily: font[t.tebal], fontSize: t.ukuran, lineHeight: t.baris, color: w }
    : { fontFamily: font[tebal], fontSize: ukuran, color: w };
  return <Text style={[dasar, style]} {...props} />;
}
