import { useCallback, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import FotoProfil from '../components/FotoProfil';
import Tombol from '../components/Tombol';
import { KartuEuy } from '../components/LencanaEuy';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { warna } from '../theme';

const PERAN = { contributor: 'Kontributor', curator: 'Kurator', admin: 'Admin' };

function Menu({ ikon, label, onPress, angka }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menu, pressed && { opacity: 0.7 }]}>
      <Feather name={ikon} size={18} color={warna.primer} />
      <Teks tebal="semibold" style={{ flex: 1 }}>{label}</Teks>
      {angka > 0 && (
        <View style={styles.angka}>
          <Teks tebal="bold" ukuran={11} warna={warna.putih}>{angka}</Teks>
        </View>
      )}
      <Feather name="chevron-right" size={18} color={warna.redup} />
    </Pressable>
  );
}

export default function ProfilScreen({ navigation }) {
  const { user, logout, refreshUser } = useAuth();
  const [jumlah, setJumlah] = useState({ disimpan: '-', dikirim: '-' });
  const [antrean, setAntrean] = useState(0);
  const [antreanAcara, setAntreanAcara] = useState(0);
  const [antreanSorotan, setAntreanSorotan] = useState(0);
  const kurator = user?.role === 'curator';

  // useFocusEffect: dijalankan setiap kali tab Profil dibuka, jadi angkanya selalu baru
  useFocusEffect(useCallback(() => {
    let aktif = true;
    refreshUser(); // jumlah "Terbit" dan peran bisa berubah sejak login
    Promise.allSettled([ApiService.getSavedStories(), ApiService.getMySubmissions()]).then(([s, k]) => {
      if (!aktif) return;
      // Catat penyebab kalau gagal (lihat di terminal Expo), dan jangan timpa angka
      // yang sudah benar dengan "-" hanya karena satu pemuatan ulang gagal.
      if (s.status === 'rejected') console.warn('Profil: gagal memuat kisah tersimpan:', s.reason?.status, s.reason?.message);
      if (k.status === 'rejected') console.warn('Profil: gagal memuat kiriman saya:', k.reason?.status, k.reason?.message);
      setJumlah((lama) => ({
        disimpan: s.status === 'fulfilled' ? s.value.items.length : lama.disimpan,
        dikirim: k.status === 'fulfilled' ? k.value.items.length : lama.dikirim,
      }));
    });
    // Kurator: hitung kiriman yang menunggu keputusan
    if (kurator) {
      ApiService.getReviewQueue()
        .then((hasil) => { if (aktif) setAntrean(hasil.items.length); })
        .catch((err) => console.warn('Profil: gagal memuat antrean kurasi:', err?.status, err?.message));
      ApiService.getEventQueue()
        .then((hasil) => { if (aktif) setAntreanAcara(hasil.items.length); })
        .catch((err) => console.warn('Profil: gagal memuat antrean acara:', err?.status, err?.message));
      ApiService.getAntreanSorotan()
        .then((hasil) => { if (aktif) setAntreanSorotan(hasil.items.length); })
        .catch((err) => console.warn('Profil: gagal memuat antrean Sorotan:', err?.status, err?.message));
    }
    return () => { aktif = false; };
  }, [kurator, refreshUser]));

  return (
    <Layar scroll style={{ alignItems: 'center', paddingTop: 40 }}>
      <FotoProfil url={user?.avatar_url} nama={user?.display_name} ukuran={88} />
      <Teks tebal="extrabold" ukuran={20}>{user?.display_name}</Teks>
      <Teks ukuran={13} warna={warna.redup}>{user?.email}</Teks>
      <View style={styles.peran}>
        <Teks tebal="bold" ukuran={11} warna={warna.primer}>{PERAN[user?.role] || user?.role}</Teks>
      </View>

      <View style={styles.statistik}>
        {[[jumlah.disimpan, 'Disimpan'], [jumlah.dikirim, 'Dikirim'], [user?.published_count ?? 0, 'Terbit']].map(([n, l]) => (
          <View key={l} style={styles.stat}>
            <Teks tebal="extrabold" ukuran={18} warna={warna.primer}>{n}</Teks>
            <Teks tebal="medium" ukuran={11} warna={warna.redup}>{l}</Teks>
          </View>
        ))}
      </View>

      {/* Tingkat kepercayaan: dari kisah terbit dan suara pembaca. Orang lain melihat angka yang sama di profil publik. */}
      <KartuEuy data={user} />

      <View style={{ alignSelf: 'stretch', gap: 12 }}>
        <Menu ikon="edit-2" label="Edit Profil" onPress={() => navigation.navigate('EditProfil')} />
        {/* Profil publik ada di stack Beranda (sama dengan Detail Kisah), jadi pindah tab dulu */}
        <Menu ikon="eye" label="Lihat Profil Publik" onPress={() => user?.id
          && navigation.navigate('BerandaTab', { screen: 'ProfilPengguna', params: { id: user.id } })} />
        <Menu ikon="bookmark" label="Kisah Tersimpan" onPress={() => navigation.navigate('Tersimpan')} />
        <Menu ikon="file-text" label="Kiriman Saya" onPress={() => navigation.navigate('KirimanSaya')} />
        <Menu ikon="calendar" label="Acara Saya" onPress={() => navigation.navigate('AcaraSaya')} />
        {kurator && (
          <>
            <Teks tebal="bold" ukuran={13} warna={warna.redup} style={{ marginTop: 8 }}>MENU KURATOR</Teks>
            <Menu ikon="inbox" label="Antrean Kurasi" angka={antrean} onPress={() => navigation.navigate('AntreanKurasi')} />
            <Menu ikon="check-square" label="Antrean Acara" angka={antreanAcara}
              onPress={() => navigation.navigate('AntreanAcara')} />
            <Menu ikon="star" label="Verifikasi Sorotan" angka={antreanSorotan}
              onPress={() => navigation.navigate('AntreanSorotan')} />
            <Menu ikon="plus-circle" label="Tambah Acara" onPress={() => navigation.navigate('FormAcara')} />
          </>
        )}
        <Tombol label="Keluar" ikon="log-out" sekunder onPress={logout} />
      </View>
    </Layar>
  );
}

const styles = StyleSheet.create({
  peran: { backgroundColor: warna.es, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  statistik: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },
  stat: { flex: 1, height: 64, borderRadius: 14, backgroundColor: warna.es, alignItems: 'center', justifyContent: 'center' },
  angka: {
    minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6,
    backgroundColor: warna.primer, alignItems: 'center', justifyContent: 'center',
  },
  menu: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: warna.abuMenu,
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
  },
});
