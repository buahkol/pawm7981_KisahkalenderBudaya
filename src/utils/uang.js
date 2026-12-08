// 99123 -> 'Rp99.123'
export function formatRupiah(n) {
  return `Rp${Number(n || 0).toLocaleString('id-ID')}`;
}
