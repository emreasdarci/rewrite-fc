import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { APP_LOGO } from '../assets/visualPack';
import { clearAuthToken, saveAuthToken } from '../services/tokenStore';
import { TOKENS } from '../theme/tokens';

export interface AuthScreenProps {
  onAuthenticated: (user: {
    id: string;
    username: string;
    email: string;
    isGuest?: boolean;
  }) => void;
}

const envObj = (
  globalThis as { process?: { env?: Record<string, string | undefined> } }
).process?.env;
const API_BASE =
  envObj?.EXPO_PUBLIC_API_URL ?? 'https://rewrite-fc-server.onrender.com/v1';

export function AuthScreen({ onAuthenticated }: AuthScreenProps): React.JSX.Element {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [acceptTerms, setAcceptTerms] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (): Promise<void> => {
    setError(null);

    if (mode === 'register') {
      if (!email.includes('@')) {
        setError('Lütfen geçerli bir e-posta adresi girin.');
        return;
      }
      if (username.trim().length < 3) {
        setError('Kullanıcı adı en az 3 karakter olmalıdır.');
        return;
      }
      if (password.length < 6) {
        setError('Şifre en az 6 karakter olmalıdır.');
        return;
      }
      if (!acceptTerms) {
        setError('Devam etmek için KVKK ve Topluluk Kurallarını onaylayın.');
        return;
      }
    } else {
      if (email.trim().length === 0 || password.length === 0) {
        setError('E-posta/kullanıcı adı ve şifre alanları zorunludur.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const body =
        mode === 'register'
          ? {
              email: email.trim(),
              username: username.trim(),
              password,
              acceptTerms: true,
            }
          : {
              identifier: email.trim(),
              password,
            };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = (await res.json()) as {
        token?: string;
        user?: { id: string; username: string; email: string; isGuest?: boolean };
        message?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setError(data.message ?? 'İşlem tamamlanamadı. Bilgilerinizi kontrol edin.');
        setLoading(false);
        return;
      }

      await saveAuthToken(data.token, rememberMe);
      onAuthenticated(data.user);
    } catch {
      setError('Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async (resetExisting = false): Promise<void> => {
    setError(null);
    setLoading(true);
    try {
      if (resetExisting) {
        await clearAuthToken();
      }
      const res = await fetch(`${API_BASE}/auth/guest`, {
        method: 'POST',
      });
      const data = (await res.json()) as {
        token?: string;
        user?: { id: string; username: string; email: string; isGuest?: boolean };
      };
      if (res.ok && data.token && data.user) {
        await saveAuthToken(data.token, true);
        onAuthenticated(data.user);
        return;
      }
      // Offline fallback: generate unique isolated local guest ID
      const rand = Math.floor(1000 + Math.random() * 9000);
      const localId = `guest-${Date.now()}-${rand}`;
      await saveAuthToken(`local-guest-${localId}`, true);
      onAuthenticated({
        id: localId,
        username: `Menajer #${rand}`,
        email: `${localId}@guest.rewritefc.local`,
        isGuest: true,
      });
    } catch {
      const rand = Math.floor(1000 + Math.random() * 9000);
      const localId = `guest-${Date.now()}-${rand}`;
      await saveAuthToken(`local-guest-${localId}`, true);
      onAuthenticated({
        id: localId,
        username: `Menajer #${rand}`,
        email: `${localId}@guest.rewritefc.local`,
        isGuest: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.brandHeader}>
            <Image source={APP_LOGO} style={styles.brandLogo} resizeMode="cover" />
            <Text style={styles.brandTitle}>REWRITE FC</Text>
            <Text style={styles.brandSub}>Futbol Tarihini Yeniden Yaz</Text>
          </View>

          {/* Mode Switcher */}
          <View style={styles.segment}>
            <Pressable
              style={[styles.segBtn, mode === 'login' && styles.segBtnActive]}
              onPress={() => {
                setMode('login');
                setError(null);
              }}
            >
              <Text style={[styles.segText, mode === 'login' && styles.segTextActive]}>
                Giriş Yap
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segBtn, mode === 'register' && styles.segBtnActive]}
              onPress={() => {
                setMode('register');
                setError(null);
              }}
            >
              <Text style={[styles.segText, mode === 'register' && styles.segTextActive]}>
                Kayıt Ol
              </Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>
              {mode === 'login' ? 'E-posta veya Kullanıcı Adı' : 'E-posta Adresi'}
            </Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="menajer@rewritefc.com"
              placeholderTextColor={TOKENS.colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            {mode === 'register' && (
              <>
                <Text style={styles.label}>Kullanıcı Adı</Text>
                <TextInput
                  style={styles.input}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="teknikdirektor10"
                  placeholderTextColor={TOKENS.colors.textMuted}
                  autoCapitalize="none"
                />
              </>
            )}

            <Text style={styles.label}>Şifre</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={TOKENS.colors.textMuted}
              secureTextEntry
            />

            {/* Remember Me */}
            <Pressable
              style={styles.checkRow}
              onPress={() => setRememberMe((v) => !v)}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && <Text style={styles.checkMark}>✓</Text>}
              </View>
              <Text style={styles.checkLabel}>Beni Hatırla</Text>
            </Pressable>

            {/* KVKK / Community Guidelines */}
            {mode === 'register' && (
              <Pressable
                style={styles.checkRow}
                onPress={() => setAcceptTerms((v) => !v)}
              >
                <View style={[styles.checkbox, acceptTerms && styles.checkboxChecked]}>
                  {acceptTerms && <Text style={styles.checkMark}>✓</Text>}
                </View>
                <Text style={styles.checkLabel}>
                  KVKK Aydınlatma Metni ve Topluluk Kurallarını kabul ediyorum.
                </Text>
              </Pressable>
            )}

            {error !== null && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Pressable
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={() => void handleSubmit()}
              disabled={loading}
            >
              <Text style={styles.submitText}>
                {loading
                  ? 'İŞLENİYOR...'
                  : mode === 'login'
                    ? 'GİRİŞ YAP'
                    : 'HESAP OLUŞTUR'}
              </Text>
            </Pressable>

            {/* One-Tap Unique Guest / Demo Login */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>VEYA</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable
              style={[styles.guestBtn, loading && { opacity: 0.7 }]}
              onPress={() => void handleGuestLogin(false)}
              disabled={loading}
            >
              <Text style={styles.guestBtnText}>
                MİSAFİR DENEME GİRİŞİ (HIZLI BAŞLA)
              </Text>
            </Pressable>

            <Pressable
              style={styles.resetGuestBtn}
              onPress={() => void handleGuestLogin(true)}
              disabled={loading}
            >
              <Text style={styles.resetGuestText}>
                Yeni Misafir Hesabı Sıfırla
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: TOKENS.colors.bg,
  },
  container: {
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.md,
    justifyContent: 'center',
    flexGrow: 1,
  },
  brandHeader: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  brandLogo: {
    width: 84,
    height: 84,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.65)',
  },
  brandTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
  },
  brandSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
  },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: TOKENS.colors.emeraldBg,
  },
  segText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  segTextActive: {
    color: TOKENS.colors.emeraldSoft,
    fontWeight: '800',
  },
  card: {
    backgroundColor: TOKENS.colors.card,
    borderRadius: TOKENS.radius.card,
    borderWidth: 1,
    borderColor: TOKENS.colors.border,
    padding: TOKENS.spacing.md,
    gap: 10,
  },
  label: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    minHeight: 46,
    backgroundColor: TOKENS.colors.bg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    borderRadius: TOKENS.radius.sm,
    paddingHorizontal: 12,
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: TOKENS.colors.emerald,
    borderColor: TOKENS.colors.emerald,
  },
  checkMark: {
    color: '#062116',
    fontSize: 13,
    fontWeight: '900',
  },
  checkLabel: {
    flex: 1,
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
  },
  errorBox: {
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.danger,
  },
  errorText: {
    color: TOKENS.colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  submitBtn: {
    minHeight: 48,
    backgroundColor: TOKENS.colors.emerald,
    borderRadius: TOKENS.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitText: {
    color: '#062116',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: TOKENS.colors.border,
  },
  dividerText: {
    color: TOKENS.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  guestBtn: {
    minHeight: 46,
    borderRadius: TOKENS.radius.md,
    backgroundColor: TOKENS.colors.amberBg,
    borderWidth: 1,
    borderColor: TOKENS.colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestBtnText: {
    color: TOKENS.colors.amberSoft,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  resetGuestBtn: {
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetGuestText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
