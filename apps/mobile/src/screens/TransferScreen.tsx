import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  FREE_AGENT_COACH_POOL,
  generateScoutReport,
  getSeasonData,
} from '@rewrite-fc/engine';
import { CinematicOverlay } from '../components/CinematicOverlay';
import { ClubShield } from '../components/ClubShield';
import { TABULAR_NUMS, TOKENS } from '../theme/tokens';

export interface TransferScreenProps {
  seasonKey?: string;
  selectedClubSourceKey?: string;
  isPreSeasonEntry?: boolean;
  onProceedToClub?: () => void;
}

type PositionFilter = 'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD';

function mapPosGroup(pos: string): Exclude<PositionFilter, 'ALL'> {
  const u = pos.toUpperCase();
  if (u === 'GK') return 'GK';
  if (['CB', 'LB', 'RB', 'LWB', 'RWB', 'DEF'].includes(u)) return 'DEF';
  if (['CDM', 'CM', 'CAM', 'LM', 'RM', 'MID'].includes(u)) return 'MID';
  return 'FWD';
}

function formatEurM(minor: bigint): string {
  const millions = Number(minor) / 10_000_000;
  return `${millions.toFixed(1)}M €`;
}

export function TransferScreen({
  seasonKey = '2010-11',
  selectedClubSourceKey,
  isPreSeasonEntry = false,
  onProceedToClub,
}: TransferScreenProps): React.JSX.Element {
  const season = getSeasonData(seasonKey);
  const myClub =
    season.clubs.find((c) => c.sourceKey === selectedClubSourceKey) ??
    season.clubs[0]!;

  const [subTab, setSubTab] = useState<'players' | 'coaches'>('players');
  const [posFilter, setPosFilter] = useState<PositionFilter>('ALL');
  const [cashMinor, setCashMinor] = useState<bigint>(BigInt(myClub.budgetMinor));
  const [reservationsMinor, setReservationsMinor] = useState<bigint>(0n);
  const [wageLimitMinor] = useState<bigint>(BigInt(myClub.wageLimitMinor));
  const [offeredIds, setOfferedIds] = useState<Record<string, boolean>>({});
  const [offerModalTarget, setOfferModalTarget] = useState<{
    playerKey: string;
    playerName: string;
    clubName: string;
    feeMinor: bigint;
  } | null>(null);

  const [activeCoachName, setActiveCoachName] = useState<string | null>(
    myClub.manager ?? `${myClub.realName} Teknik Direktörü`,
  );
  const [activeCoachStyle, setActiveCoachStyle] = useState<string>('Gegenpress • 4-2-3-1');
  const [coachBanner, setCoachBanner] = useState<string | null>(null);
  const [signingNotice, setSigningNotice] = useState<{ title: string; subtitle: string } | null>(null);

  const availableBudgetMinor =
    cashMinor > reservationsMinor ? cashMinor - reservationsMinor : 0n;

  const transferablePlayers = useMemo(() => {
    return season.clubs
      .filter((c) => c.sourceKey !== myClub.sourceKey)
      .slice(0, 8)
      .flatMap((club, cIdx) =>
        club.keyPlayers.slice(0, 2).map((player, pIdx) => {
          const scout = generateScoutReport({
            playerId: player.sourceKey,
            trueOverall: player.overall,
            truePotential: Math.min(95, player.overall + 5),
            scoutLevel: 68,
            seed: 201011 + cIdx * 31 + pIdx * 7,
          });
          const feeMinor = BigInt((15 + (player.overall - 68) * 3) * 1_000_000);
          return {
            club,
            player,
            posGroup: mapPosGroup(player.position),
            scout,
            feeMinor: feeMinor > 5_000_000n ? feeMinor : 5_000_000n,
          };
        }),
      );
  }, [myClub.sourceKey, season.clubs]);

  const filteredPlayers =
    posFilter === 'ALL'
      ? transferablePlayers
      : transferablePlayers.filter((item) => item.posGroup === posFilter);

  const rivalCoaches = useMemo(() => {
    return season.clubs
      .filter((c) => c.sourceKey !== myClub.sourceKey && c.manager)
      .slice(0, 5)
      .map((club, idx) => ({
        id: `rival-coach-${club.sourceKey}`,
        name: club.manager!,
        clubName: club.realName,
        clubSourceKey: club.sourceKey,
        visuals: club.visuals,
        rating: Math.min(90, club.reputation - 2),
        style: idx % 2 === 0 ? 'Topa Hakimiyet • 4-3-3' : 'Kontra Atak • 4-2-3-1',
        buyoutMinor: BigInt((25 + idx * 5) * 1_000_000),
      }));
  }, [myClub.sourceKey, season.clubs]);

  const severanceFeeMinor = 15_000_000n;

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      stickyHeaderIndices={[0]}
      showsVerticalScrollIndicator={false}
    >
      {/* Sticky Financial & Transfer Window Header */}
      <View style={styles.stickyFinance}>
        <View style={styles.financeTop}>
          <View style={styles.windowBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.windowText}>YAZ TRANSFER DÖNEMİ AÇIK</Text>
          </View>
          {isPreSeasonEntry && onProceedToClub && (
            <Pressable style={styles.proceedBtn} onPress={onProceedToClub}>
              <Text style={styles.proceedBtnText}>Kadro & Fikstüre Geç →</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.financeRow}>
          <View style={styles.financeBox}>
            <Text style={styles.financeLabel}>KULLANILABİLİR BÜTÇE</Text>
            <Text style={[styles.financeVal, TABULAR_NUMS, { color: TOKENS.colors.emeraldSoft }]}>
              {formatEurM(availableBudgetMinor)}
            </Text>
          </View>
          <View style={styles.financeBox}>
            <Text style={styles.financeLabel}>KALAN MAAŞ LİMİTİ</Text>
            <Text style={[styles.financeVal, TABULAR_NUMS]}>
              {formatEurM(wageLimitMinor)}
            </Text>
          </View>
        </View>

        {/* Sub-tab Switcher: Futbolcular | Teknik Direktörler */}
        <View style={styles.subTabRow}>
          <Pressable
            style={[styles.subTabBtn, subTab === 'players' && styles.subTabActive]}
            onPress={() => setSubTab('players')}
          >
            <Text style={[styles.subTabText, subTab === 'players' && styles.subTabTextActive]}>
              Futbolcular
            </Text>
          </Pressable>
          <Pressable
            style={[styles.subTabBtn, subTab === 'coaches' && styles.subTabActive]}
            onPress={() => setSubTab('coaches')}
          >
            <Text style={[styles.subTabText, subTab === 'coaches' && styles.subTabTextActive]}>
              Teknik Direktörler
            </Text>
          </Pressable>
        </View>
      </View>

      {subTab === 'players' ? (
        <View style={styles.bodySection}>
          {/* Position Filter */}
          <View style={styles.filterRow}>
            {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => {
              const active = posFilter === pos;
              return (
                <Pressable
                  key={pos}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setPosFilter(pos)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      active && styles.filterTextActive,
                    ]}
                  >
                    {pos === 'ALL' ? 'Tümü' : pos}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.tableCard}>
            {filteredPlayers.map(({ club, player, scout, feeMinor }, idx) => {
              const sent = Boolean(offeredIds[player.sourceKey]);
              return (
                <View
                  key={player.sourceKey}
                  style={[styles.row, idx > 0 && styles.rowBorder]}
                >
                  <View style={styles.playerCol}>
                    <ClubShield
                      sourceKey={club.sourceKey}
                      primaryColor={club.visuals.primaryColor}
                      secondaryColor={club.visuals.secondaryColor}
                      pattern={club.visuals.pattern}
                      size={28}
                    />
                    <View style={styles.playerTextCol}>
                      <View style={styles.nameRow}>
                        <Text style={styles.playerName} numberOfLines={1}>
                          {player.realName}
                        </Text>
                        <Text
                          style={[
                            styles.natBadge,
                            {
                              color: player.isForeign
                                ? TOKENS.colors.amberSoft
                                : TOKENS.colors.emeraldSoft,
                            },
                          ]}
                        >
                          {player.isForeign ? 'YAB' : 'YER'}
                        </Text>
                      </View>
                      <Text style={styles.clubSub} numberOfLines={1}>
                        {club.realName} • {player.position} • OVR {player.overall}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.scoutCol}>
                    <Text style={[styles.scoutRange, TABULAR_NUMS]}>
                      {scout.overallMin}–{scout.overallMax}
                    </Text>
                    <Text style={[styles.feeText, TABULAR_NUMS]}>
                      {formatEurM(feeMinor)}
                    </Text>
                  </View>

                  <Pressable
                    style={[styles.offerBtn, sent && styles.offerBtnSent]}
                    disabled={sent}
                    onPress={() =>
                      setOfferModalTarget({
                        playerKey: player.sourceKey,
                        playerName: player.realName,
                        clubName: club.realName,
                        feeMinor,
                      })
                    }
                  >
                    <Text style={[styles.offerBtnText, sent && styles.offerBtnTextSent]}>
                      {sent ? 'İLETİLDİ' : 'TEKLİF YAP'}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={styles.bodySection}>
          {coachBanner !== null && (
            <View style={styles.bannerInfo}>
              <Text style={styles.bannerInfoText}>{coachBanner}</Text>
            </View>
          )}

          {/* Current Head Coach Card (Fire / Severance) */}
          <View style={styles.coachCard}>
            <Text style={styles.sectionLabel}>MEVCUT TEKNİK DİREKTÖR</Text>
            {activeCoachName ? (
              <View style={styles.coachRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.coachName}>{activeCoachName}</Text>
                  <Text style={styles.coachMeta}>{activeCoachStyle}</Text>
                  <Text style={[styles.coachFee, TABULAR_NUMS]}>
                    Fesih Tazminatı: {formatEurM(severanceFeeMinor)}
                  </Text>
                </View>
                <Pressable
                  style={styles.fireBtn}
                  onPress={() => {
                    if (availableBudgetMinor < severanceFeeMinor) {
                      setCoachBanner('Fesih tazminatı için yeterli bütçe yok.');
                      return;
                    }
                    setCashMinor((c) => c - severanceFeeMinor);
                    setCoachBanner(`${activeCoachName} ile sözleşme feshedildi.`);
                    setActiveCoachName(null);
                  }}
                >
                  <Text style={styles.fireBtnText}>GÖNDER (FESİH)</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.vacantText}>
                Teknik direktör koltuğu boş. Aşağıdan yeni bir hoca seçin.
              </Text>
            )}
          </View>

          {/* Free Agent Coaches */}
          <Text style={styles.sectionLabel}>BOŞTAKİ TEKNİK DİREKTÖRLER (SERBEST)</Text>
          <View style={styles.tableCard}>
            {FREE_AGENT_COACH_POOL.map((coach, idx) => (
              <View
                key={coach.slug}
                style={[styles.row, idx > 0 && styles.rowBorder]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerName}>{coach.realName}</Text>
                  <Text style={styles.clubSub}>
                    {coach.tacticalStyle} • {coach.preferredFormation} • Reyting {coach.rating}
                  </Text>
                  <Text style={[styles.coachFee, TABULAR_NUMS]}>
                    İmza: {formatEurM(coach.signingFeeMinor)}
                  </Text>
                </View>
                <Pressable
                  style={styles.offerBtn}
                  onPress={() => {
                    if (activeCoachName) {
                      setCoachBanner('Önce mevcut teknik direktörü göndermelisiniz.');
                      return;
                    }
                    if (availableBudgetMinor < coach.signingFeeMinor) {
                      setCoachBanner('İmza bedeli için yeterli bütçe yok.');
                      return;
                    }
                    setCashMinor((c) => c - coach.signingFeeMinor);
                    setActiveCoachName(coach.realName);
                    setActiveCoachStyle(`${coach.tacticalStyle} • ${coach.preferredFormation}`);
                    setCoachBanner(`${coach.realName} takımın başına geçti!`);
                  }}
                >
                  <Text style={styles.offerBtnText}>İMZALA</Text>
                </Pressable>
              </View>
            ))}
          </View>

          {/* Rival Club Coaches (Poaching) */}
          <Text style={styles.sectionLabel}>BAŞKA TAKIMDAKİ TEKNİK DİREKTÖRLER (TAZMİNATLA)</Text>
          <View style={styles.tableCard}>
            {rivalCoaches.map((coach, idx) => (
              <View
                key={coach.id}
                style={[styles.row, idx > 0 && styles.rowBorder]}
              >
                <ClubShield
                  sourceKey={coach.clubSourceKey}
                  primaryColor={coach.visuals.primaryColor}
                  secondaryColor={coach.visuals.secondaryColor}
                  pattern={coach.visuals.pattern}
                  size={28}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.playerName}>{coach.name}</Text>
                  <Text style={styles.clubSub}>
                    {coach.clubName} • {coach.style} • Reyting {coach.rating}
                  </Text>
                  <Text style={[styles.coachFee, TABULAR_NUMS]}>
                    Çıkış Bedeli: {formatEurM(coach.buyoutMinor)}
                  </Text>
                </View>
                <Pressable
                  style={styles.poachBtn}
                  onPress={() => {
                    if (activeCoachName) {
                      setCoachBanner('Önce mevcut teknik direktörü göndermelisiniz.');
                      return;
                    }
                    if (availableBudgetMinor < coach.buyoutMinor) {
                      setCoachBanner('Tazminat bedeli için yeterli bütçe yok.');
                      return;
                    }
                    setCashMinor((c) => c - coach.buyoutMinor);
                    setActiveCoachName(coach.name);
                    setActiveCoachStyle(coach.style);
                    setCoachBanner(
                      `${coach.name}, ${coach.clubName} kulübüne tazminat ödenerek transfer edildi!`,
                    );
                  }}
                >
                  <Text style={styles.poachBtnText}>TAZMİNATLA AL</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Instant Transfer Offer Modal */}
      <Modal visible={offerModalTarget !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionLabel}>RESMİ TRANSFER TEKLİFİ</Text>
            {offerModalTarget && (
              <>
                <Text style={styles.modalPlayer}>{offerModalTarget.playerName}</Text>
                <Text style={styles.clubSub}>{offerModalTarget.clubName}</Text>
                <Text style={[styles.modalFee, TABULAR_NUMS]}>
                  Bonservis: {formatEurM(offerModalTarget.feeMinor)}
                </Text>
                <View style={styles.modalActions}>
                  <Pressable
                    style={styles.modalCancel}
                    onPress={() => setOfferModalTarget(null)}
                  >
                    <Text style={styles.modalCancelText}>VAZGEÇ</Text>
                  </Pressable>
                  <Pressable
                    style={styles.modalConfirm}
                    onPress={() => {
                      if (availableBudgetMinor >= offerModalTarget.feeMinor) {
                        setReservationsMinor((r) => r + offerModalTarget.feeMinor);
                        setOfferedIds((prev) => ({
                          ...prev,
                          [offerModalTarget.playerKey]: true,
                        }));
                        setSigningNotice({
                          title: offerModalTarget.playerName,
                          subtitle: `${offerModalTarget.clubName} kulübüne ${formatEurM(offerModalTarget.feeMinor)} resmi teklif iletildi!`,
                        });
                      }
                      setOfferModalTarget(null);
                    }}
                  >
                    <Text style={styles.modalConfirmText}>TEKLİFİ GÖNDER</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
      {/* Skippable Signing Announcement Cinematic */}
      <CinematicOverlay
        visible={signingNotice !== null}
        kind="SIGNING"
        title={signingNotice?.title ?? ''}
        subtitle={signingNotice?.subtitle ?? ''}
        accentColor={TOKENS.colors.gold}
        onDismiss={() => setSigningNotice(null)}
      />
    </ScrollView>
  );

  if (isPreSeasonEntry) {
    return <SafeAreaView style={styles.scroll}>{content}</SafeAreaView>;
  }
  return content;
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  content: {
    paddingBottom: 32,
  },
  stickyFinance: {
    backgroundColor: TOKENS.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: 10,
  },
  financeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  windowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: TOKENS.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: TOKENS.colors.emerald,
  },
  windowText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  proceedBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proceedBtnText: {
    color: '#062116',
    fontSize: 11,
    fontWeight: '900',
  },
  financeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  financeBox: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 10,
  },
  financeLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  financeVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 2,
  },
  subTabRow: {
    flexDirection: 'row',
    backgroundColor: TOKENS.colors.bg,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  subTabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  subTabText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  subTabTextActive: {
    color: TOKENS.colors.emeraldSoft,
    fontWeight: '800',
  },
  bodySection: {
    padding: TOKENS.spacing.md,
    gap: 12,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    borderColor: TOKENS.colors.emerald,
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  filterText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextActive: {
    color: TOKENS.colors.emeraldSoft,
    fontWeight: '800',
  },
  tableCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 62,
    gap: 8,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.border,
  },
  playerCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerTextCol: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  natBadge: {
    fontSize: 9,
    fontWeight: '900',
  },
  clubSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  scoutCol: {
    alignItems: 'flex-end',
    marginRight: 4,
  },
  scoutRange: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 11,
    fontWeight: '800',
  },
  feeText: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  offerBtn: {
    minWidth: 74,
    minHeight: 38,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emeraldBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerBtnSent: {
    backgroundColor: TOKENS.colors.cardElevated,
    borderColor: TOKENS.colors.borderStrong,
  },
  offerBtnText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 10,
    fontWeight: '800',
  },
  offerBtnTextSent: {
    color: TOKENS.colors.textSecondary,
  },
  coachCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: 14,
    gap: 8,
  },
  coachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coachName: {
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  coachMeta: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  coachFee: {
    color: TOKENS.colors.amberSoft,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  fireBtn: {
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.dangerBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fireBtnText: {
    color: TOKENS.colors.danger,
    fontSize: 10,
    fontWeight: '900',
  },
  poachBtn: {
    minHeight: 38,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.amberBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poachBtnText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 10,
    fontWeight: '900',
  },
  vacantText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  bannerInfo: {
    backgroundColor: TOKENS.colors.emeraldBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.emerald,
    padding: 10,
  },
  bannerInfoText: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 20,
    gap: 10,
  },
  modalPlayer: {
    color: TOKENS.colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
  },
  modalFee: {
    color: TOKENS.colors.emeraldSoft,
    fontSize: 16,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancel: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  modalConfirm: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmText: {
    color: '#062116',
    fontSize: 12,
    fontWeight: '900',
  },
});
