import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '../src/theme/useAppTheme';
import {
  NISAB_GOLD_GRAMS,
  calculateFitre,
  calculateZakat,
} from '../src/utils/zakatMath';

function parseNum(raw: string): number {
  const normalized = raw.replace(/\./g, '').replace(',', '.').trim();
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatTry(amount: number): string {
  return `${amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
}

export default function ZakatScreen() {
  const palette = useAppTheme();

  const [goldPrice, setGoldPrice] = useState('3500');
  const [cash, setCash] = useState('0');
  const [goldGrams, setGoldGrams] = useState('0');
  const [silverValue, setSilverValue] = useState('0');
  const [investments, setInvestments] = useState('0');
  const [receivables, setReceivables] = useState('0');
  const [debts, setDebts] = useState('0');

  const [personCount, setPersonCount] = useState('1');
  const [fitrePerPerson, setFitrePerPerson] = useState('180');

  const result = useMemo(
    () =>
      calculateZakat({
        goldPricePerGram: parseNum(goldPrice),
        cash: parseNum(cash),
        goldGrams: parseNum(goldGrams),
        silverValue: parseNum(silverValue),
        investments: parseNum(investments),
        receivables: parseNum(receivables),
        debts: parseNum(debts),
      }),
    [goldPrice, cash, goldGrams, silverValue, investments, receivables, debts]
  );

  const fitreTotal = useMemo(
    () => calculateFitre(parseNum(personCount), parseNum(fitrePerPerson)),
    [personCount, fitrePerPerson]
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Result Summary Card */}
        <View
          style={[
            styles.resultCard,
            {
              backgroundColor: palette.surface,
              borderColor: result.isEligible ? palette.emerald : palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.badge,
              { color: result.isEligible ? palette.emerald : palette.textMuted },
            ]}
          >
            {result.isEligible ? 'NİSAP MİKTARI AŞILDI' : 'NİSAP ALTINDA'}
          </Text>
          <Text style={[styles.zakatDue, { color: result.isEligible ? palette.accent : palette.textPrimary }]}>
            {formatTry(result.zakatDue)}
          </Text>
          <Text style={[styles.zakatSub, { color: palette.textSecondary }]}>
            Ödenecek Zekat (%2,5)
          </Text>

          <View style={[styles.divider, { backgroundColor: palette.border }]} />

          <View style={styles.statRow}>
            <Text style={[styles.statLbl, { color: palette.textMuted }]}>
              Nisap ({NISAB_GOLD_GRAMS} gr altın)
            </Text>
            <Text style={[styles.statVal, { color: palette.textPrimary }]}>
              {formatTry(result.nisabThreshold)}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={[styles.statLbl, { color: palette.textMuted }]}>Toplam Varlık</Text>
            <Text style={[styles.statVal, { color: palette.textPrimary }]}>
              {formatTry(result.grossAssets)}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={[styles.statLbl, { color: palette.textMuted }]}>Net Zekat Matrahı</Text>
            <Text style={[styles.statVal, { color: palette.emerald }]}>
              {formatTry(result.netZakatable)}
            </Text>
          </View>
        </View>

        {/* Assets Form */}
        <Text style={[styles.sectionLbl, { color: palette.textMuted }]}>ZEKAT GİRDİLERİ</Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {[
            { label: 'Güncel Gram Altın Fiyatı (₺)', val: goldPrice, set: setGoldPrice },
            { label: 'Nakit / Banka Mevduatı (₺)', val: cash, set: setCash },
            { label: 'Altın Miktarı (Gram)', val: goldGrams, set: setGoldGrams },
            { label: 'Gümüş Değeri (₺)', val: silverValue, set: setSilverValue },
            { label: 'Yatırım / Hisse / Döviz (₺)', val: investments, set: setInvestments },
            { label: 'Tahsil Edilebilir Alacaklar (₺)', val: receivables, set: setReceivables },
            { label: 'Düşülecek Kısa Vadeli Borçlar (₺)', val: debts, set: setDebts },
          ].map((field, idx) => (
            <View key={field.label} style={[styles.fieldRow, idx > 0 ? { marginTop: 10 } : null]}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>{field.label}</Text>
              <TextInput
                value={field.val}
                onChangeText={field.set}
                keyboardType="decimal-pad"
                style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
              />
            </View>
          ))}
        </View>

        {/* Fitre Form */}
        <Text style={[styles.sectionLbl, { color: palette.textMuted }]}>FİTRE HESAPLAYICI</Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.fitreRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>Kişi Sayısı</Text>
              <TextInput
                value={personCount}
                onChangeText={setPersonCount}
                keyboardType="number-pad"
                style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
              />
            </View>
            <View style={{ flex: 1.4 }}>
              <Text style={[styles.fieldLbl, { color: palette.textSecondary }]}>
                Kişi Başı Fitre (₺)
              </Text>
              <TextInput
                value={fitrePerPerson}
                onChangeText={setFitrePerPerson}
                keyboardType="decimal-pad"
                style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
              />
            </View>
          </View>
          <View style={[styles.fitreTotalBox, { backgroundColor: palette.accentSoft }]}>
            <Text style={[styles.statLbl, { color: palette.textSecondary }]}>Toplam Fitre</Text>
            <Text style={[styles.fitreTotalVal, { color: palette.accent }]}>
              {formatTry(fitreTotal)}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  resultCard: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  badge: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 0.9,
    marginBottom: 6,
  },
  zakatDue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 32,
    fontVariant: ['tabular-nums'],
  },
  zakatSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    width: '100%',
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  statRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLbl: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  statVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sectionLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.9,
    marginTop: 6,
    marginBottom: 8,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  fieldRow: {},
  fieldLbl: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  fitreRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  fitreTotalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  fitreTotalVal: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
});
