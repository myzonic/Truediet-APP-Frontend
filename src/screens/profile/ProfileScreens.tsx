import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import {
  Activity,
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Download,
  Edit3,
  FileText,
  GraduationCap,
  Heart,
  HeartHandshake,
  Info,
  LockKeyhole,
  LogOut,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  Utensils,
  Video,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { Pill, PillGroup } from '../../components/Pill';
import { ScreenContainer } from '../../components/ScreenContainer';
import { dimensions, radius, spacing } from '../../theme/tokens';
import { useLayoutMetrics } from '../../theme/responsive';
import { loadProfile, saveProfile } from '../../lib/profile';
import { loadSavedContentState, unsaveContent } from '../../lib/content';
import { validateNutritionProfile } from '../../lib/profileValidation';
import { loadPlans, loadPlan, loadSubscription, startPortal, Plan } from '../../lib/subscription';
import { formatPlanPrice, planIntervalLabel, isMembershipPlan, membershipAction, describeCurrentTier, packageLabel, sortPackages } from '../../lib/planPricing';
import { loadPreferences, savePreferences } from '../../lib/preferences';
import { deleteAccount, exportAccountData } from '../../lib/account';
import { updateName } from '../../lib/auth-service';
import { apiFetch } from '../../lib/api-client';
import { useAuth } from '../../context/AuthContext';
import { useOnboarding } from '../../context/OnboardingContext';
import { FONT_ALIASES } from '../../theme/typography';

const GOALS = [
  'Lose weight',
  'Maintain weight',
  'Gain weight',
  'Build muscle',
  'Improve overall health',
  'Manage a health condition',
  'Understand nutrition better',
];
const SEXES = ['Female', 'Male', 'Prefer not to say'];

function Page({ navigation, children }: { navigation: any; children: React.ReactNode }) {
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={s.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenContainer keyboardShouldPersistTaps="handled">
          <Pressable
            style={s.back}
            onPress={() => navigation.goBack()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
          >
            <ArrowLeft size={22} color={colors.text} />
          </Pressable>
          {children}
        </ScreenContainer>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Head({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <>
      <Text style={s.eyebrow}>{eyebrow}</Text>
      <Text style={s.title} accessibilityRole="header">{title}</Text>
      <Text style={s.copy}>{copy}</Text>
    </>
  );
}

function Row({
  icon: Icon,
  title,
  subtitle,
  onPress,
  danger,
}: {
  icon?: any;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  const body = (
    <>
      {Icon ? (
        <View style={[s.itemIcon, danger && { backgroundColor: '#FEE2E2' }]}>
          <Icon size={19} color={danger ? colors.red : colors.deepTeal} />
        </View>
      ) : null}
      <View style={s.itemCopy}>
        <Text style={[s.itemTitle, danger && { color: colors.red }]}>{title}</Text>
        {subtitle ? <Text style={s.itemSub}>{subtitle}</Text> : null}
      </View>
      {onPress ? <ChevronRight size={19} color={colors.muted} /> : null}
    </>
  );
  if (!onPress) return <View style={s.item}>{body}</View>;
  return (
    <Pressable
      style={s.item}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
    >
      {body}
    </Pressable>
  );
}

function Toggle({
  label,
  subtitle,
  value,
  onChange,
}: {
  label: string;
  subtitle?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={s.toggleRow}>
      <View style={s.itemCopy}>
        <Text style={s.itemTitle}>{label}</Text>
        {subtitle ? <Text style={s.itemSub}>{subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.lime }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

function Tags({ items, onRemove }: { items: string[]; onRemove: (v: string) => void }) {
  if (!items.length) return <Text style={s.hint}>None added yet.</Text>;
  return (
    <PillGroup style={{ marginTop: 8 }}>
      {items.map((x) => (
        <Pill key={x} label={x} tone="green" onRemove={() => onRemove(x)} />
      ))}
    </PillGroup>
  );
}

export function NutritionProfileSettingsScreen({ navigation }: any) {
  const { user, refetchSession } = useAuth();
  const { data, updateData } = useOnboarding();
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [goal, setGoal] = useState(data.goal);
  const [sex, setSex] = useState(data.sex);
  const [age, setAge] = useState(data.age);
  const [height, setHeight] = useState(data.height);
  const [weight, setWeight] = useState(data.weight);
  const [allergies, setAllergies] = useState<string[]>(data.allergies || []);
  const [prefs, setPrefs] = useState<string[]>(data.dietaryPreferences || []);
  const [newAllergy, setNewAllergy] = useState('');
  const [newPref, setNewPref] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [errorStatus, setErrorStatus] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [validation, setValidation] = useState<Record<string, string>>({});
  const { columnsFor, gridItemWidth, gutter } = useLayoutMetrics();
  const fieldCols = columnsFor(3, 96);
  const fieldWidth = gridItemWidth(fieldCols);
  const lastFieldStyle =
    fieldCols === 2
      ? { width: '100%' as const, flex: 0, flexBasis: 'auto' as const, flexGrow: 0 }
      : { width: fieldWidth, flex: 0, flexBasis: 'auto', flexGrow: 0, minWidth: 0 };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError('');
    (async () => {
      try {
        const r = await loadProfile();
        const p = r?.profile;
        if (!active) return;
        if (p) {
          if (p.displayName) setDisplayName(p.displayName);
          setGoal(p.goal || '');
          setSex(p.sex || '');
          setAge(p.age || '');
          setHeight(p.height || '');
          setWeight(p.weight || '');
          setAllergies(Array.isArray(p.allergies) ? p.allergies : []);
          setPrefs(Array.isArray(p.dietaryPreferences) ? p.dietaryPreferences : []);
        }
        // A re-load (after cancel or retry) always shows the server values
        // again, never stale local edits.
        setEditing(false);
      } catch (e: any) {
        // Never present the onboarding cache as if the server had answered.
        if (active) setLoadError(e?.message || 'Could not load your profile.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id, reloadKey]);

  const add = (value: string, list: string[], setList: (x: string[]) => void, clear: () => void) => {
    const t = value.trim();
    if (!t || list.includes(t)) {
      clear();
      return;
    }
    setList([...list, t]);
    clear();
  };

  const clearError = (key: string) =>
    setValidation((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const cancelEdit = () => {
    setEditing(false);
    setValidation({});
    setStatus('');
    setErrorStatus('');
    // Re-sync from the server so discarded edits never linger.
    setReloadKey((k) => k + 1);
  };

  const save = async () => {
    if (saving) return;
    const problems = validateNutritionProfile({ displayName, age, height, weight });
    setValidation(problems);
    if (Object.keys(problems).length) {
      // Inline validation only: nothing is written while values are invalid.
      return;
    }
    setSaving(true);
    setStatus('');
    setErrorStatus('');
    const payload = {
      displayName: displayName.trim() || undefined,
      goal,
      sex,
      age,
      height,
      weight,
      allergies,
      dietaryPreferences: prefs,
      isAssessmentComplete: true,
    };
    updateData(payload);
    try {
      await saveProfile(payload);
      if (displayName.trim() && displayName.trim() !== user?.name) {
        try {
          await updateName(displayName.trim());
          await refetchSession();
        } catch (e: any) {
          // The profile itself saved, but the name did not change on the
          // account. Say so instead of reporting a full success.
          setErrorStatus(
            e?.message || 'Your profile was saved, but your display name could not be updated.'
          );
          return;
        }
      }
      setStatus('Your profile and nutrition preferences have been saved.');
      setEditing(false);
    } catch (e: any) {
      setErrorStatus(e?.message || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="NUTRITION PROFILE"
        title="Personalization you control."
        copy="Update goals, dietary preferences, and allergy or intolerance considerations when your needs change."
      />
      {loading ? <Text style={s.hint}>Loading your profile…</Text> : null}
      {!loading && !user ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>Sign in to update your nutrition profile.</Text>
          <Pressable
            style={s.retryLink}
            onPress={() => navigation.navigate('Login')}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
          >
            <Text style={s.ctaGhostText}>Sign In</Text>
          </Pressable>
        </View>
      ) : null}
      {loadError ? (
        <View style={s.empty} accessibilityRole="alert">
          <Text style={s.emptyTitle}>We couldn't load your profile.</Text>
          <Text style={s.emptyCopy}>Please check your connection and try again.</Text>
          <Pressable
            style={s.retryLink}
            onPress={() => setReloadKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Try again to load your profile"
          >
            <Text style={s.ctaGhostText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {user && !loading && !loadError && !editing ? (
        <>
          <Text style={s.section}>Personal Information</Text>
          <View style={s.fieldBlock}>
            <Text style={s.label}>Full Name</Text>
            <Text style={s.valueText}>{displayName || user?.name || 'Not set'}</Text>
          </View>
          <Text style={s.section}>Your Nutrition Goals</Text>
          <Text style={s.valueText}>{goal || 'Not set'}</Text>
          <Text style={s.section}>Biological Sex</Text>
          <Text style={s.valueText}>{sex || 'Not set'}</Text>
          <Text style={s.section}>Age · Height · Weight</Text>
          <Text style={s.valueText}>
            {[age ? `${age} years` : '', height, weight].filter(Boolean).join(' · ') || 'Not set'}
          </Text>
          <Text style={s.section}>Allergies & Intolerances</Text>
          <Text style={s.valueText}>{allergies.length ? allergies.join(', ') : 'None added'}</Text>
          <Text style={s.section}>Dietary Preferences</Text>
          <Text style={s.valueText}>{prefs.length ? prefs.join(', ') : 'None added'}</Text>
        </>
      ) : null}
      {user && !loading && !loadError && editing ? (<>
      <Text style={s.section}>Personal Information</Text>
      <View style={s.fieldBlock}>
        <Text style={s.label}>Full Name</Text>
        <TextInput
          value={displayName}
          onChangeText={(v) => { setDisplayName(v); clearError('displayName'); }}
          placeholder="Your full name"
          placeholderTextColor={colors.muted}
          style={s.input}
          accessibilityLabel="Full name"
        />
        {validation.displayName ? <Text style={s.error}>{validation.displayName}</Text> : null}
      </View>

      <Text style={s.section}>Your Nutrition Goals</Text>
      <PillGroup>
        {GOALS.map((g) => (
          <Pill key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />
        ))}
      </PillGroup>

      <Text style={s.section}>Biological Sex</Text>
      <PillGroup>
        {SEXES.map((x) => (
          <Pill key={x} label={x} selected={sex === x} onPress={() => setSex(x)} />
        ))}
      </PillGroup>

      <View style={[s.fieldRow,{ gap: gutter }]}>
        <View style={[s.fieldCol,{ width: fieldWidth, flex: 0, flexBasis: 'auto', flexGrow: 0, minWidth: 0 }]}>
          <Text style={s.label}>Age</Text>
          <TextInput
            value={age}
            onChangeText={(v) => { setAge(v); clearError('age'); }}
            placeholder="e.g. 34"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            style={s.input}
            accessibilityLabel="Age"
          />
          {validation.age ? <Text style={s.error}>{validation.age}</Text> : null}
        </View>
        <View style={[s.fieldCol,{ width: fieldWidth, flex: 0, flexBasis: 'auto', flexGrow: 0, minWidth: 0 }]}>
          <Text style={s.label}>Height</Text>
          <TextInput
            value={height}
            onChangeText={(v) => { setHeight(v); clearError('height'); }}
            placeholder="e.g. 168 cm"
            placeholderTextColor={colors.muted}
            style={s.input}
            accessibilityLabel="Height"
          />
          {validation.height ? <Text style={s.error}>{validation.height}</Text> : null}
        </View>
        <View style={[s.fieldCol, lastFieldStyle]}>
          <Text style={s.label}>Weight</Text>
          <TextInput
            value={weight}
            onChangeText={(v) => { setWeight(v); clearError('weight'); }}
            placeholder="e.g. 72 kg"
            placeholderTextColor={colors.muted}
            style={s.input}
            accessibilityLabel="Weight"
          />
          {validation.weight ? <Text style={s.error}>{validation.weight}</Text> : null}
        </View>
      </View>

      <Text style={s.section}>Allergies & Intolerances</Text>
      <Tags items={allergies} onRemove={(v) => setAllergies(allergies.filter((x) => x !== v))} />
      <View style={s.addRow}>
        <TextInput
          value={newAllergy}
          onChangeText={setNewAllergy}
          placeholder="Add an allergy or intolerance"
          placeholderTextColor={colors.muted}
          style={[s.input, s.addInput]}
          onSubmitEditing={() => add(newAllergy, allergies, setAllergies, () => setNewAllergy(''))}
          accessibilityLabel="New allergy or intolerance"
        />
        <Pressable
          style={s.addBtn}
          onPress={() => add(newAllergy, allergies, setAllergies, () => setNewAllergy(''))}
          accessibilityRole="button"
          accessibilityLabel="Add allergy"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>

      <Text style={s.section}>Dietary Preferences</Text>
      <Tags items={prefs} onRemove={(v) => setPrefs(prefs.filter((x) => x !== v))} />
      <View style={s.addRow}>
        <TextInput
          value={newPref}
          onChangeText={setNewPref}
          placeholder="Add a dietary preference (e.g. Mediterranean)"
          placeholderTextColor={colors.muted}
          style={[s.input, s.addInput]}
          onSubmitEditing={() => add(newPref, prefs, setPrefs, () => setNewPref(''))}
          accessibilityLabel="New dietary preference"
        />
        <Pressable
          style={s.addBtn}
          onPress={() => add(newPref, prefs, setPrefs, () => setNewPref(''))}
          accessibilityRole="button"
          accessibilityLabel="Add preference"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>
      </>) : null}

      <View style={s.notice}>
        <ShieldCheck size={18} color={colors.deepTeal} />
        <Text style={s.noticeText}>
          True Diet provides general nutrition education, not medical diagnosis or medical nutrition therapy.
        </Text>
      </View>

      {status ? <Text style={s.saved}>{status}</Text> : null}
      {errorStatus ? <Text style={s.error}>{errorStatus}</Text> : null}

      {user && !loading && !loadError ? (
        <Pressable
          style={[s.cta, saving && s.ctaDisabled]}
          disabled={saving}
          onPress={editing ? save : () => setEditing(true)}
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Save Changes' : 'Edit Personalization'}
        >
          <Text style={s.ctaText}>{editing ? (saving ? 'Saving…' : 'Save Changes') : 'Edit Personalization'}</Text>
        </Pressable>
      ) : null}
      {editing ? (
        <Pressable
          style={s.ctaGhost}
          onPress={cancelEdit}
          accessibilityRole="button"
          accessibilityLabel="Cancel editing"
        >
          <Text style={s.ctaGhostText}>Cancel</Text>
        </Pressable>
      ) : null}
    </Page>
  );
}

const DEFAULT_NOTIF: Record<string, boolean> = {
  push: true,
  messages: true,
  appointments: true,
  webinars: true,
  content: false,
  tracking: false,
  media: false,
  security: true,
};
const DEFAULT_ACCESS: Record<string, boolean> = { largerText: false, reduceMotion: false };

export function SettingsScreen({ navigation, route }: any) {
  const { user, signOutUser, signOutAllDevices, refetchSession } = useAuth();
  const [notif, setNotif] = useState<Record<string, boolean>>(DEFAULT_NOTIF);
  const [access, setAccess] = useState<Record<string, boolean>>(DEFAULT_ACCESS);
  const [note, setNote] = useState('');
  // Distinguishes a success message from a failure so failures are never
  // rendered with the green "saved" styling.
  const [noteError, setNoteError] = useState(false);
  const [pwOpen, setPwOpen] = useState(Boolean(route?.params?.openPassword));
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');
  const [nameBusy, setNameBusy] = useState(false);
  const [signOutAllBusy, setSignOutAllBusy] = useState(false);

  const saveDisplayName = async () => {
    const trimmed = newName.trim();
    if (trimmed.length < 2 || nameBusy) return;
    setNameBusy(true);
    try {
      await updateName(trimmed);
      await refetchSession();
      setEditNameOpen(false);
      setNoteError(false);
      setNote('Account name updated.');
    } catch (e: any) {
      setNoteError(true);
      setNote(e?.message || 'Could not update name.');
    } finally {
      setNameBusy(false);
    }
  };

  const changePassword = async () => {
    if (pwBusy) return;
    setPwError('');
    setPwMsg('');
    if (newPw.length < 8) {
      setPwError('Choose a new password with at least 8 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('The new passwords do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const res: any = await apiFetch<{ success: boolean }>('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword: currentPw, newPassword: newPw },
      });
      if (!res?.success) {
        setPwError('Could not change your password. Please try again.');
        return;
      }
      setPwMsg('Password updated. Other devices have been signed out.');
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwOpen(false);
      await refetchSession();
    } catch (e: any) {
      setPwError(e?.message || 'Could not reach the server. Please try again.');
    } finally {
      setPwBusy(false);
    }
  };

  const [prefLoading, setPrefLoading] = useState(true);
  const [prefLoadError, setPrefLoadError] = useState('');
  const [prefReloadKey, setPrefReloadKey] = useState(0);
  useEffect(() => {
    if (!user) {
      setPrefLoading(false);
      return;
    }
    let active = true;
    setPrefLoading(true);
    setPrefLoadError('');
    (async () => {
      try {
        const p = await loadPreferences();
        if (!active) return;
        setNotif({ ...DEFAULT_NOTIF, ...p.notifications });
        setAccess({ ...DEFAULT_ACCESS, ...p.accessibility });
      } catch (e: any) {
        // Never present the defaults as if they were the saved settings.
        if (active) setPrefLoadError(e?.message || 'Could not load your settings.');
      } finally {
        if (active) setPrefLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id, prefReloadKey]);

  const persist = async (
    apply: (updater: (current: Record<string, boolean>) => Record<string, boolean>) => void,
    key: string,
    prevValue: boolean,
    nextNotif: Record<string, boolean>,
    nextAccess: Record<string, boolean>
  ) => {
    try {
      await savePreferences({ notifications: nextNotif, accessibility: nextAccess });
      setNoteError(false);
      setNote('Preferences saved.');
    } catch (e: any) {
      // Optimistic toggle failed: roll back only this setting and say so.
      apply((current) => ({ ...current, [key]: prevValue }));
      setNoteError(true);
      setNote(e?.message || 'Could not save your preferences. Please try again.');
    }
  };
  const setN = (k: string) => (v: boolean) => {
    const prevValue = Boolean(notif[k]);
    const next = { ...notif, [k]: v };
    setNotif(next);
    persist(setNotif, k, prevValue, next, access);
  };
  const setA = (k: string) => (v: boolean) => {
    const prevValue = Boolean(access[k]);
    const next = { ...access, [k]: v };
    setAccess(next);
    persist(setAccess, k, prevValue, notif, next);
  };

  const signOut = () => {
    Alert.alert('Sign out', 'Sign out of True Diet on this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOutUser();
          navigation.getParent('Root')?.replace('Onboarding');
        },
      },
    ]);
  };

  const signOutAllConfirm = () =>
    Alert.alert(
      'Sign out of all devices',
      'This revokes every session, including this device. You will need to sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out Everywhere',
          style: 'destructive',
          onPress: async () => {
            // Duplicate-submission guard.
            if (signOutAllBusy) return;
            setSignOutAllBusy(true);
            try {
              // The server revokes the sessions first; local state is cleared
              // only after it confirms.
              await signOutAllDevices();
              navigation.getParent('Root')?.replace('Onboarding');
            } catch (e: any) {
              // Never claim the sessions were revoked when the server failed.
              setNoteError(true);
              setNote(e?.message || 'Could not sign out of all devices. Please try again.');
            } finally {
              setSignOutAllBusy(false);
            }
          },
        },
      ]
    );

  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="SETTINGS"
        title="Make True Diet work for you."
        copy="Manage notification preferences, accessibility options, and account settings."
      />

      <Text style={s.section}>Account</Text>
      <View style={s.list}>
        {user?.email ? (
          <Row
            icon={UserCheck}
            title={user.name || 'Your account'}
            subtitle={user.email}
            onPress={() => {
              setNewName(user.name || '');
              setEditNameOpen((v) => !v);
            }}
          />
        ) : (
          <Row title="Not signed in" subtitle="Tap to sign in or create an account" onPress={() => navigation.navigate('Login')} />
        )}
        {editNameOpen && user ? (
          <View style={s.pwPanel}>
            <Text style={s.label}>Update full name</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="Your full name"
              placeholderTextColor={colors.muted}
              style={s.input}
              accessibilityLabel="Full name"
            />
            <Pressable
              style={[s.cta, (nameBusy || newName.trim().length < 2) && s.ctaDisabled]}
              disabled={nameBusy || newName.trim().length < 2}
              onPress={saveDisplayName}
              accessibilityRole="button"
              accessibilityLabel="Save Name"
            >
              <Text style={s.ctaText}>{nameBusy ? 'Saving…' : 'Save Name'}</Text>
            </Pressable>
          </View>
        ) : null}

        {user?.email ? (
          <Row
            icon={LockKeyhole}
            title="Change Password"
            subtitle="Update the password for this account"
            onPress={() => {
              setPwOpen((v) => !v);
              setPwError('');
              setPwMsg('');
            }}
          />
        ) : null}
        {pwOpen ? (
          <View style={s.pwPanel}>
            <Text style={s.label}>Current password</Text>
            <TextInput
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Current password"
              placeholderTextColor={colors.muted}
              style={s.input}
              accessibilityLabel="Current password"
            />
            <Text style={s.label}>New password (minimum 8 characters)</Text>
            <TextInput
              value={newPw}
              onChangeText={setNewPw}
              secureTextEntry
              autoCapitalize="none"
              placeholder="New password"
              placeholderTextColor={colors.muted}
              style={s.input}
              accessibilityLabel="New password"
            />
            <Text style={s.label}>Confirm new password</Text>
            <TextInput
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Repeat new password"
              placeholderTextColor={colors.muted}
              style={s.input}
              accessibilityLabel="Confirm new password"
            />
            {pwError ? <Text style={s.error}>{pwError}</Text> : null}
            <Pressable
              style={[s.cta, (pwBusy || !currentPw || !newPw) && s.ctaDisabled]}
              disabled={pwBusy || !currentPw || !newPw}
              onPress={changePassword}
              accessibilityRole="button"
              accessibilityLabel="Update Password"
            >
              <Text style={s.ctaText}>{pwBusy ? 'Updating…' : 'Update Password'}</Text>
            </Pressable>
          </View>
        ) : null}
        {pwMsg ? <Text style={s.saved}>{pwMsg}</Text> : null}
      </View>

      <Text style={s.section}>Notifications</Text>
      {prefLoading ? <Text style={s.hint}>Loading your settings…</Text> : null}
      {prefLoadError ? (
        <View style={s.empty} accessibilityRole="alert">
          <Text style={s.emptyTitle}>We couldn't load your settings.</Text>
          <Text style={s.emptyCopy}>Please check your connection and try again.</Text>
          <Pressable
            style={s.retryLink}
            onPress={() => setPrefReloadKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Try again to load your settings"
          >
            <Text style={s.ctaGhostText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {!user ? <Text style={s.hint}>Sign in to manage notification and accessibility preferences.</Text> : null}
      {user && !prefLoading && !prefLoadError ? (
        <>
          <View style={s.card}>
            <Toggle label="Push notifications" subtitle="Allow True Diet to send alerts" value={!!notif.push} onChange={setN('push')} />
            <Toggle label="Messages" subtitle="Replies from your dietitian" value={!!notif.messages} onChange={setN('messages')} />
            <Toggle label="Appointments" subtitle="Visit reminders and confirmations" value={!!notif.appointments} onChange={setN('appointments')} />
            <Toggle label="Webinars & classes" subtitle="Live sessions you register for" value={!!notif.webinars} onChange={setN('webinars')} />
            <Toggle label="New content" subtitle="Fresh articles and resources" value={!!notif.content} onChange={setN('content')} />
            <Toggle label="Recipes & podcast" subtitle="New recipes and episodes" value={!!notif.media} onChange={setN('media')} />
            <Toggle label="Tracking reminders" subtitle="Optional nudges to log meals" value={!!notif.tracking} onChange={setN('tracking')} />
            <Toggle label="Account & security" subtitle="Always on for account protection" value onChange={() => undefined} />
          </View>

          <Text style={s.section}>Accessibility</Text>
          <View style={s.card}>
            <Toggle label="Larger text" subtitle="Increase base text size" value={!!access.largerText} onChange={setA('largerText')} />
            <Toggle label="Reduce motion" subtitle="Minimize animations" value={!!access.reduceMotion} onChange={setA('reduceMotion')} />
          </View>
        </>
      ) : null}
      {note ? <Text style={noteError ? s.error : s.saved}>{note}</Text> : null}

      <Text style={s.section}>Preferences & Support</Text>
      <View style={s.list}>
        <Row
          icon={Bell}
          title="Notification preferences"
          subtitle="Choose what you want to hear about"
          onPress={() => navigation.navigate('Notifications')}
        />
        <Row icon={ShieldCheck} title="Privacy & Security" subtitle="Consent, data export, and account deletion" onPress={() => navigation.navigate('Privacy')} />
        <Row icon={CircleHelp} title="Help & Support" subtitle="Contact True Diet" onPress={() => navigation.navigate('Support')} />
        <Row icon={FileText} title="Legal" subtitle="Terms, Privacy Policy, and Disclaimers" onPress={() => navigation.navigate('Legal')} />
        {user ? (
          <>
            <Row icon={LogOut} title="Sign Out" subtitle="Sign out on this device" onPress={signOut} danger />
            <Row
              icon={LogOut}
              title={signOutAllBusy ? 'Signing out everywhere…' : 'Sign out of all devices'}
              subtitle="Revoke every session, including other phones and tablets"
              onPress={signOutAllConfirm}
              danger
            />
          </>
        ) : null}
      </View>
    </Page>
  );
}

const DEFAULT_CONSENT: Record<string, boolean> = { personalization: true, analytics: false };
export function PrivacyScreen({ navigation }: any) {
  const { user, signOutUser } = useAuth();
  const [consent, setConsent] = useState<Record<string, boolean>>(DEFAULT_CONSENT);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  // Failure messages must not render with the green "saved" styling.
  const [noteError, setNoteError] = useState(false);
  const [consentLoading, setConsentLoading] = useState(true);
  const [consentLoadError, setConsentLoadError] = useState('');
  const [consentReloadKey, setConsentReloadKey] = useState(0);
  // Account deletion is a two-step, re-authenticated action.
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!user) {
      setConsentLoading(false);
      return;
    }
    let active = true;
    setConsentLoading(true);
    setConsentLoadError('');
    (async () => {
      try {
        const p = await loadPreferences();
        if (active) setConsent({ ...DEFAULT_CONSENT, ...p.consents });
      } catch (e: any) {
        // Never present the defaults as if they were the saved choices.
        if (active) setConsentLoadError(e?.message || 'Could not load your consent choices.');
      } finally {
        if (active) setConsentLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id, consentReloadKey]);

  const persist = async (key: string, prevValue: boolean, next: Record<string, boolean>) => {
    try {
      await savePreferences({ consents: next });
      setNoteError(false);
      setNote('Consent preferences updated.');
    } catch (e: any) {
      // Roll back the optimistic toggle and report the real failure.
      setConsent((current) => ({ ...current, [key]: prevValue }));
      setNoteError(true);
      setNote(e?.message || 'Could not save your consent preferences. Please try again.');
    }
  };
  const setC = (k: string) => (v: boolean) => {
    const prevValue = Boolean(consent[k]);
    const next = { ...consent, [k]: v };
    setConsent(next);
    persist(k, prevValue, next);
  };

  const exportData = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await exportAccountData();
      const json = JSON.stringify(data, null, 2);
      if (Platform.OS === 'web') {
        const doc = (globalThis as any).document;
        if (doc) {
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = doc.createElement('a');
          link.href = url;
          link.download = 'true-diet-export.json';
          doc.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
          Alert.alert('Export downloaded', 'Your data export was saved as true-diet-export.json.');
          return;
        }
      }
      await Share.share({ title: 'True Diet data export', message: json });
    } catch (e: any) {
      Alert.alert('Could not export', e?.message || 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteAccount = async () => {
    if (deleting || confirmText !== 'DELETE') return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAccount({ confirm: confirmText, password: deletePassword || undefined });
      await signOutUser();
      navigation.getParent('Root')?.replace('Onboarding');
    } catch (e: any) {
      setDeleteError(e?.message || 'Could not delete your account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="PRIVACY & DATA"
        title="Your data, your control."
        copy="Review consent choices, request your data, and manage account deletion. Health-related data should only be processed through approved secure services."
      />

      <Text style={s.section}>Consent</Text>
      {consentLoading ? <Text style={s.hint}>Loading your consent choices…</Text> : null}
      {consentLoadError ? (
        <View style={s.empty} accessibilityRole="alert">
          <Text style={s.emptyTitle}>We couldn't load your consent choices.</Text>
          <Text style={s.emptyCopy}>Please check your connection and try again.</Text>
          <Pressable
            style={s.retryLink}
            onPress={() => setConsentReloadKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Try again to load consent choices"
          >
            <Text style={s.ctaGhostText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {!user ? <Text style={s.hint}>Sign in to review or change your consent choices.</Text> : null}
      {user && !consentLoading && !consentLoadError ? (
        <View style={s.card}>
          <Toggle
            label="Personalized recommendations"
            subtitle="Use my profile to tailor education"
            value={!!consent.personalization}
            onChange={setC('personalization')}
          />
          <Toggle
            label="Anonymous analytics"
            subtitle="Help improve True Diet"
            value={!!consent.analytics}
            onChange={setC('analytics')}
          />
        </View>
      ) : null}
      {note ? <Text style={noteError ? s.error : s.saved}>{note}</Text> : null}

      <Text style={s.section}>Your Data & Account</Text>
      <View style={s.list}>
        <Row
          icon={Download}
          title={busy ? 'Preparing export…' : 'Export my data'}
          subtitle="Download a JSON copy of your account data"
          onPress={exportData}
        />
        <Row
          icon={Trash2}
          title="Delete my account"
          subtitle="Requires identity verification and a backend workflow"
          onPress={() => {
            setDeleteOpen(true);
            setDeleteError('');
          }}
          danger
        />
        {deleteOpen ? (
          <View style={s.pwPanel}>
            <Text style={s.label}>
              This permanently removes your account and all personal data. It cannot be undone.
            </Text>
            <Text style={s.label}>Type DELETE to confirm</Text>
            <TextInput
              value={confirmText}
              onChangeText={setConfirmText}
              autoCapitalize="characters"
              placeholder="DELETE"
              placeholderTextColor={colors.muted}
              style={s.input}
              accessibilityLabel="Type DELETE to confirm account deletion"
            />
            <Text style={s.label}>Current password (required for password accounts)</Text>
            <TextInput
              value={deletePassword}
              onChangeText={setDeletePassword}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Current password"
              placeholderTextColor={colors.muted}
              style={s.input}
              accessibilityLabel="Current password for account deletion"
            />
            {deleteError ? <Text style={s.error}>{deleteError}</Text> : null}
            <Pressable
              style={[s.cta, { backgroundColor: colors.red }, (deleting || confirmText !== 'DELETE') && s.ctaDisabled]}
              disabled={deleting || confirmText !== 'DELETE'}
              onPress={confirmDeleteAccount}
              accessibilityRole="button"
              accessibilityLabel="Permanently delete my account"
            >
              <Text style={s.ctaText}>{deleting ? 'Deleting…' : 'Delete Account Permanently'}</Text>
            </Pressable>
            <Pressable
              style={s.ctaGhost}
              onPress={() => {
                setDeleteOpen(false);
                setConfirmText('');
                setDeletePassword('');
                setDeleteError('');
              }}
              accessibilityRole="button"
              accessibilityLabel="Cancel account deletion"
            >
              <Text style={s.ctaGhostText}>Cancel</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={s.notice}>
        <LockKeyhole size={18} color={colors.deepTeal} />
        <Text style={s.noticeText}>
          Your nutrition information is sensitive. It is access-controlled and never sold or used for advertising.
        </Text>
      </View>
    </Page>
  );
}

export function PackagesScreen({ navigation }: any) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    loadPlans()
      .then((r) => {
        // Server catalogue only - never substitute invented plans or prices.
        if (active) setPlans(Array.isArray(r?.plans) ? r.plans : []);
      })
      .catch((e: any) => {
        if (active) setLoadError(e?.message || 'Could not load membership plans.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const membershipPlans = sortPackages(plans.filter(isMembershipPlan));
  const servicePlans = plans.filter((p) => !isMembershipPlan(p));
  const serviceByCode = (code: string) => servicePlans.find((p) => p.code === code);
  const openService = (code: string) => {
    const match = serviceByCode(code);
    navigation.navigate('PackageDetail', match ? { planId: match.id } : undefined);
  };
  // Official Screen 30 service entries (exact copy). True Diet Premium opens the
  // membership comparison instead of a priced package.
  const services = [
    { title: 'Nutrition Foundations', subtitle: 'Education package', onPress: () => openService('foundations') },
    { title: 'One-to-One Nutrition Support', subtitle: 'Personalized RD guidance', onPress: () => openService('one-to-one') },
    { title: 'True Diet Premium', subtitle: 'Expanded learning and tools', onPress: () => navigation.navigate('FreePremium') },
  ];
  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="SERVICES"
        title="Support that meets you where you are."
        copy="Explore nutrition education, one-to-one support, and flexible ways to work with Maureen."
      />

      <Text style={s.section}>Membership plans</Text>
      {loading ? <Text style={s.hint}>Loading packages…</Text> : null}
      {loadError ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>We couldn't load membership plans.</Text>
          <Text style={s.emptyCopy}>Please check your connection and try again.</Text>
          <Pressable
            style={s.ctaGhost}
            onPress={() => setReloadKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Try again to load membership plans"
          >
            <Text style={s.ctaGhostText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {!loading && !loadError ? (
        membershipPlans.length ? (
          <View style={s.list}>
            {membershipPlans.map((plan) => (
              <Pressable
                key={plan.id}
                style={s.package}
                onPress={() => navigation.navigate('PackageDetail', { planId: plan.id })}
                accessibilityRole="button"
                accessibilityLabel={`${plan.name}. ${formatPlanPrice(plan)}. ${planIntervalLabel(plan.interval)}`}
                accessibilityHint="Opens the plan details"
              >
                <View style={s.packageTop}>
                  <Text style={s.packageName}>{plan.name}</Text>
                  <Pill label={formatPlanPrice(plan)} tone="teal" />
                </View>
                <Text style={s.packageFeature}>{planIntervalLabel(plan.interval)}</Text>
                {plan.features.slice(0, 3).map((f) => (
                  <Text key={f} style={s.packageFeature}>
                    • {f}
                  </Text>
                ))}
                <Text style={s.packageLink}>View details →</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={s.hint}>Membership plans aren't configured yet. Check back soon.</Text>
        )
      ) : null}

      <Text style={s.section}>Services</Text>
      <View style={s.list}>
        {services.map((service) => (
          <Pressable
            key={service.title}
            style={s.package}
            onPress={service.onPress}
            accessibilityRole="button"
            accessibilityLabel={`${service.title}. ${service.subtitle}`}
            accessibilityHint="Opens the service details"
          >
            <View style={s.packageTop}>
              <Text style={s.packageName}>{service.title}</Text>
              <ChevronRight size={19} color={colors.muted} />
            </View>
            <Text style={s.packageFeature}>{service.subtitle}</Text>
          </Pressable>
        ))}
      </View>

      <View style={s.notice}>
        <Info size={18} color={colors.deepTeal} />
        <Text style={s.noticeText}>
          Prices are shown in USD from True Diet's official plan list. Payment isn't available in the app yet — your dietitian confirms pricing and enrollment before any charge.
        </Text>
      </View>
    </Page>
  );
}

export function PackageDetailScreen({ navigation, route }: any) {
  const params = route?.params || {};
  const paramPlan: Plan | undefined = params?.plan;
  const planId: string = typeof params?.planId === 'string' ? params.planId : paramPlan?.id || '';
  const [plan, setPlan] = useState<Plan | null>(paramPlan && paramPlan.id === planId ? paramPlan : null);
  const [loading, setLoading] = useState(Boolean(planId));
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    if (!planId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    loadPlan(planId)
      .then((r) => {
        if (active) setPlan(r?.plan || null);
      })
      .catch((e: any) => {
        // A 404 can never succeed on retry, so it gets an unavailable state
        // instead of a misleading "try again".
        if (!active) return;
        if (e?.status === 404) setNotFound(true);
        else setLoadError(e?.message || 'Could not load this plan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [planId, reloadKey]);
  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="SERVICE DETAIL"
        title="Nutrition support with context."
        copy="Learn what is included, who this service is for, and how to take the next step."
      />
      {loading ? <Text style={s.hint}>Loading plan details…</Text> : null}
      {loadError ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>We couldn't load this plan.</Text>
          <Text style={s.emptyCopy}>Please check your connection and try again.</Text>
          <Pressable
            style={s.ctaGhost}
            onPress={() => setReloadKey((k) => k + 1)}
            accessibilityRole="button"
            accessibilityLabel="Try again to load this plan"
          >
            <Text style={s.ctaGhostText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {notFound ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>This plan isn't available.</Text>
          <Text style={s.emptyCopy}>It may have been removed or the link may be out of date.</Text>
          <Pressable
            style={s.ctaGhost}
            onPress={() => navigation.navigate('Packages')}
            accessibilityRole="button"
            accessibilityLabel="Browse services"
          >
            <Text style={s.ctaGhostText}>Browse services</Text>
          </Pressable>
        </View>
      ) : null}
      {!loading && !loadError && !notFound && plan ? (
        <>
          <View style={s.priceCard}>
            <Text style={s.packageName}>{plan.name}</Text>
            <Text style={s.packagePrice}>{formatPlanPrice(plan)}</Text>
            {planIntervalLabel(plan.interval) ? (
              <Text style={s.packageFeature}>{planIntervalLabel(plan.interval)}</Text>
            ) : null}
          </View>
          <Text style={s.section}>What's included</Text>
          <View style={s.list}>
            {plan.features.map((f) => (
              <Row key={f} icon={Check} title={f} />
            ))}
          </View>
        </>
      ) : null}
      {!loading && !loadError && !notFound && !plan ? (
        <Text style={s.hint}>Select a package to see what's included.</Text>
      ) : null}
      <Pressable
        style={s.cta}
        onPress={() => navigation.navigate('Telehealth')}
        accessibilityRole="button"
        accessibilityLabel="View Booking Options"
      >
        <Text style={s.ctaText}>View Booking Options</Text>
      </Pressable>
      <Pressable
        style={s.ctaGhost}
        onPress={() => navigation.navigate('Subscription')}
        accessibilityRole="button"
        accessibilityLabel="Manage Membership"
      >
        <Text style={s.ctaGhostText}>Manage Membership</Text>
      </Pressable>
    </Page>
  );
}

export function SubscriptionScreen({ navigation }: any) {
  const { user } = useAuth();
  const [state, setState] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) {
      setState(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError('');
    loadSubscription()
      .then((r) => {
        if (active) setState(r);
      })
      .catch((e: any) => {
        if (active) setLoadError(e?.message || 'Could not load your membership.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, reloadKey]);

  const status = state?.subscription?.status || (user ? 'free' : 'signed_out');
  const active = status === 'active' || status === 'trialing';
  const pastDue = status === 'past_due';
  const canceled = status === 'canceled';
  const expired = status === 'expired' || Boolean(state?.subscription?.isExpired);
  const periodEnd = state?.subscription?.currentPeriodEnd;
  const cancelAtPeriodEnd = Boolean(state?.subscription?.cancelAtPeriodEnd);
  const planName = state?.plan ? packageLabel(state.plan) : '';
  const friendly = active ? 'Active' : pastDue ? 'Action required' : canceled ? 'Canceled' : expired ? 'Expired' : 'Free Plan';
  const periodDate = periodEnd ? new Date(periodEnd).toLocaleDateString() : '';
  const action = membershipAction({ signedIn: Boolean(user), status });

  const manage = async () => {
    if (busy) return;
    if (action === 'signin') {
      navigation.navigate('Login');
      return;
    }
    // A free member has nothing to manage yet: upgrade instead of calling the
    // billing portal (official acceptance test 1).
    if (action === 'upgrade') {
      navigation.navigate('FreePremium');
      return;
    }
    // The portal URL only ever comes from the server; nothing is fabricated.
    setBusy(true);
    try {
      const res = await startPortal();
      if (res?.url) await Linking.openURL(res.url);
      else Alert.alert('Billing portal unavailable', 'We could not open the billing portal. Please try again later.');
    } catch (e: any) {
      Alert.alert('Billing portal unavailable', e?.message || 'We could not open the billing portal. Please try again later.');
    } finally {
      setBusy(false);
    }
  };

  const retry = (
    <Pressable
      style={s.ctaGhost}
      onPress={() => setReloadKey((k) => k + 1)}
      accessibilityRole="button"
      accessibilityLabel="Try again to load your membership"
    >
      <Text style={s.ctaGhostText}>Try again</Text>
    </Pressable>
  );

  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="MEMBERSHIP"
        title="Manage your membership."
        copy="View your current access, renewal information, and available upgrade options."
      />
      {loading ? <Text style={s.hint}>Loading membership…</Text> : null}
      {loadError ? (
        <View style={s.empty} accessibilityRole="alert">
          <Text style={s.emptyTitle}>We couldn't load your membership.</Text>
          <Text style={s.emptyCopy}>Please check your connection and try again.</Text>
          {retry}
        </View>
      ) : null}
      {!loading && !loadError ? (
        <>
          {user ? (
            <View style={s.card}>
              <View style={s.packageTop}>
                <Text style={s.itemTitle}>Current plan</Text>
                <Pill
                  label={friendly}
                  tone={active ? 'green' : pastDue || expired ? 'orange' : canceled ? 'danger' : 'teal'}
                />
              </View>
              {planName ? <Text style={s.packageFeature}>{planName}</Text> : null}
              <Text style={s.itemSub}>
                {active
                  ? cancelAtPeriodEnd
                    ? `Access until ${periodDate || 'the end of the current period'}.`
                    : periodDate
                      ? `Renews ${periodDate}.`
                      : 'Your membership is active.'
                  : pastDue
                    ? 'Payment is past due. Update your billing details to keep access.'
                    : canceled
                      ? periodDate
                        ? `Access until ${periodDate}.`
                        : 'Your membership is canceled.'
                      : expired
                        ? `Your membership expired${periodDate ? ` on ${periodDate}` : ''}. Renew to restore premium access.`
                        : 'You are on the free True Diet experience.'}
              </Text>
            </View>
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>Sign in to manage your membership.</Text>
              <Text style={s.emptyCopy}>Your access, renewal information and options appear here after you sign in.</Text>
            </View>
          )}

          <Text style={s.section}>What you have access to</Text>
          <View style={s.list}>
            {state?.entitlements?.length ? (
              state.entitlements.map((e: string) => (
                <Row
                  key={e}
                  icon={Check}
                  title={e.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                />
              ))
            ) : (
              <Row icon={Check} title={user ? 'Free plan: learning hub, selected resources, basic tracking' : 'Sign in to view your access'} />
            )}
          </View>

          {state && state.paymentsConfigured === false ? (
            <View style={s.notice}>
              <ShieldCheck size={18} color={colors.deepTeal} />
              <Text style={s.noticeText}>
                Online billing isn't available yet. To change your membership, contact True Diet and we will help you with the available options.
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
      <Pressable
        style={s.cta}
        onPress={manage}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={
          action === 'signin' ? 'Sign in to manage your membership' : action === 'portal' ? 'Manage Subscription' : 'Upgrade Membership'
        }
        accessibilityHint={action === 'portal' ? 'Opens the billing portal' : 'Opens membership options'}
      >
        <Text style={s.ctaText}>
          {busy
            ? 'Opening…'
            : action === 'signin'
              ? 'Sign In'
              : action === 'portal'
                ? 'Manage Subscription'
                : 'Upgrade Membership'}
        </Text>
      </Pressable>
      {user ? (
        <Pressable
          style={s.ctaGhost}
          onPress={() => navigation.navigate('Packages')}
          accessibilityRole="button"
          accessibilityLabel="View membership options"
        >
          <Text style={s.ctaGhostText}>View Membership Options</Text>
        </Pressable>
      ) : null}
    </Page>
  );
}

export function MaureenProfileScreen({ navigation }: any) {
  const credentials = [
    'Registered Dietitian (MS, RD)',
    'Medical Nutrition Therapy Specialist',
    '23+ years of clinical experience',
    'Evidence-based, non-restrictive approach',
  ];
  const philosophy = [
    'Food is information, not a moral test.',
    'Context matters more than rigid food rules.',
    'Small, consistent changes beat perfect plans.',
    'Education builds confidence that lasts.',
  ];
  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="ABOUT TRUEDIET & YOUR DIETITIAN"
        title="Meet Maureen."
        copy="True Diet is founded on Registered Dietitian Maureen Ashbarry’s 23+ years of clinical experience helping people understand nutrition without fear, confusion, or unnecessary restriction."
      />

      <View style={s.card}>
        <Sparkles size={22} color={colors.green} />
        <Text style={[s.itemSub, { marginTop: 10 }]}>
          Maureen has guided thousands of people through real nutrition decisions — from everyday meals to complex health conditions — always grounded in scientific evidence and respect for the person in front of her.
        </Text>
      </View>

      <Text style={s.section} accessibilityRole="header">Credentials & expertise</Text>
      <View style={s.list}>
        {credentials.map((c) => (
          <View key={c} style={s.checkRow}>
            <GraduationCap size={18} color={colors.green} />
            <Text style={s.checkText}>{c}</Text>
          </View>
        ))}
      </View>

      <Text style={s.section} accessibilityRole="header">True Diet Philosophy</Text>
      <View style={s.list}>
        {philosophy.map((p) => (
          <View key={p} style={s.checkRow}>
            <HeartHandshake size={18} color={colors.deepTeal} />
            <Text style={s.checkText}>{p}</Text>
          </View>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [s.cta, pressed && { opacity: 0.9 }]}
        onPress={() => navigation.navigate('Dietitian')}
        accessibilityRole="button"
        accessibilityLabel="Ask the Dietitian"
        accessibilityHint="Opens secure messaging with your Registered Dietitian"
      >
        <Text style={s.ctaText}>Ask the Dietitian</Text>
      </Pressable>
    </Page>
  );
}

export function SavedContentScreen({ navigation }: any) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<'synced' | 'auth' | 'offline'>('synced');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [removing, setRemoving] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    loadSavedContentState()
      .then((r) => {
        if (!active) return;
        setItems(r.items);
        setSyncState(r.synced ? 'synced' : r.authRequired ? 'auth' : 'offline');
      })
      .catch(() => {
        if (active) setSyncState('offline');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);
  const paramsFor = (item: any) => {
    switch (item.route) {
      case 'Article':
        return { articleId: item.id, title: item.title };
      case 'MythDetail':
        return { mythId: String(item.id).replace(/^myth-/, ''), claim: item.title };
      case 'RecipeDetail':
        return { recipeId: String(item.id).replace(/^recipe-/, ''), title: item.title };
      case 'ResourceDetail':
        return { title: item.title, slug: item.slug || item.id };
      case 'WebinarDetail':
        return { slug: item.slug, title: item.title };
      case 'PodcastDetail':
        return { slug: item.slug, title: item.title };
      default:
        return undefined;
    }
  };
  const remove = async (id: string) => {
    if (removing.includes(id)) return;
    setRemoving((prev) => [...prev, id]);
    setError('');
    try {
      await unsaveContent(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
    } catch (e: any) {
      setError(e?.message || 'Could not remove this item from your library.');
    } finally {
      setRemoving((prev) => prev.filter((x) => x !== id));
    }
  };
  return (
    <Page navigation={navigation}>
      <Head
        eyebrow="SAVED CONTENT"
        title="Your library."
        copy="Keep recipes, articles, resources, classes, and episodes you want to revisit."
      />
      {loading ? <Text style={s.hint}>Loading your library…</Text> : null}
      {!loading && items.length ? (
        <View style={s.list}>
          {items.map((item) => (
            <View key={item.id} style={s.item}>
              <Pressable
                style={s.itemCopy}
                onPress={() => item.route && navigation.navigate(item.route, paramsFor(item))}
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.title}`}
                accessibilityHint="Opens this saved item"
              >
                <Text style={s.itemTitle}>{item.title}</Text>
                <Text style={s.itemSub}>{item.subtitle}</Text>
              </Pressable>
              <Pressable
                onPress={() => remove(item.id)}
                disabled={removing.includes(item.id)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.title} from your library`}
                style={s.removeBtn}
              >
                <Trash2 size={18} color={colors.red} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {!loading && !items.length && syncState === 'synced' ? (
        <View style={s.empty}>
          <FileText size={30} color={colors.muted} />
          <Text style={s.emptyTitle}>No saved content yet</Text>
          <Text style={s.emptyCopy}>Tap the save action on any article, recipe, or resource.</Text>
        </View>
      ) : null}
      {!loading && syncState !== 'synced' ? (
        <View style={s.empty} accessibilityRole="alert">
          <Text style={s.emptyTitle}>
            {syncState === 'auth' ? 'Sign in to see your saved content.' : "We couldn't sync your saved content."}
          </Text>
          <Text style={s.emptyCopy}>
            {syncState === 'auth'
              ? 'Your saved library is linked to your account.'
              : items.length
                ? 'Showing items saved on this device.'
                : 'Please check your connection and try again.'}
          </Text>
          {syncState === 'auth' ? (
            <Pressable
              style={s.retryLink}
              onPress={() => navigation.navigate('Login')}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
            >
              <Text style={s.ctaGhostText}>Sign In</Text>
            </Pressable>
          ) : (
            <Pressable
              style={s.retryLink}
              onPress={() => setReloadKey((k) => k + 1)}
              accessibilityRole="button"
              accessibilityLabel="Try again to sync saved content"
            >
              <Text style={s.ctaGhostText}>Try again</Text>
            </Pressable>
          )}
        </View>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </Page>
  );
}

export function ProfileHubScreen({ navigation }: any) {
  const { user, signOutUser } = useAuth();
  const { horizontalPadding, columnsFor, gridItemWidth, gutter } = useLayoutMetrics();
  const quickCols = columnsFor(2, 132);
  const quickWidth = gridItemWidth(quickCols);
  const [goal, setGoal] = useState<string>('');
  const [tier, setTier] = useState<'Free' | 'Premium' | null>(null);
  const [hubLoading, setHubLoading] = useState(true);
  const name = user?.name || 'Guest Member';
  const email = user?.email || 'Not signed in';
  const initials =
    (user?.name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w: string) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || (user?.email?.[0]?.toUpperCase() ?? 'TD');

  useEffect(() => {
    let active = true;
    setHubLoading(true);
    (async () => {
      try {
        if (user) {
          const [profileRes, subRes] = await Promise.all([
            loadProfile().catch(() => null),
            loadSubscription().catch(() => null),
          ]);
          if (!active) return;
          if (profileRes?.profile?.goal) setGoal(profileRes.profile.goal);
          // The tier badge is a server fact, never inferred from local state.
          if (subRes) setTier(describeCurrentTier(subRes.subscription, subRes.entitlements));
        }
      } finally {
        if (active) setHubLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const go = (route: string, params?: any) => {
    // React Navigation bubbles unhandled actions to the parent navigator, so
    // this works whether Profile is mounted as a tab or as a stack screen.
    navigation.navigate(route, params);
  };

  // Account rows need an identity: signed-out members are sent to sign in.
  const goAccount = (route: string, params?: any) => {
    if (!user) {
      go('Login');
      return;
    }
    go(route, params);
  };

  const signOut = () =>
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOutUser();
          navigation.getParent('Root')?.replace('Onboarding');
        },
      },
    ]);

  // Account deletion needs explicit confirmation and re-authentication, so it
  // lives on the Privacy & Data Controls screen rather than a one-tap alert.
  const deleteAccountConfirm = () => go('Privacy');

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={[s.profileContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.eyebrow}>PROFILE</Text>
        <Text style={s.title} accessibilityRole="header">Your True Diet account.</Text>
        <Text style={s.copy}>Manage your account, personalized nutrition information, saved content, and app preferences.</Text>
        {hubLoading ? <Text style={s.hint}>Loading your account…</Text> : null}
        {/* Profile Header */}
        <View style={s.profileHeader}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.name}>{name}</Text>
          <Text style={s.email}>{email}</Text>
          <PillGroup style={{ justifyContent: 'center', marginTop: 12 }}>
            <Pill
              label={user ? (tier ? `${tier} Plan` : 'Member') : 'Guest Mode'}
              tone={tier === 'Premium' ? 'green' : 'teal'}
            />
            {goal ? <Pill label={`Focus: ${goal}`} tone="teal" /> : null}
            <Pill
              label="Edit Profile"
              icon={<Edit3 size={14} color={colors.deepTeal} />}
              onPress={() => go('NutritionProfileSettings')}
            />
          </PillGroup>
        </View>

        {!user ? (
          <View style={s.authActions}>
            <Pressable style={[s.cta, { flex: 1, marginTop: 0 }]} onPress={() => go('Login')} accessibilityRole="button" accessibilityLabel="Sign In">
              <Text style={s.ctaText}>Sign In</Text>
            </Pressable>
            <Pressable style={[s.ctaGhost, { flex: 1, marginTop: 0 }]} onPress={() => go('CreateAccount')} accessibilityRole="button" accessibilityLabel="Create Account">
              <Text style={s.ctaGhostText}>Create Account</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Quick Stats / Shortcuts */}
        <View style={[s.quickGrid, { gap: gutter }]}>
          <Pressable style={[s.quickCard, { width: quickWidth }]} onPress={() => go('ProgressPatterns')} accessibilityRole="button" accessibilityLabel="My Progress. Weekly patterns and weight">
            <TrendingUp size={20} color={colors.deepTeal} />
            <Text style={s.quickCardTitle}>My Progress</Text>
            <Text style={s.quickCardSub}>Weekly patterns & weight</Text>
          </Pressable>
          <Pressable style={[s.quickCard, { width: quickWidth }]} onPress={() => goAccount('SavedContent')} accessibilityRole="button" accessibilityLabel="Saved Library. Articles, recipes and guides">
            <Heart size={20} color={colors.green} />
            <Text style={s.quickCardTitle}>Saved Library</Text>
            <Text style={s.quickCardSub}>Articles, recipes & guides</Text>
          </Pressable>
          <Pressable style={[s.quickCard, { width: quickWidth }]} onPress={() => go('MealPlans')} accessibilityRole="button" accessibilityLabel="My Meal Plans. Weekly plans and groceries">
            <CalendarDays size={20} color={colors.deepTeal} />
            <Text style={s.quickCardTitle}>My Meal Plans</Text>
            <Text style={s.quickCardSub}>Weekly plans & groceries</Text>
          </Pressable>
          <Pressable style={[s.quickCard, { width: quickWidth }]} onPress={() => go('MealLog')} accessibilityRole="button" accessibilityLabel="My Food Diary. Log meals and check-ins">
            <Utensils size={20} color={colors.orange} />
            <Text style={s.quickCardTitle}>My Food Diary</Text>
            <Text style={s.quickCardSub}>Log meals & check-ins</Text>
          </Pressable>
        </View>

        <Text style={s.section}>Personal & Nutrition Profile</Text>
        <View style={s.list}>
          <Row
            icon={UserCheck}
            title="Personal Information & Edit Profile"
            subtitle="Full name, age, height, weight, and profile settings"
            onPress={() => goAccount('NutritionProfileSettings')}
          />
          <Row
            icon={Sparkles}
            title="My Nutrition Goals"
            subtitle={goal || 'Set or update your primary nutrition focus'}
            onPress={() => goAccount('NutritionProfileSettings')}
          />
          <Row
            icon={ShieldCheck}
            title="Health Conditions"
            subtitle="Evidence-based nutrition notes for specific conditions"
            onPress={() => goAccount('HealthConditions')}
          />
          <Row
            icon={Heart}
            title="Allergies & Food Preferences"
            subtitle="Manage food allergies, intolerances, and dietary patterns"
            onPress={() => goAccount('NutritionProfileSettings')}
          />
          <Row
            icon={Activity}
            title="Nutrition Assessment"
            subtitle="Complete or update your comprehensive evaluation"
            onPress={() => goAccount('NutritionAssessment')}
          />
        </View>

        <Text style={s.section}>Tracking, Plans & Resources</Text>
        <View style={s.list}>
          <Row
            icon={TrendingUp}
            title="My Progress"
            subtitle="Weekly check-in patterns, meal consistency, and weight log"
            onPress={() => go('ProgressPatterns')}
          />
          <Row
            icon={BookOpen}
            title="Saved Resources & Library"
            subtitle="Saved articles, recipes, guides, and ResourceHub"
            onPress={() => goAccount('SavedContent')}
          />
          <Row
            icon={CalendarDays}
            title="My Meal Plans & Grocery Lists"
            subtitle="Build 7-day meal plans and shopping lists"
            onPress={() => go('MealPlans')}
          />
          <Row
            icon={Utensils}
            title="My Food Diary"
            subtitle="Log a meal or use Voice Food Log"
            onPress={() => go('MealLog')}
          />
        </View>

        <Text style={s.section}>Dietitian Support & Care</Text>
        <View style={s.list}>
          <Row
            icon={MessageSquare}
            title="Ask Dietitian"
            subtitle="Secure messaging with Maureen Ashbarry, MS, RD"
            onPress={() => go('Dietitian')}
          />
          <Row
            icon={Video}
            title="Telehealth Consultations"
            subtitle="Schedule a 1-on-1 video or phone visit"
            onPress={() => go('Telehealth')}
          />
          <Row
            icon={GraduationCap}
            title="About TrueDiet & Meet Maureen"
            subtitle="Credentials, clinical philosophy, and approach"
            onPress={() => go('MaureenProfile')}
          />
        </View>

        <Text style={s.section}>Account, Billing & Settings</Text>
        <View style={s.list}>
          <Row
            icon={Bell}
            title="Notifications"
            subtitle="Push permissions and reminder categories"
            onPress={() => go('Notifications')}
          />
          <Row
            icon={CreditCard}
            title="Subscription & Billing"
            subtitle="Manage your plan, access, and service packages"
            onPress={() => goAccount('Subscription')}
          />
          <Row
            icon={Sparkles}
            title="Packages & Services"
            subtitle="Membership plans, pricing, and nutrition support"
            onPress={() => go('Packages')}
          />
          <Row
            icon={LockKeyhole}
            title="Privacy & Security"
            subtitle="Consent controls, data export, and account security"
            onPress={() => goAccount('Privacy')}
          />
          <Row
            icon={Edit3}
            title="Account Settings & Change Password"
            subtitle="Accessibility, notifications, and password management"
            onPress={() => goAccount('Settings')}
          />
          <Row
            icon={CircleHelp}
            title="Help & Support"
            subtitle="Frequently asked questions and support contact"
            onPress={() => go('Support')}
          />
          <Row
            icon={Info}
            title="Terms & Privacy Policy"
            subtitle="Terms of Use, Privacy Policy, and educational disclaimer"
            onPress={() => go('Legal')}
          />
          {user ? (
            <>
              <Row icon={LogOut} title="Sign Out" subtitle="Sign out on this device" onPress={signOut} danger />
              <Row
                icon={Trash2}
                title="Delete Account"
                subtitle="Permanently delete your account and personal data"
                onPress={deleteAccountConfirm}
                danger
              />
            </>
          ) : null}
        </View>

        <Text style={s.version}>True Diet · Real Nutrition. Real Science. Real Results.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  error: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 19, color: colors.red, marginTop: spacing.sm },
  safe: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  kav: { flex: 1, width: '100%' },
  scroll: { width: '100%' },
  profileContent: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  back: {
    width: dimensions.backButtonSize,
    height: dimensions.backButtonSize,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  eyebrow: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 10, fontWeight: '700', letterSpacing: 1.4, color: colors.green },
  title: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 26, lineHeight: 34, fontWeight: '700', color: colors.text, marginTop: 6 },
  copy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8 },
  section: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 17, fontWeight: '700', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.md },
  hint: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, color: colors.muted, marginTop: spacing.sm },
  list: { marginTop: spacing.sm, gap: 10 },
  item: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.softBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCopy: { flex: 1, minWidth: 0 },
  itemTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 14.5, fontWeight: '700', color: colors.text },
  itemSub: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 3 },
  removeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  retryLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, marginTop: 4 },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
    marginTop: spacing.sm,
    gap: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  fieldBlock: { marginTop: spacing.sm, marginBottom: spacing.xs },
  fieldRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: spacing.md },
  fieldCol: { flex: 1, minWidth: 96 },
  label: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  valueText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 15, lineHeight: 22, color: colors.text, marginTop: 2 },
  input: {
    minHeight: dimensions.inputHeight,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 14,
    color: colors.text,
  },
  addRow: { flexDirection: 'row', gap: 10, marginTop: spacing.md, alignItems: 'center' },
  addInput: { flex: 1 },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: colors.softBlue,
    borderRadius: radius.lg,
    padding: spacing.cardPadding,
    marginTop: spacing.xl,
  },
  noticeText: { flex: 1, fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 18, color: colors.deepTeal },
  saved: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.green, marginTop: spacing.sm, textAlign: 'center' },
  pwPanel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.cardPadding,
    marginTop: spacing.sm,
    gap: 8,
  },
  cta: {
    minHeight: dimensions.buttonHeight,
    paddingVertical: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    paddingHorizontal: 16,
  },
  ctaDisabled: { opacity: 0.6 },
  ctaText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 15, fontWeight: '700', color: '#fff' },
  ctaGhost: {
    minHeight: dimensions.buttonHeightSmall,
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: 16,
  },
  ctaGhostText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 14, fontWeight: '700', color: colors.deepTeal },
  authActions: { flexDirection: 'row', gap: 10, marginTop: spacing.md, width: '100%' },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.xl,
    width: '100%',
  },
  quickCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
    gap: 4,
  },
  quickCardTitle: { fontFamily: FONT_ALIASES.chivo[600], fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 4 },
  quickCardSub: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 11.5, lineHeight: 16, color: colors.textSecondary },
  package: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.cardPadding,
  },
  packageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  packageName: { fontFamily: FONT_ALIASES.pliant[800], fontSize: 16, fontWeight: '800', color: colors.text, flex: 1, minWidth: 150 },
  packagePrice: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 16, fontWeight: '700', color: colors.deepTeal },
  packageFeature: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, color: colors.textSecondary, marginTop: spacing.sm },
  packageLink: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.deepTeal, marginTop: spacing.sm },
  priceCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.softBlue,
    padding: spacing.cardPadding,
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: spacing.xs },
  checkText: { flex: 1, fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, color: colors.text },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: 8 },
  emptyTitle: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  emptyCopy: {
    fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.softBlue,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 26, fontWeight: '700', color: colors.deepTeal },
  name: { fontFamily: FONT_ALIASES.pliant[800], fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  email: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, color: colors.textSecondary, marginTop: spacing.xs, textAlign: 'center' },
  version: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: spacing.xxl },
});
