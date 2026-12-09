// Bilah tab bawah ala Stitch (News Home): tab aktif = pil biru berisi ikon + label,
// tab lain = ikon saja. Dipasang lewat prop tabBar di Tab.Navigator.
// Bilahnya padat (tidak tembus pandang) dan mengambang dengan sudut melengkung; lebar, lengkung,
// dan jaraknya ke tepi mengikuti perangkat (useUkuranNavbar). Bilah tetap di dalam alur layout,
// jadi isi layar berakhir di atasnya dan tidak pernah tertutup.
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from '../components/Teks';
import { warna, bayangan } from '../theme';
import useUkuranNavbar from '../hooks/useUkuranNavbar';

export default function TabBarPil({ state, descriptors, navigation, ikon }) {
  const nav = useUkuranNavbar();
  return (
    <View style={[styles.wadah, { paddingBottom: nav.bawah }]}>
    <View style={[styles.bilah, { width: nav.lebar, height: nav.tinggi, borderRadius: nav.radius }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  // Area di bawah konten: latar sama dengan layar, bilah di tengahnya
  wadah: { alignItems: 'center', paddingTop: 8, backgroundColor: warna.putih },
  bilah: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 10, backgroundColor: warna.putih,
    borderWidth: 1, borderColor: warna.garis, ...bayangan.sedang,
  },
  tab: { height: 40, minWidth: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  tabAktif: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, backgroundColor: warna.primer },
});
