import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { BadgePattern } from '@rewrite-fc/engine';
import { ClubShield } from '../components/ClubShield';
import {
  Pitch3DScene,
  type ClubKitPalette,
  type ManagerAnimationState,
} from '../components/Pitch3DScene';
import { TacticalPitch2D } from '../components/TacticalPitch2D';
import { COLORS } from '../theme/colors';

type RenderMode = 'full_3d' | '2d_plus_3d_cutscene';

const HOME_CLUB: { name: string; pattern: BadgePattern; kit: ClubKitPalette } = {
  name: 'Galatasaray',
  pattern: 'halves',
  kit: { primaryColor: '#A90432', secondaryColor: '#FDB912' },
};

const AWAY_CLUB: { name: string; pattern: BadgePattern; kit: ClubKitPalette } = {
  name: 'Fenerbahçe',
  pattern: 'stripes',
  kit: { primaryColor: '#002D72', secondaryColor: '#FFED00' },
};

const SHIELD_PATTERNS: ReadonlyArray<{
  pattern: BadgePattern;
  primary: string;
  secondary: string;
}> = [
  { pattern: 'solid', primary: '#1E293B', secondary: '#E2E8F0' },
  { pattern: 'stripes', primary: '#002D72', secondary: '#FFED00' },
  { pattern: 'halves', primary: '#A90432', secondary: '#FDB912' },
  { pattern: 'hoops', primary: '#007A3D', secondary: '#FFFFFF' },
  { pattern: 'sash', primary: '#7A173B', secondary: '#38BDF8' },
];

const MANAGER_STATES: readonly ManagerAnimationState[] = [
  'idle',
  'celebration',
  'protest',
];

export function Match3DSpikeScreen(): React.JSX.Element {
  const [renderMode, setRenderMode] = useState<RenderMode>('2d_plus_3d_cutscene');
  const [enable3DCanvas, setEnable3DCanvas] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(60);
  const [homeManagerState, setHomeManagerState] =
    useState<ManagerAnimationState>('idle');
  const [awayManagerState, setAwayManagerState] =
    useState<ManagerAnimationState>('idle');

  const toggleMode = (): void => {
    setEnable3DCanvas(true);
    setRenderMode((prev) =>
      prev === 'full_3d' ? '2d_plus_3d_cutscene' : 'full_3d',
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Scoreboard Header Card */}
        <View style={styles.card}>
          <View style={styles.matchHeader}>
            <View style={styles.clubBlock}>
              <ClubShield
                primaryColor={HOME_CLUB.kit.primaryColor}
                secondaryColor={HOME_CLUB.kit.secondaryColor}
                pattern={HOME_CLUB.pattern}
                size={42}
              />
              <Text style={styles.clubName}>{HOME_CLUB.name}</Text>
            </View>

            <View style={styles.scoreBlock}>
              <Text style={styles.scoreText}>2 - 1</Text>
              <Text style={styles.minuteText}>67&apos; · 3D SPIKE</Text>
            </View>

            <View style={styles.clubBlock}>
              <ClubShield
                primaryColor={AWAY_CLUB.kit.primaryColor}
                secondaryColor={AWAY_CLUB.kit.secondaryColor}
                pattern={AWAY_CLUB.pattern}
                size={42}
              />
              <Text style={styles.clubName}>{AWAY_CLUB.name}</Text>
            </View>
          </View>
        </View>

        {/* Viewport Card with FPS Overlay */}
        <View style={styles.viewportCard}>
          <View style={styles.fpsBadge}>
            <View
              style={[
                styles.fpsDot,
                { backgroundColor: fps >= 45 ? COLORS.positive : COLORS.amber },
              ]}
            />
            <Text style={styles.fpsText}>{fps} FPS</Text>
          </View>

          {renderMode === 'full_3d' && enable3DCanvas ? (
            <View style={styles.canvasFull}>
              <Pitch3DScene
                homeKit={HOME_CLUB.kit}
                awayKit={AWAY_CLUB.kit}
                homeManagerState={homeManagerState}
                awayManagerState={awayManagerState}
                cameraMode="full3d"
                onFpsUpdate={setFps}
              />
            </View>
          ) : (
            <View style={styles.hybridContainer}>
              <Text style={styles.sectionLabel}>2D TACTICAL PITCH</Text>
              <TacticalPitch2D homeKit={HOME_CLUB.kit} awayKit={AWAY_CLUB.kit} />
              {enable3DCanvas && (
                <>
                  <Text style={[styles.sectionLabel, { marginTop: 10 }]}>
                    3D TOUCHLINE CINEMATIC CUTSCENE
                  </Text>
                  <View style={styles.canvasCutscene}>
                    <Pitch3DScene
                      homeKit={HOME_CLUB.kit}
                      awayKit={AWAY_CLUB.kit}
                      homeManagerState={homeManagerState}
                      awayManagerState={awayManagerState}
                      cameraMode="cutscene"
                      onFpsUpdate={setFps}
                    />
                  </View>
                </>
              )}
            </View>
          )}
        </View>

        {/* Render Mode Toggle */}
        <Pressable style={styles.toggleButton} onPress={toggleMode}>
          <Text style={styles.toggleButtonText}>
            {renderMode === 'full_3d'
              ? 'Switch to: 2D Tactical Pitch + 3D Cinematic Cutscene Mode'
              : 'Switch to: Full 3D Pitch'}
          </Text>
        </Pressable>

        {/* Touchline Manager Reaction Controls */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>TOUCHLINE MANAGER REACTIONS</Text>
          <View style={styles.reactionRow}>
            {MANAGER_STATES.map((state) => {
              const active = homeManagerState === state;
              return (
                <Pressable
                  key={state}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => {
                    setHomeManagerState(state);
                    setAwayManagerState(
                      state === 'celebration' ? 'protest' : state,
                    );
                  }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {state.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Color-Only Club Shield Pattern Showcase */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>COLOR-ONLY CLUB SHIELDS (5 PATTERNS)</Text>
          <View style={styles.shieldRow}>
            {SHIELD_PATTERNS.map((item) => (
              <View key={item.pattern} style={styles.shieldItem}>
                <ClubShield
                  primaryColor={item.primary}
                  secondaryColor={item.secondary}
                  pattern={item.pattern}
                  size={38}
                />
                <Text style={styles.shieldLabel}>{item.pattern}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    padding: 14,
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clubBlock: {
    alignItems: 'center',
    gap: 6,
    width: 100,
  },
  clubName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  scoreBlock: {
    alignItems: 'center',
  },
  scoreText: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  minuteText: {
    color: COLORS.positive,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  viewportCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
  },
  fpsBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 24, 39, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  fpsText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  canvasFull: {
    height: 300,
    width: '100%',
  },
  hybridContainer: {
    padding: 12,
  },
  canvasCutscene: {
    height: 160,
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
  },
  toggleButton: {
    backgroundColor: COLORS.amber,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  toggleButtonText: {
    color: COLORS.background,
    fontSize: 13,
    fontWeight: '800',
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  reactionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: COLORS.positive,
    borderColor: COLORS.positive,
  },
  chipText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: COLORS.background,
  },
  shieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  shieldItem: {
    alignItems: 'center',
    gap: 4,
  },
  shieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
});
