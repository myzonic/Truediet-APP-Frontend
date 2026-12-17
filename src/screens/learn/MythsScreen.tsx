import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, ChevronRight, Search } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useResponsiveContentStyle } from '../../theme/responsive';
import { searchMyths } from '../../lib/mythContent';
import { loadMyths } from '../../lib/contentLibrary';
import { Myth } from '../../lib/mythContent';
import { FONT_ALIASES } from '../../theme/typography';

export default function MythsScreen({ navigation }: any) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Myth[] | null>(null);
  const contentStyle = useResponsiveContentStyle(s.content);

  useEffect(() => {
    let active = true;
    loadMyths()
      .then((loaded) => {
        if (active) setItems(loaded);
      })
      .catch(() => {
        if (active) setItems(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo(() => {
    const source = items ?? searchMyths('');
    const term = query.trim().toLowerCase();
    if (!term) return source;
    return source.filter(
      (m) =>
        m.claim.toLowerCase().includes(term) ||
        m.short.toLowerCase().includes(term) ||
        m.label.toLowerCase().includes(term)
    );
  }, [items, query]);
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ width: '100%' }} contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Pressable
          style={({ pressed }) => [s.back, pressed && s.pressed]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={s.eyebrow}>MYTHS & MISINFORMATION</Text>
        <Text style={s.title}>Nutrition claims deserve context.</Text>
        <Text style={s.copy}>
          Explore common food and nutrition claims and understand what the evidence actually tells us.
        </Text>
        <View style={s.search}>
          <Search size={19} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            style={s.input}
            placeholder="Search a nutrition claim"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Search a nutrition claim"
          />
        </View>
        <Text style={s.section}>{query.trim() ? 'Results' : 'Common Claims'}</Text>
        {results.length === 0 ? (
          <Text style={s.empty}>No claims match “{query.trim()}”. Try another word.</Text>
        ) : (
          results.map((m) => (
            <Pressable
              key={m.id}
              style={({ pressed }) => [s.card, pressed && s.pressed]}
              onPress={() => navigation.navigate('MythDetail', { mythId: m.id, claim: m.claim })}
              accessibilityRole="button"
              accessibilityLabel={`${m.claim}. ${m.label}`}
              accessibilityHint="Opens the evidence for this claim"
            >
              <Text style={s.label}>{m.label}</Text>
              <View style={s.claimRow}>
                <Text style={s.claim}>“{m.claim}”</Text>
                <ChevronRight size={19} color={colors.muted} />
              </View>
              <Text style={s.read}>Read the evidence</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.softBlue, alignItems: 'center' }, kav: { flex: 1, width: '100%' }, content: { width: '100%', maxWidth:CONTENT_MAX_WIDTH, padding: 24, paddingBottom: 40, backgroundColor: colors.background }, back: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 25 }, eyebrow: { fontFamily: FONT_ALIASES.chivo[700], color: colors.greenInk, fontSize: 10, fontWeight: '700', letterSpacing: 1.4 }, title: { fontFamily: FONT_ALIASES.pliant[700], fontSize: 30, lineHeight: 38, fontWeight: '700', color: colors.text, marginTop: 8 }, copy: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, lineHeight: 22, color: colors.textSecondary, marginTop: 9 }, search: { minHeight: 52, paddingVertical: 12, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, marginTop: 24 }, input: { flex: 1, marginLeft: 10, fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 14, color: colors.text }, section: { fontFamily: FONT_ALIASES.chivo[700], fontSize: 19, fontWeight: '700', color: colors.text, marginTop: 28, marginBottom: 14 }, empty: { fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 13, lineHeight: 20, color: colors.textSecondary }, card: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 18, marginBottom: 12 }, label: { fontFamily: FONT_ALIASES.sofia[700], color: colors.orangeInk, fontSize: 9, letterSpacing: 1.1, fontWeight: '700' }, claimRow: { flexDirection: 'row', alignItems: 'center', marginTop: 9 }, claim: { fontFamily: FONT_ALIASES.pliant[800], flex: 1, paddingRight: 15, fontSize: 17, lineHeight: 24, fontWeight: '800', color: colors.text }, read: { fontFamily: FONT_ALIASES.sofia[700], color: colors.deepTeal, fontSize: 12, fontWeight: '700', marginTop: 13 }, pressed: { opacity: 0.82 } });
