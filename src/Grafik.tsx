import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AYLAR,
  AY_SAYISI,
  Durum,
  Toplam,
  VAKITLER,
  Veri,
  ayBilgisi,
  gunYaz,
  topla,
} from './namaz';
import { font, renk } from './tema';

const SERILER: { id: Durum; ad: string; renk: string }[] = [
  { id: 'kildim', ad: 'Vaktinde kılındı', renk: renk.grafikKilindi },
  { id: 'edildi', ad: 'Kazası kılındı', renk: renk.grafikEdildi },
  { id: 'kaza', ad: 'Kaza borcu', renk: renk.grafikBorc },
];
const YUKSEKLIK = 160;
const toplam = (t: Toplam) => t.kildim + t.edildi + t.kaza;

/** ayNo null ise bütün takvim (ay ay), değilse o ay (gün gün) çizilir. */
export function Grafikler({ veri, ayNo }: { veri: Veri; ayNo: number | null }) {
  const donemler =
    ayNo === null
      ? Array.from({ length: AY_SAYISI }, (_, i) => {
          const a = ayBilgisi(i);
          const ay = Number(a.gunler[0].slice(5, 7)) - 1;
          return {
            ad: a.baslik,
            gunler: a.gunler,
            etiket: i % 2 === 0 ? AYLAR[ay].slice(0, 3) : '',
          };
        })
      : ayBilgisi(ayNo).gunler.map((g, i) => ({
          ad: gunYaz(g),
          gunler: [g],
          etiket: i === 0 || (i + 1) % 10 === 0 ? String(i + 1) : '',
        }));
  const gunler = donemler.flatMap(d => d.gunler);
  const hepsi = topla(veri, gunler);

  if (toplam(hepsi) === 0) {
    return (
      <Text style={s.bos}>
        Bu dönemde işaretli namaz yok. Gün ekranında işaretledikçe grafik dolar.
      </Text>
    );
  }
  return (
    <>
      <View style={s.kart}>
        <Text style={s.baslik}>
          {ayNo === null ? 'Aylara göre namaz' : 'Günlere göre namaz'}
        </Text>
        {SERILER.map(x => (
          <View key={x.id} style={s.lejant}>
            <View style={[s.renkKutu, { backgroundColor: x.renk }]} />
            <Text style={s.lejantAd}>{x.ad}</Text>
            <Text style={s.lejantSayi}>{hepsi[x.id]}</Text>
          </View>
        ))}
        <Sutunlar
          key={String(ayNo)}
          donemler={donemler.map(d => ({ ...d, t: topla(veri, d.gunler) }))}
          enCok={ayNo === null ? 155 : 5}
          cizgiler={ayNo === null ? [0, 50, 100, 150] : [0, 5]}
        />
      </View>
      <View style={s.kart}>
        <Text style={s.baslik}>Vakitlere göre namaz</Text>
        {VAKITLER.map(v => {
          const t = topla(veri, gunler, v.id);
          return (
            <View key={v.id} style={s.vakit}>
              <Text style={s.vakitAd}>{v.ad}</Text>
              <View style={s.yatay}>
                {SERILER.filter(x => t[x.id] > 0).map(x => (
                  <View
                    key={x.id}
                    style={{ flex: t[x.id], backgroundColor: x.renk }}
                  />
                ))}
              </View>
              <Text style={s.kucuk}>{ozet(t)}</Text>
            </View>
          );
        })}
      </View>
    </>
  );
}

const ozet = (t: Toplam) =>
  toplam(t) === 0
    ? 'İşaret yok'
    : `${t.kildim} vaktinde, ${t.edildi} kazası kılındı, ${t.kaza} borç`;

function Sutunlar({
  donemler,
  enCok,
  cizgiler,
}: {
  donemler: { ad: string; etiket: string; t: Toplam }[];
  enCok: number;
  cizgiler: number[];
}) {
  const [secili, setSecili] = useState<number | null>(null);
  const [en, setEn] = useState(1);
  const n = donemler.length;
  // Sütunlar parmaktan dar; tek tek düğme yerine bütün alan dokunmayı dinler.
  const sec = (x: number) =>
    setSecili(Math.max(0, Math.min(n - 1, Math.floor((x / en) * n))));
  const d = secili === null ? null : donemler[secili];
  return (
    <>
      <View style={s.ayrinti} accessibilityLiveRegion="polite">
        <Text style={s.ayrintiAd}>
          {d ? d.ad : 'Ayrıntı için grafiğe dokunun'}
        </Text>
        <Text style={s.kucuk}>{d ? ozet(d.t) : ' '}</Text>
      </View>
      <View style={s.grafik}>
        <View style={s.eksen}>
          {cizgiler.map(c => (
            <Text
              key={c}
              style={[s.eksenYazi, { bottom: (c / enCok) * YUKSEKLIK - 8 }]}
            >
              {c}
            </Text>
          ))}
        </View>
        <View
          style={s.alan}
          accessible
          accessibilityLabel="Sütun grafiği. Değerler takvimde de görülebilir."
          onLayout={e => setEn(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={e => sec(e.nativeEvent.locationX)}
          onResponderMove={e => sec(e.nativeEvent.locationX)}
        >
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {cizgiler.map(c => (
              <View
                key={c}
                style={[s.cizgi, { top: (1 - c / enCok) * YUKSEKLIK }]}
              />
            ))}
            <View style={s.sutunlar}>
              {donemler.map((x, i) => (
                <View key={x.ad} style={[s.yuva, i === secili && s.yuvaSecili]}>
                  {SERILER.filter(r => x.t[r.id] > 0)
                    .reverse()
                    .map((r, k) => (
                      <View
                        key={r.id}
                        style={[
                          s.parca,
                          k === 0 && s.parcaUst,
                          {
                            backgroundColor: r.renk,
                            height: Math.max(
                              1,
                              (x.t[r.id] / enCok) * YUKSEKLIK - 2,
                            ),
                          },
                        ]}
                      />
                    ))}
                </View>
              ))}
            </View>
            {donemler.map(
              (x, i) =>
                x.etiket !== '' && (
                  <Text
                    key={x.ad}
                    style={[s.xYazi, { left: `${((i + 0.5) / n) * 100}%` }]}
                  >
                    {x.etiket}
                  </Text>
                ),
            )}
          </View>
        </View>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  bos: {
    fontFamily: font.normal,
    fontSize: 14,
    lineHeight: 21,
    color: renk.textMutedDark,
  },
  kart: {
    backgroundColor: renk.surface,
    borderColor: renk.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  baslik: { fontFamily: font.yari, fontSize: 18, color: renk.textOnSurface },
  lejant: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  renkKutu: { width: 12, height: 12, borderRadius: 4 },
  lejantAd: {
    flex: 1,
    fontFamily: font.normal,
    fontSize: 14,
    color: renk.textOnSurface,
  },
  lejantSayi: {
    fontFamily: font.kalin,
    fontSize: 16,
    color: renk.textOnSurface,
  },
  ayrinti: { marginTop: 8 },
  ayrintiAd: {
    fontFamily: font.yari,
    fontSize: 14,
    color: renk.textOnSurface,
  },
  kucuk: {
    fontFamily: font.normal,
    fontSize: 14,
    color: renk.textMutedSurface,
  },
  grafik: { flexDirection: 'row', height: YUKSEKLIK + 32, paddingTop: 8 },
  eksen: { width: 28, height: YUKSEKLIK },
  eksenYazi: {
    position: 'absolute',
    right: 4,
    lineHeight: 16,
    fontFamily: font.normal,
    fontSize: 12,
    color: renk.textMutedSurface,
  },
  alan: { flex: 1 },
  cizgi: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: renk.borderStrong,
  },
  sutunlar: { flexDirection: 'row', height: YUKSEKLIK },
  yuva: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 1,
    gap: 2,
  },
  yuvaSecili: { backgroundColor: renk.border },
  parca: { alignSelf: 'center', width: '100%', maxWidth: 24 },
  parcaUst: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  xYazi: {
    position: 'absolute',
    top: YUKSEKLIK + 4,
    width: 40,
    marginLeft: -20,
    textAlign: 'center',
    fontFamily: font.normal,
    fontSize: 12,
    color: renk.textMutedSurface,
  },
  vakit: { gap: 4, marginTop: 4 },
  vakitAd: { fontFamily: font.yari, fontSize: 16, color: renk.textOnSurface },
  yatay: {
    flexDirection: 'row',
    height: 12,
    gap: 2,
    backgroundColor: renk.surface,
  },
});
