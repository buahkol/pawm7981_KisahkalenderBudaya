// Pembungkus setiap layar: latar kaca yang opaque + jarak aman dari notch/status bar.
// Latar dipasang per layar (bukan sekali di akar) supaya saat transisi layar baru menutupi layar lama.
// scroll=true kalau isinya panjang.
import { ScrollView, View, StyleSheet } from 'react-native';
import { halaman } from '../theme';
import LatarKaca from './LatarKaca';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useUkuranNavbar from '../hooks/useUkuranNavbar';

export default function Layar({ children, scroll = false, style }) {
  const insets = useSafeAreaInsets();
  const { ruangBawah } = useUkuranNavbar();
  const atas = { paddingTop: insets.top + 8, paddingBottom: ruangBawah };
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
  isi: { paddingHorizontal: halaman.pinggir, gap: 12, width: '100%', maxWidth: halaman.lebarMaks, alignSelf: 'center' },
});
