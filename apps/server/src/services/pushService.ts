export interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data: {
    kind: 'MATCH_REMINDER_15M' | 'INCOMING_TRANSFER_OFFER';
    universeId: string;
    refId: string;
  };
}

export class ExpoPushService {
  private readonly tokensByUser = new Map<string, Set<string>>();
  private readonly outbox: ExpoPushMessage[] = [];

  registerToken(userId: string, expoPushToken: string): void {
    const set = this.tokensByUser.get(userId) ?? new Set<string>();
    set.add(expoPushToken);
    this.tokensByUser.set(userId, set);
  }

  removeUserTokens(userId: string): void {
    this.tokensByUser.delete(userId);
  }

  getTokens(userId: string): string[] {
    return Array.from(this.tokensByUser.get(userId) ?? []);
  }

  queueMatchReminder15m(
    userId: string,
    universeId: string,
    fixtureId: string,
    matchLabel: string,
  ): ExpoPushMessage[] {
    const messages: ExpoPushMessage[] = this.getTokens(userId).map((to) => ({
      to,
      title: 'Maç 15 Dakika İçinde Başlıyor',
      body: `${matchLabel} için ilk 11 ve taktiğini son kez kontrol et!`,
      data: {
        kind: 'MATCH_REMINDER_15M',
        universeId,
        refId: fixtureId,
      },
    }));
    this.outbox.push(...messages);
    return messages;
  }

  queueIncomingTransferOffer(
    userId: string,
    universeId: string,
    offerId: string,
    playerName: string,
  ): ExpoPushMessage[] {
    const messages: ExpoPushMessage[] = this.getTokens(userId).map((to) => ({
      to,
      title: 'Yeni Transfer Teklifi',
      body: `${playerName} için kulübüne yeni bir transfer teklifi geldi.`,
      data: {
        kind: 'INCOMING_TRANSFER_OFFER',
        universeId,
        refId: offerId,
      },
    }));
    this.outbox.push(...messages);
    return messages;
  }

  getOutbox(): readonly ExpoPushMessage[] {
    return this.outbox;
  }
}
