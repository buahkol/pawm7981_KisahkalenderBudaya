// Satu faskes dari Direktori Faskes SIGAP, dengan tombol telepon dan "Rute aman".
// Rute aman dihitung oleh SIGAP (core domain mereka) dari lokasi acara ke faskes ini:
// rute tercepat vs teraman, masing-masing dengan skor aman 0-100.
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Teks from './Teks';
import ApiService from '../services/ApiService';
import { warna } from '../theme';
import { formatJarak } from '../utils/lokasi';

function warnaSkor(skor) {
  if (skor == null) return warna.redup;
  if (skor >= 80) return warna.hijau;
  if (skor >= 50) return warna.cokelat;
  return warna.merah;
}

function TombolKecil({ ikon, label, onPress, aktif = false }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.tombolKecil, aktif && styles.tombolAktif, pressed && { opacity: 0.7 }]}
    >
      <Feather name={ikon} size={13} color={aktif ? warna.putih : warna.cokelat} />
      <Teks tebal="semibold" ukuran={12} warna={aktif ? warna.putih : warna.cokelat}>{label}</Teks>
    </Pressable>
  );
}

function OpsiRute({ opsi, disarankan }) {
  if (!opsi) return null;
  const info = [
    opsi.jarak_km != null ? `${String(opsi.jarak_km).replace('.', ',')} km` : null,
    opsi.menit != null ? `±${opsi.menit} menit` : null,
  ].filter(Boolean).join(' · ');
  return (
    <View style={[styles.opsi, disarankan && styles.opsiDisarankan]}>
      <View style={styles.barisAntara}>
        <Teks tebal="semibold" ukuran={12} style={{ flex: 1 }}>{opsi.label}</Teks>
        {opsi.skor != null && (
          <Teks tebal="bold" ukuran={12} warna={warnaSkor(opsi.skor)}>Skor aman {opsi.skor}/100</Teks>
        )}
      </View>
      {info ? <Teks ukuran={11} warna={warna.redup}>{info}</Teks> : null}
      {opsi.catatan ? <Teks ukuran={11}>{opsi.catatan}</Teks> : null}
      {opsi.bahaya.map((b, i) => (
        <Teks key={i} ukuran={11} warna={warna.merah}>• {b.jenis}: {b.lokasi}</Teks>
      ))}
    </View>
  );
}

// faskes: hasil ApiService.getFaskesSekitar; titik: { lat, lon } lokasi acara
export default function KartuFaskes({ faskes, titik }) {
  const [terbuka, setTerbuka] = useState(false);
  const [rute, setRute] = useState(null); // null = belum dimuat, { gagal, pesan } atau hasil getRuteAman

  async function muatRute() {
    setRute(null);
    try {
      setRute(await ApiService.getRuteAman({ faskesId: faskes.id, lat: titik.lat, lon: titik.lon }));
    } catch (err) {
      setRute({ gagal: true, pesan: err.message });
    }
  }

  function toggleRute() {
    const buka = !terbuka;
    setTerbuka(buka);
    if (buka && (!rute || rute.gagal)) muatRute();
  }

  const info = [faskes.jenis, formatJarak(faskes.jarak_km)].filter(Boolean).join(' · ');
  const petunjukArah = () => Linking.openURL(
    `https://www.google.com/maps/dir/?api=1&origin=${titik.lat},${titik.lon}&destination=${faskes.lat},${faskes.lon}`,
  );

  return (
    <View style={styles.kartu}>
      <View style={styles.baris}>
        <Feather name="plus-square" size={18} color={warna.cokelat} />
        <View style={{ flex: 1, gap: 1 }}>
          <Teks tebal="semibold" ukuran={13}>{faskes.nama}</Teks>
          {info ? <Teks ukuran={11} warna={warna.redup}>{info}</Teks> : null}
          {faskes.jam_buka ? (
            <Teks ukuran={11} warna={faskes.buka_24_jam ? warna.hijau : warna.redup}>
              {faskes.buka_24_jam ? 'Buka 24 jam' : `Jam buka ${faskes.jam_buka}`}
            </Teks>
          ) : null}
        </View>
      </View>

      <View style={styles.tombolBaris}>
        {faskes.telepon ? (
          <TombolKecil ikon="phone" label="Telepon" onPress={() => Linking.openURL(`tel:${faskes.telepon.replace(/[^\d+]/g, '')}`)} />
        ) : null}
        <TombolKecil ikon="shield" label={terbuka ? 'Tutup rute aman' : 'Rute aman'} aktif={terbuka} onPress={toggleRute} />
      </View>

      {terbuka && (
        <View style={styles.rute}>
          {!rute ? <ActivityIndicator color={warna.cokelat} />
            : rute.gagal ? (
              <View style={{ gap: 4 }}>
                <Teks ukuran={12} warna={warna.redup}>Rute aman belum bisa dihitung. {rute.pesan}</Teks>
                <TombolKecil ikon="refresh-cw" label="Coba lagi" onPress={muatRute} />
              </View>
            ) : (
              <>
                <Teks ukuran={11} warna={warna.redup}>Dari lokasi acara, dihitung oleh {rute.sumber}</Teks>
                {rute.rekomendasi ? (
                  <Teks tebal="semibold" ukuran={12} warna={rute.semua_berisiko ? warna.merah : warna.gelap}>
                    {rute.rekomendasi}
                  </Teks>
                ) : null}
                <OpsiRute opsi={rute.teraman} disarankan />
                <OpsiRute opsi={rute.tercepat} />
                <TombolKecil ikon="navigation" label="Petunjuk arah di Google Maps" onPress={petunjukArah} />
              </>
            )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kartu: { gap: 8 },
  baris: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  barisAntara: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tombolBaris: { flexDirection: 'row', gap: 8, paddingLeft: 28, flexWrap: 'wrap' },
  tombolKecil: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: warna.cokelat, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5,
  },
  tombolAktif: { backgroundColor: warna.cokelat },
  rute: { gap: 6, marginLeft: 28, padding: 10, borderRadius: 12, backgroundColor: warna.putih },
  opsi: { gap: 2, padding: 8, borderRadius: 10, borderWidth: 1, borderColor: warna.abuInput },
  opsiDisarankan: { borderColor: warna.hijau },
});
