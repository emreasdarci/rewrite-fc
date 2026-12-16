import React, { useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';
import {
  buildOpponentAnalysis,
  evaluateMatchPlanRisk,
  type MatchPlanKey,
  type MatchPlanOutcome,
} from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import { StadiumBackdrop } from '../components/StadiumBackdrop';
import { resolveManagedClub } from '../store/careerStore';
import { TOKENS } from '../theme/tokens';

export interface OpponentAnalysisScreenProps {
  seasonKey: string;
  selectedClubSourceKey: string;
  onConfirmPlan: (outcome: MatchPlanOutcome) => void;
  onSkip: () => void;
  onBack: () => void;
}

const MATCH_PLANS: ReadonlyArray<{
  key: MatchPlanKey;
  title: string;
  desc: string;
  riskTag: string;
}> = [
  {
    key: 'LOCK_WINGS',
    title: 'Kanatları Kilitle & İçeri Kapat',
    desc: 'Bekleri geride tutarak rakibin kenar ortalarını keser.',
    riskTag: 'Orta Risk • Dengeli',
  },
  {
    key: 'MARK_PLAYMAKER',
    title: 'Oyun Kurucuya Yakın Markaj',
    desc: 'Rakibin kilit 10 numarasını gölge markajla oyundan düşürür.',
    riskTag: 'Yüksek Ödül • Merkez Odak',
  },
  {
    key: 'HIGH_SHOCK_PRESS',
    title: 'Önde Şok Pres',
    desc: 'Stoperleri hataya zorlar; arkaya sarkma riski taşır.',
    riskTag: 'Yüksek Risk / Yüksek Ödül',
  },
  {
    key: 'DEEP_COUNTER_BLOCK',
    title: 'Derin Blok + Hızlı Kontra',
    desc: 'Topu rakibe bırakıp hızlı geçişlerle savunma arkasına sarkar.',
    riskTag: 'Kontrollü Kumar',
  },
  {
    key: 'SET_PIECE_DOMINANCE',
    title: 'Duran Top & Hava Topu Hakimiyeti',
    desc: 'Korner ve serbest vuruş organizasyonlarına ağırlık verir.',
    riskTag: 'Düşük Risk • Sabit Katkı',
  },
];

export function OpponentAnalysisScreen({
  seasonKey,
  selectedClubSourceKey,
  onConfirmPlan,
  onSkip,
  onBack,
}: OpponentAnalysisScreenProps): React.JSX.Element {
  const { managedClub: home, opponentClub: away } = resolveManagedClub(
    seasonKey,
    selectedClubSourceKey,
  );
  const keyThreat = away.keyPlayers[0];

  const report = useMemo(
    () =>
      buildOpponentAnalysis({
        opponentKey: away.sourceKey,
        opponentName: away.realName,
        keyThreatName: keyThreat?.realName ?? 'Yıldız Oyuncu',
        keyThreatPosition: keyThreat?.position ?? 'CAM',
        seed: 4401 + home.reputation * 19 + away.reputation * 23,
      }),
    [away, home.reputation, keyThreat],
  );

  const [selectedPlan, setSelectedPlan] = useState<MatchPlanKey>('LOCK_WINGS');

  return (
    <SafeAreaView style={styles.root}>
      <StadiumBackdrop
        primaryColor={home.visuals.primaryColor}
        secondaryColor={away.visuals.primaryColor}
        height={210}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topRow}>
          <Pressable style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>← Kulüp</Text>
          </Pressable>
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>ADIM 1/2 • RAKİP ANALİZİ</Text>
          </View>
          <Pressable style={styles.skipBtn} onPress={onSkip}>
            <Text style={styles.skipText}>Hızlı Geç →</Text>
          </Pressable>
        </View>

        {/* Opponent Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroTeams}>
            <ClubShield
              sourceKey={away.sourceKey}
              primaryColor={away.visuals.primaryColor}
              secondaryColor={away.visuals.secondaryColor}
              pattern={away.visuals.pattern}
              size={54}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>SCOUT & RAKİP BRİFİNGİ</Text>
              <Text style={styles.oppName}>{away.realName}</Text>
              <View style={styles.formRow}>
                {report.recentForm.map((f, i) => (
                  <View
                    key={`f-${i}`}
                    style={[
                      styles.formBadge,
                      f === 'G'
                        ? { backgroundColor: TOKENS.colors.emeraldBg, borderColor: TOKENS.colors.emerald }
                        : f === 'B'
                          ? { backgroundColor: TOKENS.colors.goldBg, borderColor: TOKENS.colors.gold }
                          : { backgroundColor: TOKENS.colors.dangerBg, borderColor: TOKENS.colors.danger },
                    ]}
                  >
                    <Text
                      style={[
                        styles.formText,
                        f === 'G'
                          ? { color: TOKENS.colors.emerald }
                          : f === 'B'
                            ? { color: TOKENS.colors.gold }
                            : { color: TOKENS.colors.danger },
                      ]}
                    >
                      {f}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Attack Heat Map Pitch SVG */}
          <View style={styles.heatCard}>
            <Text style={styles.heatTitle}>RAKİP HÜCUM YÖNÜ ISI HARİTASI</Text>
            <Svg width="100%" height={116} viewBox="0 0 320 116">
              <Rect x={2} y={2} width={316} height={112} rx={10} fill="#0D221B" stroke="rgba(255,255,255,0.2)" />
              <Line x1={160} y1={2} x2={160} y2={114} stroke="rgba(255,255,255,0.14)" />
              <Circle cx={160} cy={58} r={18} fill="none" stroke="rgba(255,255,255,0.14)" />
              {/* Left wing band */}
              <Rect x={4} y={6} width={312} height={32} rx={6} fill={TOKENS.colors.danger} fillOpacity={report.wingHeatPct.left / 140} />
              <SvgText x={160} y={26} fill="#FFFFFF" fontSize={11} fontWeight="900" textAnchor="middle">
                SOL KANAT %{report.wingHeatPct.left}
              </SvgText>
              {/* Center band */}
              <Rect x={4} y={42} width={312} height={32} rx={6} fill={TOKENS.colors.gold} fillOpacity={report.wingHeatPct.center / 140} />
              <SvgText x={160} y={62} fill="#FFFFFF" fontSize={11} fontWeight="900" textAnchor="middle">
                MERKEZ %{report.wingHeatPct.center}
              </SvgText>
              {/* Right wing band */}
              <Rect x={4} y={78} width={312} height={32} rx={6} fill={TOKENS.colors.emerald} fillOpacity={report.wingHeatPct.right / 140} />
              <SvgText x={160} y={98} fill="#FFFFFF" fontSize={11} fontWeight="900" textAnchor="middle">
                SAĞ KANAT %{report.wingHeatPct.right}
              </SvgText>
            </Svg>
          </View>

          {/* Key Threat & Weakness */}
          <View style={styles.intelRow}>
            <View style={styles.intelBox}>
              <Text style={styles.intelLabel}>EN TEHLİKELİ OYUNCU</Text>
              <Text style={styles.intelVal}>
                {report.keyThreatName} ({report.keyThreatPosition})
              </Text>
            </View>
            <View style={styles.intelBox}>
              <Text style={styles.intelLabel}>ZAYIF KARIN (SCOUT)</Text>
              <Text style={styles.intelSub}>{report.weaknessTr}</Text>
            </View>
          </View>

          <View style={styles.hintBox}>
            <Text style={styles.hintText}>
              💡 Analiz Notu: {report.scoutHintTr} (Unutma: Rakip sürpriz planla çıkarsa analiz ters tepebilir!)
            </Text>
          </View>
        </View>

        {/* Match Plan Selection */}
        <Text style={styles.sectionTitle}>MAÇ PLANINI SEÇ (RİSK & ÖDÜL)</Text>
        <View style={styles.planList}>
          {MATCH_PLANS.map((plan) => {
            const active = selectedPlan === plan.key;
            return (
              <Pressable
                key={plan.key}
                style={[styles.planCard, active && styles.planCardActive]}
                onPress={() => setSelectedPlan(plan.key)}
              >
                <View style={styles.planTop}>
                  <Text style={[styles.planTitle, active && { color: TOKENS.colors.emerald }]}>
                    {plan.title}
                  </Text>
                  <Text style={styles.planRisk}>{plan.riskTag}</Text>
                </View>
                <Text style={styles.planDesc}>{plan.desc}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={styles.confirmBtn}
          onPress={() => {
            const outcome = evaluateMatchPlanRisk(
              selectedPlan,
              report.opponentRealPlan,
              8800 + home.reputation * 31 + away.reputation * 17,
            );
            onConfirmPlan(outcome);
          }}
        >
          <Text style={styles.confirmText}>PLANI ONAYLA VE SOYUNMA ODASINA İN →</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(17,25,35,0.8)',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  backText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  stepPill: {
    backgroundColor: TOKENS.colors.goldBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
  },
  stepPillText: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  skipText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: 'rgba(17,25,35,0.88)',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    gap: 12,
  },
  heroTeams: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eyebrow: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  oppName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  formRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  formBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formText: {
    fontSize: 11,
    fontWeight: '900',
  },
  heatCard: {
    gap: 6,
  },
  heatTitle: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  intelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  intelBox: {
    flex: 1,
    backgroundColor: TOKENS.colors.cardElevated,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  intelLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  intelVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 4,
  },
  intelSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
  },
  hintBox: {
    backgroundColor: 'rgba(184,243,74,0.1)',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(184,243,74,0.3)',
  },
  hintText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  planList: {
    gap: 8,
  },
  planCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    gap: 4,
  },
  planCardActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderColor: TOKENS.colors.emerald,
  },
  planTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  planTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '900',
    flex: 1,
  },
  planRisk: {
    color: TOKENS.colors.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  planDesc: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11.5,
    lineHeight: 16,
  },
  confirmBtn: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 4,
  },
  confirmText: {
    color: '#081408',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
});
