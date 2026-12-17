import React, { useRef } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, CheckCircle2, ChevronRight, HeartPulse, Leaf, ShieldCheck, Target, UserRound } from 'lucide-react-native';
import { CONTENT_MAX_WIDTH } from '../theme/layout';
import { colors } from '../theme/colors';
import { useLayoutMetrics } from '../theme/responsive';
import { FONT_ALIASES } from '../theme/typography';
import { dimensions, radius, spacing } from '../theme/tokens';
import { useOnboarding } from '../context/OnboardingContext';
import { AppNavigation } from '../navigation/AppNavigator';

export default function ProfileReadyScreen({ navigation }: { navigation: AppNavigation }) {
  const { data } = useOnboarding();
  const { contentWidth, horizontalPadding, isCompact, height } = useLayoutMetrics();
  const continuing = useRef(false);
  const compact = isCompact || height <= 640;

  const personal = [data.age && `Age ${data.age}`, data.sex, data.height, data.weight]
    .filter(Boolean)
    .join(' · ');

  const handleContinue = () => {
    if (continuing.current) return;
    continuing.current = true;
    navigation.replace('AccountSetup', { mode: 'signup', source: 'assessment' });
  };

  const SummaryRow = ({
    icon: Icon,
    label,
    value,
  }: {
    icon: any;
    label: string;
    value: string;
  }) => (
    <View style={s.row}>
      <View style={s.iconWrap} importantForAccessibility="no-hide-descendants" aria-hidden={true}>
        <Icon size={18} color={colors.green} />
      </View>
      <View style={s.rowBody}>
        <Text style={s.rowLabel}>{label}</Text>
        <Text style={s.rowValue}>{value || 'Not provided'}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={s.safe}>
      <View style={[s.phone, { maxWidth: contentWidth }]}>
        <View style={[s.top, { paddingHorizontal: horizontalPadding }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={6}
            onPress={() => navigation.goBack()}
            style={s.back}
          >
            <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
              <ArrowLeft size={21} color={colors.deepTeal} aria-hidden={true} />
            </View>
          </Pressable>
          <Image
            source={require('../../assets/truediet-logo.png')}
            style={s.brand}
            resizeMode="contain"
            accessibilityLabel="TrueDiet logo"
          />
          <View style={s.back} />
        </View>

        <ScrollView
          style={{ width: '100%' }}
          contentContainerStyle={[s.scrollContent, { paddingHorizontal: horizontalPadding }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[s.hero, compact && s.heroCompact]}>
            <View style={[s.badge, compact && s.badgeCompact]} importantForAccessibility="no-hide-descendants" aria-hidden={true}>
              <CheckCircle2 size={compact ? 38 : 46} color={colors.green} />
            </View>
            <Text style={[s.completeLabel, compact && s.completeLabelCompact]}>ASSESSMENT COMPLETE</Text>
            <Text style={[s.title, compact && s.titleCompact]}>Your nutrition profile is ready.</Text>
            <Text style={[s.copy, compact && s.copyCompact]}>
              We’ve organized your answers. Create your account to save your personalized profile and keep your progress in one place.
            </Text>
          </View>

          <View style={[s.progressSection, compact && s.progressSectionCompact]}>
            <View style={s.progressText}>
              <Text style={s.progressLabel}>Initial nutrition assessment</Text>
              <Text style={s.progressLabel}>100%</Text>
            </View>
            <View
              style={s.track}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel="Assessment completion"
              accessibilityValue={{ min: 0, max: 100, now: 100 }}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={100}
            >
              <View style={s.fill} />
            </View>
          </View>

          <Text style={[s.section, compact && s.sectionCompact]}>Your answers</Text>
          <SummaryRow icon={Target} label="Nutrition goal" value={data.goal} />
          <SummaryRow icon={UserRound} label="Personal details" value={personal} />
          <SummaryRow icon={HeartPulse} label="Food allergies & intolerances" value={data.allergies.join(', ')} />
          <SummaryRow icon={Leaf} label="Dietary preferences" value={data.dietaryPreferences.join(', ')} />

          <View style={[s.footer, compact && s.footerCompact]}>
            <View style={s.trust}>
              <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                <ShieldCheck size={15} color={colors.green} />
              </View>
              <Text style={s.trustText}>Customized by Registered Dietitians</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue to Create Account"
              onPress={handleContinue}
              style={({ pressed }) => [s.button, pressed && s.pressed]}
            >
              <Text style={s.buttonText}>Continue to Create Account</Text>
              <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                <ChevronRight size={19} color="#fff" />
              </View>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paleBlue, alignItems: 'center' },
  phone: { width: '100%', flex: 1, backgroundColor: colors.surface },
  top: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: dimensions.backButtonSize, height: dimensions.backButtonSize, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  brand: { width: 94, height: 38 },
  scrollContent: { width: '100%', flexGrow: 1, paddingBottom: spacing.xl },
  hero: { alignItems: 'center', marginTop: spacing.lg },
  heroCompact: { marginTop: spacing.md },
  badge: { width: 78, height: 78, borderRadius: 39, backgroundColor: colors.softGreen, alignItems: 'center', justifyContent: 'center' },
  badgeCompact: { width: 66, height: 66, borderRadius: 33 },
  completeLabel: { marginTop: spacing.md, fontFamily: FONT_ALIASES.chivo[700], fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: colors.green },
  completeLabelCompact: { marginTop: spacing.sm },
  title: { marginTop: spacing.sm, fontFamily: FONT_ALIASES.pliant[800], fontSize: 28, lineHeight: 34, fontWeight: '800', color: colors.deepTeal, textAlign: 'center' },
  titleCompact: { fontFamily: FONT_ALIASES.pliant[800], fontSize: 25, lineHeight: 31, fontWeight: '800' },
  copy: { marginTop: spacing.md, maxWidth: 360, fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  copyCompact: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 20 },
  progressSection: { marginTop: spacing.xl },
  progressSectionCompact: { marginTop: spacing.lg },
  progressText: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 11, fontWeight: '700', color: colors.green },
  track: { marginTop: spacing.sm, height: 7, borderRadius: radius.sm, backgroundColor: '#EDF1F1', overflow: 'hidden' },
  fill: { width: '100%', height: '100%', backgroundColor: colors.green, borderRadius: radius.sm },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm, fontFamily: FONT_ALIASES.chivo[700], fontSize: 19, fontWeight: '700', color: colors.deepTeal },
  sectionCompact: { marginTop: spacing.lg, fontFamily: FONT_ALIASES.chivo[700], fontSize: 17, fontWeight: '700' },
  row: { marginTop: spacing.sm, padding: 15, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.offWhite, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconWrap: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.softGreen, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, minWidth: 0 },
  rowLabel: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 11, lineHeight: 16, fontWeight: '700', color: colors.muted },
  rowValue: { marginTop: 3, fontFamily: FONT_ALIASES.sofia[700], fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.charcoal },
  footer: { marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
  footerCompact: { marginTop: spacing.lg, paddingTop: spacing.md },
  trust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.md },
  trustText: { fontFamily: FONT_ALIASES.sofia[500], fontSize: 12, fontWeight: '500', color: colors.deepTeal },
  button: { minHeight: dimensions.buttonHeight, borderRadius: radius.lg, backgroundColor: colors.deepTeal, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  buttonText: { fontFamily: FONT_ALIASES.sofia[700], color: '#fff', fontSize: 16, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  pressed: { opacity: 0.82 },
});
