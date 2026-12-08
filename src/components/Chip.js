// Filter chip M3: outline saat nonaktif, wadah sekunder + centang saat aktif.
import { Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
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
        flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12,
        borderRadius: m3.bentuk.sm,
        backgroundColor: aktif ? c.secondaryContainer : pressed ? c.surfaceContainerHigh : 'transparent',
        borderWidth: aktif ? 0 : 1, borderColor: c.outlineVariant,
      })}
    >
      {aktif && <Feather name="check" size={16} color={c.onSecondaryContainer} />}
      <Teks gaya="labelLarge" warna={aktif ? c.onSecondaryContainer : c.onSurfaceVariant}>{label}</Teks>
    </Pressable>
  );
}
