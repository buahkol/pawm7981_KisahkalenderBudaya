// Form tambah atau ubah acara budaya.
//   Tambah: navigation.navigate('FormAcara')
//           kurator -> acara langsung terbit; pengguna lain -> diajukan dan menunggu kurator
//   Ubah  : navigation.navigate('FormAcara', { acara })
//           kurator -> langsung berlaku; penyelenggara -> perubahan acara terbit menunggu kurator,
//           acaranya tetap tampil dengan data lama. Form diisi dengan perubahan yang masih menunggu.
// Validasi di sini sama dengan aturan backend: kecamatan harus dikenal,
// tanggal selesai tidak boleh sebelum tanggal mulai, dan koordinat wajib diisi.
import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Chip from '../components/Chip';
import Tombol from '../components/Tombol';
import FotoAcara from '../components/FotoAcara';
import TombolKembali from '../components/TombolKembali';
import CariKecamatan from '../components/CariKecamatan';
import PilihTanggal from '../components/PilihTanggal';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { beriTahu } from '../utils/konfirmasi';
import { bacaKoordinat } from '../utils/lokasi';
import { dariISO } from '../utils/tanggal';
import { acaraDenganPerubahan } from '../utils/antreanAcara';
import { warna } from '../theme';

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
// Sama dengan backend (app/domain.py): tahun 2000-2100, acara paling lama 90 hari (termasuk hari mulai)
const TAHUN_MIN = 2000;
const TAHUN_MAKS = 2100;
const DURASI_MAKS = 90;
const SEHARI = 24 * 3600 * 1000;

function tanggalValid(s) {
  if (!POLA_TANGGAL.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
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
    region: ApiService.wilayah(a.region_code),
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
  const [form, setForm] = useState(() => formDariAcara(acaraDenganPerubahan(acaraLama)));
  const [error, setError] = useState({});
  const [loading, setLoading] = useState(false);
  const ubah = (kunci, nilai) => setForm((f) => ({ ...f, [kunci]: nilai }));

  function validasi() {
    const e = {};
    const nama = form.name.trim();
    if (nama.length < 3) e.name = 'Nama acara minimal 3 karakter';
    else if (nama.length > 150) e.name = 'Nama acara maksimal 150 karakter';
    if (!form.region) e.region = 'Kecamatan wajib dipilih dari daftar';
    const tahunOk = (s) => { const y = Number(s.slice(0, 4)); return y >= TAHUN_MIN && y <= TAHUN_MAKS; };
    if (!tanggalValid(form.start_date)) e.start_date = 'Pilih tanggal mulai (format TTTT-BB-HH, contoh 2026-12-20)';
    else if (!tahunOk(form.start_date)) e.start_date = `Tahun acara harus di antara ${TAHUN_MIN} dan ${TAHUN_MAKS}`;
    if (form.end_date && !tanggalValid(form.end_date)) e.end_date = 'Format tanggal: TTTT-BB-HH';
    else if (form.end_date && !tahunOk(form.end_date)) e.end_date = `Tahun acara harus di antara ${TAHUN_MIN} dan ${TAHUN_MAKS}`;
    else if (form.end_date && tanggalValid(form.start_date) && form.end_date < form.start_date) {
      e.end_date = 'Tanggal selesai tidak boleh sebelum tanggal mulai';
    } else if (form.end_date && tanggalValid(form.start_date)
      && Math.round((dariISO(form.end_date) - dariISO(form.start_date)) / SEHARI) + 1 > DURASI_MAKS) {
      e.end_date = `Acara paling lama ${DURASI_MAKS} hari`;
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
        beriTahu('Tersimpan', !ubahPerluTinjauan ? 'Perubahan acara sudah disimpan.'
          : acaraLama.status === 'published'
            ? 'Perubahan dikirim ke kurator. Sampai disetujui, acara tetap tampil dengan data lama.'
            : 'Perubahan dikirim ke kurator. Acara tampil di Kalender setelah disetujui.');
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
      <Teks tebal="extrabold" ukuran={22}>{modeUbah ? 'Ubah Acara' : modeAjukan ? 'Ajukan Acara' : 'Tambah Acara'}</Teks>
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

      <CariKecamatan label="Kecamatan" nilai={form.region} onUbah={(r) => ubah('region', r)} error={error.region} />

      <PilihTanggal label="Tanggal mulai" nilai={form.start_date} onUbah={(v) => ubah('start_date', v)}
        error={error.start_date} />
      <PilihTanggal label="Tanggal selesai (opsional)" placeholder="Kosong = acara 1 hari" nilai={form.end_date}
        onUbah={(v) => ubah('end_date', v)} awal={form.start_date} bisaDikosongkan error={error.end_date} />
      <Teks ukuran={11} warna={warna.redup}>Acara paling lama {DURASI_MAKS} hari.</Teks>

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
      <Teks ukuran={12} warna={warna.redup}>
        Dipakai sebagai latar kartu Sorotan dan sampul acara. Pakai foto milikmu sendiri atau yang boleh dipakai ulang.
      </Teks>
      <FotoAcara url={form.image_url} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 16 }} label="Pratinjau foto acara" />

      {error.umum ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{error.umum}</Teks> : null}
      <Tombol label={ubahPerluTinjauan ? 'Kirim Perubahan ke Kurator' : modeUbah ? 'Simpan Perubahan' : modeAjukan ? 'Ajukan ke Kurator' : 'Tambah Acara'}
        ikon={modeAjukan || ubahPerluTinjauan ? 'send' : 'check'} onPress={simpan} loading={loading} />
    </Layar>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
