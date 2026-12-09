// Foto acara dari penyelenggara (image_url, https). Kalau tidak ada atau gagal dimuat,
// tidak menampilkan apa-apa: pemanggil tetap terlihat baik dengan warna polos.
import { useEffect, useState } from 'react';
import { Image, Platform } from 'react-native';

// Wikimedia Commons memblokir User-Agent bawaan OkHttp Android (403), dan Image bawaan RN di Android
// sering mengabaikan header User-Agent. Di native kita ambil lewat fetch() + cache data URI di memori.
const HEADER_FOTO = {
  'User-Agent': 'KisahKalenderBudaya/1.0 (https://ciciclaypot.stei.fun)',
  Accept: 'image/*',
};
const MAKS_CACHE = 60;
const cacheFoto = new Map();
const sedangDimuat = new Map();

export function urlFotoAman(url) {
  return typeof url === 'string' && /^https:\/\/\S+$/i.test(url.trim());
}

function simpanCache(uri, dataUri) {
  if (cacheFoto.size >= MAKS_CACHE) {
    const terlama = cacheFoto.keys().next().value;
    if (terlama !== undefined) cacheFoto.delete(terlama);
  }
  cacheFoto.set(uri, dataUri);
}

function unduhDataUri(uri) {
  if (cacheFoto.has(uri)) return Promise.resolve(cacheFoto.get(uri));
  if (sedangDimuat.has(uri)) return sedangDimuat.get(uri);

  const tugas = (async () => {
    try {
      const res = await fetch(uri, { headers: HEADER_FOTO });
      if (!res.ok) return null;
      const blob = await res.blob();
      const dataUri = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      if (dataUri) simpanCache(uri, dataUri);
      return dataUri;
    } catch {
      return null;
    } finally {
      sedangDimuat.delete(uri);
    }
  })();

  sedangDimuat.set(uri, tugas);
  return tugas;
}

export function useFotoUri(url) {
  const bersih = urlFotoAman(url) ? url.trim() : null;
  const langsungWeb = Platform.OS === 'web' ? bersih : null;
  const [uriSiap, setUriSiap] = useState(() => {
    if (!bersih) return null;
    if (langsungWeb) return langsungWeb;
    return cacheFoto.get(bersih) || null;
  });

  useEffect(() => {
    if (!bersih) {
      setUriSiap(null);
      return undefined;
    }
    if (Platform.OS === 'web') {
      setUriSiap(bersih);
      return undefined;
    }
    const dariCache = cacheFoto.get(bersih);
    if (dariCache) {
      setUriSiap(dariCache);
      return undefined;
    }
    let aktif = true;
    setUriSiap(null);
    unduhDataUri(bersih).then((hasil) => {
      if (aktif && hasil) setUriSiap(hasil);
    });
    return () => { aktif = false; };
  }, [bersih]);

  return uriSiap;
}

export default function FotoAcara({ url, style, label }) {
  const uri = useFotoUri(url);
  const [uriGagal, setUriGagal] = useState(null);
  if (!uri || uriGagal === uri) return null;
  return (
    <Image source={{ uri }} style={style} resizeMode="cover" onError={() => setUriGagal(uri)}
      accessibilityLabel={label} />
  );
}
