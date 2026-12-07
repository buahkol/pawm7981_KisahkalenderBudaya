// Perbandingan per kata antara teks asli dan teks yang dirapikan AI.
// Sengaja tanpa library: LCS (longest common subsequence) biasa, cukup untuk isi kisah maksimal 3.000 karakter.
//
// diffKata('anak anak yg', 'Anak-anak yang') ->
//   [{ jenis: 'hapus', teks: 'anak anak yg' }, { jenis: 'tambah', teks: 'Anak-anak yang' }]
// jenis: 'sama' | 'hapus' (hanya ada di asli) | 'tambah' (hanya ada di versi rapi)

const BATAS_SEL = 1_000_000; // sekitar 1.000 x 1.000 kata, jauh di atas batas 3.000 karakter

// Pecah jadi kata beserta spasi sesudahnya, supaya baris baru dan paragraf ikut tampil.
function pecah(teks) {
  return (teks || '').match(/\S+\s*/g) || [];
}

export function diffKata(asli, rapi) {
  const a = pecah(asli);
  const b = pecah(rapi);
  const n = a.length;
  const m = b.length;
  if (n * m > BATAS_SEL) return null; // terlalu panjang, layar cukup menampilkan teks rapi apa adanya

  // panjang[i][j] = panjang LCS dari a[i..] dan b[j..], kata dibandingkan tanpa spasi di ujungnya
  const kata = (x) => x.trimEnd();
  const panjang = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      panjang[i][j] = kata(a[i]) === kata(b[j])
        ? panjang[i + 1][j + 1] + 1
        : Math.max(panjang[i + 1][j], panjang[i][j + 1]);
    }
  }

  const hasil = [];
  const tambah = (jenis, teks) => {
    const akhir = hasil[hasil.length - 1];
    if (akhir && akhir.jenis === jenis) akhir.teks += teks;
    else hasil.push({ jenis, teks });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (kata(a[i]) === kata(b[j])) { tambah('sama', b[j]); i++; j++; }
    else if (panjang[i + 1][j] >= panjang[i][j + 1]) { tambah('hapus', a[i]); i++; }
    else { tambah('tambah', b[j]); j++; }
  }
  while (i < n) tambah('hapus', a[i++]);
  while (j < m) tambah('tambah', b[j++]);
  return hasil;
}

// Jumlah bagian yang berubah (satu bagian bisa beberapa kata), untuk ringkasan di layar
export function jumlahPerubahan(segmen) {
  return (segmen || []).filter((s) => s.jenis === 'tambah').length;
}
