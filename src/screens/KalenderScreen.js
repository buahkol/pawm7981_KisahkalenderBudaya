import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import KartuAcara from '../components/KartuAcara';
import PilihWilayah from '../components/PilihWilayah';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { warna, m3, isiKapsul } from '../theme';
import { awalMinggu, tambahHari, keISO, BULAN, HARI_PENDEK } from '../utils/tanggal';

export default function KalenderScreen({ navigation }) {
  const { user } = useAuth();
  const [senin, setSenin] = useState(awalMinggu(new Date()));
  const [dipilih, setDipilih] = useState(null); // 'YYYY-MM-DD' atau null = semua hari
  const [wilayah, setWilayah] = useState(''); // id wilayah budaya, '' = semua (US-06)
  const [acara, setAcara] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState(null);

  const hari = Array.from({ length: 7 }, (_, i) => tambahHari(senin, i));
  const from = keISO(hari[0]);
  const to = keISO(hari[6]);

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan

  // Ambil ulang setiap kali minggu berganti, dan setiap kali layar dibuka lagi
  // (misalnya setelah kurator menambah atau menghapus acara)
  useFocusEffect(useCallback(() => {
    let batal = false;
    void percobaan; // tombol "Coba lagi" menaikkan angka ini supaya data dimuat ulang
    (async () => {
      try {
        const hasil = await ApiService.getEvents({ from, to, cultural_region: wilayah });
        if (!batal) { setAcara(hasil.items); setError(null); }
      } catch (err) {
        if (!batal) setError(err.message);
      } finally {
        if (!batal) setMemuat(false);
      }
    })();
    return () => { batal = true; };
  }, [from, to, wilayah, percobaan]));

  const gantiMinggu = (selisih) => {
    setSenin(tambahHari(senin, selisih));
    setDipilih(null);
    setError(null);
    setMemuat(true);
  };
  const ubahWilayah = (nilai) => { setWilayah(nilai); setError(null); setMemuat(true); };
  const cobaLagi = () => { setError(null); setMemuat(true); setPercobaan((n) => n + 1); };

  const hariIni = keISO(new Date());
  const mingguIni = from <= hariIni && hariIni <= to;
  // Daftar minggu berjalan hanya memuat acara yang belum selesai. Acara yang sudah lewat
  // tetap bisa dilihat dengan mengetuk harinya, atau dengan menggeser ke minggu sebelumnya.
  const diHari = dipilih ? acara.filter((a) => a.start_date <= dipilih && a.end_date >= dipilih)
    : mingguIni ? acara.filter((a) => a.end_date >= hariIni)
      : acara;
  // Sorotan ditaruh paling atas (sort stabil, jadi urutan tanggal di dalam tiap kelompok tetap)
  const tampil = [...diHari].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const tengah = hari[3]; // judul bulan diambil dari hari Kamis

  return (
    <Layar scroll>
      <View style={styles.judul}>
        <View style={{ flex: 1, gap: 2 }}>
          <Teks gaya="headlineSmall">Kalender Budaya</Teks>
          <Teks ukuran={13} warna={warna.redup}>Acara budaya di sekitar Bandung Raya</Teks>
        </View>
        {/* Kurator menambah acara langsung; pengguna lain mengajukan acara untuk ditinjau kurator */}
        <Pressable onPress={() => navigation.navigate('FormAcara')} hitSlop={10} style={styles.tambah}
          accessibilityLabel={user?.role === 'curator' ? 'Tambah acara' : 'Ajukan acara'}>
          <Feather name="plus" size={24} color={m3.warna.onPrimaryContainer} />
        </Pressable>
      </View>

      <PilihWilayah nilai={wilayah} onUbah={ubahWilayah} />

      <View style={styles.bulan}>
        <Pressable onPress={() => gantiMinggu(-7)} hitSlop={10}>
          <Feather name="chevron-left" size={24} color={m3.warna.onSurfaceVariant} />
        </Pressable>
        <Teks gaya="titleMedium">{BULAN[tengah.getMonth()]} {tengah.getFullYear()}</Teks>
        <Pressable onPress={() => gantiMinggu(7)} hitSlop={10}>
          <Feather name="chevron-right" size={24} color={m3.warna.onSurfaceVariant} />
        </Pressable>
      </View>

      <View style={styles.minggu}>
        {hari.map((d) => {
          const iso = keISO(d);
          const aktif = iso === dipilih;
          const adaAcara = acara.some((a) => a.start_date <= iso && a.end_date >= iso);
          return (
            <Pressable key={iso} onPress={() => setDipilih(aktif ? null : iso)}
              style={[styles.hari, iso === hariIni && styles.hariIni, aktif && styles.hariAktif]}>
              <Teks tebal="medium" ukuran={10} warna={aktif ? m3.warna.primary : warna.redup}>{HARI_PENDEK[d.getDay()]}</Teks>
              <Teks gaya="titleMedium" warna={aktif ? m3.warna.primary : warna.gelap}>{d.getDate()}</Teks>
              <View style={[styles.titik, { backgroundColor: adaAcara ? warna.tan : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.judulBagian}>
        <Teks gaya="titleMedium">{dipilih ? 'Acara di hari ini' : mingguIni ? 'Acara mendatang minggu ini' : 'Acara minggu ini'}</Teks>
        <Teks gaya="labelMedium" warna={m3.warna.onSurfaceVariant}>{tampil.length} acara</Teks>
      </View>

      {memuat ? <Memuat />
        : error ? <PesanError pesan={error} onCobaLagi={cobaLagi} />
          : tampil.length === 0 ? <Kosong ikon="calendar" pesan={mingguIni && !dipilih && acara.length > 0
              ? 'Acara minggu ini sudah lewat semua. Ketuk harinya untuk melihat, atau geser ke minggu depan.'
              : 'Belum ada acara. Coba geser ke minggu lain.'} />
            : tampil.map((a) => (
              <KartuAcara key={`${a.id}-${a.start_date}`} acara={a}
                onPress={() => navigation.navigate('DetailAcara', { id: a.id, start_date: a.start_date, end_date: a.end_date })} />
            ))}
    </Layar>
  );
}

const styles = StyleSheet.create({
  judul: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tambah: {
    width: 56, height: 56, borderRadius: m3.bentuk.lg, backgroundColor: m3.warna.primaryContainer,
    alignItems: 'center', justifyContent: 'center', ...m3.elevasi[1],
  },
  bulan: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  minggu: { flexDirection: 'row', justifyContent: 'space-between' },
  hari: {
    width: 44, paddingVertical: 8, borderRadius: m3.bentuk.penuh, alignItems: 'center', gap: 2, backgroundColor: isiKapsul,
    borderWidth: 2, borderColor: 'transparent',
  },
  // Hari ini: isi warna lembut. Hari yang dipilih: outline warna utama.
  hariIni: { backgroundColor: m3.warna.primaryContainer },
  hariAktif: { borderColor: m3.warna.primary },
  titik: { width: 5, height: 5, borderRadius: 3 },
  judulBagian: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
