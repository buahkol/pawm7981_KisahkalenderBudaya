// Pembungkus setiap layar: latar putih + jarak aman dari notch/status bar.
// scroll=true kalau isinya panjang.
import { ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { warna } from '../theme';

export default function Layar({ children, scroll = false, style }) {
  const insets = useSafeAreaInsets();
  const atas = { paddingTop: insets.top + 8 };
  if (scroll) {
    return (
      <ScrollView
        style={styles.latar}
        contentContainerStyle={[styles.isi, atas, style]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    );
  }
  return <View style={[styles.latar, styles.isi, atas, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: warna.putih },
  isi: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
});
