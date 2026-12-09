// Setup bersama untuk semua test Jest.
// Ikon @expo/vector-icons memuat font lewat expo-asset, yang tidak tersedia di lingkungan test.
// Ikon tidak memengaruhi logika yang diuji, jadi diganti komponen kosong yang tetap bisa dicari lewat namanya.
jest.mock('@expo/vector-icons', () => {
  const { Text } = require('react-native');
  const Ikon = ({ name }) => <Text testID={`ikon-${name}`} />;
  return new Proxy({}, { get: () => Ikon });
});
