# Rewrite FC — Codex final polish
Gemini tarafından geliştirilen mevcut projeyi teslim al. AGENTS.md, CODEX_HANDOFF.md, ARCHITECTURE.md, DESIGN_SYSTEM.md, CHANGELOG.md, KNOWN_ISSUES.md, TECHNICAL_DEBT.md ve TEST_REPORT.md dosyalarını incele. Ayrı Git branch üzerinde çalış; mevcut görsel kimliği koru.

- TypeScript, lint, bağımlılık ve mimari denetimi yap.
- Deterministik maç motorunu, tarihsel kuralları, transfer ekonomisini ve veri bütünlüğünü doğrula.
- REST/WebSocket, yetkilendirme, PostgreSQL işlem güvenliği, multiplayer yeniden bağlanma ve sunucu otoritesini test et.
- Mobil safe area, dokunma hedefleri, erişilebilirlik, 2D/3D FPS, bellek, pil, asset boyutu ve animasyonları ölç.
- İşlevsiz butonları, hata akışlarını ve regresyonları düzelt; kariyer kayıtlarını koru.
- iOS/Android build ve yayın engellerini incele. Lisans ve mağaza gereksinimlerini doğrulanacak maddeler olarak kaydet.

Her değişiklikten sonra ilgili testleri çalıştır. Büyük değişiklikler için önce gerekçe sun. PRODUCTION_READINESS_REPORT.md oluştur; engelleri kritik/yüksek/orta/düşük olarak sınıflandır. Test edilmemiş özellikleri tamamlandı olarak işaretleme.
