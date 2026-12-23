import AsyncStorage from '@react-native-async-storage/async-storage';
import { Veri, veriOku } from './namaz';

const ANAHTAR = 'namaz-v1';
let sira: Promise<unknown> = Promise.resolve();

export const yukle = async () => veriOku(await AsyncStorage.getItem(ANAHTAR));

/** Yazmalar sıraya girer; hızlı dokunuşlarda son durum en son yazılır. */
export function kaydet(veri: Veri) {
  const is = sira.then(() =>
    AsyncStorage.setItem(ANAHTAR, JSON.stringify(veri)),
  );
  sira = is.catch(() => {});
  return is;
}
