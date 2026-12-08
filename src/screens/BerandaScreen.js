import { useCallback, useEffect, useRef, useState } from 'react';
import { View, FlatList, ScrollView, RefreshControl, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Chip from '../components/Chip';
import KartuKisah from '../components/KartuKisah';
import KartuSorotan from '../components/KartuSorotan';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { warna, m3, JENIS_KISAH } from '../theme';
import { tempatUntukKisah } from '../utils/lokasi';

const FILTER = [{ value: '', label: 'Semua' }, ...JENIS_KISAH];

export default function BerandaScreen({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [cari, setCari] = useState('');
  const [jenis, setJenis] = useState('');
  const [kisah, setKisah] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState(null);
  const [katalogTempat, setKatalogTempat] = useState([]);
  const [sorotan, setSorotan] = useState([]); // acara Sorotan (listing berbayar) yang sedang aktif

  // Nomor permintaan terakhir: jawaban dari pencarian lama yang datang terlambat diabaikan,
  // supaya tidak menimpa hasil pencarian yang lebih baru.
  const permintaanTerakhir = useRef(0);

  // useCallback supaya fungsi ini hanya berubah kalau cari/jenis berubah
  const ambilData = useCallback(async () => {
    const nomor = ++permintaanTerakhir.current;
    setError(null);
    try {
      const hasil = await ApiService.getStories({ q: cari.trim(), type: jenis, sort: 'popular', limit: 30 });
      if (nomor === permintaanTerakhir.current) setKisah(hasil.items);
    } catch (err) {
      if (nomor === permintaanTerakhir.current) setError(err.message);
    } finally {
      if (nomor === permintaanTerakhir.current) setMemuat(false);
    }
  }, [cari, jenis]);

  // Katalog Tempat Jelajah Rute diambil sekali. Kalau gagal, penandanya tidak muncul
  // dan daftar kisah tetap tampil seperti biasa.
  useEffect(() => {
    let batal = false;
    ApiService.getKatalogTempat()
      .then((items) => { if (!batal) setKatalogTempat(items); })
      .catch(() => {});
    return () => { batal = true; };
  }, []);

  // Acara Sorotan. Kalau gagal dimuat, bagiannya cukup tidak tampil.
  const ambilSorotan = useCallback(() => {
    ApiService.getAcaraSorotan()
      .then((hasil) => setSorotan(hasil.items))
      .catch((err) => console.warn('Beranda: gagal memuat Sorotan:', err?.status, err?.message));
  }, []);
  useEffect(() => { ambilSorotan(); }, [ambilSorotan]);
  const segarkan = () => { ambilData(); ambilSorotan(); };

  // Detail acara ada di tab Kalender; initial: false supaya tombol Kembali kembali ke daftar Kalender
  const bukaAcara = (id) => navigation.navigate('KalenderTab', { screen: 'DetailAcara', params: { id }, initial: false });
  const pasangSorotan = () => navigation.navigate('ProfilTab', { screen: 'AcaraSaya', initial: false });

  // Penanda "Ada wisata terdekat": aturannya sama dengan Detail Kisah (tempatUntukKisah),
  // tapi cadangan "kecamatan yang sama" tidak dihitung karena belum tentu dekat.
  const bisaDikunjungi = (k) => {
    if (katalogTempat.length === 0) return false;
    const t = tempatUntukKisah(katalogTempat, k);
    return t.lokasi.length > 0 || (!t.dariKecamatan && t.lain.length > 0);
  };

  const ubahCari = (teks) => { setCari(teks); setMemuat(true); };
  const ubahJenis = (nilai) => { setJenis(nilai); setMemuat(true); };

  // Ambil ulang data 400 ms setelah user berhenti mengetik (debounce)
  useEffect(() => {
    const t = setTimeout(ambilData, 400);
    return () => clearTimeout(t);
  }, [ambilData]);

  const header = (
    <View style={{ gap: 12, paddingBottom: 12 }}>
      <View>
        <Teks gaya="headlineMedium">Halo, {user?.display_name || 'Penjelajah'}</Teks>
        <Teks gaya="bodyMedium" warna={m3.warna.onSurfaceVariant}>Jelajahi kisah budaya Bandung Raya</Teks>
      </View>
      <Input ikon="search" placeholder="Cari kisah, tempat, tradisi..." value={cari} onChangeText={ubahCari} />
      {sorotan.length > 0 && (
        <View style={{ gap: 8 }}>
          <View style={styles.judulBagian}>
            <Teks gaya="titleMedium">Sorotan Acara</Teks>
            <Pressable onPress={pasangSorotan} hitSlop={8}>
              <Teks gaya="labelLarge" warna={m3.warna.primary}>Pasang acaramu</Teks>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {sorotan.map((a) => <KartuSorotan key={a.id} acara={a} onPress={() => bukaAcara(a.id)} />)}
          </ScrollView>
        </View>
      )}
      {sorotan.length === 0 && (
        <Pressable onPress={pasangSorotan} style={({ pressed }) => [styles.ajakan, pressed && { backgroundColor: m3.warna.primaryContainer }]}>
          <Feather name="star" size={16} color={warna.cokelat} />
          <Teks ukuran={12} style={{ flex: 1 }}>
            <Teks tebal="bold" ukuran={12}>Punya acara budaya?</Teks> Pasang Sorotan supaya tampil di sini.
          </Teks>
          <Feather name="chevron-right" size={16} color={warna.cokelat} />
        </Pressable>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTER.map((f) => (
          <Chip key={f.value} label={f.label} aktif={jenis === f.value} onPress={() => ubahJenis(f.value)} />
        ))}
      </ScrollView>
      <Teks gaya="titleMedium" style={{ marginTop: 4 }}>Kisah Populer</Teks>
    </View>
  );

  return (
    <FlatList
      style={styles.latar}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: 24, width: '100%', maxWidth: 600, alignSelf: 'center' }}
      data={memuat || error ? [] : kisah}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      renderItem={({ item }) => (
        <KartuKisah kisah={item} bisaDikunjungi={bisaDikunjungi(item)} onPress={() => navigation.navigate('DetailKisah', { id: item.id })} />
      )}
      ListEmptyComponent={
        memuat ? <Memuat />
          : error ? <PesanError pesan={error} onCobaLagi={ambilData} />
            : <Kosong ikon="book-open" pesan="Tidak ada kisah yang cocok." />
      }
      refreshControl={<RefreshControl refreshing={false} onRefresh={segarkan} tintColor={warna.cokelat} />}
    />
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: m3.warna.surface },
  judulBagian: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ajakan: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: m3.warna.secondaryContainer, borderRadius: m3.bentuk.lg,
    paddingHorizontal: 16, paddingVertical: 14,
  },
});
