import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Animated, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../theme/layout';
import { CheckCircle2, ClipboardCheck } from 'lucide-react-native';
import { AppNavigation } from '../navigation/AppNavigator';
import { colors } from '../theme/colors';
import { useLayoutMetrics } from '../theme/responsive';
import { radius, spacing } from '../theme/tokens';
import { FONT_ALIASES } from '../theme/typography';

export default function BuildingProfileScreen({ navigation }: { navigation: AppNavigation }) {
  const progress = useRef(new Animated.Value(0)).current;
  const [progressPercent, setProgressPercent] = useState(0);
  const { contentWidth, horizontalPadding } = useLayoutMetrics();
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: 1800, useNativeDriver: false });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listenerId = progress.addListener(({ value }) => setProgressPercent(Math.round(value * 100)));
    animation.start(({ finished }) => {
      if (finished) timer = setTimeout(() => navigation.replace('ProfileReady'), 350);
    });
    return () => {
      animation.stop();
      progress.removeListener(listenerId);
      if (timer) clearTimeout(timer);
    };
  }, [navigation, progress]);
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <SafeAreaView style={s.safe}>
      <View style={[s.phone, { maxWidth: contentWidth }]}>
        <ScrollView
          style={{ width: '100%' }}
          contentContainerStyle={[s.scrollContent, { paddingHorizontal: horizontalPadding }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Image source={require('../../assets/truediet-logo.png')} style={s.logo} accessibilityLabel="TrueDiet logo" />
          <View style={s.wrap}>
            <View style={s.icon} importantForAccessibility="no-hide-descendants" aria-hidden={true}>
              <ClipboardCheck size={34} color={colors.teal} />
            </View>
            <Text style={s.title}>Building your nutrition profile</Text>
            <Text style={s.copy}>We’re organizing your answers to personalize your True Diet experience.</Text>
            <View
              style={s.track}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel="Profile building progress"
              accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
            >
              <Animated.View style={[s.fill, { width }]} />
            </View>
            <View style={s.list}>
              {['Nutrition goals', 'Personal details', 'Food allergies & intolerances', 'Dietary preferences'].map(x => (
                <View key={x} style={s.row}>
                  <View importantForAccessibility="no-hide-descendants" aria-hidden={true}>
                    <CheckCircle2 size={19} color={colors.green} />
                  </View>
                  <Text style={s.rowText}>{x}</Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  phone: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, maxHeight: 915, flex: 1, backgroundColor: colors.surface },
  logo: { width: 94, height: 40, alignSelf: 'center', marginTop: spacing.lg, resizeMode: 'contain' },
  scrollContent: { flexGrow: 1, width: '100%', alignItems: 'center' },
  wrap: { flexGrow: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  icon: { width: 78, height: 78, borderRadius: 39, backgroundColor: colors.softGreen, alignItems: 'center', justifyContent: 'center' },
  title: {fontFamily: FONT_ALIASES.pliant[800],  marginTop: spacing.xl, color: colors.deepTeal, fontSize: 27, lineHeight: 34, fontWeight: '800', textAlign: 'center' },
  copy: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',  marginTop: spacing.sm, maxWidth: 320, color: colors.muted, fontSize: 15, lineHeight: 23, textAlign: 'center' },
  track: { width: '100%', height: 7, marginTop: spacing.xl, borderRadius: radius.sm, backgroundColor: '#EDF1F1', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.green },
  list: { width: '100%', marginTop: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: spacing.sm },
  rowText: {fontFamily: FONT_ALIASES.sofia[600],  color: colors.charcoal, fontSize: 14, fontWeight: '600' },
});
