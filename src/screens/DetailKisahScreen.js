// Detail kisah, tata letak mengikuti "News Article Detail" di Stitch: foto hero penuh sampai atas layar
// (tombol kembali, peta, simpan di atas foto; jenis + judul di bawahnya), lalu lembar putih yang
// menumpuk di atas foto berisi penulis, isi kisah, sumber, dan tempat terkait (Jelajah Rute).
import { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { setStatusBarStyle } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import FotoAcara from '../components/FotoAcara';
import { Bagian, tautanPeta } from '../components/Detail';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import Panel from '../components/Panel';
import KartuTempat from '../components/KartuTempat';
import { LABEL_SETEMPAT, KETERANGAN_SETEMPAT } from '../components/BarisKisah';
import Input from '../components/Input';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { konfirmasi, beriTahu } from '../utils/konfirmasi';
import { bukaTautan, tautanAman } from '../utils/tautan';
import { warna, JENIS_KISAH } from '../theme';
import { keISO, formatPendek } from '../utils/tanggal';

// Tombol bulat transparan di atas foto hero
function TombolHero({ ikon, label, onPress, aktif = false, memuat = false }) {
  return (
    <Pressable onPress={onPress} disabled={memuat} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [styles.tombolHero, (pressed || aktif) && { backgroundColor: 'rgba(22,42,69,0.7)' }]}>
      {memuat ? <ActivityIndicator size="small" color={warna.putih} />
        : <Feather name={ikon} size={19} color={aktif ? '#FFB4AB' : warna.putih} />}
    </Pressable>
  );
}

const LABEL_SUMBER = {
  wikipedia: 'Wikipedia', buku: 'Buku', wawancara_warga: 'Wawancara warga', artikel: 'Artikel', lainnya: 'Lainnya',
};

// Lisensi sumber (US-04). Kisah seed dari Wikipedia wajib berlisensi CC BY-SA (aturan bisnis 11),
// jadi kalau datanya tidak membawa lisensi, CC BY-SA tetap ditampilkan untuk seed Wikipedia.
function lisensiSumber(sumber, kisah) {
  if (sumber.license) return sumber.license;
  if (kisah.origin === 'seed_ai' && sumber.kind === 'wikipedia') return 'CC BY-SA';
  return null;
}

export default function DetailKisahScreen({ route, navigation }) {
  const { id } = route.params; // id dikirim dari Beranda lewat navigation.navigate
  const insets = useSafeAreaInsets();
  const [kisah, setKisah] = useState(null);
  const [error, setError] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);
  // Tempat dari Katalog Tempat Jelajah Rute: { lokasi, lain, judulLain, sumber } atau { gagal: true }
  const [tempat, setTempat] = useState(null);
  const { user } = useAuth();
  const kurator = user?.role === 'curator';
  const [alasanTurun, setAlasanTurun] = useState('');
  const [menurunkan, setMenurunkan] = useState(false);

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const hasil = await ApiService.getStory(id);
        if (batal) return;
        setKisah(hasil);
        setError(null);
        // Tempat yang berkaitan dengan kisah ini. Kalau Jelajah Rute gagal, kisah tetap tampil.
        try {
          const t = await ApiService.getTempatKisah(hasil);
          if (!batal) setTempat(t);
        } catch {
          if (!batal) setTempat({ gagal: true });
        }
      } catch (err) {
        if (!batal) setError(err.message);
      }
    })();
    return () => { batal = true; };
  }, [id, percobaan]);

  const cobaLagi = () => { setError(null); setPercobaan((n) => n + 1); };

  async function toggleSimpan() {
    setMenyimpan(true);
    try {
      if (kisah.saved_by_me) {
        await ApiService.unsaveStory(id);
        setKisah({ ...kisah, saved_by_me: false, save_count: kisah.save_count - 1 });
      } else {
        await ApiService.saveStory(id);
        setKisah({ ...kisah, saved_by_me: true, save_count: kisah.save_count + 1 });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setMenyimpan(false);
    }
  }

  const hariIni = keISO(new Date());
  // Kosong kalau tidak ada tempat terkait atau Jelajah Rute gagal: bagiannya disembunyikan
  const lokasi = tempat?.lokasi || [];
  const lain = tempat?.lain || [];
  // Kurator: turunkan kisah yang ternyata bermasalah (data pribadi, SARA). Penulis melihat alasannya.
  function turunkan() {
    if (alasanTurun.trim().length < 3) { setError('Tulis alasan penurunan untuk penulis.'); return; }
    konfirmasi('Turunkan kisah ini?', `${kisah.title}\nKisah hilang dari Beranda dan simpanan pembaca.`, 'Turunkan', async () => {
      setMenurunkan(true);
      try {
        await ApiService.takedownStory(id, alasanTurun.trim());
        beriTahu('Kisah diturunkan', 'Penulis bisa melihat alasannya di Kiriman Saya.');
        navigation.goBack();
      } catch (err) {
        setError(err.message);
        setMenurunkan(false);
      }
    });
  }

  // Ikon status bar putih selama layar ini tampil (hero gelap), kembali gelap saat pindah layar
  useFocusEffect(useCallback(() => {
    setStatusBarStyle('light');
    return () => setStatusBarStyle('dark');
  }, []));

  if (error && !kisah) return <Layar><TombolKembali /><PesanError pesan={error} onCobaLagi={cobaLagi} /></Layar>;
  if (!kisah) return <Layar><TombolKembali /><Memuat /></Layar>;

  const jenis = JENIS_KISAH.find((j) => j.value === kisah.type);
  const tersimpan = !!kisah.saved_by_me;
  const paragraf = (kisah.body || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);

  return (
    <ScrollView style={styles.latar} contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      {/* Foto hero penuh; tanpa foto tetap blok navy */}
      <View style={[styles.hero, { height: 320 + insets.top, paddingTop: insets.top + 8 }]}>
        {/* Tanpa foto: ikon jenis samar di latar navy; tertutup sendiri kalau fotonya ada */}
        <View pointerEvents="none" style={styles.ikonLatar}>
          <Feather name={JENIS_KISAH.find((j) => j.value === kisah.type)?.ikon || 'book-open'} size={160}
            color="rgba(255,255,255,0.1)" />
        </View>
        <FotoAcara url={kisah.image_url} style={StyleSheet.absoluteFill} label={`Foto ${kisah.title}`} />
        <LinearGradient pointerEvents="none" colors={['rgba(22,42,69,0.35)', 'rgba(22,42,69,0.4)', warna.navy]}
          locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        <View style={styles.barisHero}>
          <TombolHero ikon="chevron-left" label="Kembali" onPress={() => navigation.goBack()} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {kisah.location ? (
              <TombolHero ikon="map" label="Lihat di peta"
                onPress={() => bukaTautan(tautanPeta(kisah.location.lat, kisah.location.lon))} />
            ) : null}
            <TombolHero ikon="bookmark" label={tersimpan ? 'Hapus dari Tersimpan' : 'Simpan kisah'}
              aktif={tersimpan} memuat={menyimpan} onPress={toggleSimpan} />
          </View>
        </View>
        <View style={{ gap: 8, alignItems: 'flex-start' }}>
          <View style={styles.pilJenis}>
            <Teks tebal="semibold" ukuran={11} warna={warna.putih}>{jenis?.label || kisah.type}</Teks>
          </View>
          <Teks tebal="judul" ukuran={24} warna={warna.putih} style={{ lineHeight: 30 }}>{kisah.title}</Teks>
          <Teks tebal="medium" ukuran={12} warna="rgba(255,255,255,0.8)">
            {ApiService.regionName(kisah.region_code)} • {kisah.read_count_7d ?? 0} dibaca 7 hari terakhir
            {kisah.published_at ? ` • ${formatPendek(kisah.published_at)}` : ''}
          </Teks>
        </View>
      </View>

      {/* Lembar artikel yang menumpuk di atas foto */}
      <View style={styles.lembar}>
        <View style={styles.penulis}>
          <View style={styles.avatar}>
            <Teks tebal="judul" ukuran={14} warna={warna.putih}>{(kisah.author_display || '?').charAt(0).toUpperCase()}</Teks>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Teks tebal="judulSedang" ukuran={15} numberOfLines={1} style={{ flexShrink: 1 }}>{kisah.author_display}</Teks>
              <Feather name="check-circle" size={14} color={warna.primer} />
              {kisah.local_label ? (
                <View style={styles.wargaLokal}>
                  <Teks tebal="semibold" ukuran={10} warna={warna.primer}>{LABEL_SETEMPAT}</Teks>
                </View>
              ) : null}
            </View>
            <Teks ukuran={11} warna={warna.redup}>Dikurasi tim kurator · {kisah.save_count ?? 0} menyimpan</Teks>
            {kisah.local_label ? <Teks ukuran={11} warna={warna.redup}>{KETERANGAN_SETEMPAT}</Teks> : null}
          </View>
        </View>

        {kisah.summary ? (
          <View style={styles.ringkasan}>
            <Teks tebal="semibold" ukuran={11} warna={warna.primer}>RINGKASAN</Teks>
            <Teks ukuran={14} warna={warna.gelap} style={{ lineHeight: 22 }}>{kisah.summary}</Teks>
          </View>
        ) : null}

        <View style={{ gap: 12 }}>
          {paragraf.map((t, i) => (
            <Teks key={i} ukuran={15} warna={warna.redup} style={{ lineHeight: 25 }}>{t}</Teks>
          ))}
        </View>

        {kisah.image_url && kisah.image_credit ? (
          // Kredit foto: pembuat dan lisensi. Foto dari Wikimedia Commons (kisah seed) punya image_page,
          // tautan ke halaman berkasnya; foto kiriman warga tidak.
          <Teks ukuran={11} warna={tautanAman(kisah.image_page) ? warna.primer : warna.redup}
            onPress={tautanAman(kisah.image_page) ? () => bukaTautan(kisah.image_page) : undefined}>
            Foto sampul: {[kisah.image_credit, kisah.image_license, tautanAman(kisah.image_page) ? 'Wikimedia Commons' : null]
              .filter(Boolean).join(' · ')}
          </Teks>
        ) : null}

        <Bagian judul="Sumber dan lisensi">
          {kisah.sources?.length ? kisah.sources.map((s, i) => {
            const tautan = tautanAman(s.url_or_ref);
            const lisensi = lisensiSumber(s, kisah);
            return (
              <View key={i} style={styles.sumber}>
                <Feather name={tautan ? 'link-2' : 'book-open'} size={15} color={warna.primer} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Teks ukuran={13} warna={tautan ? warna.primer : warna.redup}
                    onPress={tautan ? () => bukaTautan(s.url_or_ref) : undefined}>
                    {LABEL_SUMBER[s.kind] ? `${LABEL_SUMBER[s.kind]}: ` : ''}{s.url_or_ref}
                  </Teks>
                  {lisensi ? <Teks ukuran={11} warna={warna.redup}>Lisensi {lisensi}</Teks> : null}
                </View>
              </View>
            );
          }) : (
            <View style={styles.sumber}>
              <Feather name="mic" size={15} color={warna.primer} style={{ marginTop: 2 }} />
              <Teks ukuran={13} warna={warna.redup} style={{ flex: 1 }}>Pengetahuan lisan warga, tanpa sumber tertulis.</Teks>
            </View>
          )}
        </Bagian>

        {/* Versi lain dari kisah yang sama, ditautkan kurator saat menerbitkan (tautan dua arah) */}
        {kisah.related?.length > 0 && (
          <Bagian judul="Versi lain dari kisah ini">
            {kisah.related.map((r) => (
              <Pressable key={r.id} onPress={() => navigation.push('DetailKisah', { id: r.id })} accessibilityRole="link"
                style={({ pressed }) => [styles.sumber, pressed && { opacity: 0.7 }]}>
                <Feather name="book-open" size={15} color={warna.primer} style={{ marginTop: 2 }} />
                <Teks ukuran={13} warna={warna.primer} style={{ flex: 1 }}>{r.title}</Teks>
              </Pressable>
            ))}
          </Bagian>
        )}

        {lokasi.length > 0 && (
          <Panel judul="Lokasi kisah ini" sumber={tempat.sumber}>
            {lokasi.map((x) => (
              <KartuTempat key={x.id} tempat={x} tanggal={hariIni} keteranganHari="hari ini" />
            ))}
          </Panel>
        )}
        {lain.length > 0 && (
          <Panel judul={tempat.judulLain} sumber={tempat.sumber}>
            {lain.map((x) => (
              <KartuTempat key={x.id} tempat={x} tanggal={hariIni} keteranganHari="hari ini" />
            ))}
          </Panel>
        )}
        {error ? <Teks ukuran={12} warna={warna.merah}>{error}</Teks> : null}
        {kurator && (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Teks tebal="bold" ukuran={13} warna={warna.redup}>MENU KURATOR</Teks>
            <Input label="Alasan menurunkan kisah" placeholder="Contoh: memuat alamat rumah warga"
              value={alasanTurun} onChangeText={setAlasanTurun} maxLength={1000} />
            <Tombol label="Turunkan kisah" ikon="eye-off" sekunder loading={menurunkan} onPress={turunkan} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ikonLatar: { position: 'absolute', right: 24, bottom: 96 },
  wargaLokal: { backgroundColor: warna.es, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  ringkasan: { backgroundColor: warna.es, borderRadius: 12, padding: 14, gap: 4 },
  latar: { flex: 1, backgroundColor: warna.putih },
  hero: {
    backgroundColor: warna.navy, overflow: 'hidden', paddingHorizontal: 16, paddingBottom: 40,
    justifyContent: 'space-between',
  },
  barisHero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tombolHero: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(22,42,69,0.45)',
    alignItems: 'center', justifyContent: 'center',
  },
  pilJenis: { backgroundColor: warna.primer, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  lembar: {
    marginTop: -20, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: warna.putih,
    paddingHorizontal: 16, paddingTop: 24, gap: 18,
  },
  penulis: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: warna.aksen,
    alignItems: 'center', justifyContent: 'center',
  },
  sumber: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
});
