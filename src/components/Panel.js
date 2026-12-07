// Kotak abu berjudul untuk data dari layanan lain, dengan nama sumbernya di kanan
import { View, StyleSheet } from 'react-native';
import Teks from './Teks';
import { warna } from '../theme';

export default function Panel({ judul, sumber, children }) {
  return (
    <View style={styles.panel}>
      <View style={styles.judul}>
        <Teks tebal="bold" ukuran={14}>{judul}</Teks>
        {sumber ? <Teks tebal="medium" ukuran={10} warna={warna.redup}>dari {sumber}</Teks> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14, gap: 8 },
  judul: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
