// Text dengan font Plus Jakarta Sans. Pakai: <Teks tebal="bold" ukuran={16}>Halo</Teks>
import { Text } from 'react-native';
import { font, warna } from '../theme';

export default function Teks({ tebal = 'regular', ukuran = 14, warna: w = warna.gelap, style, ...props }) {
  return <Text style={[{ fontFamily: font[tebal], fontSize: ukuran, color: w }, style]} {...props} />;
}
