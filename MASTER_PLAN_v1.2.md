# Rewrite FC — Master Uygulama Planı (v1.2)

## 1. Ürün Özeti
**Rewrite FC**, Türkiye Süper Ligi'nin **10 viral sezonunda** (1992-93, 1995-96, 2005-06, 2009-10, 2010-11, 2011-12, 2018-19, 2019-20, 2020-21, 2023-24) geçen; mobil (iOS/Android, `com.rewritefc.app`), çok oyunculu (multiplayer), gerçek isimler + sadece renk tabanlı geometrik kulüp armaları + özgün andıran kurum amblemleri kullanan, 3D maç görselleştirmeli menajerlik simülasyonu.

## 2. Klasör Yapısı (Sade 3 Modül)
- `packages/engine` (`@rewrite-fc/engine`): Saf TypeScript çekirdek (Bölgesel Olay-Tabanlı Hibrit Maç Motoru, 10 Sezonluk Kural/Play-Off/BAY Motoru, Fixed-Point Ekonomi/Transfer Matematiği, Zod Kontratları).
- `apps/server` (`@rewrite-fc/server`): Fastify + TypeScript + Prisma (PostgreSQL) + Redis/BullMQ Worker + WebSocket Gateway.
- `apps/mobile` (`@rewrite-fc/mobile`): Expo (React Native) + Expo Router + TanStack Query + Zustand + Three.js (R3F) / 2D Canvas.
- `data/`: Hazır 10 sezon JSON veri seti (`data/seasons/`), kural matrisi (`data/rules/all_seasons_rules.json`), hakem arketipleri (`data/referees/referee_archetypes.json`).

## 3. Altyapı & 0 $ Başlangıç Stratejisi (Seçenek A)
- **Veritabanı:** Supabase Free Tier (PostgreSQL, Frankfurt `eu-central-1` — `DATABASE_URL` pooling + `DIRECT_URL` migration).
- **Redis & Kuyruk:** Upstash Free Tier (Frankfurt `eu-central-1` — TLS `rediss://`, düşük polling ile komut tasarrufu).
- **API & Worker:** Geliştirme aşamasında `localhost`, kapalı testlerde Render / Fly.io Free Tier.
- **Push Bildirimleri:** Expo Push Service (Ücretsiz).

## 4. Görsel ve İsim Politikası
- **Kulüp & Oyuncu İsimleri:** Varsayılan olarak `realName` gösterilir (`DISPLAY_NAME_MODE=real`); her kayıtta güvenlik sigortası olarak `aliasName` bulunur.
- **Kulüp Armaları:** Sadece renk + desen (`solid`, `stripes`, `halves`, `hoops`) kullanan minimalist SVG/Shader kalkanları. Tescilli logo yok.
- **Kurum İkonları (TFF/UEFA/FIFA yerine):** Sadece kurumu çağrıştıran özgün minimalist vektör amblemler.
- **3D Stadyum & Teknik Heyet:** Tek iskeletli stilize low-poly karakterler (22 oyuncu + hakem + 2 teknik direktör). Formalar kodla/shader'la giydirilir. Gol, kırmızı kart, VAR ve teknik direktör kulübe tepkileri sinematik kamera kesitleriyle oynatılır.

## 5. 4 Fazlı Dikey Dilim Yol Haritası
- **Faz 0 (1–2 Hafta):** Monorepo iskeleti + `.env` / Docker (Postgres/Redis) + 10 sezonluk kural/fikstür/play-off motoru testleri + Mobil 3D performans spike'ı.
- **Faz 1 (3–4 Hafta):** Fixed-point (`10000`) + `mulberry32` hibrit maç motoru + Prisma şeması + İlk 3 pilot sezon (`1992-93`, `2010-11`, `2023-24`) ile oynanabilir mobil dikey dilim.
- **Faz 2 (4–5 Hafta):** Transfer + çift taraflı muhasebe (`ledger_tx`/`ledger_entry`, `bigint`), antrenman, scout (min-max aralık), sağlık/sakatlık, yardımcı antrenör ve kalan 7 sezonun sisteme alınması.
- **Faz 3 (4–5 Hafta):** BullMQ + `worker_fence` crash recovery, canlı WebSocket akışı (`SUBSCRIBE/SNAPSHOT/EVENT/COMMAND`), 3–4 dk varsayılan canlı izleme + müdahale, Ready-Up ve günlük lig takvimi, basın toplantısı + Block/Report/Hesap Silme.
- **Faz 4 (3–4 Hafta):** Hafta içi Avrupa kupaları, sezon geçişi, 10.000 maçlık istatistik kalibrasyonu ve kapalı beta.
