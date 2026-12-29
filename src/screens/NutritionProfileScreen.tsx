import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../theme/layout';
import { BookOpen, ChevronRight, HeartPulse, Leaf, Target } from 'lucide-react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { useAuth } from '../context/AuthContext';
import { loadProfile, ProfileRecord } from '../lib/profile';
import { colors } from '../theme/colors';

function toOnboardingData(profile: ProfileRecord) {
  return {
    goal: profile.goal || '',
    age: profile.age || '',
    sex: profile.sex || '',
    height: profile.height || '',
    weight: profile.weight || '',
    allergies: Array.isArray(profile.allergies) ? profile.allergies : [],
    dietaryPreferences: Array.isArray(profile.dietaryPreferences) ? profile.dietaryPreferences : [],
  };
}

export default function NutritionProfileScreen({ navigation }: { navigation: any }) {
  const { updateData } = useOnboarding();
  const { user, isLoading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const fetchProfile = useCallback(async () => {
    const currentRequest = ++requestId.current;
    if (!user?.id) {
      setProfile(null);
      setError('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    setProfile(null);
    try {
      const response = await loadProfile();
      if (currentRequest !== requestId.current) return;
      // Do not trust a response that is not for the session currently held by
      // AuthContext. This protects account switching even if a stale request
      // completes after logout/login.
      if (response?.user?.id !== user.id) {
        throw new Error('The profile response did not belong to the signed-in account.');
      }
      const next = response.profile || null;
      setProfile(next);
      if (next) updateData(toOnboardingData(next));
    } catch (cause: any) {
      if (currentRequest !== requestId.current) return;
      setProfile(null);
      setError(cause?.message || 'Could not load your nutrition profile.');
    } finally {
      setLoading(false);
    }
  }, [updateData, user?.id]);

  useEffect(() => {
    if (authLoading) return;
    fetchProfile().catch(() => undefined);
    return () => {
      requestId.current += 1;
    };
  }, [authLoading, fetchProfile]);

  const goal = profile?.goal || '';
  const preferences = profile?.dietaryPreferences?.join(', ') || '';
  const allergies = profile?.allergies?.join(', ') || '';

  const Row = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
    <View style={s.summary}>
      <Icon size={20} color={colors.green} />
      <View>
        <Text style={s.small}>{label}</Text>
        <Text style={s.value}>{value || 'Not selected'}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.phone}>
        <Image source={require('../../assets/truediet-logo.png')} style={s.logo} />
        <ScrollView contentContainerStyle={s.wrap}>
          <Text style={s.eyebrow}>PERSONALIZED EDUCATION</Text>
          <Text style={s.title}>A clearer path starts here.</Text>
          <Text style={s.copy}>Your profile guides the education and practical tools True Diet highlights for you.</Text>

          {authLoading || loading ? (
            <View style={s.state}>
              <ActivityIndicator color={colors.deepTeal} />
              <Text style={s.stateText}>Loading your profile…</Text>
            </View>
          ) : error ? (
            <View style={s.state}>
              <Text style={s.error}>{error}</Text>
              <Pressable style={s.retry} onPress={fetchProfile} accessibilityRole="button">
                <Text style={s.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : !user ? (
            <View style={s.state}><Text style={s.stateText}>Sign in to view your nutrition profile.</Text></View>
          ) : (
            <>
              <Row icon={Target} label="Your focus" value={goal} />
              <Row icon={Leaf} label="Dietary preferences" value={preferences} />
              <Row icon={HeartPulse} label="Allergy considerations" value={allergies} />
              {!profile ? <Text style={s.empty}>Your profile is ready for your goals and preferences.</Text> : null}
            </>
          )}

          <Text style={s.section}>Recommended to explore</Text>
          {[['Understanding food labels', 'LabelReading'], ['Evidence behind nutrition claims', 'Myths'], ['Mindful eating tools', 'Tools']].map(([label, route]) => (
            <Pressable key={route} style={s.rec} onPress={() => navigation.getParent('Root')?.replace('Main', { screen: route })}>
              <BookOpen size={19} color={colors.teal} />
              <Text style={s.recText}>{label}</Text>
              <ChevronRight size={19} color={colors.teal} />
            </Pressable>
          ))}
          <View style={s.notice}><Text style={s.noticeText}>True Diet provides education, not diagnosis or medical nutrition therapy.</Text></View>
          <Pressable onPress={() => navigation.getParent('Root')?.replace('Main')} style={s.button}><Text style={s.buttonText}>Go to Home</Text></Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paleBlue, alignItems: 'center' },
  phone: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, maxHeight: 915, flex: 1, backgroundColor: '#fff' },
  logo: { width: 94, height: 40, alignSelf: 'center', marginTop: 12, resizeMode: 'contain' },
  wrap: { padding: 24, paddingTop: 18, paddingBottom: 36 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: colors.orange, textAlign: 'center' },
  title: { marginTop: 8, fontSize: 30, lineHeight: 36, fontWeight: '800', color: colors.teal, textAlign: 'center' },
  copy: { marginTop: 12, fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center' },
  summary: { marginTop: 14, padding: 15, borderWidth: 1, borderColor: colors.border, borderRadius: 14, flexDirection: 'row', gap: 12 },
  small: { fontSize: 11, fontWeight: '700', color: colors.muted },
  value: { marginTop: 3, fontSize: 14, fontWeight: '700', color: colors.charcoal },
  section: { marginTop: 27, fontSize: 20, fontWeight: '800', color: colors.teal },
  rec: { marginTop: 10, padding: 15, borderRadius: 14, backgroundColor: colors.offWhite, flexDirection: 'row', alignItems: 'center', gap: 11 },
  recText: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.charcoal },
  state: { marginTop: 20, padding: 18, borderRadius: 14, backgroundColor: colors.paleBlue, alignItems: 'center' },
  stateText: { marginTop: 8, fontSize: 13, color: colors.muted, textAlign: 'center' },
  error: { fontSize: 13, lineHeight: 19, color: colors.red, textAlign: 'center' },
  retry: { marginTop: 12, paddingHorizontal: 20, paddingVertical: 11, borderRadius: 12, backgroundColor: colors.deepBlue },
  retryText: { color: '#fff', fontWeight: '800' },
  empty: { marginTop: 14, fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center' },
  notice: { marginTop: 18, padding: 14, borderRadius: 14, backgroundColor: colors.paleBlue },
  noticeText: { fontSize: 12, lineHeight: 18, color: colors.teal },
  button: { height: 56, marginTop: 26, borderRadius: 14, backgroundColor: colors.deepBlue, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
