import { Pressable } from 'react-native';
import Teks from './Teks';
import { warna } from '../theme';

export default function Chip({ label, aktif, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14,
        backgroundColor: aktif ? warna.cokelat : warna.krem,
      }}
    >
      <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.putih : warna.cokelat}>{label}</Teks>
    </Pressable>
  );
}
