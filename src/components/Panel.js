// Kotak berjudul untuk data dari layanan lain, dengan nama sumbernya di kanan
import { View, StyleSheet } from 'react-native';
import Teks from './Teks';
import { warna } from '../theme';

export default function Panel({ judul, sumber, children }) {
  return (
    <View style={styles.panel}>
      <View style={styles.judul}>
        <Teks tebal="judulSedang" ukuran={16}>{judul}</Teks>
        {sumber ? <Teks tebal="medium" ukuran={10} warna={warna.redup}>dari {sumber}</Teks> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: warna.abuInput, borderRadius: 16, padding: 14, gap: 10,
    borderWidth: 1, borderColor: 'rgba(193,198,214,0.4)',
  },
  judul: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
