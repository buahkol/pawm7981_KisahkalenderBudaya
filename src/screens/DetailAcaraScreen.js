// Detail acara + data dari layanan lain:
//   - Open-Meteo: prakiraan cuaca di lokasi & tanggal acara
//   - Jelajah Rute: tempat menarik di sekitar lokasi acara (Katalog Tempat)
//   - SIGAP: faskes terdekat dari lokasi acara (Direktori Faskes) dan rute aman ke faskes (Rute Aman)
// Kurator juga bisa mengubah atau menghapus acara dari layar ini. Sorotan diaktifkan lewat
// antrean pembayaran Sorotan (pesanan penyelenggara), bukan dari sini.
// Penyelenggara bisa mengubah acaranya sendiri; kalau sudah terbit, acara dicek ulang kurator.
import { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import Panel from '../components/Panel';
import { HeaderDetail, FotoHero, TombolPil, Bagian, GridInfo, tautanPeta } from '../components/Detail';
import KartuTempat from '../components/KartuTempat';
import KartuFaskes from '../components/KartuFaskes';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { konfirmasi } from '../utils/konfirmasi';
import { warna } from '../theme';
import { formatPanjang, formatRentang, keISO, tambahHari, dariISO, BULAN_PENDEK, kemunculanBerikutnya } from '../utils/tanggal';
import { teksSorotanDijeda } from '../utils/sorotan';
import { bukaTautan, tautanAman } from '../utils/tautan';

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
      <Feather name={ikon} size={15} color={warna.primer} />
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
        const kemunculan = kemunculanBerikutnya(a);
        const tanggal = tanggalPrakiraan(mulaiKalender || kemunculan.start_date, selesaiKalender || kemunculan.end_date);
        // API layanan lain dipanggil bersamaan. Kalau salah satu gagal,
        // layar tetap tampil (allSettled tidak membatalkan yang lain).
        const [c, f, t] = await Promise.allSettled([
          tanggal
            ? ApiService.getCuacaAcara({ ...titik, date: tanggal })
            : Promise.resolve({ gagal: true, pesan: 'Prakiraan cuaca tersedia sekitar 2 minggu sebelum acara.' }),
          ApiService.getFaskesSekitar({ ...titik, limit: 3 }), // terdekat berapa pun jaraknya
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

  // Penyelenggara (bukan kurator) mengubah acaranya sendiri
  async function ubahSebagaiPenyelenggara() {
    if (acara.status !== 'published') {
      navigation.navigate('FormAcara', { acara });
      return;
    }
    // Pesanan Sorotan yang sedang berjalan tetap bisa dibayar atau dibatalkan selama acara ditinjau
    let pesanan = null;
    try {
      pesanan = (await ApiService.getSorotanAcara(acara.id)).open_order;
    } catch {
      // tanpa info pesanan, dialog tetap tampil
    }
    const sorotan = acara.featured
      ? `\n\nSorotan acara ini (sampai ${formatPanjang(acara.featured_until)}) dijeda selama ditinjau. `
        + 'Setelah disetujui, sisa harinya dihitung lagi mulai hari itu, jadi tidak ada hari yang hilang.'
      : '';
    const teksPesanan = !pesanan ? ''
      : pesanan.status === 'awaiting_payment'
        ? '\n\nPesanan Sorotanmu yang belum dibayar tetap bisa dibayar atau dibatalkan di Pasang Sorotan. '
          + 'Kurator mengaktifkannya setelah perubahan acara disetujui.'
        : '\n\nTransfer Sorotanmu tetap menunggu verifikasi. Kurator mengaktifkannya setelah perubahan acara '
          + 'disetujui. Kalau perubahan ditolak, kurator bisa menolak pesanan dan mengembalikan dananya.';
    konfirmasi('Ubah acara?',
      `Acara akan disembunyikan dari Kalender sampai kurator menyetujui perubahannya.${sorotan}${teksPesanan}`,
      'Lanjut', () => navigation.navigate('FormAcara', { acara }));
  }

  function hapus() {
    const pesan = acara?.recurrence === 'annual'
      ? 'Acara tahunan ini akan hilang dari semua tahun di Kalender.'
      : 'Acara akan hilang dari Kalender.';
    // Hapus lunak di backend: catatan pesanan dan pembayaran Sorotan tetap tersimpan
    const sorotan = 'Pesanan Sorotan yang belum dibayar dibatalkan. Riwayat pesanan dan pembayarannya tetap '
      + 'tersimpan; transfer yang menunggu verifikasi tetap ada di antrean Sorotan untuk ditolak dan dikembalikan.';
    konfirmasi('Hapus acara?', `${acara?.name}\n${pesan}\n${sorotan}`, 'Hapus', async () => {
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

  if (error) return <Layar><TombolKembali /><PesanError pesan={error} onCobaLagi={cobaLagi} /></Layar>;
  if (!acara) return <Layar><TombolKembali /><Memuat /></Layar>;

  const ramai = acara.expected_attendance >= 5000;
  const milikSaya = !kurator && !!user && acara.created_by === user.id;

  // Dari Kalender: tanggal kemunculan minggu itu. Dari tempat lain (Beranda, Acara Saya, antrean):
  // kemunculan berikutnya, supaya acara tahunan tidak tampil dengan tanggal tahun dasarnya.
  const kemunculan = kemunculanBerikutnya(acara);
  const mulai = mulaiKalender || kemunculan.start_date;
  const selesai = selesaiKalender || kemunculan.end_date || mulai;
  const kunjungan = tanggalKunjungan(mulai, selesai);
  const durasi = Math.round((dariISO(selesai) - dariISO(mulai)) / 86400000) + 1;
  const tglMulai = dariISO(mulai);

  // Tanpa foto: blok navy dengan tanggal besar, supaya hero tetap ada
  const heroTanggal = (
    <View style={styles.heroTanggal}>
      <Feather name="calendar" size={18} color="rgba(255,255,255,0.75)" />
      <Teks tebal="judul" ukuran={44} warna={warna.putih}>{String(tglMulai.getDate()).padStart(2, '0')}</Teks>
      <Teks tebal="semibold" ukuran={13} warna="rgba(255,255,255,0.8)">
        {BULAN_PENDEK[tglMulai.getMonth()]} {tglMulai.getFullYear()}
      </Teks>
    </View>
  );

  return (
    <Layar scroll style={{ gap: 20 }}>
      <HeaderDetail judul={acara.name} />
      <FotoHero url={acara.image_url} label={`Foto ${acara.name}`} cadangan={heroTanggal} />

      <View style={{ gap: 8 }}>
        {(acara.featured || (acara.status && acara.status !== 'published')) && (
          <View style={styles.baris}>
            {acara.featured && (
              <View style={styles.sorotan}>
                <Feather name="star" size={11} color={warna.amber} />
                <Teks tebal="semibold" ukuran={10} warna={warna.gelap}>SOROTAN · BERBAYAR</Teks>
              </View>
            )}
            {acara.status && acara.status !== 'published' && (
              <Teks tebal="semibold" ukuran={12} warna={warna.merah} style={{ flex: 1 }}>
                {acara.status === 'in_review' ? 'Menunggu tinjauan kurator, belum tampil di Kalender.'
                  : `Acara ditolak kurator.${acara.review_note ? ` Alasan: ${acara.review_note}` : ''}`}
              </Teks>
            )}
          </View>
        )}
        <Teks tebal="judul" ukuran={26} style={{ lineHeight: 32 }}>{acara.name}</Teks>
        <View style={styles.barisAntara}>
          <View style={[styles.baris, { flex: 1 }]}>
            <Feather name="calendar" size={16} color={warna.navy} />
            <Teks tebal="semibold" ukuran={14} style={{ flex: 1 }}>{formatRentang(mulai, selesai)}</Teks>
          </View>
          <TombolPil label="Arah" ikon="navigation"
            onPress={() => bukaTautan(tautanPeta(acara.location.lat, acara.location.lon))} />
        </View>
        <View style={[styles.baris, { alignItems: 'flex-start' }]}>
          <Feather name="map-pin" size={15} color={warna.primer} style={{ marginTop: 1 }} />
          <Teks ukuran={13} warna={warna.redup} style={{ flex: 1 }}>{acara.location_text}</Teks>
        </View>
      </View>

      <GridInfo items={[
        { ikon: acara.setting === 'outdoor' ? 'sun' : 'home', warna: warna.amber, label: 'Tempat',
          nilai: acara.setting === 'outdoor' ? 'Outdoor' : 'Indoor' },
        { ikon: 'users', warna: warna.primer, label: 'Pengunjung',
          nilai: `±${Number(acara.expected_attendance || 0).toLocaleString('id-ID')}` },
        { ikon: 'clock', warna: '#E53935', label: 'Durasi', nilai: `${durasi} hari` },
        { ikon: 'repeat', warna: warna.hijau, label: 'Jadwal', nilai: acara.recurrence === 'annual' ? 'Tahunan' : 'Sekali' },
      ]} />

      {acara.description ? (
        <Bagian judul="Tentang acara">
          <Teks ukuran={15} style={{ lineHeight: 24 }}>{acara.description}</Teks>
        </Bagian>
      ) : null}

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
        {ramai && <Teks tebal="semibold" ukuran={12} warna={warna.primer}>Acara ramai. Kenali faskes terdekat sebelum berangkat.</Teks>}
        {!faskes ? <Memuat />
          : faskes.gagal || faskes.items.length === 0 ? <Teks ukuran={12} warna={warna.redup}>Data faskes belum tersedia.</Teks>
            : faskes.items.map((f) => (
              <KartuFaskes key={f.id} faskes={f} titik={acara.location} />
            ))}
      </Panel>

      {tautanAman(acara.source_url) ? (
        <Tombol label="Sumber informasi" ikon="external-link" sekunder onPress={() => bukaTautan(acara.source_url)} />
      ) : null}

      {milikSaya && (
        <View style={styles.kurator}>
          <Teks tebal="bold" ukuran={13} warna={warna.redup}>ACARA SAYA</Teks>
          {acara.featured_paused_since ? (
            <Teks ukuran={12} style={{ lineHeight: 18 }}>{teksSorotanDijeda(acara)}</Teks>
          ) : null}
          {acara.status === 'published' && (
            <Tombol label={acara.featured ? 'Perpanjang Sorotan' : 'Pasang Sorotan di Beranda'} ikon="star"
              onPress={() => navigation.navigate('PesanSorotan', { id: acara.id })} />
          )}
          <Tombol label="Ubah acara" ikon="edit-2" sekunder onPress={ubahSebagaiPenyelenggara} />
        </View>
      )}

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
        </View>
      )}
    </Layar>
  );
}

const styles = StyleSheet.create({
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barisAntara: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  heroTanggal: {
    height: 150, borderRadius: 20, backgroundColor: warna.navy, alignItems: 'center', justifyContent: 'center', gap: 2,
  },
  kurator: { gap: 8, marginTop: 8 },
  sorotan: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4,
  },
  duaTombol: { flexDirection: 'row', gap: 10 },
});
