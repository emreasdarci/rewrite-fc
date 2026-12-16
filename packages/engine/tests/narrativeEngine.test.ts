import { describe, expect, it } from 'vitest';
import {
  buildOpponentAnalysis,
  computeTimelineDivergence,
  evaluateLockerRoomEffect,
  evaluateMatchPlanRisk,
  generatePostMatchPressQuestions,
} from '../src/index.js';

describe('Narrative & Football Math Engine (Faz A)', () => {
  it('deterministically builds opponent analysis and evaluates both hit and backfire risk', () => {
    const a1 = buildOpponentAnalysis({
      opponentKey: 'fenerbahce',
      opponentName: 'Fenerbahçe',
      keyThreatName: 'Alex de Souza',
      keyThreatPosition: 'CAM',
      seed: 201011,
    });
    const a2 = buildOpponentAnalysis({
      opponentKey: 'fenerbahce',
      opponentName: 'Fenerbahçe',
      keyThreatName: 'Alex de Souza',
      keyThreatPosition: 'CAM',
      seed: 201011,
    });
    expect(a1).toEqual(a2);
    expect(a1.wingHeatPct.left + a1.wingHeatPct.center + a1.wingHeatPct.right).toBe(100);

    const hit = evaluateMatchPlanRisk('LOCK_WINGS', 'LOCK_WINGS', 42);
    expect(hit.analysisMatched).toBe(true);
    expect(hit.effectiveOverallDelta).toBeGreaterThan(0);

    const backfire = evaluateMatchPlanRisk('DEEP_COUNTER_BLOCK', 'LOCK_WINGS', 42);
    expect(backfire.analysisMatched).toBe(false);
    expect(backfire.effectiveOverallDelta).toBeLessThan(0);
  });

  it('computes locker room speech effects including fire/card-risk tradeoff', () => {
    const fire = evaluateLockerRoomEffect('IGNITE_FIRE', true);
    expect(fire.moraleDelta).toBeGreaterThanOrEqual(4);
    expect(fire.cardRiskDeltaBps).toBeGreaterThan(0);

    const tactical = evaluateLockerRoomEffect('TACTICAL_BOARD', false);
    expect(tactical.effectiveOverallDelta).toBeGreaterThan(0);
    expect(tactical.cardRiskDeltaBps).toBeLessThan(0);
  });

  it('tracks timeline divergence (ahead vs crisis) and generates event-driven press questions', () => {
    const ahead = computeTimelineDivergence({
      seasonKey: '2010-11',
      clubReputation: 81,
      userRank: 1,
      userPoints: 30,
      playedRounds: 12,
    });
    expect(ahead.status).toBe('AHEAD_OF_HISTORY');

    const crisis = computeTimelineDivergence({
      seasonKey: '2010-11',
      clubReputation: 85,
      userRank: 6,
      userPoints: 16,
      playedRounds: 12,
    });
    expect(crisis.status).toBe('CRISIS');

    const qs = generatePostMatchPressQuestions({
      clubName: 'Galatasaray',
      opponentName: 'Fenerbahçe',
      homeGoals: 2,
      awayGoals: 1,
      events: [
        {
          seq: 1,
          step: 1,
          minute: 86,
          type: 'GOAL',
          side: 'home',
          zone: 4,
          pitchPos: { x: 900, y: 340 },
          detail: 'Late winner',
        },
        {
          seq: 2,
          step: 2,
          minute: 88,
          type: 'VAR_REVIEW',
          side: 'home',
          zone: 4,
          pitchPos: { x: 900, y: 340 },
          detail: 'VAR check',
        },
      ],
      analysisMatched: true,
    });
    expect(qs).toHaveLength(3);
    expect(qs[0]?.questionTr).toContain('86. dakikada');
    expect(qs[2]?.questionTr).toContain('VAR');
  });
});
