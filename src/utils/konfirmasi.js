// Dialog "Yakin?" yang jalan di HP maupun di browser.
// Alert.alert dengan beberapa tombol tidak tampil di versi web,
// jadi di web kita pakai window.confirm bawaan browser.
import { Alert, Platform } from 'react-native';

export function konfirmasi(judul, pesan, labelYa, onYa) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${judul}\n\n${pesan}`)) onYa();
    return;
  }
  Alert.alert(judul, pesan, [
    { text: 'Batal', style: 'cancel' },
    { text: labelYa, style: 'destructive', onPress: onYa },
  ]);
}

// Pesan singkat setelah sebuah aksi berhasil
export function beriTahu(judul, pesan) {
  if (Platform.OS === 'web') {
    window.alert(`${judul}\n\n${pesan}`);
    return;
  }
  Alert.alert(judul, pesan);
}
