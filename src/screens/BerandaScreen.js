// Beranda, tata letak mengikuti "News Home" di Stitch:
//   header (Profil | Jelajah, Tersimpan) -> Populer Minggu Ini (carousel kartu foto + titik halaman)
//   -> Sorotan Acara (listing berbayar) -> Kisah Terbaru (daftar baris kisah, urut tanggal terbit)
// Kisah Terbaru ada supaya kisah warga yang baru terbit (skor populernya masih 0) tetap terlihat.
// Daftar lengkap, pencarian, filter jenis/wilayah, dan urutan Populer/Terbaru ada di layar Jelajah.
import { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, RefreshControl, Pressable, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Teks from '../components/Teks';
import KartuPopuler from '../components/KartuPopuler';
import BarisKisah from '../components/BarisKisah';
import KartuSorotan from '../components/KartuSorotan';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import useWisata from '../utils/useWisata';
import { useAuth } from '../context/AuthContext';
import { warna, bayangan } from '../theme';

const JUMLAH_POPULER = 5;
const JUMLAH_TERBARU = 5;
const JARAK_KARTU = 12;
const LOGO = require('../../assets/icon.png');

function TombolBulat({ ikon, label, onPress, putih = false }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [styles.tombolBulat, putih && styles.tombolPutih, pressed && { backgroundColor: warna.es }]}>
      <Feather name={ikon} size={19} color={warna.gelap} />
    </Pressable>
  );
}

// Aksi di kanan judul dibuat chip berlatar es supaya jelas bisa diketuk, bukan sekadar teks kecil.
function JudulBagian({ judul, aksi, onAksi, ikonAksi = 'chevron-right' }) {
  return (
    <View style={styles.judulBagian}>
      <Teks tebal="judul" ukuran={20}>{judul}</Teks>
      {aksi ? (
        <Pressable onPress={onAksi} hitSlop={8} accessibilityRole="button" accessibilityLabel={aksi}
          style={({ pressed }) => [styles.chipAksi, pressed && { backgroundColor: warna.biruMuda }]}>
          <Teks tebal="bold" ukuran={12} warna={warna.primer}>{aksi}</Teks>
          <Feather name={ikonAksi} size={14} color={warna.primer} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default function BerandaScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  // Kurator memverifikasi pembayaran Sorotan, jadi tidak ditawari memasang Sorotan (backend menolak, 403)
  const kurator = useAuth().user?.role === 'curator';
  const { width } = useWindowDimensions();
  const lebarKartu = width - 32;
  const [kisah, setKisah] = useState({ populer: [], terbaru: [] });
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState(null);
  const [sorotan, setSorotan] = useState([]); // acara Sorotan (listing berbayar) yang sedang aktif
  const [halaman, setHalaman] = useState(0); // kartu Populer Minggu Ini yang sedang tampil
  const bisaDikunjungi = useWisata();

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tarik-segarkan atau "Coba lagi"
  useEffect(() => {
    let batal = false;
    Promise.all([
      ApiService.getStories({ sort: 'popular', limit: JUMLAH_POPULER }),
      ApiService.getStories({ sort: 'newest', limit: JUMLAH_TERBARU }),
    ])
      .then(([p, t]) => { if (!batal) { setKisah({ populer: p.items, terbaru: t.items }); setError(null); } })
      .catch((err) => { if (!batal) setError(err.message); })
      .finally(() => { if (!batal) setMemuat(false); });
    return () => { batal = true; };
  }, [percobaan]);
  const ambilData = () => setPercobaan((n) => n + 1);

  // Acara Sorotan. Kalau gagal dimuat, bagiannya cukup tidak tampil.
  const ambilSorotan = useCallback(() => {
    ApiService.getAcaraSorotan()
      .then((hasil) => setSorotan(hasil.items))
      .catch((err) => console.warn('Beranda: gagal memuat Sorotan:', err?.status, err?.message));
  }, []);
  useEffect(() => { ambilSorotan(); }, [ambilSorotan]);
  const segarkan = () => { ambilData(); ambilSorotan(); };

  const bukaKisah = (id) => navigation.navigate('DetailKisah', { id });
  // Dibuka di stack Beranda sendiri, jadi tombol Kembali langsung ke Beranda
  // Tanggal kemunculan ikut dikirim, supaya acara tahunan tampil dengan tanggal tahun ini, bukan tahun dasarnya
  const bukaAcara = (a) => navigation.navigate('DetailAcara', { id: a.id, start_date: a.start_date, end_date: a.end_date });
  const pasangSorotan = () => navigation.navigate('AcaraSaya');
  // urutan: 'popular' | 'newest', supaya "Lihat semua" membuka Jelajah dengan urutan bagian itu
  const bukaJelajah = (urutan = 'popular') => navigation.navigate('Jelajah', { urutan });
  // Tersimpan ada di stack Profil; initial:false supaya Kembali dari sana ke Profil
  const bukaTersimpan = () => navigation.navigate('ProfilTab', { screen: 'Tersimpan', initial: false });

  // Populer Minggu Ini: murni kisah dengan skor tertinggi (dibaca 7 hari + 3 × disimpan), berfoto
  // atau tidak. Kartu tanpa foto memakai ikon jenis di latar navy.
  const { populer, terbaru } = kisah;

  const gantiHalaman = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    setHalaman(Math.max(0, Math.min(populer.length - 1, Math.round(x / (lebarKartu + JARAK_KARTU)))));
  };

  return (
    <ScrollView
      style={styles.latar}
      contentContainerStyle={[styles.isi, { paddingTop: insets.top + 8 }]}
      refreshControl={<RefreshControl refreshing={false} onRefresh={segarkan} tintColor={warna.primer} />}
    >
      <View style={styles.header}>
        {/* Logo di tengah baris, tidak ikut menggeser tombol kiri dan kanan.
            Pakai ikon app karena logo.png putih, tidak terlihat di latar putih. */}
        <View style={styles.logoTengah} pointerEvents="none">
          <Image source={LOGO} style={styles.logo} accessibilityLabel="Kisah & Kalender Budaya" />
        </View>
        <TombolBulat ikon="user" label="Profil" onPress={() => navigation.navigate('ProfilTab')} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TombolBulat ikon="search" label="Cari kisah" onPress={() => bukaJelajah()} />
          <TombolBulat ikon="bookmark" label="Kisah tersimpan" onPress={bukaTersimpan} putih />
        </View>
      </View>

      {memuat ? <Memuat />
        : error ? <PesanError pesan={error} onCobaLagi={ambilData} />
          : populer.length === 0 && terbaru.length === 0 ? <Kosong ikon="book-open" pesan="Belum ada kisah." />
            : (
              <>
                {populer.length > 0 && (
                  <View style={{ gap: 12 }}>
                    <JudulBagian judul="Populer Minggu Ini" aksi="Lihat semua" onAksi={() => bukaJelajah('popular')} />
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      snapToInterval={lebarKartu + JARAK_KARTU}
                      decelerationRate="fast"
                      onScroll={gantiHalaman}
                      scrollEventThrottle={32}
                      style={{ marginHorizontal: -16 }}
                      contentContainerStyle={{ gap: JARAK_KARTU, paddingHorizontal: 16, paddingBottom: 4 }}
                    >
                      {populer.map((k) => (
                        <KartuPopuler key={k.id} kisah={k} lebar={lebarKartu} onPress={() => bukaKisah(k.id)} />
                      ))}
                    </ScrollView>
                    {populer.length > 1 && (
                      <View style={styles.titik}>
                        {populer.map((k, i) => (
                          <View key={k.id} style={[styles.satuTitik, i === halaman && styles.titikAktif]} />
                        ))}
                      </View>
                    )}
                  </View>
                )}

                {sorotan.length > 0 ? (
                  <View style={{ gap: 12 }}>
                    <JudulBagian judul="Sorotan Acara" aksi={kurator ? undefined : 'Pasang acaramu'} ikonAksi="plus"
                      onAksi={pasangSorotan} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}
                      style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingBottom: 6 }}>
                      {sorotan.map((a) => <KartuSorotan key={a.id} acara={a} onPress={() => bukaAcara(a)} />)}
                    </ScrollView>
                  </View>
                ) : kurator ? null : (
                  <Pressable onPress={pasangSorotan} style={({ pressed }) => [styles.ajakan, pressed && { opacity: 0.85 }]}>
                    <View style={styles.ikonAjakan}><Feather name="star" size={16} color={warna.amber} /></View>
                    <Teks ukuran={12} style={{ flex: 1 }}>
                      <Teks tebal="bold" ukuran={12}>Punya acara budaya?</Teks> Pasang Sorotan supaya tampil di sini.
                    </Teks>
                    <Feather name="chevron-right" size={18} color={warna.primer} />
                  </Pressable>
                )}

                {terbaru.length > 0 && (
                  <View style={{ gap: 16 }}>
                    <JudulBagian judul="Kisah Terbaru" aksi="Lihat semua" onAksi={() => bukaJelajah('newest')} />
                    {terbaru.map((k) => (
                      <BarisKisah key={k.id} kisah={k} bisaDikunjungi={bisaDikunjungi(k)} onPress={() => bukaKisah(k.id)} />
                    ))}
                  </View>
                )}
              </>
            )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  latar: { flex: 1, backgroundColor: warna.putih },
  isi: { paddingHorizontal: 16, paddingBottom: 28, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logoTengah: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 40, height: 40, borderRadius: 12 },
  tombolBulat: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: warna.abuInput,
    alignItems: 'center', justifyContent: 'center',
  },
  tombolPutih: { backgroundColor: warna.putih, borderWidth: 1, borderColor: 'rgba(193,198,214,0.4)', ...bayangan.kecil },
  judulBagian: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chipAksi: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: warna.es, borderRadius: 999,
    borderWidth: 1, borderColor: warna.primer, paddingLeft: 12, paddingRight: 8, paddingVertical: 5,
  },
  titik: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  satuTitik: { width: 6, height: 6, borderRadius: 3, backgroundColor: warna.garis },
  titikAktif: { width: 20, backgroundColor: warna.primer },
  ajakan: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: warna.putih, borderRadius: 16,
    paddingHorizontal: 12, paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(193,198,214,0.4)', ...bayangan.kecil,
  },
  ikonAjakan: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' },
});
