// Tombol kembali bulat (ikon saja, seperti header Stitch). label tetap dibacakan pembaca layar.
import { Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { warna, bayangan } from '../theme';

export default function TombolKembali({ label = 'Kembali', style }) {
  const navigation = useNavigation();
  return (
    <Pressable
      onPress={() => navigation.goBack()}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label === 'Kembali' ? label : `Kembali ke ${label}`}
      style={({ pressed }) => [{
        width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
        alignSelf: 'flex-start', backgroundColor: pressed ? warna.abuInput : warna.putih,
        borderWidth: 1, borderColor: 'rgba(193,198,214,0.5)', ...bayangan.kecil,
      }, style]}
    >
      <Feather name="chevron-left" size={22} color={warna.gelap} />
    </Pressable>
  );
}
