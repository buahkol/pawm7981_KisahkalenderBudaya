// Pembungkus setiap layar: latar putih + jarak aman dari notch/status bar.
// scroll=true kalau isinya panjang.
import { ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { m3 } from '../theme';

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
  return (
    <View style={styles.latar}>
      <View style={[styles.isi, { flex: 1 }, atas, style]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: m3.warna.surface },
  isi: { paddingHorizontal: 16, paddingBottom: 24, gap: 12, width: '100%', maxWidth: 600, alignSelf: 'center' },
});
