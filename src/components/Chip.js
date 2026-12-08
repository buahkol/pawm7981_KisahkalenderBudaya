// Chip filter: selalu berisi warna (fill); yang sedang dipilih ditandai garis tepi (outline) warna utama.
// Garis tepi 2dp selalu ada (transparan saat tidak dipilih) supaya ukuran chip tidak bergeser.
import { Pressable } from 'react-native';
import Teks from './Teks';
import { m3 } from '../theme';

const c = m3.warna;

export default function Chip({ label, aktif, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!aktif }}
      style={({ pressed }) => ({
        justifyContent: 'center', height: 36, paddingHorizontal: 14,
        borderRadius: m3.bentuk.sm + 4,
        backgroundColor: pressed ? c.surfaceContainerHigh : 'rgba(255,252,246,0.9)',
        borderWidth: 2, borderColor: aktif ? c.primary : 'transparent',
      })}
    >
      <Teks gaya="labelLarge" tebal={aktif ? 'bold' : 'semibold'} warna={aktif ? c.primary : c.onSurfaceVariant}>{label}</Teks>
    </Pressable>
  );
}
