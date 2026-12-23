import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  GUNLER,
  VAKITLER,
  Veri,
  VakitId,
  gunYaz,
  haftaBilgisi,
  takvimde,
  topla,
} from './namaz';
import { font, renk } from './tema';

/** 7 gün x 5 vakit: yeşil kılındı, kırmızı kazaya kaldı, boş işaretlenmedi. */
export function HaftaTablosu({
  veri,
  hafta,
  bugun,
  dokun,
}: {
  veri: Veri;
  hafta: string;
  bugun: string;
  dokun: (gun: string, vakit: VakitId) => void;
}) {
  const { gunler } = haftaBilgisi(hafta);
  const t = topla(veri, gunler);
  return (
    <View style={s.kart}>
      <Text style={s.baslik}>Haftanın beş vakti</Text>
      <View style={s.satir}>
        <View style={s.ad} />
        {gunler.map((g, i) => (
          <View key={g} style={s.gun}>
            <Text style={s.gunAd}>{GUNLER[i]}</Text>
            <Text style={[s.gunNo, g === bugun && s.bugun]}>
              {Number(g.slice(8))}
            </Text>
          </View>
        ))}
      </View>
      {VAKITLER.map(v => (
        <View key={v.id} style={s.satir}>
          <Text style={s.ad}>{v.ad}</Text>
          {gunler.map(g => {
            if (!takvimde(g)) {
              return <View key={g} style={s.kare} />;
            }
            const d = veri.kayit[g]?.[v.id];
            const gelecek = g > bugun;
            const durum = !d
              ? 'işaretlenmedi'
              : d === 'kaza'
              ? 'kazaya kaldı'
              : 'kılındı';
            return (
              <Pressable
                key={g}
                accessibilityRole="button"
                accessibilityLabel={`${gunYaz(g)} ${v.ad}, ${durum}`}
                accessibilityState={{ disabled: gelecek }}
                disabled={gelecek}
                hitSlop={2}
                onPress={() => dokun(g, v.id)}
                style={[
                  s.kare,
                  s.bos,
                  gelecek && s.gelecek,
                  d && (d === 'kaza' ? s.kirmizi : s.yesil),
                ]}
              >
                <Text style={s.isaret}>
                  {d ? (d === 'kaza' ? '✕' : '✓') : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={s.lejant}>
        <View style={[s.kutu, s.yesil]} />
        <Text style={s.lejantAd}>Kılındı (kazası kılınan dahil)</Text>
        <Text style={s.sayi}>{t.kildim + t.edildi}</Text>
      </View>
      <View style={s.lejant}>
        <View style={[s.kutu, s.kirmizi]} />
        <Text style={s.lejantAd}>Kazaya kaldı</Text>
        <Text style={s.sayi}>{t.kaza}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kart: {
    backgroundColor: renk.surface,
    borderColor: renk.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 4,
  },
  baslik: {
    fontFamily: font.yari,
    fontSize: 18,
    color: renk.textOnSurface,
    marginBottom: 8,
  },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ad: {
    width: 52,
    fontFamily: font.yari,
    fontSize: 14,
    color: renk.textOnSurface,
  },
  gun: { flex: 1, alignItems: 'center' },
  gunAd: {
    fontFamily: font.normal,
    fontSize: 12,
    color: renk.textMutedSurface,
  },
  gunNo: { fontFamily: font.yari, fontSize: 14, color: renk.textOnSurface },
  bugun: { textDecorationLine: 'underline', fontFamily: font.kalin },
  kare: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bos: { backgroundColor: renk.surfaceAlt },
  gelecek: { opacity: 0.4 },
  yesil: { backgroundColor: renk.grafikKilindi },
  kirmizi: { backgroundColor: renk.kareKaza },
  isaret: { fontSize: 16, fontWeight: 'bold', color: renk.textOnDark },
  lejant: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  kutu: { width: 12, height: 12, borderRadius: 4 },
  lejantAd: {
    flex: 1,
    fontFamily: font.normal,
    fontSize: 14,
    color: renk.textOnSurface,
  },
  sayi: { fontFamily: font.kalin, fontSize: 16, color: renk.textOnSurface },
});
