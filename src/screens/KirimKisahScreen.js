// Form kirim kisah dengan validasi yang sama dengan aturan backend:
//   judul wajib (maks 150), jenis wajib, kecamatan wajib,
//   isi 150 sampai 3000 karakter, minimal satu sumber ATAU tandai pengetahuan lisan,
//   sumber paling banyak 10 (masing-masing minimal 3 karakter, dengan jenisnya),
//   titik lokasi opsional, foto opsional (link https + pemilik foto wajib kalau ada foto).
// Dipakai juga untuk merevisi kiriman draf/"perlu revisi": navigation.navigate('RevisiKiriman', { kiriman })
import { useState } from 'react';
import { View, Pressable, Switch, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Chip from '../components/Chip';
import Tombol from '../components/Tombol';
import TombolKembali from '../components/TombolKembali';
import CariKecamatan from '../components/CariKecamatan';
import FotoAcara from '../components/FotoAcara';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { beriTahu } from '../utils/konfirmasi';
import { bacaKoordinat } from '../utils/lokasi';
import { warna, JENIS_KISAH } from '../theme';

const ISI_MIN = 150;
const ISI_MAKS = 3000;
const SUMBER_MAKS = 10;
const JENIS_SUMBER = [
  { value: 'wikipedia', label: 'Wikipedia' },
  { value: 'buku', label: 'Buku' },
  { value: 'wawancara_warga', label: 'Wawancara warga' },
  { value: 'artikel', label: 'Artikel' },
  { value: 'lainnya', label: 'Lainnya' },
];
const SUMBER_KOSONG = { kind: 'lainnya', url_or_ref: '' };
const FORM_KOSONG = {
  title: '', type: '', region: null, body: '', sumber: [SUMBER_KOSONG], oral: false,
  koordinat: '', foto: '', pemilikFoto: '', lisensiFoto: '',
};

function formDariKiriman(k) {
  if (!k) return FORM_KOSONG;
  return {
    title: k.title || '',
    type: k.type || '',
    region: ApiService.wilayah(k.region_code),
    body: k.body || '',
    // Sumber lama dibawa utuh (termasuk lisensi/tanggal akses kalau ada), hanya jenis dan isinya yang bisa diubah
    sumber: k.sources?.length ? k.sources.map((s) => ({ ...s })) : [SUMBER_KOSONG],
    oral: !!k.oral_knowledge,
    koordinat: k.location ? `${k.location.lat}, ${k.location.lon}` : '',
    foto: k.image_url || '',
    pemilikFoto: k.image_credit || '',
    lisensiFoto: k.image_license || '',
  };
}

export default function KirimKisahScreen({ navigation, route }) {
  const kirimanLama = route?.params?.kiriman; // ada = mode revisi
  const modeRevisi = !!kirimanLama;
  const user = useAuth()?.user;
  const [form, setForm] = useState(() => formDariKiriman(kirimanLama));
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);

  const ubah = (kunci, nilai) => setForm((f) => ({ ...f, [kunci]: nilai }));
  const ubahSumber = (i, perubahan) => setForm((f) => ({
    ...f, sumber: f.sumber.map((s, j) => (j === i ? { ...s, ...perubahan } : s)),
  }));
  // Link Wikipedia yang ditempel otomatis berjenis Wikipedia, selama penulis belum memilih jenis lain
  const ketikSumber = (i, teks) => ubahSumber(i, {
    url_or_ref: teks,
    ...(form.sumber[i].kind === 'lainnya' && teks.includes('wikipedia.org') ? { kind: 'wikipedia' } : {}),
  });
  const tambahSumber = () => setForm((f) => ({ ...f, sumber: [...f.sumber, SUMBER_KOSONG] }));
  const hapusSumber = (i) => setForm((f) => ({
    ...f, sumber: f.sumber.length > 1 ? f.sumber.filter((_, j) => j !== i) : [SUMBER_KOSONG],
  }));

  const sumberTerisi = () => form.sumber
    .map((s) => ({ ...s, url_or_ref: s.url_or_ref.trim() }))
    .filter((s) => s.url_or_ref);

  function validasi() {
    const e = {};
    if (!form.title.trim()) e.title = 'Judul wajib diisi';
    else if (form.title.length > 150) e.title = 'Judul maksimal 150 karakter';
    if (!form.type) e.type = 'Pilih salah satu jenis';
    if (!form.region) e.region = 'Kecamatan tempat kisah wajib dipilih dari daftar';
    const n = form.body.trim().length;
    if (n < ISI_MIN || n > ISI_MAKS) e.body = `Isi kisah ${ISI_MIN} sampai ${ISI_MAKS} karakter (sekarang ${n})`;
    const sumber = sumberTerisi();
    if (!sumber.length && !form.oral) e.sumber = 'Isi sumber, atau tandai sebagai pengetahuan lisan warga';
    else if (sumber.some((s) => s.url_or_ref.length < 3)) e.sumber = 'Setiap sumber minimal 3 karakter';
    if (form.koordinat.trim() && !bacaKoordinat(form.koordinat)) {
      e.koordinat = 'Isi seperti -6.9211, 107.6094 (salin dari Google Maps), atau kosongkan';
    }
    const foto = form.foto.trim();
    if (foto && !/^https:\/\/\S+$/i.test(foto)) e.foto = 'Link foto harus diawali https://';
    if (foto && !form.pemilikFoto.trim()) e.pemilikFoto = 'Tulis siapa yang memotret atau pemilik foto';
    setError(e);
    return Object.keys(e).length === 0;
  }

  async function kirim() {
    if (!validasi()) return;
    setLoading(true);
    try {
      const titik = bacaKoordinat(form.koordinat);
      const foto = form.foto.trim();
      const data = {
        title: form.title.trim(),
        type: form.type,
        region_code: form.region.code,
        body: form.body.trim(),
        // null menghapus titik/foto yang pernah diisi saat revisi
        lat: titik ? titik.lat : null,
        lon: titik ? titik.lon : null,
        sources: sumberTerisi(),
        oral_knowledge: form.oral,
        image_url: foto || null,
        image_credit: foto ? form.pemilikFoto.trim() : null,
        image_license: foto ? form.lisensiFoto.trim() || null : null,
      };
      if (modeRevisi) {
        await ApiService.resubmitStory(kirimanLama.id, data);
        beriTahu('Revisi terkirim', 'Kisahmu dicek ulang oleh kurator.');
        navigation.goBack();
        return;
      }
      await ApiService.submitStory(data);
      setForm(FORM_KOSONG);
      beriTahu('Terkirim', 'Kisahmu sedang dirapikan AI lalu dicek kurator. Pantau di Profil > Kiriman Saya.', {
        label: 'Lihat kiriman',
        onPress: () => navigation.navigate('ProfilTab', { screen: 'KirimanSaya' }),
      });
    } catch (err) {
      // Error dari backend (misal 422) ditampilkan di atas tombol
      const pesan = err.details?.length ? err.details.join('\n') : err.message;
      setError({
        umum: err.tersimpanSebagaiDraf
          ? `Perubahanmu sudah tersimpan sebagai draf, tapi belum terkirim ke kurator.\n${pesan}`
          : pesan,
      });
    } finally {
      setLoading(false);
    }
  }

  const bukaEditProfil = () => navigation.navigate('ProfilTab', { screen: 'EditProfil', initial: false });
  const fotoTerisi = form.foto.trim().length > 0;

  return (
    <Layar scroll>
      {modeRevisi && <TombolKembali label="Kiriman Saya" />}
      <Teks tebal="extrabold" ukuran={22}>{modeRevisi ? 'Revisi Kisah' : 'Tulis Kisah'}</Teks>
      <Teks ukuran={13} warna={warna.redup}>Kisahmu akan dirapikan AI lalu dicek kurator</Teks>
      {kirimanLama?.review?.reason ? (
        <View style={styles.catatan}>
          <Teks tebal="semibold" ukuran={12} warna={warna.primer}>Catatan kurator</Teks>
          <Teks ukuran={13}>{kirimanLama.review.reason}</Teks>
        </View>
      ) : null}

      {/* Label "Penulis setempat" dihitung saat kisah terbit dari kecamatan asal di profil */}
      {user && !user.home_region_code ? (
        <Pressable style={styles.pengingat} onPress={bukaEditProfil} accessibilityRole="button">
          <Feather name="home" size={16} color={warna.primer} style={{ marginTop: 1 }} />
          <Teks ukuran={12} style={{ flex: 1 }}>
            Kecamatan asalmu belum diisi. Isi di Edit Profil sebelum kisah ini terbit supaya kisah tentang
            daerahmu diberi label Penulis setempat.
          </Teks>
          <Feather name="chevron-right" size={16} color={warna.redup} />
        </Pressable>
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
      <CariKecamatan label="Kecamatan tempat kisah" keterangan="Di mana kisah ini terjadi atau berasal, bukan alamatmu."
        nilai={form.region} onUbah={(r) => ubah('region', r)} error={error.region} />

      <View style={{ gap: 4 }}>
        <Input label="Titik lokasi (opsional)" ikon="crosshair" placeholder="-6.9211, 107.6094" value={form.koordinat}
          onChangeText={(v) => ubah('koordinat', v)} error={error.koordinat} autoCapitalize="none" />
        <Teks ukuran={11} warna={warna.redup}>
          Kalau kisahnya terikat satu tempat (situ, makam, gunung): buka Google Maps, tekan lama titiknya, lalu salin
          koordinatnya. Dipakai untuk tombol peta dan tempat wisata terdekat.
        </Teks>
      </View>

      <Input label={`Isi kisah (${form.body.trim().length}/${ISI_MAKS})`} placeholder={`Ceritakan kisahnya minimal ${ISI_MIN} karakter...`}
        value={form.body} onChangeText={(v) => ubah('body', v)} multiline error={error.body} maxLength={ISI_MAKS} />

      <View style={{ gap: 10 }}>
        <Teks tebal="semibold" ukuran={12}>Sumber</Teks>
        {form.sumber.map((s, i) => (
          <View key={i} style={styles.sumber}>
            <View style={styles.barisSumber}>
              <Input style={{ flex: 1 }} placeholder="Link Wikipedia, judul buku, atau nama narasumber"
                accessibilityLabel={`Sumber ${i + 1}`} value={s.url_or_ref} onChangeText={(v) => ketikSumber(i, v)}
                autoCapitalize="none" maxLength={500} />
              {form.sumber.length > 1 || s.url_or_ref ? (
                <Pressable onPress={() => hapusSumber(i)} hitSlop={10} accessibilityRole="button"
                  accessibilityLabel={`Hapus sumber ${i + 1}`}>
                  <Feather name="x" size={18} color={warna.redup} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.chips}>
              {JENIS_SUMBER.map((j) => (
                <Chip key={j.value} label={j.label} aktif={s.kind === j.value} onPress={() => ubahSumber(i, { kind: j.value })} />
              ))}
            </View>
          </View>
        ))}
        {error.sumber ? <Teks tebal="medium" ukuran={11} warna={warna.merah}>{error.sumber}</Teks> : null}
        {form.sumber.length < SUMBER_MAKS ? (
          <Pressable onPress={tambahSumber} style={styles.tambah} accessibilityRole="button">
            <Feather name="plus" size={16} color={warna.primer} />
            <Teks tebal="semibold" ukuran={13} warna={warna.primer}>Tambah sumber</Teks>
          </Pressable>
        ) : (
          <Teks ukuran={11} warna={warna.redup}>Paling banyak {SUMBER_MAKS} sumber.</Teks>
        )}
      </View>

      <View style={styles.saklar}>
        <Teks ukuran={13} style={{ flex: 1 }}>Ini pengetahuan lisan warga (tanpa sumber tertulis)</Teks>
        <Switch value={form.oral} onValueChange={(v) => ubah('oral', v)}
          trackColor={{ true: warna.aksen, false: '#ddd' }} thumbColor={form.oral ? warna.primer : '#fff'} />
      </View>

      <View style={{ gap: 10 }}>
        <Input label="Link foto (opsional)" ikon="image" placeholder="https://..." value={form.foto}
          onChangeText={(v) => ubah('foto', v)} error={error.foto} autoCapitalize="none" keyboardType="url" maxLength={500} />
        {fotoTerisi ? (
          <>
            <Input label="Pemilik atau pembuat foto" placeholder="Contoh: Dede Suhendar, atau nama akun Commons"
              value={form.pemilikFoto} onChangeText={(v) => ubah('pemilikFoto', v)} error={error.pemilikFoto} maxLength={200} />
            <Input label="Lisensi atau izin (opsional)" placeholder="Contoh: CC BY-SA 4.0, atau Foto sendiri"
              value={form.lisensiFoto} onChangeText={(v) => ubah('lisensiFoto', v)} maxLength={100} />
            <FotoAcara url={form.foto} style={styles.pratinjau} label="Pratinjau foto kisah" />
          </>
        ) : null}
        <Teks ukuran={11} warna={warna.redup}>
          Foto tampil sebagai sampul kisah. Pakai foto milikmu sendiri atau yang boleh dipakai ulang, dan sebutkan
          pemiliknya.
        </Teks>
      </View>

      {error.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error.umum}</Teks> : null}
      <Tombol label={modeRevisi ? 'Kirim Revisi ke Kurator' : 'Kirim ke Kurator'} ikon="send" onPress={kirim} loading={loading} />
    </Layar>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  saklar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  catatan: { backgroundColor: warna.es, borderRadius: 12, padding: 12, gap: 4 },
  pengingat: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: warna.es,
    borderRadius: 12, padding: 12,
  },
  sumber: { gap: 8 },
  barisSumber: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tambah: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  pratinjau: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16 },
});
