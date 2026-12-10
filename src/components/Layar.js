// Pembungkus setiap layar: latar putih + jarak aman dari notch/status bar.
// scroll=true kalau isinya panjang (otomatis menggulir kolom isian ke atas keyboard).
import { ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HindariKeyboard, { propsScrollKeyboard } from './HindariKeyboard';
import { warna } from '../theme';

export default function Layar({ children, scroll = false, style }) {
  const insets = useSafeAreaInsets();
  const atas = { paddingTop: insets.top + 8 };
  if (scroll) {
    return (
      <HindariKeyboard style={styles.latar}>
        <ScrollView
          style={styles.latar}
          contentContainerStyle={[styles.isi, atas, style]}
          {...propsScrollKeyboard}
        >
          {children}
        </ScrollView>
      </HindariKeyboard>
    );
  }
  return <View style={[styles.latar, styles.isi, atas, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: warna.putih },
  isi: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
});
