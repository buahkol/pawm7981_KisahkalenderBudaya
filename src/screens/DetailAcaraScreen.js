// Detail acara + data dari 2 kelompok lain:
//   - Jelajah Rute: prakiraan cuaca di lokasi & tanggal acara
//   - SIGAP: fasilitas kesehatan terdekat dari lokasi acara
import { useEffect, useState } from 'react';
import { View, Linking, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna } from '../theme';
import { formatRentang, keISO, tambahHari } from '../utils/tanggal';

// Prakiraan cuaca hanya ada untuk hari ini s.d. ~15 hari ke depan.
function tanggalPrakiraan(mulai, selesai) {
  const hariIni = keISO(new Date());
  const batas = keISO(tambahHari(new Date(), 15));
  if ((selesai || mulai) < hariIni) return null;        // acara sudah lewat
  const t = mulai < hariIni ? hariIni : mulai;          // sedang berlangsung -> hari ini
  return t <= batas ? t : null;                         // terlalu jauh -> belum ada
}

function Baris({ ikon, children }) {
  return (
    <View style={styles.baris}>
      <Feather name={ikon} size={15} color={warna.cokelat} />
      <Teks ukuran={13} style={{ flex: 1 }}>{children}</Teks>
    </View>
  );
}

function Panel({ judul, sumber, children }) {
  return (
    <View style={styles.panel}>
      <View style={styles.judulPanel}>
        <Teks tebal="bold" ukuran={14}>{judul}</Teks>
        <Teks tebal="medium" ukuran={10} warna={warna.redup}>dari {sumber}</Teks>
      </View>
      {children}
    </View>
  );
}

export default function DetailAcaraScreen({ route }) {
  const { id } = route.params;
  const [acara, setAcara] = useState(null);
  const [cuaca, setCuaca] = useState(null);
  const [faskes, setFaskes] = useState(null);
  const [error, setError] = useState(null);

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const a = await ApiService.getEvent(id);
        if (batal) return;
        setError(null);
        setAcara(a);
        const titik = { lat: a.location.lat, lon: a.location.lon };
        const tanggalCuaca = tanggalPrakiraan(a.start_date, a.end_date);
        // Dua API kelompok lain dipanggil bersamaan. Kalau salah satu gagal,
        // layar tetap tampil (allSettled tidak membatalkan yang lain).
        const [c, f] = await Promise.allSettled([
          tanggalCuaca
            ? ApiService.getCuacaAcara({ ...titik, date: tanggalCuaca })
            : Promise.resolve({ gagal: true, pesan: 'Prakiraan cuaca tersedia sekitar 2 minggu sebelum acara.' }),
          ApiService.getFaskesSekitar({ ...titik, radius_m: 2000 }),
        ]);
        if (batal) return;
        setCuaca(c.status === 'fulfilled' ? c.value : { gagal: true });
        setFaskes(f.status === 'fulfilled' ? f.value : { gagal: true });
      } catch (err) {
        if (!batal) setError(err.message);
      }
    })();
    return () => { batal = true; };
  }, [id, percobaan]);

  const cobaLagi = () => { setError(null); setPercobaan((n) => n + 1); };

  if (error) return <Layar><TombolKembali label="Kalender" /><PesanError pesan={error} onCobaLagi={cobaLagi} /></Layar>;
  if (!acara) return <Layar><TombolKembali label="Kalender" /><Memuat /></Layar>;

  const ramai = acara.expected_attendance >= 5000;

  return (
    <Layar scroll>
      <TombolKembali label="Kalender" />
      <Teks tebal="extrabold" ukuran={20}>{acara.name}</Teks>
      <Baris ikon="calendar">{formatRentang(acara.start_date, acara.end_date)}</Baris>
      <Baris ikon="map-pin">{acara.location_text}</Baris>
      <Baris ikon="users">
        {acara.setting === 'outdoor' ? 'Outdoor' : 'Indoor'} · perkiraan ±{Number(acara.expected_attendance).toLocaleString('id-ID')} pengunjung
      </Baris>
      {acara.description ? <Teks ukuran={14} style={{ lineHeight: 22 }}>{acara.description}</Teks> : null}

      <Panel judul="Prakiraan cuaca" sumber={cuaca?.sumber || 'Jelajah Rute'}>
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
    </Layar>
  );
}

const styles = StyleSheet.create({
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  panel: { backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14, gap: 8 },
  judulPanel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faskes: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
