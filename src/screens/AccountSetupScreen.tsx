import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../theme/layout';
import { ArrowLeft, Check, CheckCircle2, Eye, EyeOff, LockKeyhole } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { radius, spacing, dimensions } from '../theme/tokens';
import { signIn, signUp, signInWithGoogle, requestPasswordReset, sendVerificationEmail } from '../lib/auth-service';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { loadProfile, saveProfile } from '../lib/profile';
import { API_BASE_URL } from '../lib/api-client';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { BaseInput } from '../components/BaseInput';
import { BaseButton } from '../components/BaseButton';
import { GoogleIcon } from '../components/GoogleIcon';
import { Pill } from '../components/Pill';
import { friendlyAuthError } from '../lib/auth-errors';
import { FONT_ALIASES } from '../theme/typography';

type RetryAction = { kind: 'save' | 'load'; userId: string };

const OWNERSHIP_ERROR =
  'We could not confirm this profile belongs to your account. Please try again.';

export default function AccountSetupScreen({ navigation, route }: any) {
  const [mode, setMode] = useState<'signup' | 'signin'>(
    route?.params?.mode === 'signin' ? 'signin' : 'signup'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingVerify, setPendingVerify] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(false);
  const [serverFlags, setServerFlags] = useState<{ emailVerification: boolean; google: boolean }>({
    emailVerification: false,
    google: true,
  });
  // Synchronous guards: React state may not update before a second rapid tap.
  const submitting = useRef(false);
  const googleBusy = useRef(false);
  const resetBusyRef = useRef(false);
  const verifyBusyRef = useRef(false);
  // A failed save/load is retried against the existing session; it must never
  // create a second account or repeat the authentication request.
  const retryAction = useRef<RetryAction | null>(null);
  const accountUserId = useRef('');
  const pendingAssessmentSave = useRef(false);
  const { refetchSession, user: authUser } = useAuth();
  const { data } = useOnboarding();
  // Only a flow that came through the assessment can write its answers. A
  // normal sign-in on a shared device may still have another member's cached
  // answers, so mode alone is not proof of ownership.
  const assessmentSource = route?.params?.source === 'assessment';

  // A member who restarts the app while still unverified already has a valid
  // session. Skip the sign-in form and show the resend/continue state directly.
  useEffect(() => {
    if (route?.params?.source !== 'verification') return;
    if (!authUser || authUser.emailVerified !== false) return;
    setMode('signin');
    setEmail(authUser.email);
    setPendingVerify(authUser.email);
    setVerifyMsg('Please verify your email to continue. Open the link we sent you, then tap Continue.');
    accountUserId.current = authUser.id;
  }, [route?.params?.source, authUser?.id, authUser?.email, authUser?.emailVerified]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/health`);
        const j = await res.json();
        if (active) {
          setServerFlags({
            emailVerification: !!j.emailVerificationEnabled,
            google: j.googleSignInEnabled !== undefined ? !!j.googleSignInEnabled : true,
          });
        }
      } catch {
        // keep defaults
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const isSignUp = mode === 'signup';
  const passwordsMatch = !isSignUp || !confirmPassword || password === confirmPassword;
  const ready =
    email.trim().includes('@') &&
    password.length >= 8 &&
    (!isSignUp || (name.trim().length > 1 && password === confirmPassword && acceptedTerms));

  const hasAssessmentData = () =>
    Boolean(data.goal) ||
    Boolean(data.age) ||
    Boolean(data.sex) ||
    Boolean(data.height) ||
    Boolean(data.weight) ||
    (data.allergies?.length ?? 0) > 0 ||
    (data.dietaryPreferences?.length ?? 0) > 0;

  const goHome = () => {
    const root = navigation.getParent?.('Root') || navigation.getParent?.();
    if (root?.replace) {
      root.replace('Main');
    } else {
      navigation.navigate('NutritionProfile');
    }
  };

  const profileBelongsTo = (userId: string, res: any) => {
    if (!res?.user?.id || res.user.id !== userId) return false;
    if (res?.profile?.userId && res.profile.userId !== userId) return false;
    return true;
  };

  /** New-account registration only: save the assessment collected in this flow. */
  const saveAssessment = async (userId: string) => {
    try {
      const profile = await saveProfile(data);
      if (profile?.userId && profile.userId !== userId) {
        throw new Error(OWNERSHIP_ERROR);
      }
      retryAction.current = null;
      setErrorMessage('');
      navigation.navigate('NutritionProfile');
      return true;
    } catch (e: any) {
      if (e?.status === 401 || (e?.status === 403 && e?.code !== 'EMAIL_NOT_VERIFIED')) {
        retryAction.current = null;
        pendingAssessmentSave.current = false;
        setMode('signin');
        setErrorMessage('Your session expired — sign in again to save your nutrition profile.');
      } else {
        retryAction.current = { kind: 'save', userId };
        const message = e?.message
          ? friendlyAuthError(e.message)
          : 'Your account was created, but your nutrition profile could not be saved.';
        setErrorMessage(`${message} Tap "Continue to My Profile" to retry.`);
      }
      return false;
    }
  };

  /** Existing-account sign-in only: read and verify the saved profile. */
  const loadExistingProfile = async (userId: string) => {
    try {
      const res = await loadProfile();
      if (!profileBelongsTo(userId, res)) {
        throw new Error(OWNERSHIP_ERROR);
      }
      retryAction.current = null;
      setErrorMessage('');
      goHome();
      return true;
    } catch (e: any) {
      if (e?.status === 401 || (e?.status === 403 && e?.code !== 'EMAIL_NOT_VERIFIED')) {
        retryAction.current = null;
        setMode('signin');
        setErrorMessage('Your session expired — sign in again to continue.');
      } else {
        retryAction.current = { kind: 'load', userId };
        const message = e?.message
          ? friendlyAuthError(e.message)
          : 'Signed in, but your saved profile could not be loaded.';
        setErrorMessage(`${message} Tap "Sign In & Continue" to retry.`);
      }
      return false;
    }
  };

  /** Shared tail after auth succeeds. Sign-in reads; registration may save. */
  const finishAccount = async (userId: string, saveAssessmentData: boolean) => {
    const sessionResult = await refetchSession();
    const verified = sessionResult?.user?.emailVerified !== false;
    if (!verified) {
      setPendingVerify(sessionResult?.user?.email || email.trim().toLowerCase());
      setVerifyMsg('Please verify your email to continue. Open the link we sent you, then tap Continue.');
      return false;
    }
    if (saveAssessmentData) {
      return saveAssessment(userId);
    }
    return loadExistingProfile(userId);
  };

  const finishGoogleAccount = async (userId: string, isNewUser: boolean) => {
    await refetchSession();
    const shouldSave =
      isSignUp && isNewUser && assessmentSource && hasAssessmentData();
    if (shouldSave) {
      return saveAssessment(userId);
    }
    return loadExistingProfile(userId);
  };

  /** Reuse the existing session instead of repeating authentication. */
  const retryPending = async () => {
    const pending = retryAction.current;
    if (!pending || submitting.current || pendingVerify) return false;
    submitting.current = true;
    setLoading(true);
    setErrorMessage('');
    try {
      if (pending.kind === 'save') {
        return await saveAssessment(pending.userId);
      }
      return await loadExistingProfile(pending.userId);
    } catch (err: any) {
      setErrorMessage(friendlyAuthError(err?.message));
      return false;
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting.current || pendingVerify) return;
    if (retryAction.current) {
      await retryPending();
      return;
    }
    if (isSignUp && password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    if (!ready) return;
    submitting.current = true;
    setLoading(true);
    setErrorMessage('');

    try {
      if (isSignUp) {
        const res = await signUp(name.trim(), email.trim().toLowerCase(), password);
        accountUserId.current = res.user.id;
        const saveAssessmentData = assessmentSource && hasAssessmentData();
        pendingAssessmentSave.current = saveAssessmentData;
        retryAction.current = saveAssessmentData
          ? { kind: 'save', userId: res.user.id }
          : null;
        if (serverFlags.emailVerification || res.verificationEmailSent) {
          setPendingVerify(email.trim().toLowerCase());
          return;
        }
        await finishAccount(res.user.id, saveAssessmentData);
      } else {
        const res = await signIn(email.trim().toLowerCase(), password);
        accountUserId.current = res.user.id;
        pendingAssessmentSave.current = false;
        retryAction.current = null;
        await finishAccount(res.user.id, false);
      }
    } catch (err: any) {
      setErrorMessage(friendlyAuthError(err?.message));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const onForgotPassword = async () => {
    const em = email.trim().toLowerCase();
    if (!em.includes('@')) {
      setErrorMessage('Enter your email address above first, then tap Forgot password.');
      return;
    }
    if (resetBusy || resetCooldown || resetBusyRef.current) return;
    resetBusyRef.current = true;
    setResetBusy(true);
    setErrorMessage('');
    setResetMsg('');
    try {
      const res = await requestPasswordReset(em);
      if (!res?.success && !res?.status) {
        setErrorMessage('Could not reach the server — try again.');
      } else {
        setResetMsg(
          `If an account exists for ${em}, a reset link is on its way (valid 1 hour). Check your spam folder too.`
        );
        setResetCooldown(true);
        setTimeout(() => setResetCooldown(false), 60000);
      }
    } catch (e: any) {
      setErrorMessage(friendlyAuthError(e?.message) || 'Could not reach the server — try again.');
    } finally {
      resetBusyRef.current = false;
      setResetBusy(false);
    }
  };

  const resendVerification = async () => {
    if (!pendingVerify || verifyBusy || verifyCooldown || verifyBusyRef.current) return;
    verifyBusyRef.current = true;
    setVerifyBusy(true);
    setVerifyMsg('');
    try {
      const res = await sendVerificationEmail(pendingVerify, '/verify-email');
      if (res?.alreadyVerified) {
        setVerifyMsg('This email is already verified! Tap Continue below.');
      } else if (res?.success || res?.status) {
        setVerifyMsg('Sent again — open the link in that email to verify your account.');
        setVerifyCooldown(true);
        setTimeout(() => setVerifyCooldown(false), 60000);
      } else {
        setVerifyMsg('Could not send verification email — try again.');
      }
    } catch (e: any) {
      setVerifyMsg(friendlyAuthError(e?.message));
    } finally {
      verifyBusyRef.current = false;
      setVerifyBusy(false);
    }
  };

  const continueAfterVerify = async () => {
    if (submitting.current) return;
    const userId = accountUserId.current;
    if (!userId) {
      setPendingVerify(null);
      setMode('signin');
      setErrorMessage('Your session could not be confirmed. Please sign in again.');
      return;
    }
    setPendingVerify(null);
    submitting.current = true;
    setLoading(true);
    setErrorMessage('');
    try {
      await finishAccount(userId, pendingAssessmentSave.current);
    } catch (err: any) {
      setErrorMessage(friendlyAuthError(err?.message));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const onGoogleSignIn = async () => {
    if (loading || googleBusy.current || submitting.current) return;
    googleBusy.current = true;
    retryAction.current = null;
    accountUserId.current = '';
    pendingAssessmentSave.current = false;
    setErrorMessage('');
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result.cancelled) return;
      if (result.user) {
        accountUserId.current = result.user.id;
        await finishGoogleAccount(result.user.id, Boolean(result.isNewUser));
      } else {
        setErrorMessage('Google sign-in did not complete — please try again.');
      }
    } catch (e: any) {
      setErrorMessage(friendlyAuthError(e?.message));
    } finally {
      googleBusy.current = false;
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={s.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScreenContainer keyboardShouldPersistTaps="handled">
          <ScreenHeader eyebrow="TRUE DIET" title={isSignUp ? 'Create Your Account' : 'Welcome Back'} onBack={() => navigation.goBack()} />

        {/* Mode switcher */}
        <View style={s.modeTabs} accessibilityRole="tablist" accessibilityLabel="Account mode">
          <Pressable
            onPress={() => {
              if (!isSignUp) {
                setMode('signup');
                retryAction.current = null;
                accountUserId.current = '';
                pendingAssessmentSave.current = false;
                setPendingVerify(null);
                setVerifyMsg('');
              }
              setErrorMessage('');
            }}
            style={[s.modeTab, isSignUp && s.modeTabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSignUp }}
          >
            <Text style={[s.modeTabText, isSignUp && s.modeTabTextActive]}>Create Account</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (isSignUp) {
                setMode('signin');
                retryAction.current = null;
                accountUserId.current = '';
                pendingAssessmentSave.current = false;
                setPendingVerify(null);
                setVerifyMsg('');
              }
              setErrorMessage('');
            }}
            style={[s.modeTab, !isSignUp && s.modeTabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: !isSignUp }}
          >
            <Text style={[s.modeTabText, !isSignUp && s.modeTabTextActive]}>Sign In</Text>
          </Pressable>
        </View>

        <Text style={s.subtitle}>
          {isSignUp
            ? 'Create your secure True Diet account to keep your learning, preferences, and progress in one place.'
            : 'Log in with your existing account to sync your nutrition goals.'}
        </Text>

        {errorMessage ? (
          <View style={s.errorBox} accessible accessibilityRole="alert">
            <Text style={s.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {resetMsg ? (
          <View style={s.successBox} accessible accessibilityLiveRegion="polite">
            <Text style={s.successText}>{resetMsg}</Text>
          </View>
        ) : null}

        {pendingVerify ? (
          <View style={s.verifyBox}>
            <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
              <CheckCircle2 size={34} color={colors.green} />
            </View>
            <Text style={s.verifyTitle}>Confirm your email</Text>
            <Text style={s.verifyText}>
              We sent a verification link to{' '}
              <Text style={s.verifyEmail}>{pendingVerify}</Text>. Open it to
              verify your account — check spam if you don't see it.
            </Text>
            {verifyMsg ? <Text style={s.verifyMsg}>{verifyMsg}</Text> : null}
            <BaseButton
              onPress={continueAfterVerify}
              disabled={loading}
              accessibilityLabel="Continue after email verification"
              style={s.verifyPrimaryButton}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={s.buttonText}>Continue</Text>
              )}
            </BaseButton>
            <Pressable
              style={[s.verifySecondaryButton, (verifyBusy || verifyCooldown) && s.verifySecondaryDisabled]}
              disabled={verifyBusy || verifyCooldown}
              onPress={resendVerification}
              accessibilityRole="button"
              accessibilityLabel={
                verifyBusy
                  ? 'Sending confirmation email'
                  : verifyCooldown
                    ? 'Resend available in a minute'
                    : 'Resend confirmation email'
              }
            >
              <Text style={s.verifySecondaryText}>
                {verifyBusy
                  ? 'Sending…'
                  : verifyCooldown
                    ? 'Resend available in a minute'
                    : 'Resend confirmation email'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setPendingVerify(null);
                setVerifyMsg('');
                setErrorMessage('');
              }}
              hitSlop={10}
              style={s.verifyBackLink}
              accessibilityRole="button"
              accessibilityLabel="Back to form"
            >
              <Text style={s.skip}>Back to form</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.formSection}>
            {isSignUp && (
              <View style={s.nameField}>
                <Text style={s.label}>Full name</Text>
                <BaseInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Full name"
                  autoComplete="name"
                  textContentType="name"
                />
              </View>
            )}

            <Text style={s.label}>Email address</Text>
            <BaseInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="Email address"
              autoComplete="email"
              textContentType="emailAddress"
            />

            <Text style={s.label}>Password (minimum 8 characters)</Text>
            <View style={s.passwordRow}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={isSignUp ? 'password-new' : 'password'}
                textContentType={isSignUp ? 'newPassword' : 'password'}
                accessibilityLabel="Password (minimum 8 characters)"
                style={s.passwordInput}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={s.eyeButton}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                  {showPassword ? (
                    <EyeOff size={19} color={colors.muted} />
                  ) : (
                    <Eye size={19} color={colors.muted} />
                  )}
                </View>
              </Pressable>
            </View>

            {isSignUp ? (
              <>
                <Text style={s.label}>Confirm password</Text>
                <BaseInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Repeat password"
                  placeholderTextColor={colors.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password-new"
                  textContentType="newPassword"
                  accessibilityLabel="Confirm password"
                  style={!passwordsMatch ? { ...s.input, borderColor: colors.red } : s.input}
                />
                {!passwordsMatch ? (
                  <Text style={s.mismatchText}>Passwords do not match.</Text>
                ) : null}

                <Pressable
                  style={s.termsRow}
                  onPress={() => setAcceptedTerms((v) => !v)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: acceptedTerms }}
                  accessibilityLabel="I agree to True Diet’s Terms of Use and Privacy Policy (educational guidance, not medical advice)."
                  accessibilityHint="Toggles acceptance of the Terms of Use and Privacy Policy."
                >
                  <View style={[s.checkbox, acceptedTerms && s.checkboxOn]}>
                    {acceptedTerms ? (
                      <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                        <Check size={14} color="#fff" />
                      </View>
                    ) : null}
                  </View>
                  <Text style={s.termsText}>
                    I agree to True Diet’s Terms of Use and Privacy Policy (educational guidance, not medical advice).
                  </Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={onForgotPassword}
                disabled={resetBusy}
                hitSlop={8}
                style={s.forgotRow}
                accessibilityRole="link"
                accessibilityLabel={
                  resetBusy
                    ? 'Sending password reset link'
                    : resetCooldown
                      ? 'Password reset link sent'
                      : 'Forgot password?'
                }
              >
                <Text style={[s.forgotText, resetCooldown && s.forgotSent]}>
                  {resetBusy
                    ? 'Sending reset…'
                    : resetCooldown
                      ? 'Reset link sent ✓'
                      : 'Forgot password?'}
                </Text>
              </Pressable>
            )}

            <View style={s.trust}>
              <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                <LockKeyhole size={18} color={colors.deepTeal} />
              </View>
              <Text style={s.trustText}>
                Your password is hashed before storage and your sign-in stays on this device.
              </Text>
            </View>

            {isSignUp && (
              <View style={s.benefits}>
                {[
                  'Save your personalized nutrition profile',
                  'Keep your learning and tools together',
                  'Update your preferences any time',
                ].map((item) => (
                  <View key={item} style={s.benefit}>
                    <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                      <CheckCircle2 size={18} color={colors.green} />
                    </View>
                    <Text style={s.benefitText}>{item}</Text>
                  </View>
                ))}
              </View>
            )}

            <BaseButton
              onPress={handleSubmit}
              disabled={!ready || loading}
              accessibilityLabel={isSignUp ? 'Continue to My Profile' : 'Sign In & Continue'}
              style={s.button}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={s.buttonText}>
                  {isSignUp ? 'Continue to My Profile' : 'Sign In & Continue'}
                </Text>
              )}
            </BaseButton>

            {serverFlags.google ? (
              <View style={s.googleContainer}>
                <View style={s.divider}>
                  <View style={s.dividerLine} />
                  <Text style={s.dividerText}>or</Text>
                  <View style={s.dividerLine} />
                </View>
                <BaseButton
                  onPress={onGoogleSignIn}
                  disabled={loading}
                  accessibilityLabel={
                    loading
                      ? 'Opening Google'
                      : isSignUp
                        ? 'Sign up with Google'
                        : 'Continue with Google'
                  }
                  variant="ghost"
                  style={s.googleButton}
                >
                  <View style={s.googleButtonContent}>
                    <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                      <GoogleIcon size={18} />
                    </View>
                    <Text style={s.googleButtonText}>
                      {loading ? 'Opening Google…' : isSignUp ? 'Sign up with Google' : 'Continue with Google'}
                    </Text>
                  </View>
                </BaseButton>
              </View>
            ) : null}

            <Pressable
              onPress={() => navigation.navigate('Welcome')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Back to welcome"
            >
              <Text style={s.skip}>Back to welcome</Text>
            </Pressable>
          </View>
        )}
        </ScreenContainer>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  kav: {
    flex: 1,
    width: '100%',
  },
  subtitle: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: colors.softBlue,
    borderRadius: radius.md,
    padding: 4,
    marginTop: spacing.md,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  modeTabActive: {
    backgroundColor: colors.surface,
  },
  modeTabText: {
    fontFamily: FONT_ALIASES.sofia[600],
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modeTabTextActive: {
    fontFamily: FONT_ALIASES.sofia[700],
    color: colors.deepTeal,
    fontWeight: '700',
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  googleButtonText: {
    fontFamily: FONT_ALIASES.sofia[700],
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
  },
  successBox: {
    backgroundColor: '#E7F6EE',
    borderWidth: 1,
    borderColor: '#BFE6CE',
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  successText: {
    color: '#136C43',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
  },
  verifyBox: {
    alignItems: 'center',
    backgroundColor: colors.softBlue,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  verifyTitle: {
    fontFamily: FONT_ALIASES.pliant[700],
    fontSize: 19,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  verifyText: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  verifyEmail: {
    fontFamily: FONT_ALIASES.sofia[700],
    fontWeight: '700',
    color: colors.text,
  },
  verifyMsg: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 12,
    lineHeight: 18,
    color: '#136C43',
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  verifyPrimaryButton: {
    width: '100%',
    borderRadius: radius.lg,
    backgroundColor: colors.deepTeal,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  verifySecondaryButton: {
    minHeight: dimensions.buttonHeightSmall,
    paddingVertical: spacing.sm,
    width: '100%',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.deepTeal,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  verifySecondaryDisabled: {
    opacity: 0.55,
  },
  verifySecondaryText: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 14,
    fontWeight: '700',
    color: colors.deepTeal,
    flexShrink: 1,
    textAlign: 'center',
  },
  verifyBackLink: {
    marginTop: spacing.xs,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
    paddingVertical: spacing.xs,
  },
  forgotText: {
    fontFamily: FONT_ALIASES.chivo[700],
    fontSize: 13,
    fontWeight: '700',
    color: colors.deepTeal,
  },
  forgotSent: {
    color: '#136C43',
  },
  mismatchText: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 12,
    color: colors.red,
    marginTop: spacing.xs,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  checkboxOn: {
    backgroundColor: colors.deepTeal,
  },
  termsText: {
    flex: 1,
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 12,
    color: colors.muted,
  },
  googleContainer: {
    marginTop: spacing.sm,
  },
  label: {
    fontFamily: FONT_ALIASES.sofia[700],
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  passwordRow: {
    minHeight: dimensions.inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingLeft: 14,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    minHeight: dimensions.inputHeight - 2,
    paddingVertical: 6,
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 14,
    color: colors.text,
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trust: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.softBlue,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  trustText: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 12,
    lineHeight: 18,
    color: colors.deepTeal,
    flex: 1,
  },
  benefits: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  benefit: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  benefitText: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 13,
    color: colors.text,
  },
  skip: {
    fontFamily: FONT_ALIASES.sofia[700],
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.deepTeal,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  button: {
    height: dimensions.buttonHeight,
    borderRadius: radius.lg,
    backgroundColor: colors.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontFamily: FONT_ALIASES.sofia[700],
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  googleButton: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    flex: 1,
    padding: 20,
    paddingTop: 16,
  },
  formSection: { width: '100%', alignSelf: 'stretch' },
  nameField: { width: '100%', marginBottom: 2 },
  input: {
    height: dimensions.inputHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 14,
    color: colors.text,
  },
});
