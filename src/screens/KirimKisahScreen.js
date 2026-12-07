// Form kirim kisah dengan validasi yang sama dengan aturan backend:
//   judul wajib (maks 150), jenis wajib, kecamatan wajib,
//   isi 150 sampai 3000 karakter, minimal satu sumber ATAU tandai pengetahuan lisan.
// Dipakai juga untuk merevisi kiriman draf/"perlu revisi": navigation.navigate('RevisiKiriman', { kiriman })
import { useEffect, useState } from 'react';
import { View, Pressable, Switch, Alert, Platform, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Chip from '../components/Chip';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import ApiService from '../services/ApiService';
import { beriTahu } from '../utils/konfirmasi';
import { warna, JENIS_KISAH } from '../theme';

const ISI_MIN = 150;
const ISI_MAKS = 3000;
const FORM_KOSONG = { title: '', type: '', region: null, body: '', sumber: '', oral: false };

function formDariKiriman(k) {
  if (!k) return FORM_KOSONG;
  return {
    title: k.title || '',
    type: k.type || '',
    region: k.region_code ? { code: k.region_code, name: ApiService.regionName(k.region_code), kabkota: '' } : null,
    body: k.body || '',
    sumber: k.sources?.[0]?.url_or_ref || '',
    oral: !!k.oral_knowledge,
  };
}

export default function KirimKisahScreen({ navigation, route }) {
  const kirimanLama = route?.params?.kiriman; // ada = mode revisi
  const modeRevisi = !!kirimanLama;
  const [form, setForm] = useState(() => formDariKiriman(kirimanLama));
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);
  const [cariWilayah, setCariWilayah] = useState('');
  const [saranWilayah, setSaranWilayah] = useState([]);

  const ubah = (kunci, nilai) => setForm((f) => ({ ...f, [kunci]: nilai }));

  // Cari kecamatan saat user mengetik (minimal 2 huruf)
  useEffect(() => {
    if (form.region || cariWilayah.trim().length < 2) return;
    const t = setTimeout(async () => {
      try {
        const hasil = await ApiService.searchRegionCodes(cariWilayah.trim());
        setSaranWilayah(hasil.items.slice(0, 5));
      } catch { setSaranWilayah([]); }
    }, 300);
    return () => clearTimeout(t);
  }, [cariWilayah, form.region]);

  const tampilSaran = form.region || cariWilayah.trim().length < 2 ? [] : saranWilayah;

  function validasi() {
    const e = {};
    if (!form.title.trim()) e.title = 'Judul wajib diisi';
    else if (form.title.length > 150) e.title = 'Judul maksimal 150 karakter';
    if (!form.type) e.type = 'Pilih salah satu jenis';
    if (!form.region) e.region = 'Kecamatan tempat kisah wajib dipilih dari daftar';
    const n = form.body.trim().length;
    if (n < ISI_MIN || n > ISI_MAKS) e.body = `Isi kisah ${ISI_MIN} sampai ${ISI_MAKS} karakter (sekarang ${n})`;
    if (!form.sumber.trim() && !form.oral) e.sumber = 'Isi sumber, atau tandai sebagai pengetahuan lisan warga';
    setError(e);
    return Object.keys(e).length === 0;
  }

  async function kirim() {
    if (!validasi()) return;
    setLoading(true);
    try {
      const sumber = form.sumber.trim();
      // Kalau sumber tidak diubah saat revisi, kirim daftar sumber aslinya (jenis dan sumber lain tetap)
      const sumberLama = kirimanLama?.sources || [];
      const sources = !sumber ? []
        : sumberLama[0]?.url_or_ref === sumber ? sumberLama
          : [{ kind: sumber.includes('wikipedia.org') ? 'wikipedia' : 'lainnya', url_or_ref: sumber }];
      const data = {
        title: form.title.trim(),
        type: form.type,
        region_code: form.region.code,
        body: form.body.trim(),
        sources,
        oral_knowledge: form.oral,
      };
      if (modeRevisi) {
        await ApiService.resubmitStory(kirimanLama.id, data);
        beriTahu('Revisi terkirim', 'Kisahmu dicek ulang oleh kurator.');
        navigation.goBack();
        return;
      }
      await ApiService.submitStory(data);
      setForm(FORM_KOSONG);
      setCariWilayah('');
      // Alert dengan beberapa tombol tidak tampil di versi web, jadi di web cukup pesan biasa
      if (Platform.OS === 'web') {
        beriTahu('Terkirim', 'Kisahmu sedang dirapikan AI lalu dicek kurator. Pantau di Profil > Kiriman Saya.');
      } else {
        Alert.alert('Terkirim', 'Kisahmu sedang dirapikan AI lalu dicek kurator.', [
          { text: 'Lihat kiriman', onPress: () => navigation.navigate('ProfilTab', { screen: 'KirimanSaya' }) },
          { text: 'OK' },
        ]);
      }
    } catch (err) {
      // Error dari backend (misal 422) ditampilkan di atas tombol
      setError({ umum: err.details?.length ? err.details.join('\n') : err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layar scroll>
      {modeRevisi && <TombolKembali label="Kiriman Saya" />}
      <Teks tebal="extrabold" ukuran={22}>{modeRevisi ? 'Revisi Kisah' : 'Kirim Kisah'}</Teks>
      <Teks ukuran={13} warna={warna.redup}>Kisahmu akan dirapikan AI lalu dicek kurator</Teks>
      {kirimanLama?.review?.reason ? (
        <View style={styles.catatan}>
          <Teks tebal="semibold" ukuran={12} warna={warna.cokelat}>Catatan kurator</Teks>
          <Teks ukuran={13}>{kirimanLama.review.reason}</Teks>
        </View>
      ) : null}

      <Input label="Judul kisah" placeholder="Contoh: Asal Usul Situ Patenggang" value={form.title}
        onChangeText={(v) => ubah('title', v)} error={error.title} maxLength={150} />

      <View style={{ gap: 6 }}>
        <Teks tebal="semibold" ukuran={12}>Jenis</Teks>
        <View style={styles.chips}>
          {JENIS_KISAH.map((j) => (
            <Chip key={j.value} label={j.label} aktif={form.type === j.value} onPress={() => ubah('type', j.value)} />
          ))}
        </View>
        {error.type ? <Teks tebal="medium" ukuran={11} warna={warna.merah}>{error.type}</Teks> : null}
      </View>

      {/* region_code milik kisah: tempat kisah terjadi/berasal, bukan alamat penulis
          (alamat penulis disimpan terpisah di profil sebagai home_region_code) */}
      <View style={{ gap: 6 }}>
        <View style={{ gap: 2 }}>
          <Teks tebal="semibold" ukuran={12}>Kecamatan tempat kisah</Teks>
          <Teks ukuran={11} warna={warna.redup}>Di mana kisah ini terjadi atau berasal, bukan alamatmu.</Teks>
        </View>
        {form.region ? (
          <View style={styles.wilayahTerpilih}>
            <Feather name="map-pin" size={16} color={warna.cokelat} />
            <Teks tebal="semibold" style={{ flex: 1 }}>
              {form.region.name}{form.region.kabkota ? `, ${form.region.kabkota}` : ''}
            </Teks>
            <Pressable onPress={() => ubah('region', null)} hitSlop={10}>
              <Feather name="x" size={18} color={warna.redup} />
            </Pressable>
          </View>
        ) : (
          <>
            <Input ikon="map-pin" placeholder="Ketik nama kecamatan..." value={cariWilayah}
              onChangeText={setCariWilayah} error={error.region} />
            {tampilSaran.map((r) => (
              <Pressable key={r.code} style={styles.saran} onPress={() => { ubah('region', r); setCariWilayah(''); }}>
                <Teks tebal="semibold" ukuran={13}>{r.name}</Teks>
                <Teks ukuran={11} warna={warna.redup}>{r.kabkota}</Teks>
              </Pressable>
            ))}
          </>
        )}
      </View>

      <Input label={`Isi kisah (${form.body.trim().length}/${ISI_MAKS})`} placeholder={`Ceritakan kisahnya minimal ${ISI_MIN} karakter...`}
        value={form.body} onChangeText={(v) => ubah('body', v)} multiline error={error.body} maxLength={ISI_MAKS} />

      <Input label="Sumber" placeholder="Link Wikipedia, judul buku, atau nama narasumber" value={form.sumber}
        onChangeText={(v) => ubah('sumber', v)} autoCapitalize="none" error={error.sumber} />

      <View style={styles.saklar}>
        <Teks ukuran={13} style={{ flex: 1 }}>Ini pengetahuan lisan warga (tanpa sumber tertulis)</Teks>
        <Switch value={form.oral} onValueChange={(v) => ubah('oral', v)}
          trackColor={{ true: warna.tan, false: '#ddd' }} thumbColor={form.oral ? warna.cokelat : '#fff'} />
      </View>

      {error.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error.umum}</Teks> : null}
      <Tombol label={modeRevisi ? 'Kirim Revisi ke Kurator' : 'Kirim ke Kurator'} ikon="send" onPress={kirim} loading={loading} />
    </Layar>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wilayahTerpilih: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: warna.krem,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12,
  },
  saran: { backgroundColor: warna.abuMenu, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  saklar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  catatan: { backgroundColor: warna.krem, borderRadius: 12, padding: 12, gap: 4 },
});
