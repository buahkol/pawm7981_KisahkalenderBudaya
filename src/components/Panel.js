// Kartu terisi (surface container) berjudul untuk data dari layanan lain, dengan nama sumbernya di kanan
import { View, StyleSheet } from 'react-native';
import Teks from './Teks';
import { m3 } from '../theme';

const c = m3.warna;

export default function Panel({ judul, sumber, children }) {
  return (
    <View style={styles.panel}>
      <View style={styles.judul}>
        <Teks gaya="titleSmall">{judul}</Teks>
        {sumber ? <Teks gaya="labelSmall" warna={c.onSurfaceVariant}>dari {sumber}</Teks> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: c.surfaceContainerLow, borderRadius: m3.bentuk.lg, padding: 16, gap: 10,
    borderWidth: 1, borderColor: c.outlineVariant },
  judul: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
