import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SUPPORTED_SEASON_KEYS,
  type LockerSpeechOutcome,
  type MatchPlanOutcome,
  type ScheduleConfig,
  type ScheduleMode,
  type TeamTactics,
} from '@rewrite-fc/engine';
import { LockerRoomModal } from './components/LockerRoomModal';
import { TabIcon, type TabKey } from './components/TabIcons';
import { AuthScreen } from './screens/AuthScreen';
import { GroupLobbyScreen } from './screens/GroupLobbyScreen';
import { HubScreen } from './screens/HubScreen';
import { MatchBroadcastScreen } from './screens/MatchBroadcastScreen';
import { MoreScreen } from './screens/MoreScreen';
import { OpponentAnalysisScreen } from './screens/OpponentAnalysisScreen';
import { SeasonSetupScreen } from './screens/SeasonSetupScreen';
import { SplashScreen } from './screens/SplashScreen';
import { SquadScreen } from './screens/SquadScreen';
import { TacticsScreen } from './screens/TacticsScreen';
import { TransferScreen } from './screens/TransferScreen';
import { clearAuthToken, loadAuthToken } from './services/tokenStore';
import { TOKENS } from './theme/tokens';

export interface MobileAppBootstrap {
  appName: string;
  bundleId: string;
  supportedSeasonsCount: number;
}

export function getMobileAppBootstrap(): MobileAppBootstrap {
  return {
    appName: 'Rewrite FC',
    bundleId: 'com.rewritefc.app',
    supportedSeasonsCount: SUPPORTED_SEASON_KEYS.length,
  };
}

const TABS: ReadonlyArray<{ key: TabKey; label: string }> = [
  { key: 'merkez', label: 'Kulüp' },
  { key: 'kadro', label: 'Kadro' },
  { key: 'taktik', label: 'Taktik' },
  { key: 'transfer', label: 'Transfer' },
  { key: 'daha', label: 'Daha Fazla' },
];

const INITIAL_TACTICS: TeamTactics = {
  press: 6500,
  tempo: 6000,
  width: 5500,
  defensiveLine: 5000,
  mentality: 'balanced',
};

export default function App(): React.JSX.Element {
  const [stage, setStage] = useState<
    'splash' | 'auth' | 'setup' | 'lobby' | 'transfer_window' | 'main'
  >('splash');
  const [hasSavedToken, setHasSavedToken] = useState<boolean>(false);
  const [username, setUsername] = useState<string>('Menajer');
  const [careerMode, setCareerMode] = useState<'solo' | 'group'>('solo');
  const [selectedSeason, setSelectedSeason] = useState<string>('2010-11');
  const [selectedClubKey, setSelectedClubKey] = useState<string | null>(null);
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('INSTANT_READY');
  const [scheduleConfig, setScheduleConfig] = useState<ScheduleConfig>({});
  const [tactics, setTactics] = useState<TeamTactics>(INITIAL_TACTICS);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);
  const [inviteCode, setInviteCode] = useState<string>('RF0001');
  const [activeTab, setActiveTab] = useState<TabKey>('merkez');
  const [matchFlow, setMatchFlow] = useState<'none' | 'analysis' | 'locker' | 'live'>('none');
  const [pendingPlanOutcome, setPendingPlanOutcome] = useState<MatchPlanOutcome | null>(null);
  const [pendingLockerOutcome, setPendingLockerOutcome] = useState<LockerSpeechOutcome | null>(null);
  const [updatingNotice, setUpdatingNotice] = useState<boolean>(false);
  const loadedVersionRef = useRef<string | null>(null);

  useEffect(() => {
    void loadAuthToken().then((token) => {
      if (token) setHasSavedToken(true);
    });
  }, []);

  // Web Auto-Update Watcher: when a new deployment goes live, redirect user cleanly to Home/Splash
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const win = globalThis as unknown as {
      location?: { origin?: string; search?: string; replace?: (url: string) => void };
      history?: { replaceState?: (s: unknown, t: string, u: string) => void };
      document?: {
        visibilityState?: string;
        addEventListener?: (e: string, fn: () => void) => void;
        removeEventListener?: (e: string, fn: () => void) => void;
      };
      fetch?: (url: string, init?: { cache?: string }) => Promise<{ ok: boolean; json: () => Promise<{ version?: string }> }>;
    };

    if (win.location?.search?.includes('v=') && win.history?.replaceState) {
      win.history.replaceState({}, '', '/');
    }

    let cancelled = false;
    let redirecting = false;

    const checkForUpdate = async (): Promise<void> => {
      if (cancelled || redirecting || !win.fetch) return;
      try {
        const res = await win.fetch(`/v1/version?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        const nextVersion = data?.version;
        if (!nextVersion) return;

        if (loadedVersionRef.current === null) {
          loadedVersionRef.current = nextVersion;
          return;
        }

        if (loadedVersionRef.current !== nextVersion) {
          redirecting = true;
          setUpdatingNotice(true);
          setMatchFlow('none');
          setStage('splash');
          setTimeout(() => {
            const origin = win.location?.origin ?? '';
            win.location?.replace?.(`${origin}/?v=${encodeURIComponent(nextVersion)}`);
          }, 900);
        }
      } catch {
        // Ignore transient network errors while offline or server restarting
      }
    };

    void checkForUpdate();
    const timer = setInterval(() => {
      void checkForUpdate();
    }, 25_000);

    const onVisibility = () => {
      if (win.document?.visibilityState === 'visible') {
        void checkForUpdate();
      }
    };
    win.document?.addEventListener?.('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      clearInterval(timer);
      win.document?.removeEventListener?.('visibilitychange', onVisibility);
    };
  }, []);

  if (updatingNotice) {
    return (
      <SafeAreaView style={styles.updateScreen}>
        <Text style={styles.updateTitle}>YENİ GÜNCELLEME ALGILANDI</Text>
        <Text style={styles.updateSub}>
          Oyun güncelleniyor, ana ekrana yönlendiriliyorsunuz...
        </Text>
      </SafeAreaView>
    );
  }

  if (stage === 'splash') {
    return (
      <SplashScreen
        onFinish={() => setStage(hasSavedToken ? 'setup' : 'auth')}
      />
    );
  }

  if (stage === 'auth') {
    return (
      <AuthScreen
        onAuthenticated={(u) => {
          setUsername(u.username);
          setStage('setup');
        }}
      />
    );
  }

  if (stage === 'setup') {
    return (
      <SeasonSetupScreen
        onContinue={({
          mode,
          seasonKey,
          scheduleMode: nextSchedMode,
          scheduleConfig: nextSchedConfig,
          inviteCode: code,
        }) => {
          setCareerMode(mode);
          setSelectedSeason(seasonKey);
          setScheduleMode(nextSchedMode);
          setScheduleConfig(nextSchedConfig);
          setSelectedClubKey(null);
          if (code) setInviteCode(code);
          setStage('lobby');
        }}
      />
    );
  }

  if (stage === 'lobby' || selectedClubKey === null) {
    return (
      <GroupLobbyScreen
        seasonKey={selectedSeason}
        mode={careerMode}
        inviteCode={inviteCode}
        currentUsername={username}
        claimedByOthers={[]}
        onStartSeason={(clubKey) => {
          setSelectedClubKey(clubKey);
          setStage('transfer_window');
        }}
      />
    );
  }

  if (stage === 'transfer_window') {
    return (
      <TransferScreen
        seasonKey={selectedSeason}
        selectedClubSourceKey={selectedClubKey}
        isPreSeasonEntry
        onProceedToClub={() => setStage('main')}
      />
    );
  }

  if (matchFlow === 'analysis') {
    return (
      <OpponentAnalysisScreen
        seasonKey={selectedSeason}
        selectedClubSourceKey={selectedClubKey}
        onConfirmPlan={(outcome) => {
          setPendingPlanOutcome(outcome);
          setMatchFlow('locker');
        }}
        onSkip={() => {
          setPendingPlanOutcome(null);
          setPendingLockerOutcome(null);
          setMatchFlow('live');
        }}
        onBack={() => setMatchFlow('none')}
      />
    );
  }

  if (matchFlow === 'locker') {
    return (
      <SafeAreaView style={styles.root}>
        <LockerRoomModal
          visible
          clubName={selectedClubKey.toUpperCase()}
          contextLabel="ADIM 2/2 • Maç Öncesi Soyunma Odası"
          reduceMotion={reduceMotion}
          onDeliverTalk={(_delta, _msg, outcome) => {
            if (outcome) setPendingLockerOutcome(outcome);
          }}
          onClose={() => setMatchFlow('live')}
        />
      </SafeAreaView>
    );
  }

  if (matchFlow === 'live') {
    return (
      <MatchBroadcastScreen
        seasonKey={selectedSeason}
        selectedClubSourceKey={selectedClubKey}
        initialTactics={tactics}
        matchPlanOutcome={pendingPlanOutcome}
        preMatchSpeech={pendingLockerOutcome}
        reduceMotion={reduceMotion}
        onBack={() => {
          setMatchFlow('none');
          setPendingPlanOutcome(null);
          setPendingLockerOutcome(null);
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={styles.screenArea}>
        {activeTab === 'merkez' && (
          <HubScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
            scheduleMode={scheduleMode}
            scheduleConfig={scheduleConfig}
            onOpenMatchPrep={() => setMatchFlow('analysis')}
            onOpenTransfers={() => setActiveTab('transfer')}
          />
        )}
        {activeTab === 'kadro' && (
          <SquadScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
          />
        )}
        {activeTab === 'taktik' && (
          <TacticsScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
            tactics={tactics}
            onChangeTactics={setTactics}
          />
        )}
        {activeTab === 'transfer' && (
          <TransferScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
          />
        )}
        {activeTab === 'daha' && (
          <MoreScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
            scheduleMode={scheduleMode}
            scheduleConfig={scheduleConfig}
            reduceMotion={reduceMotion}
            onToggleReduceMotion={() => setReduceMotion((r) => !r)}
            onChangeSeason={() => setStage('setup')}
            onLogout={() => {
              void clearAuthToken();
              setHasSavedToken(false);
              setStage('auth');
            }}
          />
        )}
      </View>

      {/* 5-Tab Bottom Navigation Bar: Kulüp, Kadro, Taktik, Transfer, Daha Fazla */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          const color = active
            ? TOKENS.colors.emerald
            : TOKENS.colors.textSecondary;

          return (
            <Pressable
              key={tab.key}
              style={styles.tabItem}
              onPress={() => setActiveTab(tab.key)}
            >
              <View style={[styles.iconPill, active && styles.iconPillActive]}>
                <TabIcon tab={tab.key} color={color} size={20} />
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  screenArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: TOKENS.colors.card,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    minHeight: TOKENS.touchTargetMin,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: TOKENS.radius.pill,
  },
  iconPillActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  tabLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  tabLabelActive: {
    color: TOKENS.colors.emerald,
    fontWeight: '800',
  },
  updateScreen: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  updateTitle: {
    color: TOKENS.colors.emerald,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  updateSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
