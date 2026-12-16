import type { MatchEvent } from './match/types.js';
import { createMulberry32, nextInt } from './prng.js';

function randRange(rng: () => number, min: number, max: number): number {
  return min + nextInt(rng, max - min + 1);
}

export type MatchPlanKey =
  | 'LOCK_WINGS'
  | 'MARK_PLAYMAKER'
  | 'HIGH_SHOCK_PRESS'
  | 'DEEP_COUNTER_BLOCK'
  | 'SET_PIECE_DOMINANCE';

export type LockerSpeechKey =
  | 'TACTICAL_BOARD'
  | 'IGNITE_FIRE'
  | 'CALM_FOCUS'
  | 'STRICT_DEMAND';

export interface OpponentAnalysisReport {
  opponentKey: string;
  opponentName: string;
  recentForm: ReadonlyArray<'G' | 'B' | 'M'>;
  wingHeatPct: { left: number; center: number; right: number };
  keyThreatName: string;
  keyThreatPosition: string;
  weaknessTr: string;
  scoutHintTr: string;
  /** Hidden actual counter-plan the opponent prepares (for real risk/reward collision) */
  opponentRealPlan: MatchPlanKey;
}

export interface MatchPlanOutcome {
  chosenPlan: MatchPlanKey;
  opponentPlan: MatchPlanKey;
  analysisMatched: boolean;
  /** Pure integer modifier applied to team tactical effectiveness (-4 to +5 OVR equivalent) */
  effectiveOverallDelta: number;
  pressDelta: number;
  tempoDelta: number;
  headlineTr: string;
  detailTr: string;
}

export interface LockerSpeechOutcome {
  speech: LockerSpeechKey;
  moraleDelta: number;
  effectiveOverallDelta: number;
  cardRiskDeltaBps: number;
  playerReactions: ReadonlyArray<{ label: string; mood: 'POSITIVE' | 'NEUTRAL' | 'TENSE' }>;
  summaryTr: string;
}

export interface TimelineDivergenceReport {
  seasonKey: string;
  historicalRank: number;
  historicalPointsAtStage: number;
  userRank: number;
  userPoints: number;
  pointsDelta: number;
  status: 'AHEAD_OF_HISTORY' | 'ON_TRACK' | 'BEHIND_HISTORY' | 'CRISIS';
  badgeTr: string;
  headlineTr: string;
}

export interface DynamicPressQuestion {
  id: string;
  reporter: string;
  outlet: string;
  questionTr: string;
  options: ReadonlyArray<{
    tone: 'POZİTİF' | 'TEMKİNLİ' | 'SERT';
    textTr: string;
    boardDelta: number;
    fanDelta: number;
    moraleDelta: number;
    headlineSnippetTr: string;
  }>;
}

const ALL_PLANS: readonly MatchPlanKey[] = [
  'LOCK_WINGS',
  'MARK_PLAYMAKER',
  'HIGH_SHOCK_PRESS',
  'DEEP_COUNTER_BLOCK',
  'SET_PIECE_DOMINANCE',
];

const PLAN_COUNTERS: Readonly<Record<MatchPlanKey, MatchPlanKey>> = {
  LOCK_WINGS: 'DEEP_COUNTER_BLOCK',
  MARK_PLAYMAKER: 'LOCK_WINGS',
  HIGH_SHOCK_PRESS: 'MARK_PLAYMAKER',
  DEEP_COUNTER_BLOCK: 'HIGH_SHOCK_PRESS',
  SET_PIECE_DOMINANCE: 'SET_PIECE_DOMINANCE',
};

const WEAKNESS_LABELS: Readonly<Record<MatchPlanKey, { weakness: string; hint: string }>> = {
  LOCK_WINGS: {
    weakness: 'Kanat bekleri öne çıktığında arkada geniş boşluk bırakıyor.',
    hint: 'Kanatları kilitleyip geçiş aramak etkili olabilir.',
  },
  MARK_PLAYMAKER: {
    weakness: 'Oyun kurulumu tek bir 10 numaranın ayağına bağlı.',
    hint: 'Merkezdeki oyun kurucuya yakın markaj oyunu tıkayabilir.',
  },
  HIGH_SHOCK_PRESS: {
    weakness: 'Stoperler baskı altında pas hatası yapmaya yatkın.',
    hint: 'Önde şok presle topu 3. bölgede kapabilirsin.',
  },
  DEEP_COUNTER_BLOCK: {
    weakness: 'Önde çok adamla yakalandıklarında kontra geçişe dirençleri düşük.',
    hint: 'Derin blokta bekleyip hızlı geçişle vurmak mantıklı.',
  },
  SET_PIECE_DOMINANCE: {
    weakness: 'Duran toplarda ve arka direk ortalarında adam paylaşımı zayıf.',
    hint: 'Duran top ve hava topu üstünlüğü maçı çözebilir.',
  },
};

export function buildOpponentAnalysis(params: {
  opponentKey: string;
  opponentName: string;
  keyThreatName: string;
  keyThreatPosition: string;
  seed: number;
}): OpponentAnalysisReport {
  const rng = createMulberry32(params.seed);
  const forms: Array<'G' | 'B' | 'M'> = [];
  for (let i = 0; i < 5; i += 1) {
    const roll = randRange(rng, 0, 99);
    forms.push(roll < 48 ? 'G' : roll < 76 ? 'B' : 'M');
  }

  const left = randRange(rng, 22, 46);
  const right = randRange(rng, 22, 46);
  const center = Math.max(14, 100 - left - right);
  const normalizedLeft = Math.round((left / (left + right + center)) * 100);
  const normalizedRight = Math.round((right / (left + right + center)) * 100);
  const normalizedCenter = 100 - normalizedLeft - normalizedRight;

  const realPlan = ALL_PLANS[randRange(rng, 0, ALL_PLANS.length - 1)]!;
  // Scout report is accurate ~75% of the time, giving genuine football uncertainty!
  const scoutAccurate = randRange(rng, 0, 99) < 75;
  const hintedPlan = scoutAccurate
    ? realPlan
    : ALL_PLANS[randRange(rng, 0, ALL_PLANS.length - 1)]!;
  const info = WEAKNESS_LABELS[hintedPlan];

  return {
    opponentKey: params.opponentKey,
    opponentName: params.opponentName,
    recentForm: forms,
    wingHeatPct: {
      left: normalizedLeft,
      center: normalizedCenter,
      right: normalizedRight,
    },
    keyThreatName: params.keyThreatName,
    keyThreatPosition: params.keyThreatPosition,
    weaknessTr: info.weakness,
    scoutHintTr: info.hint,
    opponentRealPlan: realPlan,
  };
}

/**
 * Pure football math evaluation of the user's pre-match tactical gamble.
 * Never guarantees a win; misreading the opponent can backfire!
 */
export function evaluateMatchPlanRisk(
  chosenPlan: MatchPlanKey,
  opponentRealPlan: MatchPlanKey,
  seed: number,
): MatchPlanOutcome {
  const rng = createMulberry32(seed);
  const exactHit = chosenPlan === opponentRealPlan;
  const countered = PLAN_COUNTERS[opponentRealPlan] === chosenPlan;

  if (exactHit) {
    const bonus = randRange(rng, 2, 4);
    return {
      chosenPlan,
      opponentPlan: opponentRealPlan,
      analysisMatched: true,
      effectiveOverallDelta: bonus,
      pressDelta: chosenPlan === 'HIGH_SHOCK_PRESS' ? 900 : 300,
      tempoDelta: chosenPlan === 'DEEP_COUNTER_BLOCK' ? 700 : 250,
      headlineTr: 'RAKİP ANALİZİ TAM İSABET!',
      detailTr: `Rakibin zayıf karnı doğru okundu. Takım maç içi +${bonus} taktik üstünlükle sahaya çıkıyor.`,
    };
  }

  if (countered) {
    const penalty = -randRange(rng, 2, 3);
    return {
      chosenPlan,
      opponentPlan: opponentRealPlan,
      analysisMatched: false,
      effectiveOverallDelta: penalty,
      pressDelta: -300,
      tempoDelta: -200,
      headlineTr: 'ANALİZ TUTMADI — RAKİP TUZAĞI!',
      detailTr: `Rakip farklı bir planla sahaya çıktı. Savunma geçişlerinde ${penalty} taktik açık oluştu.`,
    };
  }

  const neutralRoll = randRange(rng, -1, 1);
  return {
    chosenPlan,
    opponentPlan: opponentRealPlan,
    analysisMatched: neutralRoll >= 0,
    effectiveOverallDelta: neutralRoll,
    pressDelta: 100,
    tempoDelta: 100,
    headlineTr: 'DENGELİ TAKTİK SAVAŞI',
    detailTr: 'İki teknik direktörün planları birbirini dengeledi; maçı saha içi kalite ve kondisyon belirleyecek.',
  };
}

export function evaluateLockerRoomEffect(
  speech: LockerSpeechKey,
  isTrailingAtHalfTime = false,
): LockerSpeechOutcome {
  switch (speech) {
    case 'TACTICAL_BOARD':
      return {
        speech,
        moraleDelta: 2,
        effectiveOverallDelta: 2,
        cardRiskDeltaBps: -200,
        playerReactions: [
          { label: 'Kaptan: "Plan çok net hocam!"', mood: 'POSITIVE' },
          { label: 'Orta Saha: "Pas üçgenlerini kuracağız."', mood: 'POSITIVE' },
          { label: 'Savunma: "Çizgiyi koruyoruz."', mood: 'POSITIVE' },
        ],
        summaryTr: 'Taktik tahtası brifingi sonrası takım düzeni oturdu (+2 Taktik Etki, düşük hata).',
      };
    case 'IGNITE_FIRE':
      return {
        speech,
        moraleDelta: isTrailingAtHalfTime ? 6 : 4,
        effectiveOverallDelta: isTrailingAtHalfTime ? 3 : 2,
        cardRiskDeltaBps: 450,
        playerReactions: [
          { label: 'Forvet: "Sahayı yakmaya çıkıyoruz!"', mood: 'POSITIVE' },
          { label: 'Tribün Ruhu: "Son düdüğe kadar savaş!"', mood: 'POSITIVE' },
          { label: 'Agresiflik Arttı (Kart Riski +)', mood: 'TENSE' },
        ],
        summaryTr: 'Soyunma odası alev aldı! Pres ve mücadele tavan yaptı (dikkat: kart riski arttı).',
      };
    case 'CALM_FOCUS':
      return {
        speech,
        moraleDelta: 3,
        effectiveOverallDelta: 1,
        cardRiskDeltaBps: -350,
        playerReactions: [
          { label: 'Kaleci: "Baskı yok, sakiniz."', mood: 'POSITIVE' },
          { label: 'Genç Oyuncular: "Özgüvenimiz arttı."', mood: 'POSITIVE' },
        ],
        summaryTr: 'Takım üzerindeki baskı alındı; pas kalitesi ve soğukkanlılık yükseldi.',
      };
    case 'STRICT_DEMAND':
      return {
        speech,
        moraleDelta: isTrailingAtHalfTime ? 2 : -1,
        effectiveOverallDelta: isTrailingAtHalfTime ? 2 : 0,
        cardRiskDeltaBps: 250,
        playerReactions: [
          { label: 'Lider Oyuncular: "Haklısınız, toparlanacağız."', mood: 'POSITIVE' },
          { label: 'Bazı Oyuncular: "Gerilim yükseldi..."', mood: 'TENSE' },
        ],
        summaryTr: 'Sert uyarı sonrası liderler reaksiyon verdi, ancak kırılgan oyuncularda baskı arttı.',
      };
  }
}

export function computeTimelineDivergence(params: {
  seasonKey: string;
  clubReputation: number;
  userRank: number;
  userPoints: number;
  playedRounds: number;
}): TimelineDivergenceReport {
  // Derive realistic historical benchmark rank/points from club era strength
  const historicalRank =
    params.clubReputation >= 84
      ? 1
      : params.clubReputation >= 80
        ? 2
        : params.clubReputation >= 76
          ? 4
          : 8;
  const historicalPpg =
    historicalRank === 1 ? 2.2 : historicalRank === 2 ? 2.0 : historicalRank === 4 ? 1.65 : 1.25;
  const historicalPointsAtStage = Math.round(params.playedRounds * historicalPpg);
  const pointsDelta = params.userPoints - historicalPointsAtStage;

  if (pointsDelta >= 3 || params.userRank < historicalRank) {
    return {
      seasonKey: params.seasonKey,
      historicalRank,
      historicalPointsAtStage,
      userRank: params.userRank,
      userPoints: params.userPoints,
      pointsDelta,
      status: 'AHEAD_OF_HISTORY',
      badgeTr: 'TARİH YENİDEN YAZILIYOR',
      headlineTr: `Gerçek tarihin ${pointsDelta >= 0 ? `+${pointsDelta}` : pointsDelta} puan önündesin! Şampiyonluk / Avrupa rüzgârı arkanda.`,
    };
  }

  if (pointsDelta <= -5 || params.userRank >= historicalRank + 3) {
    return {
      seasonKey: params.seasonKey,
      historicalRank,
      historicalPointsAtStage,
      userRank: params.userRank,
      userPoints: params.userPoints,
      pointsDelta,
      status: 'CRISIS',
      badgeTr: 'TARİHSEL KRİZ ALARMI',
      headlineTr: `Gerçek tarihin ${Math.abs(pointsDelta)} puan gerisindesin! Yönetim ve tribünler acil reaksiyon bekliyor.`,
    };
  }

  if (pointsDelta <= -2) {
    return {
      seasonKey: params.seasonKey,
      historicalRank,
      historicalPointsAtStage,
      userRank: params.userRank,
      userPoints: params.userPoints,
      pointsDelta,
      status: 'BEHIND_HISTORY',
      badgeTr: 'TARİHİN GERİSİNDE',
      headlineTr: `Gerçek çizginin ${Math.abs(pointsDelta)} puan gerisindesin; önümüzdeki 2 hafta kritik.`,
    };
  }

  return {
    seasonKey: params.seasonKey,
    historicalRank,
    historicalPointsAtStage,
    userRank: params.userRank,
    userPoints: params.userPoints,
    pointsDelta,
    status: 'ON_TRACK',
    badgeTr: 'TARİHLE BAŞA BAŞ',
    headlineTr: 'Gerçek sezon çizgisiyle omuz omuzasın; tek bir derbi tarihi tamamen değiştirebilir.',
  };
}

/**
 * Generates authentic post-match press conference questions directly from
 * the real deterministic match events (score, late goals, VAR, red cards, analysis hit/miss).
 */
export function generatePostMatchPressQuestions(params: {
  clubName: string;
  opponentName: string;
  homeGoals: number;
  awayGoals: number;
  events: readonly MatchEvent[];
  analysisMatched: boolean;
}): DynamicPressQuestion[] {
  const won = params.homeGoals > params.awayGoals;
  const drew = params.homeGoals === params.awayGoals;
  const hasRed = params.events.some((e) => e.type === 'RED');
  const hasVar = params.events.some((e) => e.type === 'VAR_REVIEW');
  const lateGoal = params.events.find((e) => e.type === 'GOAL' && e.minute >= 78);

  const q1: DynamicPressQuestion = {
    id: 'pm-q1',
    reporter: 'Kerem Aydın',
    outlet: 'REWRITE SPOR',
    questionTr: won
      ? lateGoal
        ? `${lateGoal.minute}. dakikada gelen golle ${params.opponentName} karşısında ${params.homeGoals}-${params.awayGoals} kazandınız. Bu dramatik zaferi neye bağlıyorsunuz?`
        : `${params.opponentName} karşısında ${params.homeGoals}-${params.awayGoals}'lık net bir galibiyet aldınız. Oyuncularınızın performansını nasıl buldunuz?`
      : drew
        ? `${params.homeGoals}-${params.awayGoals} biten maçta 2 puan mı kaybettiniz yoksa zorlu deplasmandan değerli bir puan mı aldınız?`
        : `${params.opponentName} karşısında ${params.homeGoals}-${params.awayGoals} mağlup oldunuz. Tribünlerdeki hayal kırıklığına ne diyeceksiniz?`,
    options: [
      {
        tone: 'POZİTİF',
        textTr: won
          ? 'Oyuncularım sahada yüreğini koydu, bu galibiyet taraftarımıza armağan olsun!'
          : 'Mücadeleden memnunum, bu kadro sezon sonunda hedeflerine ulaşacak.',
        boardDelta: won ? 4 : 1,
        fanDelta: won ? 5 : 2,
        moraleDelta: 3,
        headlineSnippetTr: won ? 'ZAFERİN MİMARI TAKIM RUHU!' : 'HOCADAN KADROYA TAM DESTEK',
      },
      {
        tone: 'TEMKİNLİ',
        textTr: 'Ayaklarımız yere sağlam basmalı. Hatalarımızı analiz edip önümüzdeki maça bakacağız.',
        boardDelta: 2,
        fanDelta: 1,
        moraleDelta: 1,
        headlineSnippetTr: 'TEMKİNLİ MESAJ: ÖNÜMÜZE BAKIYORUZ',
      },
      {
        tone: 'SERT',
        textTr: won
          ? 'Bazı anlarda rehavete kapıldık, buna asla izin veremem.'
          : 'Bu skor kabul edilemez! Soyunma odasında herkesin kendini sorgulaması gerekiyor.',
        boardDelta: won ? 1 : -1,
        fanDelta: 2,
        moraleDelta: -2,
        headlineSnippetTr: 'SOYUNMA ODASINDA SERT RÜZGÂRLAR!',
      },
    ],
  };

  const q2: DynamicPressQuestion = {
    id: 'pm-q2',
    reporter: 'Selin Karaca',
    outlet: 'Tribün TV',
    questionTr: params.analysisMatched
      ? 'Maç öncesi yaptığınız rakip analizi sahada kusursuz işledi. Rakibi tamamen kilitlediğinizi düşünüyor musunuz?'
      : 'Rakibin oyun planı zaman zaman savunmanızı zorladı. Maç öncesi analizinizde yanıldığınız noktalar oldu mu?',
    options: [
      {
        tone: 'POZİTİF',
        textTr: 'Ekibimle hafta boyu çalıştık, futbol satranç gibidir ve hamlelerimizin arkasındayız.',
        boardDelta: 3,
        fanDelta: 2,
        moraleDelta: 2,
        headlineSnippetTr: 'TAKTİK DEHA KONUŞULUYOR',
      },
      {
        tone: 'TEMKİNLİ',
        textTr: 'Her plan kâğıt üzerinde kusursuz durur ama sahada rakibin kalitesi de belirleyici.',
        boardDelta: 2,
        fanDelta: 1,
        moraleDelta: 1,
        headlineSnippetTr: 'GERÇEKÇİ TAKTİK DEĞERLENDİRME',
      },
      {
        tone: 'SERT',
        textTr: 'Taktik doğruydu, bireysel konsantrasyon eksikleri planı sekteye uğrattı.',
        boardDelta: 0,
        fanDelta: -1,
        moraleDelta: -3,
        headlineSnippetTr: 'HOCADAN OYUNCULARA SERT ELEŞTİRİ',
      },
    ],
  };

  const q3: DynamicPressQuestion = {
    id: 'pm-q3',
    reporter: 'Murat Demir',
    outlet: 'Maç Analiz',
    questionTr:
      hasVar || hasRed
        ? 'Maçtaki VAR incelemesi ve kritik kart kararları çok tartışılıyor. Hakem yönetimi hakkında yorumunuz nedir?'
        : `${params.clubName} taraftarı bu sezon tarihin yeniden yazılmasını bekliyor. Şampiyonluk yarışında iddianız nedir?`,
    options: [
      {
        tone: 'POZİTİF',
        textTr:
          hasVar || hasRed
            ? 'Hakemler hakkında konuşmam, biz kendi oyunumuza odaklanıyoruz.'
            : 'Tarihi yeniden yazmak için buradayız, son haftaya kadar bu yarışın içindeyiz!',
        boardDelta: 3,
        fanDelta: 4,
        moraleDelta: 2,
        headlineSnippetTr: 'TARİHİ YENİDEN YAZMAYA GELİYORUZ!',
      },
      {
        tone: 'TEMKİNLİ',
        textTr: 'Sezon uzun bir maraton, maç maç ilerleyerek zirvede kalmak istiyoruz.',
        boardDelta: 2,
        fanDelta: 1,
        moraleDelta: 1,
        headlineSnippetTr: 'MARATONDA ADIM ADIM ZİRVEYE',
      },
      {
        tone: 'SERT',
        textTr:
          hasVar || hasRed
            ? 'Sahada adalet istiyoruz! Bu kararlar maçın kaderiyle doğrudan oynadı.'
            : 'Rakiplerimiz bizim tempomuza dayanamayacak, bunu herkes görecek!',
        boardDelta: -1,
        fanDelta: 4,
        moraleDelta: 1,
        headlineSnippetTr:
          hasVar || hasRed ? 'HAKEM KARARLARINA BÜYÜK İSYAN!' : 'RAKİPLERE AÇIK MEYDAN OKUMA!',
      },
    ],
  };

  return [q1, q2, q3];
}
