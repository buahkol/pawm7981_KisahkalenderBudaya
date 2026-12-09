// Foto kisah (image_url dari Wikimedia Commons, https). Kalau tidak ada atau gagal dimuat,
// kembali ke kotak cokelat placeholder supaya tata letak kartu tidak berubah.
import { useState } from 'react';
import { Image } from 'react-native';
import Gambar from './Gambar';
import { urlFotoAman } from './FotoAcara';
import { warna } from '../theme';

export default function FotoKisah({ kisah, ukuran = 72, tinggi }) {
  const url = kisah?.image_url;
  const [urlGagal, setUrlGagal] = useState(null);
  if (!urlFotoAman(url) || urlGagal === url) return <Gambar ukuran={ukuran} tinggi={tinggi} />;
  return (
    <Image
      source={{ uri: url.trim() }}
      style={{ width: tinggi ? '100%' : ukuran, height: tinggi || ukuran, borderRadius: 12, backgroundColor: warna.cokelat }}
      resizeMode="cover"
      onError={() => setUrlGagal(url)}
      accessibilityLabel={`Foto ${kisah.title}`}
    />
  );
}
