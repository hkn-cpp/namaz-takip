import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Grafikler } from './src/Grafik';
import { HaftaTablosu } from './src/HaftaTablosu';
import { kaydet, yukle } from './src/depo';
import {
  AY_SAYISI,
  Durum,
  GUNLER,
  ILK_GUN,
  SON_GUN,
  Sayac,
  VAKITLER,
  Veri,
  ayBilgisi,
  ayIndeksi,
  borcGunleri,
  durumYaz,
  gunAdi,
  gunEkle,
  gunYaz,
  haftaBasi,
  haftaBilgisi,
  kazaKil,
  kazaOzeti,
  say,
  sayiOku,
  sinirla,
  sonrakiDurum,
  yerelGun,
} from './src/namaz';
import { font, renk } from './src/tema';

type Sekme = 'gun' | 'takvim' | 'grafik' | 'kaza';
type Degistir = (f: (v: Veri) => Veri) => void;

const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: 'gun', ad: 'Gün' },
  { id: 'takvim', ad: 'Takvim' },
  { id: 'grafik', ad: 'Grafik' },
  { id: 'kaza', ad: 'Kaza' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={s.ekran}>
        <Uygulama />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Uygulama() {
  const [veri, setVeri] = useState<Veri | null>(null);
  const [hata, setHata] = useState(false);
  const [bugun, setBugun] = useState(() => yerelGun(new Date()));
  const [gun, setGun] = useState(() => sinirla(bugun));
  const [sekme, setSekme] = useState<Sekme>('gun');
  const guncel = useRef<Veri | null>(null);

  const oku = useCallback(() => {
    setHata(false);
    yukle().then(
      v => {
        guncel.current = v;
        setVeri(v);
      },
      () => setHata(true),
    );
  }, []);
  useEffect(oku, [oku]);

  // Gece yarısı geçince "bugün" ilerlesin; kullanıcı bugüne bakıyorduysa onu izlesin.
  useEffect(() => {
    const yenile = () => {
      const yeni = yerelGun(new Date());
      if (yeni !== bugun) {
        setGun(g => (g === sinirla(bugun) ? sinirla(yeni) : g));
        setBugun(yeni);
      }
    };
    const zamanlayici = setInterval(yenile, 30000);
    const abone = AppState.addEventListener('change', yenile);
    return () => {
      clearInterval(zamanlayici);
      abone.remove();
    };
  }, [bugun]);

  useEffect(() => {
    const abone = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sekme === 'gun') {
        return false;
      }
      setSekme('gun');
      return true;
    });
    return () => abone.remove();
  }, [sekme]);

  const degistir: Degistir = f => {
    if (!guncel.current) {
      return;
    }
    const yeni = f(guncel.current);
    guncel.current = yeni;
    setVeri(yeni);
    kaydet(yeni).catch(() =>
      Alert.alert(
        'Kaydedilemedi',
        'Son değişiklik telefona yazılamadı. Boş alanı kontrol edip yeniden deneyin.',
      ),
    );
  };

  if (hata) {
    return (
      <View style={s.orta}>
        <Text style={s.baslik}>Kayıtlar okunamadı</Text>
        <Text style={s.altDark}>Kayıtlarınıza dokunulmadı.</Text>
        <Dugme ad="Yeniden dene" onPress={oku} birincil />
      </View>
    );
  }
  if (!veri) {
    return null;
  }

  return (
    <>
      <View style={s.esnek}>
        {sekme === 'gun' && (
          <GunEkrani {...{ veri, degistir, gun, setGun, bugun }} />
        )}
        {sekme === 'takvim' && (
          <TakvimEkrani
            veri={veri}
            bugun={bugun}
            gun={gun}
            sec={g => {
              setGun(g);
              setSekme('gun');
            }}
          />
        )}
        {sekme === 'grafik' && (
          <GrafikEkrani {...{ veri, degistir, gun, bugun }} />
        )}
        {sekme === 'kaza' && <KazaEkrani veri={veri} degistir={degistir} />}
      </View>
      <View style={s.altBar}>
        {SEKMELER.map(t => (
          <Hap
            key={t.id}
            ad={t.ad}
            secili={sekme === t.id}
            rol="tab"
            koyu
            onPress={() => setSekme(t.id)}
          />
        ))}
      </View>
    </>
  );
}

function Sayfa({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={s.icerik}>
      {children}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Made by Lagari Design Studio"
        style={s.imza}
        onPress={() => Linking.openURL('https://lagari.tr').catch(() => {})}
      >
        <Text style={s.altDark}>Made by</Text>
        <Image source={require('./assets/lagari.png')} style={s.logo} />
      </Pressable>
    </ScrollView>
  );
}

function GunEkrani({
  veri,
  degistir,
  gun,
  setGun,
  bugun,
}: {
  veri: Veri;
  degistir: Degistir;
  gun: string;
  setGun: (g: string) => void;
  bugun: string;
}) {
  const gelecek = gun > bugun;
  const kilinan = say(veri, [gun], 'kildim');
  const bugunSinirli = sinirla(bugun);
  return (
    <Sayfa>
      <Gezgin
        baslik={gunYaz(gun)}
        alt={gun === bugun ? `Bugün, ${gunAdi(gun)}` : gunAdi(gun)}
        geri={gun > ILK_GUN ? () => setGun(gunEkle(gun, -1)) : undefined}
        ileri={gun < SON_GUN ? () => setGun(gunEkle(gun, 1)) : undefined}
        birim="gün"
      />
      {gun !== bugunSinirli && (
        <Pressable
          accessibilityRole="button"
          style={s.metinDugme}
          onPress={() => setGun(bugunSinirli)}
        >
          <Text style={s.metinDugmeYazi}>Bugüne dön</Text>
        </Pressable>
      )}
      <Text style={s.altDark}>
        {gelecek
          ? 'Bu gün henüz gelmedi, işaretleme günü gelince açılır.'
          : `5 farzdan ${kilinan} tanesi kılındı`}
      </Text>
      {VAKITLER.map(v => {
        const durum = veri.kayit[gun]?.[v.id];
        const sec = (d: Durum) =>
          degistir(x =>
            durumYaz(x, gun, v.id, x.kayit[gun]?.[v.id] === d ? undefined : d),
          );
        const secenek = (d: Durum, ad: string) => (
          <Hap
            ad={ad}
            etiket={`${v.ad}: ${ad}`}
            secili={durum === d}
            pasif={gelecek}
            uyari={d === 'kaza'}
            onPress={() => sec(d)}
          />
        );
        return (
          <View key={v.id} style={s.kart}>
            <View style={s.satir}>
              <Text style={s.kartBaslik}>{v.ad}</Text>
              <Text style={s.altSurface}>Farz, {v.rekat} rekât</Text>
            </View>
            <View style={s.hapSatir}>
              {secenek('kildim', 'Kıldım')}
              {secenek('kaza', 'Kazaya kaldı')}
            </View>
            {(durum === 'kaza' || durum === 'edildi') && (
              <View style={s.hapSatir}>
                {secenek(
                  'edildi',
                  durum === 'edildi' ? 'Kazası kılındı' : 'Kazasını kıldım',
                )}
              </View>
            )}
          </View>
        );
      })}
    </Sayfa>
  );
}

function TakvimEkrani({
  veri,
  bugun,
  gun,
  sec,
}: {
  veri: Veri;
  bugun: string;
  gun: string;
  sec: (g: string) => void;
}) {
  const [indeks, setIndeks] = useState(() => ayIndeksi(gun));
  const [mod, setMod] = useState<'farz' | 'kaza'>('farz');
  const ay = ayBilgisi(indeks);
  const hucreler: (string | null)[] = [
    ...Array(ay.bosluk).fill(null),
    ...ay.gunler,
  ];
  while (hucreler.length % 7) {
    hucreler.push(null);
  }
  const haftalar = Array.from({ length: hucreler.length / 7 }, (_, i) =>
    hucreler.slice(i * 7, i * 7 + 7),
  );
  return (
    <Sayfa>
      <Gezgin
        baslik={ay.baslik}
        geri={indeks > 0 ? () => setIndeks(indeks - 1) : undefined}
        ileri={indeks < AY_SAYISI - 1 ? () => setIndeks(indeks + 1) : undefined}
        birim="ay"
      />
      <View style={s.hapSatir}>
        <Hap ad="Farz" secili={mod === 'farz'} onPress={() => setMod('farz')} />
        <Hap ad="Kaza" secili={mod === 'kaza'} onPress={() => setMod('kaza')} />
      </View>
      <View style={[s.kart, s.takvim]}>
        <View style={s.hafta}>
          {GUNLER.map(g => (
            <Text key={g} style={s.gunBaslik}>
              {g}
            </Text>
          ))}
        </View>
        {haftalar.map((hafta, i) => (
          <View key={i} style={s.hafta}>
            {hafta.map((g, j) => {
              if (!g) {
                return <View key={j} style={s.hucre} />;
              }
              const farz = say(veri, [g], 'kildim');
              const borc = say(veri, [g], 'kaza');
              const dolu = mod === 'farz' ? farz === 5 : borc > 0;
              const alt =
                mod === 'farz' ? (farz ? `${farz}/5` : '') : borc || '';
              return (
                <Pressable
                  key={j}
                  accessibilityRole="button"
                  accessibilityLabel={`${gunYaz(g)}, ${
                    mod === 'farz'
                      ? `${farz} farz kılındı`
                      : `${borc} kaza borcu`
                  }`}
                  onPress={() => sec(g)}
                  style={[
                    s.hucre,
                    dolu && (mod === 'farz' ? s.hucreTamam : s.hucreBorc),
                    g === bugun && s.hucreBugun,
                  ]}
                >
                  <Text style={[s.hucreGun, g > bugun && s.soluk]}>
                    {Number(g.slice(8))}
                  </Text>
                  <Text style={s.hucreAlt}>{alt}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Text style={s.altDark}>
        {mod === 'farz'
          ? 'Sayılar o gün kılınan farzı gösterir. Beşi de kılınan gün yeşildir.'
          : 'Sayılar o günden kalan kaza borcunu gösterir.'}
      </Text>
      <View style={s.istatistik}>
        <Sayi n={say(veri, ay.gunler, 'kildim')} ad="Farz kılındı" />
        <Sayi n={say(veri, ay.gunler, 'kaza')} ad="Kaza borcu" />
        <Sayi n={say(veri, ay.gunler, 'edildi')} ad="Kaza kılındı" />
      </View>
    </Sayfa>
  );
}

type GrafikModu = 'hafta' | 'ay' | 'tumu';

function GrafikEkrani({
  veri,
  degistir,
  gun,
  bugun,
}: {
  veri: Veri;
  degistir: Degistir;
  gun: string;
  bugun: string;
}) {
  const [mod, setMod] = useState<GrafikModu>('hafta');
  const [hafta, setHafta] = useState(() => haftaBasi(gun));
  const [indeks, setIndeks] = useState(() => ayIndeksi(gun));
  const eskiVar = VAKITLER.some(
    v => veri.eskiBorc[v.id] + veri.eskiKilinan[v.id] > 0,
  );
  const bilgi = haftaBilgisi(hafta);
  return (
    <Sayfa>
      <View style={s.hapSatir}>
        <Hap
          ad="Hafta"
          secili={mod === 'hafta'}
          onPress={() => setMod('hafta')}
        />
        <Hap ad="Ay" secili={mod === 'ay'} onPress={() => setMod('ay')} />
        <Hap ad="Tümü" secili={mod === 'tumu'} onPress={() => setMod('tumu')} />
      </View>
      {mod === 'hafta' && (
        <>
          <Gezgin
            baslik={bilgi.baslik}
            alt={bilgi.yil}
            geri={
              hafta > ILK_GUN ? () => setHafta(gunEkle(hafta, -7)) : undefined
            }
            ileri={
              bilgi.gunler[6] < SON_GUN
                ? () => setHafta(gunEkle(hafta, 7))
                : undefined
            }
            birim="hafta"
          />
          <HaftaTablosu
            veri={veri}
            hafta={hafta}
            bugun={bugun}
            dokun={(g, vakit) =>
              degistir(v =>
                durumYaz(v, g, vakit, sonrakiDurum(v.kayit[g]?.[vakit])),
              )
            }
          />
          <Text style={s.altDark}>
            Kareye dokundukça sırayla yeşil, kırmızı ve boş olur.
          </Text>
        </>
      )}
      {mod === 'tumu' && (
        <Text style={s.baslik}>Aralık 2026 – Aralık 2027</Text>
      )}
      {mod === 'ay' && (
        <Gezgin
          baslik={ayBilgisi(indeks).baslik}
          geri={indeks > 0 ? () => setIndeks(indeks - 1) : undefined}
          ileri={
            indeks < AY_SAYISI - 1 ? () => setIndeks(indeks + 1) : undefined
          }
          birim="ay"
        />
      )}
      {mod !== 'hafta' && (
        <Grafikler veri={veri} ayNo={mod === 'tumu' ? null : indeks} />
      )}
      {mod !== 'hafta' && eskiVar && (
        <Text style={s.altDark}>
          Sayı olarak girilen eski borçların tarihi olmadığı için grafiğe
          katılmaz; Kaza ekranında görünür.
        </Text>
      )}
    </Sayfa>
  );
}

function KazaEkrani({ veri, degistir }: { veri: Veri; degistir: Degistir }) {
  const [duzenle, setDuzenle] = useState(false);
  const [geriAl, setGeriAl] = useState<{ ad: string; onceki: Veri } | null>(
    null,
  );
  if (duzenle) {
    return (
      <EskiBorc
        borc={veri.eskiBorc}
        kapat={() => setDuzenle(false)}
        kaydet={eskiBorc => {
          degistir(v => ({ ...v, eskiBorc }));
          setGeriAl(null);
          setDuzenle(false);
        }}
      />
    );
  }
  const ozet = kazaOzeti(veri);
  const gunler = borcGunleri(veri);
  const uygula = (ad: string, f: (v: Veri) => Veri) => {
    setGeriAl({ ad, onceki: veri });
    degistir(f);
  };
  return (
    <Sayfa>
      <Text style={s.baslik}>Kaza namazları</Text>
      <View style={s.istatistik}>
        <Sayi n={ozet.borc} ad="Kalan borç" />
        <Sayi n={ozet.kilinan} ad="Kılınan kaza" />
      </View>
      {geriAl && (
        <View style={s.satir}>
          <Text style={s.altDark}>{geriAl.ad} kazası kılındı</Text>
          <Pressable
            accessibilityRole="button"
            style={s.metinDugme}
            onPress={() => {
              degistir(() => geriAl.onceki);
              setGeriAl(null);
            }}
          >
            <Text style={s.metinDugmeYazi}>Geri al</Text>
          </Pressable>
        </View>
      )}
      <View style={s.kart}>
        {ozet.satirlar.map(v => (
          <View key={v.id} style={s.satir}>
            <View style={s.esnek}>
              <Text style={s.kartBaslik}>{v.ad}</Text>
              <Text style={s.altSurface}>
                {v.borc ? `${v.borc} borç` : 'Borç yok'}
              </Text>
            </View>
            <Dugme
              ad="1 kaza kıldım"
              etiket={`${v.ad}: 1 kaza kıldım`}
              pasif={!v.borc}
              onPress={() => uygula(v.ad, x => kazaKil(x, v.id))}
            />
          </View>
        ))}
      </View>
      <Dugme ad="Eski borçları gir" onPress={() => setDuzenle(true)} />
      <Text style={[s.altBaslik, s.ustBosluk]}>Takvimden kalanlar</Text>
      {gunler.length === 0 ? (
        <Text style={s.altDark}>
          Takvimde kaza borcu yok. Gün ekranında “Kazaya kaldı” seçilen namazlar
          burada listelenir.
        </Text>
      ) : (
        <View style={s.kart}>
          {gunler.flatMap(({ gun, vakitler }) =>
            vakitler.map(v => (
              <View key={gun + v.id} style={s.satir}>
                <View style={s.esnek}>
                  <Text style={s.kartBaslik}>{v.ad}</Text>
                  <Text style={s.altSurface}>{gunYaz(gun)}</Text>
                </View>
                <Dugme
                  ad="Kıldım"
                  etiket={`${gunYaz(gun)} ${v.ad} kazasını kıldım`}
                  onPress={() =>
                    uygula(v.ad, x => durumYaz(x, gun, v.id, 'edildi'))
                  }
                />
              </View>
            )),
          )}
        </View>
      )}
    </Sayfa>
  );
}

function EskiBorc({
  borc,
  kaydet: bitir,
  kapat,
}: {
  borc: Sayac;
  kaydet: (b: Sayac) => void;
  kapat: () => void;
}) {
  const [deger, setDeger] = useState(borc);
  useEffect(() => {
    const abone = BackHandler.addEventListener('hardwareBackPress', () => {
      kapat();
      return true;
    });
    return () => abone.remove();
  }, [kapat]);
  return (
    <KeyboardAvoidingView behavior="padding" style={s.esnek}>
      <ScrollView
        contentContainerStyle={s.icerik}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.baslik}>Eski borçlar</Text>
        <Text style={s.altDark}>
          Takvime işaretlemediğiniz, önceki yıllardan kalan kaza sayısı.
        </Text>
        <View style={s.kart}>
          {VAKITLER.map(v => (
            <View key={v.id} style={s.satir}>
              <Text style={s.kartBaslik}>{v.ad}</Text>
              <TextInput
                accessibilityLabel={`${v.ad} eski kaza borcu`}
                style={s.girdi}
                keyboardType="number-pad"
                maxLength={5}
                selectTextOnFocus
                value={String(deger[v.id])}
                onChangeText={t =>
                  setDeger(d => ({ ...d, [v.id]: sayiOku(t) }))
                }
              />
            </View>
          ))}
        </View>
        <Dugme ad="Kaydet" birincil onPress={() => bitir(deger)} />
        <Pressable
          accessibilityRole="button"
          style={s.metinDugme}
          onPress={kapat}
        >
          <Text style={s.metinDugmeYazi}>Vazgeç</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Gezgin({
  baslik,
  alt,
  geri,
  ileri,
  birim,
}: {
  baslik: string;
  alt?: string;
  geri?: () => void;
  ileri?: () => void;
  birim: string;
}) {
  const ok = (isaret: string, etiket: string, f?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      disabled={!f}
      onPress={f}
      style={[s.ok, !f && s.pasif]}
    >
      <Text style={s.okYazi}>{isaret}</Text>
    </Pressable>
  );
  return (
    <View style={s.satir}>
      {ok('‹', `Önceki ${birim}`, geri)}
      <View style={s.gezginOrta}>
        <Text style={s.baslik}>{baslik}</Text>
        {alt && <Text style={s.altDark}>{alt}</Text>}
      </View>
      {ok('›', `Sonraki ${birim}`, ileri)}
    </View>
  );
}

function Hap({
  ad,
  etiket,
  secili,
  pasif,
  uyari,
  koyu,
  rol = 'button',
  onPress,
}: {
  ad: string;
  etiket?: string;
  secili: boolean;
  pasif?: boolean;
  uyari?: boolean;
  koyu?: boolean;
  rol?: 'button' | 'tab';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={rol}
      accessibilityLabel={etiket ?? ad}
      accessibilityState={{ selected: secili, disabled: !!pasif }}
      disabled={pasif}
      onPress={onPress}
      style={[
        s.hap,
        koyu && s.hapKoyu,
        secili && (uyari ? s.hapUyari : s.hapSecili),
        pasif && s.pasif,
      ]}
    >
      <Text
        style={[
          s.hapYazi,
          koyu && !secili && s.hapYaziKoyu,
          secili && s.hapYaziSecili,
        ]}
      >
        {ad}
      </Text>
    </Pressable>
  );
}

function Dugme({
  ad,
  etiket,
  birincil,
  pasif,
  onPress,
}: {
  ad: string;
  etiket?: string;
  birincil?: boolean;
  pasif?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket ?? ad}
      disabled={pasif}
      onPress={onPress}
      style={[s.dugme, birincil && s.dugmeBirincil, pasif && s.pasif]}
    >
      <Text style={s.dugmeYazi}>{ad}</Text>
    </Pressable>
  );
}

function Sayi({ n, ad }: { n: number; ad: string }) {
  return (
    <View style={s.esnek}>
      <Text style={s.sayi}>{n}</Text>
      <Text style={s.altDark}>{ad}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.bgMain },
  esnek: { flex: 1 },
  orta: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
  icerik: { padding: 16, gap: 12, paddingBottom: 32 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  baslik: { fontFamily: font.kalin, fontSize: 24, color: renk.textOnDark },
  altBaslik: { fontFamily: font.yari, fontSize: 18, color: renk.textOnDark },
  ustBosluk: { marginTop: 12 },
  altDark: {
    fontFamily: font.normal,
    fontSize: 14,
    lineHeight: 21,
    color: renk.textMutedDark,
    flexShrink: 1,
  },
  altSurface: {
    fontFamily: font.normal,
    fontSize: 14,
    color: renk.textMutedSurface,
  },
  imza: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 12,
    minHeight: 48,
    marginTop: 24,
  },
  logo: { width: 105, height: 32 },
  gezginOrta: { flex: 1, alignItems: 'center' },
  ok: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: renk.bgPanel,
  },
  okYazi: {
    fontFamily: font.yari,
    fontSize: 24,
    lineHeight: 30,
    color: renk.textOnDark,
  },
  kart: {
    backgroundColor: renk.surface,
    borderColor: renk.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  kartBaslik: {
    fontFamily: font.yari,
    fontSize: 18,
    color: renk.textOnSurface,
  },
  hapSatir: { flexDirection: 'row', gap: 8 },
  hap: {
    flex: 1,
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    backgroundColor: renk.surfaceAlt,
  },
  hapKoyu: { backgroundColor: renk.bgPanel },
  hapSecili: { backgroundColor: renk.accent },
  hapUyari: { backgroundColor: renk.warning },
  hapYazi: {
    fontFamily: font.normal,
    fontSize: 16,
    color: renk.textOnSurface,
  },
  hapYaziKoyu: { color: renk.textMutedDark },
  hapYaziSecili: { fontFamily: font.kalin, color: renk.onAccent },
  pasif: { opacity: 0.4 },
  altBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 8,
    backgroundColor: renk.bgPanel,
  },
  takvim: { padding: 8, gap: 4 },
  hafta: { flexDirection: 'row', gap: 4 },
  gunBaslik: {
    flex: 1,
    textAlign: 'center',
    fontFamily: font.yari,
    fontSize: 12,
    paddingVertical: 4,
    color: renk.textMutedSurface,
  },
  hucre: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  hucreTamam: { backgroundColor: renk.success },
  hucreBorc: { backgroundColor: renk.warning },
  hucreBugun: { borderColor: renk.textOnSurface },
  hucreGun: {
    fontFamily: font.yari,
    fontSize: 16,
    color: renk.textOnSurface,
  },
  hucreAlt: {
    fontFamily: font.normal,
    fontSize: 12,
    color: renk.textOnSurface,
  },
  soluk: { fontFamily: font.normal, color: renk.textMutedSurface },
  istatistik: { flexDirection: 'row', gap: 16, marginVertical: 12 },
  sayi: { fontFamily: font.kalin, fontSize: 32, color: renk.textOnDark },
  dugme: {
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: renk.surface,
    borderWidth: 1,
    borderColor: renk.borderStrong,
  },
  dugmeBirincil: { backgroundColor: renk.accent, borderColor: renk.accent },
  dugmeYazi: { fontFamily: font.yari, fontSize: 16, color: renk.onAccent },
  metinDugme: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: 12,
  },
  metinDugmeYazi: {
    fontFamily: font.yari,
    fontSize: 16,
    color: renk.textOnDark,
    textDecorationLine: 'underline',
  },
  girdi: {
    width: 120,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: renk.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 0,
    textAlign: 'right',
    fontFamily: font.yari,
    fontSize: 16,
    color: renk.textOnSurface,
  },
});
