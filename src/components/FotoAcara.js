// Foto acara dari penyelenggara (image_url, https). Kalau tidak ada atau gagal dimuat,
// tidak menampilkan apa-apa: pemanggil tetap terlihat baik dengan warna polos.
import { useState } from 'react';
import { Image } from 'react-native';

export function urlFotoAman(url) {
  return typeof url === 'string' && /^https:\/\/\S+$/i.test(url.trim());
}

export default function FotoAcara({ url, style, label }) {
  // Simpan URL yang gagal (bukan sekadar true/false): saat URL diganti, misalnya sambil mengetik
  // di formulir, foto baru tetap dicoba dimuat.
  const [urlGagal, setUrlGagal] = useState(null);
  if (!urlFotoAman(url) || urlGagal === url) return null;
  return (
    <Image source={{ uri: url.trim() }} style={style} resizeMode="cover" onError={() => setUrlGagal(url)}
      accessibilityLabel={label} />
  );
}
