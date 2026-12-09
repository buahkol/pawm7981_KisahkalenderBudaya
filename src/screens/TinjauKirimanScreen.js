// Tinjau satu kiriman (khusus kurator), lalu putuskan:
//   Terbitkan      -> kiriman menjadi kisah publik di Beranda
//   Minta revisi   -> dikembalikan ke penulis, alasan wajib
//   Tolak          -> tidak diterbitkan, alasan wajib
// Aturan yang sama dicek lagi oleh backend (CurationPolicy), jadi pesan error dari server tetap ditampilkan.
import { useEffect, useMemo, useState } from 'react';
import { View, Pressable, Switch, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Layar from '../components/Layar';
import Teks from '../components/Teks';
import Input from '../components/Input';
import Chip from '../components/Chip';
import Tombol from '../components/Tombol';
import LabelJenis from '../components/LabelJenis';
import TombolKembali from '../components/TombolKembali';
import FotoAcara from '../components/FotoAcara';
import { tautanPeta } from '../components/Detail';
import { Memuat, PesanError } from '../components/Status';
import ApiService from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { konfirmasi, beriTahu } from '../utils/konfirmasi';
import { warna } from '../theme';
import { STATUS_AI } from './AntreanKurasiScreen';
import { diffKata, jumlahPerubahan } from '../utils/diffKata';
import { bukaTautan, tautanAman } from '../utils/tautan';

// Mesin yang menghasilkan saran (ai_assist.engine), ditampilkan ke kurator sesuai US-03
const LABEL_MESIN = {
  local: 'AI laptop tim', deepseek: 'DeepSeek', cache: 'AI (tersimpan)', none: 'tanpa AI', contoh: 'contoh',
};

// Teks rapi dengan tanda perubahan: coret merah = teks asli, hijau = perbaikan AI
function PerbandinganTeks({ segmen }) {
  return (
    <Teks ukuran={13} style={{ lineHeight: 21 }}>
      {segmen.map((s, i) => (s.jenis === 'sama' ? s.teks : (
        <Teks key={i} ukuran={13} warna={s.jenis === 'hapus' ? warna.merah : warna.hijau}
          style={s.jenis === 'hapus' ? styles.dihapus : styles.ditambah}>{s.teks}</Teks>
      )))}
    </Teks>
  );
}

const LABEL_SUMBER = {
  wikipedia: 'Wikipedia', buku: 'Buku', wawancara_warga: 'Wawancara warga', artikel: 'Artikel', lainnya: 'Lainnya',
};

// Pilihan kalau AI menemukan kisah yang mirip
const PILIHAN_DUPLIKAT = [
  { value: 'distinct', label: 'Berbeda, terbitkan' },
  { value: 'linked', label: 'Versi lain, tautkan' },
  { value: 'duplicate', label: 'Duplikat, tolak' },
];

function Bagian({ judul, children }) {
  return (
    <View style={styles.bagian}>
      <Teks tebal="bold" ukuran={14}>{judul}</Teks>
      {children}
    </View>
  );
}

export default function TinjauKirimanScreen({ route, navigation }) {
  const { id, penulis } = route.params;
  const { user } = useAuth();
  const [kiriman, setKiriman] = useState(null);
  const [error, setError] = useState(null);
  const [percobaan, setPercobaan] = useState(0);

  const [alasan, setAlasan] = useState('');
  const [pakaiVersiRapi, setPakaiVersiRapi] = useState(false);
  const [duplikat, setDuplikat] = useState(null); // { kind, story_id }
  const [errorForm, setErrorForm] = useState(null);
  const [mengirim, setMengirim] = useState(null); // keputusan yang sedang dikirim

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const hasil = await ApiService.getSubmission(id);
        if (!batal) { setKiriman(hasil); setError(null); }
      } catch (err) {
        if (!batal) setError(err.message);
      }
    })();
    return () => { batal = true; };
  }, [id, percobaan]);

  // Dihitung sekali per kiriman (hook harus dipanggil sebelum return lebih awal di bawah)
  const segmenRapi = useMemo(
    () => (kiriman?.ai_assist?.tidied_body ? diffKata(kiriman.body, kiriman.ai_assist.tidied_body) : null),
    [kiriman],
  );

  const muatUlang = () => { setError(null); setPercobaan((n) => n + 1); };

  if (error) return <Layar><TombolKembali label="Antrean" /><PesanError pesan={error} onCobaLagi={muatUlang} /></Layar>;
  if (!kiriman) return <Layar><TombolKembali label="Antrean" /><Memuat /></Layar>;
  const wilayah = ApiService.wilayah(kiriman.region_code);

  const ai = kiriman.ai_assist || {};
  const kandidat = ai.duplicate_candidates || [];
  const milikSendiri = kiriman.author_id === user?.id;
  const sudahDiputuskan = kiriman.status !== 'in_review';
  const [labelAi, warnaAi] = STATUS_AI[kiriman.ai_status] || [kiriman.ai_status, warna.redup];
  const mesin = ai.engine ? LABEL_MESIN[ai.engine] || ai.engine : null;
  // null = perbandingan dilewati karena teks terlalu panjang; tampilkan teks rapi apa adanya
  const nPerubahan = segmenRapi ? jumlahPerubahan(segmenRapi) : null;

  // Kalau kurator menandai kiriman sebagai duplikat, tombol Terbitkan menjadi tolak (aturan backend)
  const tolakDuplikat = duplikat?.kind === 'duplicate';

  function validasi(decision) {
    if (decision === 'published' && tolakDuplikat && !alasan.trim()) {
      return 'Tulis alasan dulu, misalnya kisah mana yang sudah memuat isi yang sama.';
    }
    if (decision !== 'published' && !alasan.trim()) {
      return 'Tulis alasan dulu supaya penulis tahu apa yang perlu diperbaiki.';
    }
    if (decision === 'published' && kandidat.length > 0 && !duplikat) {
      return 'AI menemukan kisah yang mirip. Pilih dulu: berbeda, versi lain, atau duplikat.';
    }
    return null;
  }

  async function kirimKeputusan(decision) {
    setErrorForm(null);
    setMengirim(decision);
    try {
      const body = { decision, reason: alasan.trim(), use_tidied_body: pakaiVersiRapi };
      if (duplikat) body.duplicate_resolution = duplikat;
      const hasil = await ApiService.decideSubmission(id, body);
      const pesan = {
        published: 'Kisah sudah terbit dan tampil di Beranda.',
        needs_revision: 'Kiriman dikembalikan ke penulis untuk direvisi.',
        rejected: 'Kiriman ditolak.',
      }[hasil.status] || 'Keputusan tersimpan.';
      beriTahu('Keputusan tersimpan', pesan);
      navigation.goBack();
    } catch (err) {
      setErrorForm(err.details?.length ? err.details.join('\n') : err.message);
      // Backend menemukan kandidat duplikat yang belum tampil di layar (kiriman lama): muat ulang supaya terlihat
      if (err.status === 422 && decision === 'published' && kandidat.length === 0) muatUlang();
    } finally {
      setMengirim(null);
    }
  }

  function putuskan(decision) {
    const masalah = validasi(decision);
    setErrorForm(masalah);
    if (masalah) return;
    const judul = decision === 'published' && tolakDuplikat ? 'Tolak sebagai duplikat?'
      : { published: 'Terbitkan kisah ini?', needs_revision: 'Minta revisi?', rejected: 'Tolak kiriman ini?' }[decision];
    const label = decision === 'published' && tolakDuplikat ? 'Tolak'
      : { published: 'Terbitkan', needs_revision: 'Kirim', rejected: 'Tolak' }[decision];
    konfirmasi(judul, kiriman.title, label, () => kirimKeputusan(decision));
  }

  async function ulangiAi() {
    try {
      await ApiService.retryAi(id);
      beriTahu('AI diproses ulang', 'Buka lagi kiriman ini beberapa saat lagi.');
      muatUlang();
    } catch (err) {
      setErrorForm(err.message);
    }
  }

  return (
    <Layar scroll>
      <TombolKembali label="Antrean" />
      <LabelJenis jenis={kiriman.type} />
      <Teks tebal="extrabold" ukuran={20}>{kiriman.title}</Teks>
      <Teks ukuran={12} warna={warna.redup}>
        Oleh {penulis || 'warga'} · {wilayah ? [wilayah.name, wilayah.kabkota].filter(Boolean).join(', ') : '-'}
      </Teks>
      {kiriman.location ? (
        <Pressable onPress={() => bukaTautan(tautanPeta(kiriman.location.lat, kiriman.location.lon))} style={styles.baris}
          accessibilityRole="link">
          <Feather name="map-pin" size={14} color={warna.primer} />
          <Teks ukuran={12} warna={warna.primer}>
            Titik lokasi {kiriman.location.lat}, {kiriman.location.lon} (buka di peta)
          </Teks>
        </Pressable>
      ) : null}

      <Teks ukuran={14} style={{ lineHeight: 22 }}>{kiriman.body}</Teks>

      {kiriman.image_url ? (
        <Bagian judul="Foto sampul">
          {/* Kurator memeriksa foto dan kreditnya sebelum terbit: foto ikut tampil di kisah */}
          <FotoAcara url={kiriman.image_url} style={styles.foto} label={`Foto ${kiriman.title}`} />
          <Teks ukuran={12} warna={warna.redup}>
            {[kiriman.image_credit, kiriman.image_license].filter(Boolean).join(' · ') || 'Tanpa keterangan pemilik'}
          </Teks>
          <Pressable onPress={() => bukaTautan(kiriman.image_url)} style={styles.baris} accessibilityRole="link">
            <Feather name="external-link" size={14} color={warna.primer} />
            <Teks ukuran={12} warna={warna.primer} numberOfLines={1} style={{ flex: 1 }}>{kiriman.image_url}</Teks>
          </Pressable>
        </Bagian>
      ) : null}

      <Bagian judul="Sumber">
        {kiriman.oral_knowledge && (
          <View style={styles.baris}>
            <Feather name="mic" size={14} color={warna.primer} />
            <Teks ukuran={13}>Pengetahuan lisan warga (tanpa sumber tertulis)</Teks>
          </View>
        )}
        {(kiriman.sources || []).map((s, i) => {
          const tautan = tautanAman(s.url_or_ref);
          return (
            <Pressable key={i} disabled={!tautan} onPress={() => bukaTautan(s.url_or_ref)} style={styles.baris}>
              <Feather name={tautan ? 'external-link' : 'book-open'} size={14} color={warna.primer} />
              <Teks ukuran={13} warna={tautan ? warna.primer : warna.gelap} style={{ flex: 1 }}>
                {LABEL_SUMBER[s.kind] || s.kind}: {s.url_or_ref}
              </Teks>
            </Pressable>
          );
        })}
        {!kiriman.oral_knowledge && !(kiriman.sources || []).length && (
          <Teks ukuran={13} warna={warna.redup}>Tidak ada sumber.</Teks>
        )}
      </Bagian>

      <Bagian judul="Saran AI">
        <View style={styles.baris}>
          <View style={[styles.lencana, { borderColor: warnaAi }]}>
            <Teks tebal="bold" ukuran={10} warna={warnaAi}>{labelAi}</Teks>
          </View>
          {mesin ? <Teks ukuran={11} warna={warna.redup}>oleh {mesin}</Teks> : null}
        </View>
        {ai.summary ? <Teks ukuran={13}><Teks tebal="semibold" ukuran={13}>Ringkasan: </Teks>{ai.summary}</Teks> : null}
        {ai.flags?.length > 0 && (
          <Teks tebal="semibold" ukuran={13} warna={warna.merah}>Perlu dicek: {ai.flags.join(', ')}</Teks>
        )}
        {ai.tidied_body ? (
          <>
            <Teks tebal="semibold" ukuran={13}>
              Perapian ejaan dan tanda baca
              {nPerubahan === null ? '' : nPerubahan === 0 ? ': tidak ada perubahan' : `: ${nPerubahan} perubahan`}
            </Teks>
            {nPerubahan !== 0 && (
              segmenRapi
                ? <PerbandinganTeks segmen={segmenRapi} />
                : <Teks ukuran={13} warna={warna.redup} style={{ lineHeight: 20 }}>{ai.tidied_body}</Teks>
            )}
            {nPerubahan !== 0 && (
              <View style={styles.saklar}>
                <Teks ukuran={13} style={{ flex: 1 }}>Terbitkan versi yang sudah dirapikan AI. Teks asli tetap tersimpan.</Teks>
                <Switch value={pakaiVersiRapi} onValueChange={setPakaiVersiRapi}
                  trackColor={{ true: warna.aksen, false: '#ddd' }} thumbColor={pakaiVersiRapi ? warna.primer : '#fff'} />
              </View>
            )}
          </>
        ) : null}
        {ai.tidy_rejected_reason ? (
          <Teks ukuran={12} warna={warna.redup}>
            Hasil perapian AI tidak dipakai karena mengubah isi ({ai.tidy_rejected_reason}). Yang terbit adalah teks asli.
          </Teks>
        ) : null}
        {['failed', 'queued', 'running'].includes(kiriman.ai_status) && !sudahDiputuskan && (
          <Tombol label="Proses ulang dengan AI" ikon="refresh-cw" sekunder onPress={ulangiAi} />
        )}
      </Bagian>

      {kandidat.length > 0 && (
        <Bagian judul="Mirip dengan kisah yang sudah terbit">
          {kandidat.map((k) => {
            const terpilih = duplikat?.story_id === k.story_id;
            return (
              <View key={k.story_id} style={[styles.kandidat, terpilih && { borderColor: warna.primer }]}>
                <Teks tebal="semibold" ukuran={13}>{k.title}</Teks>
                <Teks ukuran={11} warna={warna.redup}>Kemiripan {Math.round((k.similarity || 0) * 100)}%</Teks>
                <View style={styles.chips}>
                  {PILIHAN_DUPLIKAT.map((p) => (
                    <Chip key={p.value} label={p.label} aktif={terpilih && duplikat.kind === p.value}
                      onPress={() => setDuplikat({ kind: p.value, story_id: k.story_id })} />
                  ))}
                </View>
              </View>
            );
          })}
        </Bagian>
      )}

      {sudahDiputuskan ? (
        <Teks tebal="semibold" warna={warna.redup}>Kiriman ini sudah diputuskan ({kiriman.status}).</Teks>
      ) : milikSendiri ? (
        <Teks tebal="semibold" warna={warna.merah}>Ini kirimanmu sendiri. Kurator lain yang harus memutuskan.</Teks>
      ) : (
        <>
          <Input label="Alasan atau catatan untuk penulis" placeholder="Wajib diisi kalau minta revisi atau menolak"
            value={alasan} onChangeText={(t) => { setAlasan(t); setErrorForm(null); }} multiline maxLength={1000} />
          {kiriman.ai_status !== 'done' && kiriman.ai_status !== 'failed' ? (
            <Teks ukuran={12} warna={warna.redup}>
              Saran AI belum selesai. Cek kisah mirip sudah dijalankan saat kiriman masuk, jadi keputusan tetap bisa diambil.
            </Teks>
          ) : null}
          {errorForm ? <Teks tebal="medium" ukuran={12} warna={warna.merah}>{errorForm}</Teks> : null}
          <Tombol label={tolakDuplikat ? 'Tolak sebagai duplikat' : 'Terbitkan'} ikon={tolakDuplikat ? 'x' : 'check'}
            onPress={() => putuskan('published')}
            loading={mengirim === 'published'} disabled={!!mengirim} />
          <View style={styles.duaTombol}>
            <View style={{ flex: 1 }}>
              <Tombol label="Minta revisi" ikon="edit-2" sekunder onPress={() => putuskan('needs_revision')}
                loading={mengirim === 'needs_revision'} disabled={!!mengirim} />
            </View>
            <View style={{ flex: 1 }}>
              <Tombol label="Tolak" ikon="x" sekunder onPress={() => putuskan('rejected')}
                loading={mengirim === 'rejected'} disabled={!!mengirim} />
            </View>
          </View>
        </>
      )}
    </Layar>
  );
}

const styles = StyleSheet.create({
  bagian: { backgroundColor: warna.abuMenu, borderRadius: 14, padding: 14, gap: 8 },
  baris: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  foto: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12 },
  lencana: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  saklar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dihapus: { textDecorationLine: 'line-through' },
  ditambah: { backgroundColor: '#DCFCE7' },
  kandidat: { backgroundColor: warna.putih, borderRadius: 12, padding: 12, gap: 6, borderWidth: 1.5, borderColor: 'transparent' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  duaTombol: { flexDirection: 'row', gap: 10 },
});
