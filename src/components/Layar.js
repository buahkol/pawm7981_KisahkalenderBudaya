// Pembungkus setiap layar: latar kaca yang opaque + jarak aman dari notch/status bar.
// Latar dipasang per layar (bukan sekali di akar) supaya saat transisi layar baru menutupi layar lama.
// scroll=true kalau isinya panjang.
import { ScrollView, View, StyleSheet } from 'react-native';
import { halaman } from '../theme';
import LatarKaca from './LatarKaca';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Layar({ children, scroll = false, style }) {
  const insets = useSafeAreaInsets();
  const atas = { paddingTop: insets.top + 8 };
  if (scroll) {
    return (
      <LatarKaca>
        <ScrollView
          style={styles.latar}
          contentContainerStyle={[styles.isi, atas, style]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </LatarKaca>
    );
  }
  return (
    <LatarKaca>
      <View style={styles.latar}>
        <View style={[styles.isi, { flex: 1 }, atas, style]}>{children}</View>
      </View>
    </LatarKaca>
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: 'transparent' },
  isi: { paddingHorizontal: halaman.pinggir, paddingBottom: 110, gap: 12, width: '100%', maxWidth: halaman.lebarMaks, alignSelf: 'center' },
});
