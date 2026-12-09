// Satu tempat dari Katalog Tempat Jelajah Rute: foto, nama, kategori, jarak, status buka.
// Ditekan -> buka lokasinya di aplikasi peta.
import { useState } from 'react';
import { Image, Linking, Pressable, View, StyleSheet } from 'react-native';
import Teks from './Teks';
import Gambar from './Gambar';
import { urlFotoAman, sumberFoto } from './FotoAcara';
import { warna } from '../theme';
import { formatJarak, statusBuka } from '../utils/lokasi';

// tanggal: 'YYYY-MM-DD' untuk status buka; keteranganHari: misalnya 'hari ini' atau 'di hari acara'
export default function KartuTempat({ tempat, tanggal, keteranganHari }) {
  const [fotoGagal, setFotoGagal] = useState(false);
  const status = tanggal ? statusBuka(tempat.jam_buka, tanggal) : null;
  const kategori = tempat.kategori ? tempat.kategori[0].toUpperCase() + tempat.kategori.slice(1) : '';
  const info = [kategori, formatJarak(tempat.jarak_km)].filter(Boolean).join(' · ');

  const bukaPeta = () => Linking.openURL(
    `https://www.google.com/maps/search/?api=1&query=${tempat.lat},${tempat.lon}`,
  );

  return (
    <Pressable onPress={bukaPeta} style={({ pressed }) => [styles.kartu, pressed && { opacity: 0.7 }]}>
      {tempat.foto && urlFotoAman(tempat.foto.url) && !fotoGagal ? (
        <Image
          source={sumberFoto(tempat.foto.url)}
          style={styles.foto}
          onError={() => setFotoGagal(true)}
          accessibilityLabel={`Foto ${tempat.nama}`}
        />
      ) : <Gambar ukuran={64} />}
      <View style={styles.isi}>
        <Teks tebal="semibold" ukuran={13} numberOfLines={2}>{tempat.nama}</Teks>
        {info ? <Teks ukuran={11} warna={warna.redup}>{info}</Teks> : null}
        {status ? (
          <Teks tebal="medium" ukuran={11} warna={status.buka ? warna.hijau : warna.merah}>
            {status.teks}{keteranganHari ? ` ${keteranganHari}` : ''}
          </Teks>
        ) : null}
        {tempat.foto && !fotoGagal ? (
          <Teks ukuran={9} warna={warna.redup} numberOfLines={1}>Foto: {tempat.foto.kredit}</Teks>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kartu: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  foto: { width: 64, height: 64, borderRadius: 12, backgroundColor: warna.primer },
  isi: { flex: 1, gap: 2 },
});
