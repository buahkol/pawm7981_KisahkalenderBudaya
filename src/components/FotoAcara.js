// Foto acara dari penyelenggara (image_url, https). Kalau tidak ada atau gagal dimuat,
// tidak menampilkan apa-apa: pemanggil tetap terlihat baik dengan warna polos.
import { useState } from 'react';
import { Image, Platform } from 'react-native';

// Wikimedia Commons memblokir User-Agent bawaan OkHttp Android (403); sertakan User-Agent aplikasi di native.
const HEADER_FOTO = Platform.OS === 'web'
  ? undefined
  : { 'User-Agent': 'KisahKalenderBudaya/1.0 (https://ciciclaypot.stei.fun)' };

export function urlFotoAman(url) {
  return typeof url === 'string' && /^https:\/\/\S+$/i.test(url.trim());
}

export function sumberFoto(url) {
  const uri = typeof url === 'string' ? url.trim() : '';
  return HEADER_FOTO ? { uri, headers: HEADER_FOTO } : { uri };
}

export default function FotoAcara({ url, style, label }) {
  // Simpan URL yang gagal (bukan sekadar true/false): saat URL diganti, misalnya sambil mengetik
  // di formulir, foto baru tetap dicoba dimuat.
  const [urlGagal, setUrlGagal] = useState(null);
  if (!urlFotoAman(url) || urlGagal === url) return null;
  return (
    <Image source={sumberFoto(url)} style={style} resizeMode="cover" onError={() => setUrlGagal(url)}
      accessibilityLabel={label} />
  );
}
