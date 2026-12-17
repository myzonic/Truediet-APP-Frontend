import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, Check } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { Pill, PillGroup } from '../../components/Pill';
import { ScreenContainer } from '../../components/ScreenContainer';
import { ScreenHeader } from '../../components/ScreenHeader';
import { dimensions, radius, spacing } from '../../theme/tokens';
import { addMeal, MealType } from '../../lib/track';
import { FONT_ALIASES } from '../../theme/typography';

const groups: [string, string, string][] = [
  ['protein', 'Protein', 'Eggs, fish, chicken, beans, lentils, tofu'],
  ['carbs', 'Carbohydrates', 'Rice, potatoes, oats, whole grains, whole wheat bread'],
  ['vegetables', 'Vegetables', 'Choose from a variety of colors and textures'],
  ['fruit', 'Fruit', 'Fresh, frozen, or other practical options'],
  ['fat', 'Healthy Fats', 'Avocado, nuts, seeds, olive oil'],
];

const MEALS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

function defaultMeal(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}

export default function BalancedMealScreen({ navigation }: any) {
  const [selected, setSelected] = useState<string[]>([]);
  const [mealType, setMealType] = useState<MealType>(defaultMeal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

  const save = async () => {
    if (!selected.length || saving) return;
    setSaving(true);
    setError('');
    const labels = groups.filter(([id]) => selected.includes(id)).map(([, title]) => title);
    try {
      await addMeal({
        mealType,
        description: `Balanced meal: ${labels.join(', ')}`,
        source: 'manual',
      });
      Alert.alert('Meal saved', `Your meal was added to today's Food Diary.`);
      navigation.goBack();
    } catch (e: any) {
      setError(e?.message || 'Could not save your meal. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScreenContainer keyboardShouldPersistTaps="handled">
        <ScreenHeader eyebrow="BALANCED MEAL BUILDER" title="Build your meal." onBack={() => navigation.goBack()} />
        <Text style={s.subtitle}>
          Think about variety and balance rather than trying to make every plate perfect.
        </Text>

        <Text style={s.label}>Which meal is this?</Text>
        <PillGroup>
          {MEALS.map(({ key, label }) => (
            <Pill key={key} label={label} selected={mealType === key} onPress={() => setMealType(key)} />
          ))}
        </PillGroup>

        <Text style={s.label}>Food groups</Text>
        <View style={s.groups}>
          {groups.map(([id, title, examples]) => {
            const active = selected.includes(id);
            return (
              <Pressable
                key={id}
                style={[s.group, active && s.groupActive]}
                onPress={() => toggle(id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: active }}
              >
                <View style={[s.checkbox, active && s.checkboxActive]}>
                  {active && <Check size={15} color="#fff" />}
                </View>
                <View style={s.groupContent}>
                  <Text style={s.groupTitle}>{title}</Text>
                  <Text style={s.examples}>{examples}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.summary}>
          <Text style={s.summaryLabel}>YOUR MEAL</Text>
          <Text style={s.summaryTitle}>
            {selected.length} of {groups.length} food groups added
          </Text>
          <View style={s.progress}>
            <View style={[s.progressFill, { width: `${(selected.length / groups.length) * 100}%` }]} />
          </View>
        </View>

        <View style={s.message}>
          <Text style={s.messageTitle}>No perfect plate</Text>
          <Text style={s.messageText}>
            This tool is an educational prompt, not a rigid rule. Add what feels realistic and save the meal to your log.
          </Text>
        </View>

        {error ? <Text style={s.error}>{error}</Text> : null}

        <Pressable
          style={[s.primary, (!selected.length || saving) && s.disabled]}
          disabled={!selected.length || saving}
          onPress={save}
        >
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Save This Meal</Text>}
        </Pressable>
      </ScreenContainer>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, alignItems: 'center' },
  eyebrow: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 10, letterSpacing: 1.4, fontWeight: '700', color: colors.green },
  subtitle: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 6 },
  label: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 14, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  groups: { marginTop: 4 },
  group: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.cardPadding, flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  groupActive: { borderColor: colors.green, backgroundColor: colors.softGreen },
  checkbox: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: colors.green, borderColor: colors.green },
  groupContent: { flex: 1, marginLeft: 13 },
  groupTitle: { fontFamily: FONT_ALIASES.chivo[600], fontSize: 15, fontWeight: '600', color: colors.text },
  examples: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 17, color: colors.textSecondary, marginTop: 3 },
  summary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.cardPadding, marginTop: spacing.md },
  summaryLabel: { fontFamily: FONT_ALIASES.chivo[600], fontSize: 10, letterSpacing: 1.1, fontWeight: '600', color: colors.green },
  summaryTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 5 },
  progress: { height: 8, borderRadius: 10, backgroundColor: '#E6EBE6', overflow: 'hidden', marginTop: spacing.sm },
  progressFill: { height: '100%', backgroundColor: colors.green },
  message: { backgroundColor: colors.softGreen, borderRadius: radius.lg, padding: spacing.cardPadding, marginTop: spacing.md },
  messageTitle: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 17, fontWeight: '700', color: colors.text },
  messageText: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12.5, lineHeight: 19, color: colors.textSecondary, marginTop: 5 },
  error: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 19, color: '#B91C1C', marginTop: spacing.sm },
  primary: { minHeight: dimensions.buttonHeight, paddingVertical: 12, borderRadius: radius.lg, backgroundColor: colors.deepTeal, alignItems: 'center', justifyContent: 'center', marginTop: spacing.lg },
  primaryText: { fontFamily: FONT_ALIASES.sofia[700], fontSize: 15, fontWeight: '700', color: '#fff', flexShrink: 1, textAlign: 'center' },
  disabled: { opacity: 0.45 },
});
