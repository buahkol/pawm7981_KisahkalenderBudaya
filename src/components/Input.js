// Kolom isian dengan label, ikon opsional, dan pesan error validasi
import { View, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import { warna, font } from '../theme';

export default function Input({ label, error, ikon, multiline = false, style, ...props }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Teks tebal="semibold" ukuran={12}>{label}</Teks> : null}
      <View style={[styles.kotak, multiline && styles.tinggi, error && styles.kotakError]}>
        {ikon && <Feather name={ikon} size={18} color={warna.redup} />}
        <TextInput
          placeholderTextColor="#A79C90"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && { height: '100%' }]}
          {...props}
        />
      </View>
      {error ? <Teks tebal="medium" ukuran={11} warna={warna.merah}>{error}</Teks> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kotak: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: warna.abuInput,
    borderRadius: 20, paddingHorizontal: 14, borderWidth: 1.5, borderColor: 'transparent',
  },
  tinggi: { height: 140, borderRadius: 16, alignItems: 'flex-start', paddingVertical: 10 },
  kotakError: { borderColor: warna.merah },
  input: { flex: 1, paddingVertical: 12, fontFamily: font.regular, fontSize: 14, color: warna.gelap },
});
