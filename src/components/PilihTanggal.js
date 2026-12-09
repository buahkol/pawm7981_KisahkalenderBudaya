// Kolom tanggal dengan kalender bawaan HP (@react-native-community/datetimepicker).
//   Android: dialog kalender sistem (DateTimePickerAndroid.open).
//   iOS    : kalender inline yang muncul di bawah kolom saat diketuk.
//   Web    : paket ini tidak mendukung web, jadi tetap kolom teks TTTT-BB-HH.
// nilai dan hasil onUbah berupa 'YYYY-MM-DD' ('' = kosong).
import { useState } from 'react';
import { View, Pressable, Platform, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Teks from './Teks';
import Input from './Input';
import { warna } from '../theme';
import { keISO, dariISO, formatPanjang } from '../utils/tanggal';

// Batas tahun sama dengan backend (EVENT_YEAR_MIN..EVENT_YEAR_MAX)
const TANGGAL_MIN = new Date(2000, 0, 1);
const TANGGAL_MAKS = new Date(2100, 11, 31);

export default function PilihTanggal({
  label, nilai, onUbah, error, placeholder = 'Pilih tanggal', awal, bisaDikosongkan = false, style,
}) {
  const [bukaIos, setBukaIos] = useState(false);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(nilai || '');

  if (Platform.OS === 'web') {
    return (
      <Input style={style} label={label} placeholder={valid ? nilai : 'TTTT-BB-HH'} value={nilai}
        onChangeText={(v) => onUbah(v.trim())} error={error} maxLength={10} autoCapitalize="none" />
    );
  }

  // Kalender dibuka di tanggal yang sudah dipilih, atau di tanggal awal (mis. tanggal mulai untuk tanggal selesai)
  const tanggalBuka = valid ? dariISO(nilai) : awal && /^\d{4}-\d{2}-\d{2}$/.test(awal) ? dariISO(awal) : new Date();
  const pilih = (_event, tanggal) => { if (tanggal) onUbah(keISO(tanggal)); };

  function buka() {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: tanggalBuka, mode: 'date', minimumDate: TANGGAL_MIN, maximumDate: TANGGAL_MAKS, onValueChange: pilih,
      });
    } else {
      setBukaIos((v) => !v);
    }
  }

  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Teks tebal="semibold" ukuran={12}>{label}</Teks> : null}
      <Pressable onPress={buka} accessibilityRole="button" accessibilityLabel={label}
        style={[styles.kotak, error && styles.kotakError]}>
        <Feather name="calendar" size={18} color={warna.redup} />
        <Teks ukuran={14} warna={valid ? warna.gelap : '#8B919F'} numberOfLines={1} style={{ flex: 1 }}>
          {valid ? formatPanjang(nilai) : placeholder}
        </Teks>
        {bisaDikosongkan && valid ? (
          <Pressable onPress={() => onUbah('')} hitSlop={10} accessibilityRole="button"
            accessibilityLabel={`Kosongkan ${label || 'tanggal'}`}>
            <Feather name="x" size={16} color={warna.redup} />
          </Pressable>
        ) : null}
      </Pressable>
      {bukaIos ? (
        <DateTimePicker value={tanggalBuka} mode="date" display="inline" minimumDate={TANGGAL_MIN}
          maximumDate={TANGGAL_MAKS} onValueChange={pilih} locale="id-ID" />
      ) : null}
      {error ? <Teks tebal="medium" ukuran={11} warna={warna.merah}>{error}</Teks> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Sama dengan kotak Input supaya kolom tanggal sejajar dengan kolom lain
  kotak: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: warna.putih,
    borderRadius: 16, paddingHorizontal: 14, paddingVertical: 13, borderWidth: 1, borderColor: warna.garis,
  },
  kotakError: { borderColor: warna.merah },
});
