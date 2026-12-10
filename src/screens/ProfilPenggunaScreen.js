// Profil publik penulis kisah: Euy Points, tingkat kepercayaan, dan kisah yang sudah terbit.
// Dibuka dari baris penulis di Detail Kisah, supaya pembaca bisa memastikan seberapa dipercaya penulisnya.
import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import FotoProfil from '../components/FotoProfil';
import BarisKisah from '../components/BarisKisah';
import TombolKembali from '../components/TombolKembali';
import { KartuEuy } from '../components/LencanaEuy';
import { Memuat, PesanError, Kosong } from '../components/Status';
import ApiService from '../services/ApiService';
import { warna } from '../theme';
import { formatPendek } from '../utils/tanggal';
import { TINGKAT_EUY, warnaTingkat } from '../utils/euy';

const PERAN = { contributor: 'Kontributor', curator: 'Kurator', admin: 'Admin' };

export default function ProfilPenggunaScreen({ route, navigation }) {
  const { id } = route.params;
  const [profil, setProfil] = useState(null);
  const [error, setError] = useState(null);

  const [percobaan, setPercobaan] = useState(0); // naik 1 setiap tombol "Coba lagi" ditekan

  useEffect(() => {
    let batal = false;
    ApiService.getUserProfile(id)
      .then((p) => { if (!batal) { setProfil(p); setError(null); } })
      .catch((err) => { if (!batal) setError(err.message); });
    return () => { batal = true; };
  }, [id, percobaan]);

  const cobaLagi = () => { setError(null); setPercobaan((n) => n + 1); };

  if (error) return <Layar><TombolKembali /><PesanError pesan={error} onCobaLagi={cobaLagi} /></Layar>;
  if (!profil) return <Layar><TombolKembali /><Memuat /></Layar>;

  const wilayah = profil.home_region_code ? ApiService.regionName(profil.home_region_code) : null;
  return (
    <Layar scroll>
      <TombolKembali />
      <View style={{ alignItems: 'center', gap: 6 }}>
        <FotoProfil url={profil.avatar_url} nama={profil.display_name} ukuran={80} />
        <Teks tebal="extrabold" ukuran={20}>{profil.display_name}</Teks>
        <Teks ukuran={12} warna={warna.redup}>
          {PERAN[profil.role] || profil.role}
          {wilayah ? ` · ${wilayah}` : ''}
          {profil.joined_at ? ` · bergabung ${formatPendek(profil.joined_at)}` : ''}
        </Teks>
      </View>

      <KartuEuy data={profil} />

      {/* Penjelasan singkat supaya pembaca paham arti angkanya */}
      <View style={styles.info}>
        <Teks tebal="semibold" ukuran={12} warna={warna.gelap}>Apa itu Euy Points?</Teks>
        <Teks ukuran={12} warna={warna.redup} style={{ lineHeight: 18 }}>
          Tiap kisah yang lolos kurasi bernilai 10 poin, ditambah suara naik dan dikurangi suara turun dari
          pembaca. Makin tinggi poinnya, makin dipercaya penulisnya. Kisah dari Penutur ke atas juga sedikit
          lebih diutamakan di urutan Populer dan Teratas.
        </Teks>
        <View style={styles.tingkat}>
          {TINGKAT_EUY.map((t) => (
            <View key={t.level} style={[styles.pilTingkat, { borderColor: warnaTingkat(t.level) },
              profil.trust?.level === t.level && { backgroundColor: warnaTingkat(t.level) }]}>
              <Teks tebal="semibold" ukuran={10}
                warna={profil.trust?.level === t.level ? warna.putih : warnaTingkat(t.level)}>
                {t.nama} {t.min}+
              </Teks>
            </View>
          ))}
        </View>
      </View>

      <Teks tebal="extrabold" ukuran={16}>Kisah terbit</Teks>
      {profil.stories?.length ? profil.stories.map((k) => (
        <BarisKisah key={k.id} kisah={k} onPress={() => navigation.push('DetailKisah', { id: k.id })} />
      )) : <Kosong ikon="book-open" pesan="Belum ada kisah yang terbit." />}
    </Layar>
  );
}

const styles = StyleSheet.create({
  info: { backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14, gap: 6 },
  tingkat: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  pilTingkat: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
});
