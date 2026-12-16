import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SUPPORTED_SEASON_KEYS } from '@rewrite-fc/engine';
import { TabIcon, type TabKey } from './components/TabIcons';
import { HubScreen } from './screens/HubScreen';
import { LeagueScreen } from './screens/LeagueScreen';
import { MatchBroadcastScreen } from './screens/MatchBroadcastScreen';
import { SquadScreen } from './screens/SquadScreen';
import { TacticsScreen } from './screens/TacticsScreen';
import { TransferScreen } from './screens/TransferScreen';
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
  const [activeTab, setActiveTab] = useState<TabKey>('merkez');
  const [inLiveMatch, setInLiveMatch] = useState<boolean>(false);

  if (inLiveMatch) {
    return <MatchBroadcastScreen onBack={() => setInLiveMatch(false)} />;
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={styles.screenArea}>
        {activeTab === 'merkez' && (
          <HubScreen
            onOpenMatchPrep={() => setInLiveMatch(true)}
            onOpenTransfers={() => setActiveTab('transfer')}
          />
        )}
        {activeTab === 'kadro' && <SquadScreen />}
        {activeTab === 'taktik' && <TacticsScreen />}
        {activeTab === 'transfer' && <TransferScreen />}
        {activeTab === 'lig' && <LeagueScreen />}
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
