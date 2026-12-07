// Buka link dari data pengguna dengan aman.
// Hanya http:// dan https:// yang dibuka. Skema lain (javascript:, intent:, file:) bisa
// menjalankan kode di versi web atau membuka aplikasi lain di Android, jadi diabaikan.
import { Linking } from 'react-native';

const POLA_HTTP = /^https?:\/\/\S+$/i;

export function tautanAman(url) {
  return typeof url === 'string' && POLA_HTTP.test(url.trim());
}

export function bukaTautan(url) {
  if (!tautanAman(url)) return;
  Linking.openURL(url.trim()).catch(() => {});
}
