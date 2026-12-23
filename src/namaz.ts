// Saf mantık: takvim, farz kayıtları ve kaza hesabı. Arayüz ve depolama bilmez.

export const VAKITLER = [
  { id: 'sabah', ad: 'Sabah', rekat: 2 },
  { id: 'ogle', ad: 'Öğle', rekat: 4 },
  { id: 'ikindi', ad: 'İkindi', rekat: 4 },
  { id: 'aksam', ad: 'Akşam', rekat: 3 },
  { id: 'yatsi', ad: 'Yatsı', rekat: 4 },
] as const;

export type VakitId = (typeof VAKITLER)[number]['id'];
/** kildim: vaktinde kılındı, kaza: borç, edildi: borcun kazası kılındı */
export type Durum = 'kildim' | 'kaza' | 'edildi';
export type Sayac = Record<VakitId, number>;

export interface Veri {
  kayit: Record<string, Partial<Record<VakitId, Durum>>>;
  /** Takvim öncesinden kalan, sayı olarak girilen borç */
  eskiBorc: Sayac;
  /** Eski borçtan kılınanlar */
  eskiKilinan: Sayac;
}

export const ILK_GUN = '2026-12-01';
export const SON_GUN = '2027-12-31';
export const AY_SAYISI = 13;
export const EN_COK_BORC = 99999;

export const AYLAR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];
export const GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const GUN_ADLARI = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

const iki = (n: number) => String(n).padStart(2, '0');
// Tarihler 'YYYY-MM-DD' metnidir; aritmetik UTC'de yapılır, saat dilimi kaydırmaz.
const utc = (gun: string) => new Date(gun + 'T00:00:00Z');

export const yerelGun = (d: Date) =>
  `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;

export function gunEkle(gun: string, n: number) {
  const d = utc(gun);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const sinirla = (gun: string) =>
  gun < ILK_GUN ? ILK_GUN : gun > SON_GUN ? SON_GUN : gun;

export function gunYaz(gun: string) {
  const d = utc(gun);
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export const gunAdi = (gun: string) => GUN_ADLARI[utc(gun).getUTCDay()];

/** 0 = Aralık 2026, 12 = Aralık 2027 */
export const ayIndeksi = (gun: string) =>
  (Number(gun.slice(0, 4)) - 2026) * 12 + Number(gun.slice(5, 7)) - 12;

export function ayBilgisi(indeks: number) {
  const ay = (11 + indeks) % 12;
  const yil = 2026 + Math.floor((11 + indeks) / 12);
  const gunSayisi = new Date(Date.UTC(yil, ay + 1, 0)).getUTCDate();
  const bosluk = (new Date(Date.UTC(yil, ay, 1)).getUTCDay() + 6) % 7;
  const gunler = Array.from(
    { length: gunSayisi },
    (_, i) => `${yil}-${iki(ay + 1)}-${iki(i + 1)}`,
  );
  return { baslik: `${AYLAR[ay]} ${yil}`, bosluk, gunler };
}

const sifir = (): Sayac => ({
  sabah: 0,
  ogle: 0,
  ikindi: 0,
  aksam: 0,
  yatsi: 0,
});
export const bosVeri = (): Veri => ({
  kayit: {},
  eskiBorc: sifir(),
  eskiKilinan: sifir(),
});

/** Depodan gelen metni okur; bozuksa hata fırlatır (üstüne yazılmasın diye). */
export function veriOku(metin: string | null): Veri {
  if (metin === null) {
    return bosVeri();
  }
  const v = JSON.parse(metin);
  if (!v || typeof v.kayit !== 'object' || !v.eskiBorc || !v.eskiKilinan) {
    throw new Error('Kayıt okunamadı');
  }
  return v;
}

export function durumYaz(
  veri: Veri,
  gun: string,
  vakit: VakitId,
  durum: Durum | undefined,
): Veri {
  const g = { ...veri.kayit[gun] };
  if (durum) {
    g[vakit] = durum;
  } else {
    delete g[vakit];
  }
  return { ...veri, kayit: { ...veri.kayit, [gun]: g } };
}

export function say(veri: Veri, gunler: string[], durum: Durum) {
  return gunler.reduce(
    (t, g) => t + VAKITLER.filter(v => veri.kayit[g]?.[v.id] === durum).length,
    0,
  );
}

/** Takvimdeki ödenmemiş kazalar, eskiden yeniye */
export function borcGunleri(veri: Veri) {
  return Object.keys(veri.kayit)
    .sort()
    .map(gun => ({
      gun,
      vakitler: VAKITLER.filter(v => veri.kayit[gun][v.id] === 'kaza'),
    }))
    .filter(x => x.vakitler.length > 0);
}

export function kazaOzeti(veri: Veri) {
  const gunler = Object.keys(veri.kayit);
  const satirlar = VAKITLER.map(v => ({
    ...v,
    borc:
      veri.eskiBorc[v.id] +
      gunler.filter(g => veri.kayit[g][v.id] === 'kaza').length,
  }));
  return {
    satirlar,
    borc: satirlar.reduce((t, s) => t + s.borc, 0),
    kilinan:
      say(veri, gunler, 'edildi') +
      VAKITLER.reduce((t, v) => t + veri.eskiKilinan[v.id], 0),
  };
}

/** Bir kaza kılındı: en eski borçtan düşer (önce takvim öncesi, sonra takvim). */
export function kazaKil(veri: Veri, vakit: VakitId): Veri {
  if (veri.eskiBorc[vakit] > 0) {
    return {
      ...veri,
      eskiBorc: { ...veri.eskiBorc, [vakit]: veri.eskiBorc[vakit] - 1 },
      eskiKilinan: {
        ...veri.eskiKilinan,
        [vakit]: veri.eskiKilinan[vakit] + 1,
      },
    };
  }
  const gun = Object.keys(veri.kayit)
    .sort()
    .find(g => veri.kayit[g][vakit] === 'kaza');
  return gun ? durumYaz(veri, gun, vakit, 'edildi') : veri;
}

export const sayiOku = (metin: string) =>
  Math.min(EN_COK_BORC, Number(metin.replace(/\D/g, '')) || 0);

export type Toplam = Record<Durum, number>;

/** Grafik için bir gün kümesinin toplamı; vakit verilirse yalnızca o vakit. */
export function topla(veri: Veri, gunler: string[], vakit?: VakitId): Toplam {
  const t: Toplam = { kildim: 0, edildi: 0, kaza: 0 };
  for (const g of gunler) {
    for (const v of VAKITLER) {
      const d = veri.kayit[g]?.[v.id];
      if (d && (!vakit || v.id === vakit)) {
        t[d]++;
      }
    }
  }
  return t;
}

/** Günün haftasının pazartesisi */
export const haftaBasi = (gun: string) =>
  gunEkle(gun, -((utc(gun).getUTCDay() + 6) % 7));

export function haftaBilgisi(pazartesi: string) {
  const gunler = Array.from({ length: 7 }, (_, i) => gunEkle(pazartesi, i));
  const [a, b] = [utc(gunler[0]), utc(gunler[6])];
  const ayA = AYLAR[a.getUTCMonth()];
  const ayB = AYLAR[b.getUTCMonth()];
  return {
    gunler,
    baslik:
      ayA === ayB
        ? `${a.getUTCDate()} – ${b.getUTCDate()} ${ayA}`
        : `${a.getUTCDate()} ${ayA.slice(0, 3)} – ${b.getUTCDate()} ${ayB.slice(
            0,
            3,
          )}`,
    yil:
      a.getUTCFullYear() === b.getUTCFullYear()
        ? String(a.getUTCFullYear())
        : `${a.getUTCFullYear()} – ${b.getUTCFullYear()}`,
  };
}

export const takvimde = (gun: string) => gun >= ILK_GUN && gun <= SON_GUN;

/** Karedeki dokunuş: boş → kılındı → kaza → boş. Kılınmış kaza borca döner. */
export const sonrakiDurum = (d: Durum | undefined): Durum | undefined =>
  d === undefined ? 'kildim' : d === 'kaza' ? undefined : 'kaza';
