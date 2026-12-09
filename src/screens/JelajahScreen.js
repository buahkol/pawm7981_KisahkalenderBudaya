// Jelajah: cari dan saring kisah (pola "News Discover" di Stitch).
// Judul besar + pilihan urutan (Populer | Terbaru | Teratas) -> kolom cari berbentuk pil -> pil wilayah budaya
// -> chip jenis -> saringan asal (tulisan warga, penulis setempat) -> Penulis teratas -> daftar baris kisah. Urutan awal dari route.params.urutan ("Lihat semua" di Beranda).
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, ScrollView, Pressable, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Teks from '../components/Teks';
import TombolKembali from '../components/TombolKembali';
import BarisKisah, { LABEL_SETEMPAT } from '../components/BarisKisah';
import { LencanaEuy } from '../components/LencanaEuy';
import PilihWilayah from '../components/PilihWilayah';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import useWisata from '../utils/useWisata';
import { warna, font, bayangan, JENIS_KISAH } from '../theme';

const FILTER = [{ value: '', label: 'Semua' }, ...JENIS_KISAH];
// Teratas = suara naik dikurangi suara turun dari pembaca
const URUTAN = [
  { value: 'popular', label: 'Populer' }, { value: 'newest', label: 'Terbaru' }, { value: 'top', label: 'Teratas' },
];

export default function JelajahScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const urutanDiminta = URUTAN.some((u) => u.value === route?.params?.urutan) ? route.params.urutan : 'popular';
  const [urutan, setUrutan] = useState(urutanDiminta);
  // Dibuka lagi dari Beranda dengan "Lihat semua" yang lain: ikuti urutan bagian itu
  const [urutanTerakhir, setUrutanTerakhir] = useState(urutanDiminta);
  if (urutanDiminta !== urutanTerakhir) {
    setUrutanTerakhir(urutanDiminta);
    setUrutan(urutanDiminta);
  }
  const [cari, setCari] = useState('');
  const [jenis, setJenis] = useState('');
  const [wilayah, setWilayah] = useState(''); // id wilayah budaya, '' = semua (US-05)
  const [hanyaWarga, setHanyaWarga] = useState(false); // hanya tulisan warga (bukan kisah awal dari tim)
  const [hanyaSetempat, setHanyaSetempat] = useState(false); // hanya kisah dari penulis setempat
  const [penulisTop, setPenulisTop] = useState([]);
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
        q: cari.trim(), type: jenis, cultural_region: wilayah, sort: urutan, limit: 50,
        origin: hanyaWarga ? 'community' : undefined, local_only: hanyaSetempat || undefined,
      });
      if (nomor === permintaanTerakhir.current) setKisah(hasil.items);
    } catch (err) {
      if (nomor === permintaanTerakhir.current) setError(err.message);
    } finally {
      if (nomor === permintaanTerakhir.current) setMemuat(false);
    }
  }, [cari, jenis, wilayah, urutan, hanyaWarga, hanyaSetempat]);

  // Penulis teratas sekali saat layar dibuka; kalau gagal (mis. backend lama), bagiannya disembunyikan
  useEffect(() => {
    let batal = false;
    ApiService.getTopAuthors(10)
      .then((h) => { if (!batal) setPenulisTop(h.items || []); })
      .catch(() => {});
    return () => { batal = true; };
  }, []);

  // Ambil ulang data 400 ms setelah user berhenti mengetik (debounce)
  useEffect(() => {
    const t = setTimeout(ambilData, 400);
    return () => clearTimeout(t);
  }, [ambilData]);

  const ubahCari = (teks) => { setCari(teks); setMemuat(true); };
  const ubahJenis = (nilai) => { setJenis(nilai); setMemuat(true); };
  const ubahWilayah = (nilai) => { setWilayah(nilai); setMemuat(true); };
  const ubahWarga = () => { setHanyaWarga((x) => !x); setMemuat(true); };
  const ubahSetempat = () => { setHanyaSetempat((x) => !x); setMemuat(true); };
  const ubahUrutan = (nilai) => { if (nilai !== urutan) { setUrutan(nilai); setMemuat(true); } };

  const header = (
    <View style={{ gap: 16, paddingBottom: 16 }}>
      <TombolKembali label="Beranda" />
      <View style={styles.barisJudul}>
        <View style={{ gap: 2, flex: 1 }}>
          <Teks tebal="judul" ukuran={28}>Jelajah</Teks>
          <Teks ukuran={12} warna={warna.redup}>Kisah budaya dari seluruh Bandung Raya</Teks>
        </View>
        {/* Urutan dibuat segmen dua pilihan supaya tidak tertukar dengan pil filter di bawahnya */}
        <View style={styles.segmen} accessibilityRole="radiogroup" accessibilityLabel="Urutkan kisah">
          {URUTAN.map((u) => {
            const aktif = urutan === u.value;
            return (
              <Pressable key={u.value} onPress={() => ubahUrutan(u.value)} accessibilityRole="radio"
                accessibilityState={{ selected: aktif }} style={[styles.segmenItem, aktif && styles.segmenAktif]}>
                <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.gelap : warna.redup}>{u.label}</Teks>
              </Pressable>
            );
          })}
        </View>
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
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {[[hanyaWarga, ubahWarga, 'users', 'Tulisan warga'], [hanyaSetempat, ubahSetempat, 'map-pin', LABEL_SETEMPAT]]
          .map(([aktif, ubah, ikon, label]) => (
            <Pressable key={label} onPress={ubah} accessibilityRole="checkbox" accessibilityState={{ checked: aktif }}
              style={[styles.saring, aktif && { backgroundColor: warna.es, borderColor: warna.primer }]}>
              <Feather name={aktif ? 'check' : ikon} size={13} color={aktif ? warna.primer : warna.redup} />
              <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.primer : warna.redup}>{label}</Teks>
            </Pressable>
          ))}
      </View>
      {penulisTop.length > 0 && (
        <View style={{ gap: 8 }}>
          <Teks tebal="judulSedang" ukuran={16}>Penulis teratas</Teks>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>
            {penulisTop.map((p, i) => (
              <Pressable key={p.id} onPress={() => navigation.navigate('ProfilPengguna', { id: p.id })}
                accessibilityRole="button" accessibilityLabel={`Profil ${p.display_name}, ${p.euy_points} Euy Points`}
                style={({ pressed }) => [styles.kartuPenulis, pressed && { opacity: 0.7 }]}>
                <View style={styles.avatarPenulis}>
                  <Teks tebal="judul" ukuran={16} warna={warna.putih}>{(p.display_name || '?').charAt(0).toUpperCase()}</Teks>
                </View>
                <Teks tebal="semibold" ukuran={13} numberOfLines={1}>{i + 1}. {p.display_name}</Teks>
                <LencanaEuy poin={p.euy_points} trust={p.trust} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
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
  saring: {
    flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 999, borderWidth: 1, borderColor: warna.garis,
  },
  kartuPenulis: {
    width: 140, alignItems: 'center', gap: 6, padding: 12, borderRadius: 14, backgroundColor: warna.abuMenu,
  },
  avatarPenulis: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: warna.aksen, alignItems: 'center', justifyContent: 'center',
  },
  barisJudul: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  segmen: { flexDirection: 'row', padding: 3, borderRadius: 10, backgroundColor: warna.abuInput },
  segmenItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  segmenAktif: { backgroundColor: warna.putih, ...bayangan.kecil },
});
