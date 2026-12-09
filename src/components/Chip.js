// Chip pil: abu terang bergaris tipis, aktif = biru
import { Pressable } from 'react-native';
import Teks from './Teks';
import { warna } from '../theme';

export default function Chip({ label, aktif, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1,
        backgroundColor: aktif ? warna.primer : pressed ? warna.es : warna.abuInput,
        borderColor: aktif ? warna.primer : warna.garis,
      })}
    >
      <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.putih : warna.gelap}>{label}</Teks>
    </Pressable>
  );
}
