// Dialog "Yakin?" dan pesan singkat yang sama di HP maupun web.
// Dulu memakai Alert/window.confirm/window.alert; di web itu memblokir halaman (dan tes otomatis),
// jadi sekarang dirender sebagai modal oleh <DialogHost /> (dipasang di App.js).
// API tetap: konfirmasi(judul, pesan, labelYa, onYa), beriTahu(judul, pesan, aksiTambahan?)
let tampil = null;

// Dipanggil DialogHost untuk mendaftarkan fungsi yang menampilkan dialog
export function daftarkanDialog(fn) {
  tampil = fn;
  return () => { if (tampil === fn) tampil = null; };
}

export function konfirmasi(judul, pesan, labelYa, onYa) {
  tampil?.({
    judul, pesan,
    tombol: [
      { label: 'Batal', sekunder: true, testID: 'dialog-batal' },
      { label: labelYa, onPress: onYa, testID: 'dialog-ya' },
    ],
  });
}

// Pesan singkat setelah aksi berhasil. aksiTambahan = { label, onPress } untuk tombol ekstra (mis. "Lihat kiriman").
export function beriTahu(judul, pesan, aksiTambahan) {
  const tombol = [{ label: 'OK', testID: 'dialog-ok', sekunder: !!aksiTambahan }];
  if (aksiTambahan) tombol.unshift({ ...aksiTambahan, testID: 'dialog-aksi' });
  tampil?.({ judul, pesan, tombol });
}
