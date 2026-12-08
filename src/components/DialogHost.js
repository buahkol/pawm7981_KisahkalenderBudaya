// Penampil dialog untuk utils/konfirmasi.js. Pasang sekali di App.js.
import { useEffect, useState } from 'react';
import { Modal, View, StyleSheet } from 'react-native';
import Teks from './Teks';
import Tombol from './Tombol';
import { daftarkanDialog } from '../utils/konfirmasi';
import { m3 } from '../theme';

export default function DialogHost() {
  const [dialog, setDialog] = useState(null);

  useEffect(() => daftarkanDialog(setDialog), []);

  function tekan(t) {
    setDialog(null);
    t.onPress?.();
  }

  return (
    <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => setDialog(null)}>
      <View style={styles.latar}>
        <View style={styles.kotak} testID="dialog">
          <Teks gaya="headlineSmall">{dialog?.judul}</Teks>
          <Teks gaya="bodyMedium" warna={m3.warna.onSurfaceVariant}>{dialog?.pesan}</Teks>
          <View style={styles.tombol}>
            {dialog?.tombol.map((t) => (
              <View key={t.label} testID={t.testID} style={{ flex: 1 }}>
                <Tombol label={t.label} sekunder={t.sekunder} onPress={() => tekan(t)} />
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  kotak: { width: '100%', maxWidth: 420, backgroundColor: m3.warna.surfaceContainerHigh, borderRadius: m3.bentuk.xl, padding: 24, gap: 12, ...m3.elevasi[3] },
  tombol: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
