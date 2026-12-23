import {
  AY_SAYISI,
  ILK_GUN,
  SON_GUN,
  ayBilgisi,
  ayIndeksi,
  borcGunleri,
  bosVeri,
  durumYaz,
  gunAdi,
  gunEkle,
  haftaBasi,
  haftaBilgisi,
  sonrakiDurum,
  kazaKil,
  kazaOzeti,
  say,
  sayiOku,
  sinirla,
  topla,
  veriOku,
  yerelGun,
} from '../src/namaz';

test('takvim Aralık 2026 - Aralık 2027 arasını eksiksiz kapsar', () => {
  const aylar = Array.from({ length: AY_SAYISI }, (_, i) => ayBilgisi(i));
  expect(aylar[0].baslik).toBe('Aralık 2026');
  expect(aylar[1].baslik).toBe('Ocak 2027');
  expect(aylar[12].baslik).toBe('Aralık 2027');
  const gunler = aylar.flatMap(a => a.gunler);
  expect(gunler).toHaveLength(31 + 365);
  expect(gunler[0]).toBe(ILK_GUN);
  expect(gunler[gunler.length - 1]).toBe(SON_GUN);
  gunler.slice(1).forEach((g, i) => expect(g).toBe(gunEkle(gunler[i], 1)));
  aylar.forEach((a, i) => a.gunler.forEach(g => expect(ayIndeksi(g)).toBe(i)));
});

test('hafta günleri doğru', () => {
  expect(gunAdi('2026-12-23')).toBe('Çarşamba');
  expect(gunAdi('2027-01-01')).toBe('Cuma');
  expect(ayBilgisi(1).bosluk).toBe(4);
  expect(ayBilgisi(0).bosluk).toBe(1); // 1 Aralık 2026 Salı
});

test('sınırlar ve yerel gün', () => {
  expect(sinirla('2026-05-01')).toBe(ILK_GUN);
  expect(sinirla('2028-01-01')).toBe(SON_GUN);
  expect(yerelGun(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05');
  expect(yerelGun(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
});

test('kaza önce eski borçtan, sonra en eski günden düşer', () => {
  let v = bosVeri();
  v = durumYaz(v, '2027-01-02', 'sabah', 'kaza');
  v = durumYaz(v, '2026-12-30', 'sabah', 'kaza');
  v = durumYaz(v, '2026-12-30', 'ogle', 'kildim');
  v = { ...v, eskiBorc: { ...v.eskiBorc, sabah: 1 } };
  expect(kazaOzeti(v).borc).toBe(3);
  v = kazaKil(v, 'sabah');
  expect(v.eskiBorc.sabah).toBe(0);
  expect(borcGunleri(v)).toHaveLength(2);
  v = kazaKil(v, 'sabah');
  expect(borcGunleri(v).map(x => x.gun)).toEqual(['2027-01-02']);
  v = kazaKil(v, 'sabah');
  expect(kazaOzeti(v)).toMatchObject({ borc: 0, kilinan: 3 });
  expect(kazaKil(v, 'sabah')).toBe(v);
  expect(say(v, ['2026-12-30'], 'kildim')).toBe(1);
});

test('işaret kaldırılabilir', () => {
  const v = durumYaz(bosVeri(), '2027-01-02', 'yatsi', 'kaza');
  expect(kazaOzeti(durumYaz(v, '2027-01-02', 'yatsi', undefined)).borc).toBe(0);
});

test('bozuk kayıt sessizce sıfırlanmaz', () => {
  expect(veriOku(null)).toEqual(bosVeri());
  expect(() => veriOku('{')).toThrow();
  expect(() => veriOku('{}')).toThrow();
});

test('sayı girişi', () => {
  expect(sayiOku('')).toBe(0);
  expect(sayiOku('03650')).toBe(3650);
  expect(sayiOku('-5,')).toBe(5);
});

test('grafik toplamları dönem ve vakte göre ayrılır', () => {
  let v = durumYaz(bosVeri(), '2027-01-01', 'sabah', 'kildim');
  v = durumYaz(v, '2027-01-01', 'ogle', 'kaza');
  v = durumYaz(v, '2027-01-02', 'sabah', 'edildi');
  v = durumYaz(v, '2027-02-01', 'sabah', 'kildim');
  expect(topla(v, ayBilgisi(1).gunler)).toEqual({
    kildim: 1,
    edildi: 1,
    kaza: 1,
  });
  expect(topla(v, ayBilgisi(1).gunler, 'sabah')).toEqual({
    kildim: 1,
    edildi: 1,
    kaza: 0,
  });
  expect(topla(v, [])).toEqual({ kildim: 0, edildi: 0, kaza: 0 });
});

test('hafta pazartesi başlar ve ay/yıl geçişini doğru yazar', () => {
  expect(haftaBasi('2026-12-23')).toBe('2026-12-21');
  expect(haftaBasi('2026-12-21')).toBe('2026-12-21');
  expect(haftaBasi('2026-12-27')).toBe('2026-12-21');
  expect(haftaBasi(ILK_GUN)).toBe('2026-11-30');
  expect(haftaBilgisi('2026-12-21')).toMatchObject({
    baslik: '21 – 27 Aralık',
    yil: '2026',
  });
  expect(haftaBilgisi('2026-12-28')).toMatchObject({
    baslik: '28 Ara – 3 Oca',
    yil: '2026 – 2027',
  });
});

test('kareye dokununca durum sırayla değişir', () => {
  expect(sonrakiDurum(undefined)).toBe('kildim');
  expect(sonrakiDurum('kildim')).toBe('kaza');
  expect(sonrakiDurum('kaza')).toBeUndefined();
  expect(sonrakiDurum('edildi')).toBe('kaza');
});
