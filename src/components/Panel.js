// Kartu terisi (surface container) berjudul untuk data dari layanan lain, dengan nama sumbernya di kanan
import { View, StyleSheet } from 'react-native';
import Teks from './Teks';
import Kaca from './Kaca';
import { m3 } from '../theme';

const c = m3.warna;

export default function Panel({ judul, sumber, children }) {
  return (
    <Kaca radius={m3.bentuk.lg} style={styles.panel}>
      <View style={styles.judul}>
        <Teks gaya="titleSmall">{judul}</Teks>
        {sumber ? <Teks gaya="labelSmall" warna={c.onSurfaceVariant}>dari {sumber}</Teks> : null}
      </View>
      {children}
    </Kaca>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, gap: 10 },
  judul: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
