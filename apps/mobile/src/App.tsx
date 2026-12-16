import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SUPPORTED_SEASON_KEYS,
  type ScheduleConfig,
  type ScheduleMode,
} from '@rewrite-fc/engine';
import { TabIcon, type TabKey } from './components/TabIcons';
import { AuthScreen } from './screens/AuthScreen';
import { GroupLobbyScreen } from './screens/GroupLobbyScreen';
import { HubScreen } from './screens/HubScreen';
import { LeagueScreen } from './screens/LeagueScreen';
import { MatchBroadcastScreen } from './screens/MatchBroadcastScreen';
import { SeasonSetupScreen } from './screens/SeasonSetupScreen';
import { SplashScreen } from './screens/SplashScreen';
import { SquadScreen } from './screens/SquadScreen';
import { TacticsScreen } from './screens/TacticsScreen';
import { TransferScreen } from './screens/TransferScreen';
import { loadAuthToken } from './services/tokenStore';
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
  { key: 'merkez', label: 'Merkez' },
  { key: 'kadro', label: 'Kadro' },
  { key: 'taktik', label: 'Taktik' },
  { key: 'transfer', label: 'Transfer' },
  { key: 'lig', label: 'Lig' },
];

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
  const [inviteCode, setInviteCode] = useState<string>('RF0001');
  const [activeTab, setActiveTab] = useState<TabKey>('merkez');
  const [inLiveMatch, setInLiveMatch] = useState<boolean>(false);

  useEffect(() => {
    void loadAuthToken().then((token) => {
      if (token) setHasSavedToken(true);
    });
  }, []);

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

  if (inLiveMatch) {
    return (
      <MatchBroadcastScreen
        seasonKey={selectedSeason}
        selectedClubSourceKey={selectedClubKey}
        onBack={() => setInLiveMatch(false)}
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
            onOpenMatchPrep={() => setInLiveMatch(true)}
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
          />
        )}
        {activeTab === 'transfer' && (
          <TransferScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
          />
        )}
        {activeTab === 'lig' && (
          <LeagueScreen
            seasonKey={selectedSeason}
            selectedClubSourceKey={selectedClubKey}
            scheduleMode={scheduleMode}
            scheduleConfig={scheduleConfig}
          />
        )}
      </View>

      {/* 5-Tab Bottom Navigation Bar */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          const color = active
            ? TOKENS.colors.emeraldSoft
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
    color: TOKENS.colors.emeraldSoft,
    fontWeight: '800',
  },
});
