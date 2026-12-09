// Teks untuk Sorotan yang dijeda (acara bersorotan diubah penyelenggara).
// Backend menyimpan featured_paused_since (hari dijeda) dan featured_until (akhir masa saat dijeda).
// Sisa harinya dilanjutkan mulai hari acara disetujui lagi. Kalau perubahan ditolak, Sorotan tetap
// berhenti, dan sisa harinya baru dilanjutkan setelah acara diajukan ulang lalu disetujui.
import { dariISO } from './tanggal';

export function sisaHariSorotan({ featured_until: sampai, featured_paused_since: dijeda }) {
  if (!sampai || !dijeda) return 0;
  return Math.max(0, Math.round((dariISO(sampai) - dariISO(dijeda)) / 86400000) + 1);
}

export function teksSorotanDijeda(acara) {
  const sisa = sisaHariSorotan(acara);
  const hari = sisa > 0 ? `sisa ${sisa} hari` : 'sisanya';
  if (acara.status === 'rejected') {
    return `Sorotan berhenti karena perubahan acara ditolak kurator. ${hari.charAt(0).toUpperCase()}${hari.slice(1)} `
      + 'dilanjutkan setelah acaranya diubah, diajukan ulang, lalu disetujui.';
  }
  return `Sorotan dijeda selama perubahan ditinjau; ${hari} dilanjutkan mulai hari acara disetujui.`;
}
