export interface PressConferenceTemplate {
  id: string;
  category: 'PRE_MATCH' | 'POST_MATCH' | 'DERBY' | 'REFEREE';
  textTr: string;
  moraleDeltaFp: number;
}

export const PRESS_CONFERENCE_TEMPLATES: readonly PressConferenceTemplate[] = [
  {
    id: 'pc-01',
    category: 'PRE_MATCH',
    textTr: 'Sahaya kazanmak için çıkıyoruz, taraftarımıza güveniyoruz.',
    moraleDeltaFp: 250,
  },
  {
    id: 'pc-02',
    category: 'POST_MATCH',
    textTr: 'Oyuncularımın mücadelesinden gurur duyuyorum, 3 puanı hak ettik.',
    moraleDeltaFp: 350,
  },
  {
    id: 'pc-03',
    category: 'DERBY',
    textTr: 'Derbilerin favorisi olmaz, sahada karakter koyan kazanır.',
    moraleDeltaFp: 300,
  },
  {
    id: 'pc-04',
    category: 'REFEREE',
    textTr: 'Hakem kararlarını konuşmak yerine kendi oyunumuza odaklanıyoruz.',
    moraleDeltaFp: 150,
  },
];

export const QUICK_REACTIONS = [
  '👏 Tebrikler',
  '🔥 Müthiş Maç',
  '🤝 İyi Mücadele',
  '⚽ Harika Gol',
] as const;

export type QuickReaction = (typeof QUICK_REACTIONS)[number];
