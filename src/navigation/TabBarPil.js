// Bilah tab bawah ala Stitch (News Home): tab aktif = pil biru berisi ikon + label,
// tab lain = ikon saja. Dipasang lewat prop tabBar di Tab.Navigator.
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Teks from '../components/Teks';
import { warna } from '../theme';

export default function TabBarPil({ state, descriptors, navigation, ikon }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bilah, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, i) => {
        const aktif = state.index === i;
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const tekan = () => {
          const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!aktif && !e.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <Pressable
            key={route.key}
            onPress={tekan}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            accessibilityRole="tab"
            accessibilityState={{ selected: aktif }}
            accessibilityLabel={label}
            hitSlop={6}
            style={[styles.tab, aktif && styles.tabAktif]}
          >
            <Feather name={ikon[route.name]} size={aktif ? 18 : 21} color={aktif ? warna.putih : warna.redup} />
            {aktif && <Teks tebal="semibold" ukuran={12} warna={warna.putih}>{label}</Teks>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bilah: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 8, backgroundColor: 'rgba(255,255,255,0.97)',
    borderTopWidth: 1, borderTopColor: 'rgba(193,198,214,0.3)',
  },
  tab: { height: 40, minWidth: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tabAktif: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, backgroundColor: warna.primer },
});
