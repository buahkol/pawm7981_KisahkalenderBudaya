// Form tambah atau ubah acara budaya.
//   Tambah: navigation.navigate('FormAcara')
//           kurator -> acara langsung terbit; pengguna lain -> diajukan dan menunggu kurator
//   Ubah  : navigation.navigate('FormAcara', { acara })
//           kurator -> status tetap; penyelenggara -> acara dicek ulang kurator (kembali in_review)
// Validasi di sini sama dengan aturan backend: kecamatan harus dikenal,
// tanggal selesai tidak boleh sebelum tanggal mulai, dan koordinat wajib diisi.
import { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Chip from '../components/Chip';
import Tombol from '../components/Tombol';
import FotoAcara from '../components/FotoAcara';
import TombolKembali from '../components/TombolKembali';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { beriTahu } from '../utils/konfirmasi';
import { warna, m3 } from '../theme';

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

function tanggalValid(s) {
  if (!POLA_TANGGAL.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
}

// "-6.9211, 107.6094" (format salinan Google Maps) -> { lat, lon }
function bacaKoordinat(teks) {
  const angka = teks.split(/[,\s]+/).filter(Boolean).map(Number);
  if (angka.length !== 2 || angka.some(Number.isNaN)) return null;
  const [lat, lon] = angka;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}

function formDariAcara(a) {
  if (!a) {
    return {
      name: '', description: '', region: null, start_date: '', end_date: '', location_text: '',
      koordinat: '', setting: 'outdoor', expected_attendance: '', recurrence: 'once', source_url: '', image_url: '',
    };
  }
  return {
    name: a.name || '',
    description: a.description || '',
    region: { code: a.region_code, name: ApiService.regionName(a.region_code), kabkota: '' },
    start_date: a.start_date || '',
    end_date: a.end_date || '',
    location_text: a.location_text || '',
    koordinat: a.location ? `${a.location.lat}, ${a.location.lon}` : '',
    setting: a.setting || 'outdoor',
    expected_attendance: a.expected_attendance != null ? String(a.expected_attendance) : '',
    recurrence: a.recurrence || 'once',
    source_url: a.source_url || '',
    image_url: a.image_url || '',
  };
}

export default function FormAcaraScreen({ route, navigation }) {
  const acaraLama = route.params?.acara;
  const modeUbah = !!acaraLama;
  const { user } = useAuth();
  const kurator = user?.role === 'curator';
  const modeAjukan = !modeUbah && !kurator;
  const ubahPerluTinjauan = modeUbah && !kurator; // penyelenggara mengubah acaranya sendiri
  const [form, setForm] = useState(() => formDariAcara(acaraLama));
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);
  const [cariWilayah, setCariWilayah] = useState('');
  const [saranWilayah, setSaranWilayah] = useState([]);

  const ubah = (kunci, nilai) => setForm((f) => ({ ...f, [kunci]: nilai }));

  // Cari kecamatan saat kurator mengetik (minimal 2 huruf)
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
    const nama = form.name.trim();
    if (nama.length < 3) e.name = 'Nama acara minimal 3 karakter';
    else if (nama.length > 150) e.name = 'Nama acara maksimal 150 karakter';
    if (!form.region) e.region = 'Kecamatan wajib dipilih dari daftar';
    if (!tanggalValid(form.start_date)) e.start_date = 'Format tanggal: TTTT-BB-HH, contoh 2026-12-20';
    if (form.end_date && !tanggalValid(form.end_date)) e.end_date = 'Format tanggal: TTTT-BB-HH';
    else if (form.end_date && tanggalValid(form.start_date) && form.end_date < form.start_date) {
      e.end_date = 'Tanggal selesai tidak boleh sebelum tanggal mulai';
    }
    if (form.location_text.trim().length < 3) e.location_text = 'Tulis nama tempat acara';
    if (!bacaKoordinat(form.koordinat)) e.koordinat = 'Isi seperti -6.9211, 107.6094 (salin dari Google Maps)';
    if (form.expected_attendance && !/^\d+$/.test(form.expected_attendance.trim())) {
      e.expected_attendance = 'Isi dengan angka saja';
    }
    if (form.source_url && !/^https?:\/\//.test(form.source_url.trim())) e.source_url = 'Link harus diawali http:// atau https://';
    if (form.image_url.trim() && !/^https:\/\/\S+$/i.test(form.image_url.trim())) e.image_url = 'Link foto harus diawali https://';
    setError(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    if (!validasi()) return;
    setLoading(true);
    try {
      const { lat, lon } = bacaKoordinat(form.koordinat);
      const data = {
        region_code: form.region.code,
        name: form.name.trim(),
        description: form.description.trim() || null,
        start_date: form.start_date,
        end_date: form.end_date || form.start_date, // acara satu hari
        lat,
        lon,
        location_text: form.location_text.trim(),
        setting: form.setting,
        expected_attendance: Number(form.expected_attendance || 0),
        recurrence: form.recurrence,
        source_url: form.source_url.trim() || null,
        image_url: form.image_url.trim() || null,
      };
      if (modeUbah) {
        await ApiService.updateEvent(acaraLama.id, data);
        beriTahu('Tersimpan', ubahPerluTinjauan
          ? 'Perubahan dikirim ke kurator. Acara tampil lagi di Kalender setelah disetujui.'
          : 'Perubahan acara sudah disimpan.');
      } else if (modeAjukan) {
        await ApiService.submitEvent(data);
        beriTahu('Acara diajukan', 'Kurator akan meninjau acaramu. Pantau statusnya di Profil > Acara Saya.');
      } else {
        await ApiService.createEvent(data);
        beriTahu('Acara ditambahkan', 'Acara sudah tampil di Kalender.');
      }
      navigation.goBack();
    } catch (err) {
      setError({ umum: err.details?.length ? err.details.join('\n') : err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layar scroll>
      <TombolKembali />
      <Teks gaya="headlineSmall">{modeUbah ? 'Ubah Acara' : modeAjukan ? 'Ajukan Acara' : 'Tambah Acara'}</Teks>
      <Teks ukuran={13} warna={warna.redup}>
        {modeAjukan
          ? 'Gratis. Acara tampil di Kalender setelah disetujui kurator.'
          : ubahPerluTinjauan
            ? 'Perubahan dicek kurator dulu sebelum tampil di Kalender.'
            : 'Acara langsung tampil di Kalender setelah disimpan'}
      </Teks>

      <Input label="Nama acara" placeholder="Contoh: Festival Kampung Seni Jelekong" value={form.name}
        onChangeText={(v) => ubah('name', v)} error={error.name} maxLength={150} />

      <Input label="Deskripsi (opsional)" placeholder="Apa saja yang ada di acara ini?" value={form.description}
        onChangeText={(v) => ubah('description', v)} multiline maxLength={2000} />

      {form.region ? (
        <View style={{ gap: 6 }}>
          <Teks tebal="semibold" ukuran={12}>Kecamatan</Teks>
          <View style={styles.wilayahTerpilih}>
            <Feather name="map-pin" size={16} color={warna.cokelat} />
            <Teks tebal="semibold" style={{ flex: 1 }}>
              {form.region.name}{form.region.kabkota ? `, ${form.region.kabkota}` : ''}
            </Teks>
            <Pressable onPress={() => ubah('region', null)} hitSlop={10}>
              <Feather name="x" size={18} color={warna.redup} />
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          <Input label="Kecamatan" ikon="map-pin" placeholder="Ketik nama kecamatan..." value={cariWilayah}
            onChangeText={setCariWilayah} error={error.region} />
          {tampilSaran.map((r) => (
            <Pressable key={r.code} style={styles.saran} onPress={() => { ubah('region', r); setCariWilayah(''); }}>
              <Teks tebal="semibold" ukuran={13}>{r.name}</Teks>
              <Teks ukuran={11} warna={warna.redup}>{r.kabkota}</Teks>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.duaKolom}>
        <Input style={{ flex: 1 }} label="Tanggal mulai" placeholder="2026-12-20" value={form.start_date}
          onChangeText={(v) => ubah('start_date', v.trim())} error={error.start_date} maxLength={10} autoCapitalize="none" />
        <Input style={{ flex: 1 }} label="Tanggal selesai" placeholder="Kosong = 1 hari" value={form.end_date}
          onChangeText={(v) => ubah('end_date', v.trim())} error={error.end_date} maxLength={10} autoCapitalize="none" />
      </View>

      <Input label="Nama tempat" ikon="map" placeholder="Contoh: Gedung Merdeka, Jalan Asia Afrika" value={form.location_text}
        onChangeText={(v) => ubah('location_text', v)} error={error.location_text} maxLength={200} />

      <Input label="Koordinat (lat, lon)" ikon="crosshair" placeholder="-6.9211, 107.6094" value={form.koordinat}
        onChangeText={(v) => ubah('koordinat', v)} error={error.koordinat} autoCapitalize="none" />
      <Teks ukuran={11} warna={warna.redup}>
        Buka Google Maps, tekan lama titik lokasi, lalu salin angka koordinatnya. Dipakai untuk cuaca dan faskes terdekat.
      </Teks>

      <View style={{ gap: 6 }}>
        <Teks tebal="semibold" ukuran={12}>Tempat</Teks>
        <View style={styles.chips}>
          <Chip label="Outdoor" aktif={form.setting === 'outdoor'} onPress={() => ubah('setting', 'outdoor')} />
          <Chip label="Indoor" aktif={form.setting === 'indoor'} onPress={() => ubah('setting', 'indoor')} />
        </View>
      </View>

      <Input label="Perkiraan pengunjung" ikon="users" placeholder="Contoh: 2000" value={form.expected_attendance}
        onChangeText={(v) => ubah('expected_attendance', v)} error={error.expected_attendance} keyboardType="number-pad" />

      <View style={{ gap: 6 }}>
        <Teks tebal="semibold" ukuran={12}>Pengulangan</Teks>
        <View style={styles.chips}>
          <Chip label="Sekali" aktif={form.recurrence === 'once'} onPress={() => ubah('recurrence', 'once')} />
          <Chip label="Setiap tahun" aktif={form.recurrence === 'annual'} onPress={() => ubah('recurrence', 'annual')} />
        </View>
      </View>

      <Input label="Link sumber (opsional)" ikon="link" placeholder="https://..." value={form.source_url}
        onChangeText={(v) => ubah('source_url', v)} error={error.source_url} autoCapitalize="none" keyboardType="url" />
      <Input label="Link foto acara (opsional)" ikon="image" placeholder="https://..." value={form.image_url}
        onChangeText={(v) => ubah('image_url', v)} error={error.image_url} autoCapitalize="none" keyboardType="url" maxLength={500} />
      <Teks gaya="bodySmall" warna={warna.redup}>
        Dipakai sebagai latar kartu Sorotan dan sampul acara. Pakai foto milikmu sendiri atau yang boleh dipakai ulang.
      </Teks>
      <FotoAcara url={form.image_url} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: m3.bentuk.lg }} label="Pratinjau foto acara" />

      {error.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error.umum}</Teks> : null}
      <Tombol label={ubahPerluTinjauan ? 'Kirim Perubahan ke Kurator' : modeUbah ? 'Simpan Perubahan' : modeAjukan ? 'Ajukan ke Kurator' : 'Tambah Acara'}
        ikon={modeAjukan || ubahPerluTinjauan ? 'send' : 'check'} onPress={simpan} loading={loading} />
    </Layar>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  duaKolom: { flexDirection: 'row', gap: 10 },
  wilayahTerpilih: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: m3.warna.secondaryContainer,
    borderRadius: m3.bentuk.lg, paddingHorizontal: 14, paddingVertical: 12,
  },
  saran: { backgroundColor: warna.abuMenu, borderRadius: m3.bentuk.md, paddingHorizontal: 14, paddingVertical: 10 },
});
