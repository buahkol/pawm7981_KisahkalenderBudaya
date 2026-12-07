// Detail acara + data dari layanan lain:
//   - Open-Meteo: prakiraan cuaca di lokasi & tanggal acara
//   - Jelajah Rute: tempat menarik di sekitar lokasi acara (Katalog Tempat)
//   - SIGAP: fasilitas kesehatan terdekat dari lokasi acara
// Kurator juga bisa mengubah, menghapus, atau menjadikan acara Sorotan dari layar ini.
import { useCallback, useState } from 'react';
import { View, Linking, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import Panel from '../components/Panel';
import KartuTempat from '../components/KartuTempat';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { konfirmasi, beriTahu } from '../utils/konfirmasi';
import { warna } from '../theme';
import { formatPanjang, formatRentang, keISO, tambahHari } from '../utils/tanggal';

// Prakiraan cuaca Open-Meteo hanya ada untuk hari ini s.d. ~15 hari ke depan.
// Mengembalikan tanggal yang bisa ditanyakan, atau null kalau belum/tidak bisa.
function tanggalPrakiraan(mulai, selesai) {
  const hariIni = keISO(new Date());
  const batas = keISO(tambahHari(new Date(), 15));
  if ((selesai || mulai) < hariIni) return null; // acara sudah lewat
  const t = mulai < hariIni ? hariIni : mulai; // acara sedang berlangsung -> pakai hari ini
  return t <= batas ? t : null; // masih terlalu jauh
}

const RADIUS_TEMPAT_KM = 5;

function Baris({ ikon, children }) {
  return (
    <View style={styles.baris}>
      <Feather name={ikon} size={15} color={warna.cokelat} />
      <Teks ukuran={13} style={{ flex: 1 }}>{children}</Teks>
    </View>
  );
}

// Tanggal untuk status buka tempat: hari acara (atau hari ini kalau acara sedang berlangsung).
// Kalau acara sudah lewat, pakai hari ini.
function tanggalKunjungan(mulai, selesai) {
  const hariIni = keISO(new Date());
  if ((selesai || mulai) < hariIni) return { tanggal: hariIni, keterangan: 'hari ini' };
  return mulai > hariIni
    ? { tanggal: mulai, keterangan: 'di hari acara' }
    : { tanggal: hariIni, keterangan: 'hari ini' };
}

export default function DetailAcaraScreen({ route, navigation }) {
  // start_date/end_date dari Kalender = tanggal kejadian minggu itu (penting untuk acara tahunan)
  const { id, start_date: mulaiKalender, end_date: selesaiKalender } = route.params;
  const { user } = useAuth();
  const kurator = user?.role === 'curator';
  const [menghapus, setMenghapus] = useState(false);
  const [menyorot, setMenyorot] = useState(false);
  const [acara, setAcara] = useState(null);
  const [cuaca, setCuaca] = useState(null);
  const [faskes, setFaskes] = useState(null);
  const [tempat, setTempat] = useState(null);
  const [error, setError] = useState(null);

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan

  // useFocusEffect: dimuat ulang juga setelah kurator selesai mengubah acara
  useFocusEffect(useCallback(() => {
    let batal = false;
    void percobaan; // tombol "Coba lagi" menaikkan angka ini supaya data dimuat ulang
    (async () => {
      try {
        const a = await ApiService.getEvent(id);
        if (batal) return;
        setError(null);
        setAcara(a);
        const titik = { lat: a.location.lat, lon: a.location.lon };
        const tanggal = tanggalPrakiraan(mulaiKalender || a.start_date, selesaiKalender || a.end_date);
        // API layanan lain dipanggil bersamaan. Kalau salah satu gagal,
        // layar tetap tampil (allSettled tidak membatalkan yang lain).
        const [c, f, t] = await Promise.allSettled([
          tanggal
            ? ApiService.getCuacaAcara({ ...titik, date: tanggal })
            : Promise.resolve({ gagal: true, pesan: 'Prakiraan cuaca tersedia sekitar 2 minggu sebelum acara.' }),
          ApiService.getFaskesSekitar({ ...titik, radius_m: 2000 }),
          ApiService.getTempatSekitar({ ...titik, radius_km: RADIUS_TEMPAT_KM, limit: 3 }),
        ]);
        if (batal) return;
        setCuaca(c.status === 'fulfilled' ? c.value : { gagal: true });
        setFaskes(f.status === 'fulfilled' ? f.value : { gagal: true });
        setTempat(t.status === 'fulfilled' ? t.value : { gagal: true });
      } catch (err) {
        if (!batal) setError(err.message);
      }
    })();
    return () => { batal = true; };
  }, [id, mulaiKalender, selesaiKalender, percobaan]));

  const cobaLagi = () => { setError(null); setPercobaan((n) => n + 1); };

  function hapus() {
    const pesan = acara?.recurrence === 'annual'
      ? 'Acara tahunan ini akan hilang dari semua tahun di Kalender.'
      : 'Acara akan hilang dari Kalender.';
    konfirmasi('Hapus acara?', `${acara?.name}\n${pesan}`, 'Hapus', async () => {
      setMenghapus(true);
      try {
        await ApiService.deleteEvent(id);
        navigation.goBack();
      } catch (err) {
        setMenghapus(false);
        setError(err.message);
      }
    });
  }

  // Dipanggil kurator setelah transfer penyelenggara diterima. Tiap tekan = tambah 1 minggu.
  function jadikanSorotan() {
    const pesan = acara?.featured
      ? `Sorotan aktif sampai ${formatPanjang(acara.featured_until)}. Perpanjang 1 minggu?`
      : 'Pastikan pembayaran penyelenggara sudah diterima. Sorotan berlaku 7 hari mulai hari ini.';
    konfirmasi('Jadikan Sorotan?', pesan, 'Ya, aktifkan', async () => {
      setMenyorot(true);
      try {
        setAcara(await ApiService.featureEvent(id, 1));
      } catch (err) {
        beriTahu('Gagal', err.message);
      } finally {
        setMenyorot(false);
      }
    });
  }

  if (error) return <Layar><TombolKembali label="Kembali" /><PesanError pesan={error} onCobaLagi={cobaLagi} /></Layar>;
  if (!acara) return <Layar><TombolKembali label="Kembali" /><Memuat /></Layar>;

  const ramai = acara.expected_attendance >= 5000;
  const kunjungan = tanggalKunjungan(mulaiKalender || acara.start_date, selesaiKalender || acara.end_date);

  return (
    <Layar scroll>
      <TombolKembali label="Kembali" />
      {acara.featured && (
        <View style={styles.sorotan}>
          <Feather name="star" size={12} color={warna.putih} />
          <Teks tebal="bold" ukuran={11} warna={warna.putih}>SOROTAN · BERBAYAR</Teks>
        </View>
      )}
      {acara.status && acara.status !== 'published' && (
        <Teks tebal="semibold" ukuran={12} warna={warna.merah}>
          {acara.status === 'in_review' ? 'Menunggu tinjauan kurator, belum tampil di Kalender.' : 'Acara ditolak kurator.'}
        </Teks>
      )}
      <Teks tebal="extrabold" ukuran={20}>{acara.name}</Teks>
      <Baris ikon="calendar">{formatRentang(mulaiKalender || acara.start_date, selesaiKalender || acara.end_date)}</Baris>
      <Baris ikon="map-pin">{acara.location_text}</Baris>
      <Baris ikon="users">
        {acara.setting === 'outdoor' ? 'Outdoor' : 'Indoor'} · perkiraan ±{Number(acara.expected_attendance).toLocaleString('id-ID')} pengunjung
      </Baris>
      {acara.description ? <Teks ukuran={14} style={{ lineHeight: 22 }}>{acara.description}</Teks> : null}

      <Panel judul="Prakiraan cuaca" sumber={cuaca?.sumber || 'Open-Meteo'}>
        {!cuaca ? <Memuat />
          : cuaca.gagal ? <Teks ukuran={12} warna={warna.redup}>{cuaca.pesan || 'Data cuaca belum tersedia.'}</Teks>
            : (
              <>
                <Baris ikon="cloud">{cuaca.kondisi}</Baris>
                {cuaca.suhu_min != null && <Baris ikon="thermometer">{cuaca.suhu_min}° sampai {cuaca.suhu_max}°C</Baris>}
                {cuaca.peluang_hujan != null && <Baris ikon="cloud-rain">Peluang hujan {cuaca.peluang_hujan}%</Baris>}
                {acara.setting === 'outdoor' && cuaca.peluang_hujan >= 50 && (
                  <Teks tebal="semibold" ukuran={12} warna={warna.merah}>Acara outdoor, siapkan payung atau jas hujan.</Teks>
                )}
              </>
            )}
      </Panel>

      <Panel judul="Tempat menarik di sekitar" sumber={tempat?.sumber || 'Jelajah Rute'}>
        {!tempat ? <Memuat />
          : tempat.gagal ? <Teks ukuran={12} warna={warna.redup}>Data tempat belum tersedia.</Teks>
            : tempat.items.length === 0
              ? <Teks ukuran={12} warna={warna.redup}>Belum ada tempat di katalog dalam radius {RADIUS_TEMPAT_KM} km.</Teks>
              : tempat.items.map((x) => (
                <KartuTempat key={x.id} tempat={x} tanggal={kunjungan.tanggal} keteranganHari={kunjungan.keterangan} />
              ))}
      </Panel>

      <Panel judul="Faskes terdekat" sumber={faskes?.sumber || 'SIGAP'}>
        {ramai && <Teks tebal="semibold" ukuran={12} warna={warna.cokelat}>Acara ramai. Kenali faskes terdekat sebelum berangkat.</Teks>}
        {!faskes ? <Memuat />
          : faskes.gagal || faskes.items.length === 0 ? <Teks ukuran={12} warna={warna.redup}>Data faskes belum tersedia.</Teks>
            : faskes.items.slice(0, 3).map((f) => (
              <View key={f.id} style={styles.faskes}>
                <Feather name="plus-square" size={18} color={warna.cokelat} />
                <View style={{ flex: 1 }}>
                  <Teks tebal="semibold" ukuran={13}>{f.nama}</Teks>
                  <Teks ukuran={11} warna={warna.redup}>
                    {f.jarak_m != null ? `${(f.jarak_m / 1000).toFixed(1)} km · ` : ''}{f.buka_24_jam ? 'Buka 24 jam' : f.jam_buka}
                  </Teks>
                </View>
              </View>
            ))}
      </Panel>

      {acara.source_url ? (
        <Tombol label="Sumber informasi" ikon="external-link" sekunder onPress={() => Linking.openURL(acara.source_url)} />
      ) : null}

      {kurator && (
        <View style={styles.kurator}>
          <Teks tebal="bold" ukuran={13} warna={warna.redup}>MENU KURATOR</Teks>
          <View style={styles.duaTombol}>
            <View style={{ flex: 1 }}>
              <Tombol label="Ubah" ikon="edit-2" sekunder onPress={() => navigation.navigate('FormAcara', { acara })} />
            </View>
            <View style={{ flex: 1 }}>
              <Tombol label="Hapus" ikon="trash-2" sekunder loading={menghapus} onPress={hapus} />
            </View>
          </View>
          {(acara.status || 'published') === 'published' && (
            <Tombol label={acara.featured ? 'Perpanjang Sorotan 1 minggu' : 'Jadikan Sorotan 1 minggu'} ikon="star"
              sekunder loading={menyorot} onPress={jadikanSorotan} />
          )}
        </View>
      )}
    </Layar>
  );
}

const styles = StyleSheet.create({
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  faskes: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kurator: { gap: 8, marginTop: 8 },
  sorotan: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: warna.tan, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  duaTombol: { flexDirection: 'row', gap: 10 },
});
