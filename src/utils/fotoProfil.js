// Foto profil: pilih dari galeri, potong persegi, kecilkan, lalu kompres JPEG sampai <= 500 KB.
// Backend (PUT /api/me/avatar) menolak foto di atas 500 KB, jadi semua pengecilan dilakukan di HP:
// unggahan kecil, hemat kuota, dan tidak membebani STB.
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export const BATAS_FOTO = 500 * 1024;          // sama dengan AVATAR_MAX_BYTES di backend
export const SISI_FOTO = [800, 600, 400];      // ukuran sisi (px) yang dicoba, dari yang terbesar
export const KUALITAS_FOTO = [0.85, 0.75, 0.65, 0.55, 0.45, 0.35];

// Ukuran byte asli dari teks base64 (tanpa awalan data:)
export function ukuranBase64(b64) {
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - pad;
}

// Turunkan kualitas JPEG bertahap sampai muat. simpan(kualitas) -> { base64 }. null kalau tidak muat.
export async function pilihKualitas(simpan, batas = BATAS_FOTO, daftar = KUALITAS_FOTO) {
  for (const q of daftar) {
    const hasil = await simpan(q);
    const ukuran = ukuranBase64(hasil.base64);
    if (ukuran <= batas) return { ...hasil, kualitas: q, ukuran };
  }
  return null;
}

// Kotak potong persegi di tengah gambar w x h
export function kotakTengah(w, h) {
  const s = Math.min(w, h);
  return { originX: Math.floor((w - s) / 2), originY: Math.floor((h - s) / 2), width: s, height: s };
}

// uri foto -> { base64, ukuran, kualitas, sisi } JPEG persegi <= 500 KB. Metadata kamera (EXIF/GPS)
// tidak ikut karena gambar dienkode ulang; backend juga membuangnya lagi.
export async function kompresFoto(uri) {
  // Foto kamera 12+ MP didekode langsung ke <= 2048 px supaya HP murah tidak kehabisan memori
  const awal = await ImageManipulator.manipulate(uri, { maxWidth: 2048, maxHeight: 2048 }).renderAsync();
  const kotak = kotakTengah(awal.width, awal.height);
  for (const target of SISI_FOTO) {
    const sisi = Math.min(kotak.width, target);
    const gambar = await ImageManipulator.manipulate(awal).crop(kotak).resize({ width: sisi, height: sisi }).renderAsync();
    const hasil = await pilihKualitas((q) => gambar.saveAsync({ format: SaveFormat.JPEG, compress: q, base64: true }));
    if (hasil) return { ...hasil, sisi };
  }
  throw new Error('Foto tidak bisa dikecilkan sampai 500 KB. Coba foto lain.');
}

// Buka galeri (dengan alat potong persegi). null kalau dibatalkan.
export async function pilihFotoGaleri() {
  const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!izin.granted) throw new Error('Izin galeri ditolak. Aktifkan di pengaturan HP untuk memilih foto.');
  const hasil = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1,
  });
  if (hasil.canceled || !hasil.assets?.length) return null;
  return hasil.assets[0].uri;
}
