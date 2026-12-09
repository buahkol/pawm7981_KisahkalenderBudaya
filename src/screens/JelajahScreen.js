// Jelajah: cari dan saring kisah (pola "News Discover" di Stitch).
// Judul besar -> kolom cari berbentuk pil -> pil wilayah budaya -> chip jenis -> daftar baris kisah.
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, ScrollView, Pressable, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Teks from '../components/Teks';
import TombolKembali from '../components/TombolKembali';
import BarisKisah from '../components/BarisKisah';
import PilihWilayah from '../components/PilihWilayah';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import useWisata from '../utils/useWisata';
import { warna, font, JENIS_KISAH } from '../theme';

const FILTER = [{ value: '', label: 'Semua' }, ...JENIS_KISAH];

export default function JelajahScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [cari, setCari] = useState('');
  const [jenis, setJenis] = useState('');
  const [wilayah, setWilayah] = useState(''); // id wilayah budaya, '' = semua (US-05)
  const [kisah, setKisah] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState(null);
  const bisaDikunjungi = useWisata();

  // Nomor permintaan terakhir: jawaban dari pencarian lama yang datang terlambat diabaikan,
  // supaya tidak menimpa hasil pencarian yang lebih baru.
  const permintaanTerakhir = useRef(0);

  const ambilData = useCallback(async () => {
    const nomor = ++permintaanTerakhir.current;
    setError(null);
    try {
      const hasil = await ApiService.getStories({
        q: cari.trim(), type: jenis, cultural_region: wilayah, sort: 'popular', limit: 50,
      });
      if (nomor === permintaanTerakhir.current) setKisah(hasil.items);
    } catch (err) {
      if (nomor === permintaanTerakhir.current) setError(err.message);
    } finally {
      if (nomor === permintaanTerakhir.current) setMemuat(false);
    }
  }, [cari, jenis, wilayah]);

  // Ambil ulang data 400 ms setelah user berhenti mengetik (debounce)
  useEffect(() => {
    const t = setTimeout(ambilData, 400);
    return () => clearTimeout(t);
  }, [ambilData]);

  const ubahCari = (teks) => { setCari(teks); setMemuat(true); };
  const ubahJenis = (nilai) => { setJenis(nilai); setMemuat(true); };
  const ubahWilayah = (nilai) => { setWilayah(nilai); setMemuat(true); };

  const header = (
    <View style={{ gap: 16, paddingBottom: 16 }}>
      <TombolKembali label="Beranda" />
      <View style={{ gap: 2 }}>
        <Teks tebal="judul" ukuran={28}>Jelajah</Teks>
        <Teks ukuran={12} warna={warna.redup}>Kisah budaya dari seluruh Bandung Raya</Teks>
      </View>
      <View style={styles.cari}>
        <Feather name="search" size={19} color={warna.redup} />
        <TextInput
          value={cari}
          onChangeText={ubahCari}
          placeholder="Cari kisah, tempat, tradisi..."
          placeholderTextColor="#8B919F"
          returnKeyType="search"
          accessibilityLabel="Cari kisah"
          style={styles.input}
        />
        {cari ? (
          <Pressable onPress={() => ubahCari('')} hitSlop={8} accessibilityLabel="Hapus pencarian">
            <Feather name="x-circle" size={18} color={warna.redup} />
          </Pressable>
        ) : null}
      </View>
      <PilihWilayah nilai={wilayah} onUbah={ubahWilayah} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {FILTER.map((f) => {
          const aktif = jenis === f.value;
          return (
            <Pressable key={f.value} onPress={() => ubahJenis(f.value)}
              accessibilityRole="button" accessibilityState={{ selected: aktif }}
              style={[styles.pil, aktif && { backgroundColor: warna.primer }]}>
              <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.putih : warna.redup}>{f.label}</Teks>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <FlatList
      style={styles.latar}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: 28 }}
      data={memuat || error ? [] : kisah}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
      renderItem={({ item }) => (
        <BarisKisah kisah={item} bisaDikunjungi={bisaDikunjungi(item)}
          onPress={() => navigation.navigate('DetailKisah', { id: item.id })} />
      )}
      ListEmptyComponent={
        memuat ? <Memuat />
          : error ? <PesanError pesan={error} onCobaLagi={ambilData} />
            : <Kosong ikon="book-open" pesan="Tidak ada kisah yang cocok." />
      }
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: warna.putih },
  cari: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 4,
    borderRadius: 999, backgroundColor: warna.abuInput, borderWidth: 1, borderColor: 'rgba(193,198,214,0.25)',
  },
  input: { flex: 1, paddingVertical: 8, fontFamily: font.regular, fontSize: 14, color: warna.gelap },
  pil: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: warna.abuInput },
});
