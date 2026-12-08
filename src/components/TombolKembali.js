import { Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Teks from './Teks';
import { m3 } from '../theme';

export default function TombolKembali({ label = 'Kembali' }) {
  const navigation = useNavigation();
  return (
    <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 40, paddingRight: 12, paddingLeft: 4, borderRadius: m3.bentuk.penuh, backgroundColor: pressed ? m3.warna.surfaceContainerHigh : 'transparent' })}>
      <Feather name="arrow-left" size={20} color={m3.warna.onSurface} />
      <Teks gaya="labelLarge" warna={m3.warna.onSurface}>{label}</Teks>
    </Pressable>
  );
}
