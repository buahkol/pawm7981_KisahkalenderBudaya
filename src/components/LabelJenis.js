import { View } from 'react-native';
import Teks from './Teks';
import { warna } from '../theme';

export default function LabelJenis({ jenis }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: warna.tan, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Teks tebal="bold" ukuran={10} warna={warna.putih}>{(jenis || '').toUpperCase()}</Teks>
    </View>
  );
}
