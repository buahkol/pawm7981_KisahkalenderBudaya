import { Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Teks from './Teks';
import { warna } from '../theme';

export default function TombolKembali({ label = 'Kembali' }) {
  const navigation = useNavigation();
  return (
    <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start' }}>
      <Feather name="chevron-left" size={18} color={warna.cokelat} />
      <Teks tebal="semibold" ukuran={14} warna={warna.cokelat}>{label}</Teks>
    </Pressable>
  );
}
