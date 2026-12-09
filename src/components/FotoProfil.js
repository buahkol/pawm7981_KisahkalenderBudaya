// Foto profil bulat. Tanpa foto (atau foto gagal dimuat): huruf depan nama di lingkaran berwarna.
// url = avatar_url dari backend (path relatif berversi, mis. /api/users/usr_1/avatar?v=...).
import { useState } from 'react';
import { Image, View } from 'react-native';
import Teks from './Teks';
import { KKB_BASE_URL } from '../config';
import { warna } from '../theme';

export function alamatFoto(url) {
  if (!url) return null;
  return /^(https?:|file:|data:)/.test(url) ? url : KKB_BASE_URL + url;
}

export default function FotoProfil({ url, nama, ukuran = 40, style }) {
  const [gagal, setGagal] = useState(null); // url yang gagal dimuat
  const uri = alamatFoto(url);
  const bulat = { width: ukuran, height: ukuran, borderRadius: ukuran / 2 };
  if (uri && gagal !== uri) {
    return (
      <Image source={{ uri }} style={[bulat, { backgroundColor: warna.biruMuda }, style]}
        onError={() => setGagal(uri)} accessibilityLabel={nama ? `Foto profil ${nama}` : 'Foto profil'} />
    );
  }
  return (
    <View style={[bulat, { backgroundColor: warna.aksen, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Teks tebal="judul" ukuran={Math.round(ukuran * 0.4)} warna={warna.putih}>
        {(nama || '?').trim().charAt(0).toUpperCase()}
      </Teks>
    </View>
  );
}
