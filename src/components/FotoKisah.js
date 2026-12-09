// Foto kisah (image_url dari Wikimedia Commons, https). Kalau tidak ada atau gagal dimuat,
// kembali ke kotak placeholder supaya tata letak kartu tidak berubah.
import { useState } from 'react';
import { Image } from 'react-native';
import Gambar from './Gambar';
import { useFotoUri } from './FotoAcara';
import { warna } from '../theme';

export default function FotoKisah({ kisah, ukuran = 72, tinggi }) {
  const uri = useFotoUri(kisah?.image_url);
  const [uriGagal, setUriGagal] = useState(null);
  if (!uri || uriGagal === uri) return <Gambar ukuran={ukuran} tinggi={tinggi} />;
  return (
    <Image
      source={{ uri }}
      style={{ width: tinggi ? '100%' : ukuran, height: tinggi || ukuran, borderRadius: 12, backgroundColor: warna.biruMuda }}
      resizeMode="cover"
      onError={() => setUriGagal(uri)}
      accessibilityLabel={`Foto ${kisah.title}`}
    />
  );
}
