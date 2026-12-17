import React,{useCallback,useRef,useState} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowLeft, Plus, Trash2, TrendingUp } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useLayoutMetrics } from '../../theme/responsive';
import { addWeight, loadCheckins, loadProgress, loadWeights, removeWeight, HungerCheckin, Progress, WeightEntry } from '../../lib/track';
import { FONT_ALIASES } from '../../theme/typography';

const dayLetters=['S','M','T','W','T','F','S'];
// API data can be missing or malformed. Never let a non-finite count reach a
// chart height or a statistic: Yoga treats invalid heights as layout errors.
function safeCount(value:unknown):number{
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0,Math.floor(value)) : 0;
}
export default function ProgressPatternsScreen({navigation}:any){
  const [progress,setProgress]=useState<Progress|null>(null);
  const [checkins,setCheckins]=useState<HungerCheckin[]>([]);
  const [weights,setWeights]=useState<WeightEntry[]>([]);
  const [weightInput,setWeightInput]=useState('');
  const [savingWeight,setSavingWeight]=useState(false);
  const savingWeightRef=useRef(false);
  const [loadError,setLoadError]=useState('');
  const [loading,setLoading]=useState(true);
  // `loaded` stays false until the first response arrives, so the screen never
  // shows zeroed stats or an empty-week message while data is still loading.
  const [loaded,setLoaded]=useState(false);
  const loadSeq=useRef(0);
  const { contentWidth, horizontalPadding, columnsFor, gridItemWidth, gutter } = useLayoutMetrics();
  const statCols = columnsFor(3, 96);
  const statWidth = gridItemWidth(statCols);
  const load=useCallback(async()=>{
    const seq=++loadSeq.current;
    setLoading(true);
    setLoadError('');
    // allSettled so one failed call does not hide the data the others returned.
    const [p,c,w]=await Promise.allSettled([loadProgress(),loadCheckins(),loadWeights()]);
    // A slower response from an earlier visit must not overwrite newer data.
    if(seq!==loadSeq.current)return;
    if(p.status==='fulfilled')setProgress(p.value);
    if(c.status==='fulfilled')setCheckins(c.value);
    if(w.status==='fulfilled')setWeights(w.value);
    const failed=[p,c,w].find(r=>r.status==='rejected') as PromiseRejectedResult|undefined;
    if(failed)setLoadError('Could not load your progress right now. Please try again.');
    setLoaded(true);
    setLoading(false);
  },[]);
  useFocusEffect(useCallback(()=>{void load();return()=>{loadSeq.current+=1;};},[load]));
  const logWeight=async()=>{
    const value=weightInput.trim();
    // The ref blocks a second tap that lands before React re-renders the
    // disabled button, so one weigh-in can never be saved twice.
    if(!value||savingWeightRef.current)return;
    savingWeightRef.current=true;
    setSavingWeight(true);
    try{
      await addWeight(value);
      setWeightInput('');
      setWeights(await loadWeights());
    }catch(e:any){
      Alert.alert('Could not save weight',e?.message||'Please try again.');
    }finally{
      savingWeightRef.current=false;
      setSavingWeight(false);
    }
  };
  const confirmRemoveWeight=(entry:WeightEntry)=>{
    const when=new Date(entry.recordedAt).toLocaleDateString('en-US',{month:'short',day:'numeric'});
    Alert.alert('Remove entry',`Delete the ${entry.weight} entry from ${when}?`,[
      {text:'Keep',style:'cancel'},
      {text:'Delete',style:'destructive',onPress:async()=>{
        try{
          await removeWeight(entry.id);
          setWeights(await loadWeights());
        }catch{
          Alert.alert('Could not delete','Please try again.');
        }
      }},
    ]);
  };
  const rawDays=progress?.week.days;
  const days=(Array.isArray(rawDays)?rawDays:[])
    .filter(d=>Boolean(d)&&typeof d.date==='string'&&d.date.length>0)
    .map(d=>({date:d.date,count:safeCount(d.count)}));
  const max=Math.max(1,...days.map(d=>d.count));
  const activeDays=days.filter(d=>d.count>0).length;
  const weekCheckins=safeCount(progress?.week.checkins);
  const stats:[string,string][]=loaded?[[String(safeCount(progress?.week.meals)),'Meals logged'],[String(weekCheckins),'Check-ins'],[String(activeDays),'Active days']]:[['…','Meals logged'],['…','Check-ins'],['…','Active days']];
  // The chart needs a fixed height. With only minHeight, the columns' 100%
  // height resolves against the ScrollView's remaining space on Android and the
  // chart grows to fill the viewport, pushing everything below it out of reach.
  return <SafeAreaView style={s.safe}>
    <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ width: '100%' }}
        contentContainerStyle={[s.content,{ maxWidth: contentWidth, paddingHorizontal: horizontalPadding }]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          style={({ pressed }) => [s.back, pressed && s.pressed]}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <ArrowLeft size={22} color={colors.text} />
        </Pressable>
        <Text style={s.eyebrow}>YOUR PROGRESS</Text>
        <Text style={s.title} accessibilityRole="header">Notice the patterns.</Text>
        <Text style={s.subtitle}>Progress isn't about perfect days. Look at what is happening across your week.</Text>

        {loadError ? (
          <View style={s.errorCard}>
            <Text style={s.loadError} accessibilityRole="alert">{loadError}</Text>
            <Pressable
              style={({ pressed }) => [s.retry, pressed && s.pressed]}
              onPress={() => void load()}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Try loading your progress again"
              accessibilityState={{ disabled: loading, busy: loading }}
            >
              {loading ? <ActivityIndicator color={colors.deepTeal} /> : <Text style={s.retryText}>Try again</Text>}
            </Pressable>
          </View>
        ) : null}

        {!loaded ? (
          <View style={s.loadingRow}>
            <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading your progress" />
            <Text style={s.loadingText}>Loading your progress…</Text>
          </View>
        ) : null}

        <View style={[s.stats,{ flexWrap: 'wrap', gap: gutter }]}>
          {stats.map(([value,label],index) => (
            <View
              style={[s.stat, index === stats.length - 1 && statCols === 2 ? { width:'100%', flexBasis:'auto', flexGrow:0 } : { width: statWidth }]}
              key={label}
            >
              <Text style={s.statValue}>{value}</Text>
              <Text style={s.statLabel}>{label}</Text>
            </View>
          ))}
        </View>

        <Text style={s.section} accessibilityRole="header">This Week</Text>
        {loaded ? (progress ? (
          days.some((d) => d.count > 0) ? (
            <View
              style={s.chart}
              testID="weekly-activity-chart"
              accessible
              accessibilityRole="image"
              accessibilityLabel={`Weekly activity chart. ${days.map((d) => `${new Date(`${d.date}T00:00:00`).toLocaleDateString('en-US',{weekday:'long'})} ${d.count}`).join(', ')}.`}
            >
              {days.map((d) => {
                const dt = new Date(`${d.date}T00:00:00`);
                const pct = Math.round((d.count / max) * 100);
                return (
                  <View style={s.column} key={d.date}>
                    <View style={s.barArea}>
                      <View style={[s.bar,{ height:`${Math.max(pct,d.count>0?8:2)}%` as any }]} />
                    </View>
                    <Text style={s.day}>{dayLetters[dt.getDay()]}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>No entries yet</Text>
              <Text style={s.emptyText}>Log a meal or a check-in and your week will start to take shape here.</Text>
            </View>
          )
        ) : null) : null}

        {loaded ? (
          <View style={s.insight}>
            <View style={s.insightIcon}><TrendingUp size={22} color={colors.green} /></View>
            <Text style={s.insightLabel}>A PATTERN TO NOTICE</Text>
            <Text style={s.insightTitle}>{weekCheckins > 0 ? `You have ${weekCheckins} check-in${weekCheckins === 1 ? '' : 's'} logged this week.` : "You haven't logged any check-ins yet this week."}</Text>
            <Text style={s.insightText}>Keep observing what helps you feel satisfied and energized.</Text>
          </View>
        ) : null}

        {loaded && checkins.length > 0 ? (
          <>
            <Text style={s.section} accessibilityRole="header">Recent Check-ins</Text>
            <View style={s.checkinCard}>
              {checkins.slice(0, 10).map((c) => (
                <View key={c.id} style={s.checkinRow}>
                  <Text style={s.checkinText}>{c.hungerBefore != null ? `Hunger ${c.hungerBefore}/5` : 'Hunger —'} → {c.fullnessAfter != null ? `Fullness ${c.fullnessAfter}/5` : 'Fullness —'}</Text>
                  <Text style={s.checkinDate}>{new Date(c.createdAt).toLocaleDateString('en-US',{ month:'short', day:'numeric' })}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <Text style={s.section} accessibilityRole="header">Weight</Text>
        <View style={s.weightCard}>
          <Text style={s.weightLatest}>{!loaded ? '…' : weights.length ? weights[0].weight : '—'}</Text>
          <Text style={s.weightSub}>
            {!loaded
              ? 'Loading your latest weigh-in…'
              : weights.length
                ? `Latest · ${new Date(weights[0].recordedAt).toLocaleDateString('en-US',{ month:'short', day:'numeric' })}`
                : 'Log your weigh-ins to see the trend over time.'}
          </Text>
          <View style={s.weightRow}>
            <TextInput
              value={weightInput}
              onChangeText={setWeightInput}
              placeholder="e.g. 72 kg"
              placeholderTextColor={colors.muted}
              style={s.weightInput}
              autoCapitalize="none"
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={logWeight}
              accessibilityLabel="Weight entry"
            />
            <Pressable
              style={({ pressed }) => [s.weightBtn, (!weightInput.trim() || savingWeight) && { opacity:.5 }, pressed && s.pressed]}
              disabled={!weightInput.trim() || savingWeight}
              onPress={logWeight}
              accessibilityRole="button"
              accessibilityLabel={savingWeight ? 'Saving weight entry' : 'Add weight entry'}
              accessibilityState={{ disabled: !weightInput.trim() || savingWeight, busy: savingWeight }}
            >
              {savingWeight ? <ActivityIndicator color="#fff" /> : <Plus size={20} color="#fff" />}
            </Pressable>
          </View>
          {weights.map((w) => (
            <View key={w.id} style={s.weightEntry}>
              <Text style={s.weightEntryText}>{w.weight}</Text>
              <Text style={s.weightEntryDate}>{new Date(w.recordedAt).toLocaleDateString('en-US',{ month:'short', day:'numeric', year:'numeric' })}</Text>
              <Pressable
                onPress={() => confirmRemoveWeight(w)}
                style={({ pressed }) => [s.weightDelete, pressed && s.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`Delete weight entry ${w.weight}`}
              >
                <Trash2 size={16} color={colors.red} />
              </Pressable>
            </View>
          ))}
        </View>
        <Text style={s.disclaimer}>True Diet patterns are educational observations and are not medical diagnoses.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const s=StyleSheet.create({loadError: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.red},errorCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:14,padding:14,marginTop:10},retry:{minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:16,borderRadius:10,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,marginTop:10},retryText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:13,fontWeight:'700',color:colors.deepTeal},loadingRow:{flexDirection:'row',alignItems:'center',gap:8,marginTop:14},loadingText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.textSecondary},pressed:{opacity:0.85},weightDelete:{width:44,height:44,alignItems:'center',justifyContent:'center'},weightCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,padding:18,marginTop:14},weightLatest: {fontFamily: FONT_ALIASES.encode[700],fontSize:28,fontWeight:'700',color:colors.deepTeal},weightSub: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,color:colors.textSecondary,marginTop:4},weightRow:{flexDirection:'row',gap:10,marginTop:14},weightInput: {flex:1,minWidth:0,borderWidth:1,borderColor:colors.border,borderRadius:12,backgroundColor:colors.background,paddingHorizontal:14,paddingVertical:12,fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:15,color:colors.text},weightBtn:{width:48,height:46,flexShrink:0,borderRadius:12,backgroundColor:colors.deepTeal,alignItems:'center',justifyContent:'center'},weightEntry:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingTop:12,marginTop:12,borderTopWidth:1,borderTopColor:colors.border},weightEntryText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:14,fontWeight:'700',color:colors.text,flex:1},weightEntryDate: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,color:colors.textSecondary,marginRight:14},checkinCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,paddingHorizontal:16,marginTop:14},checkinRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.border},checkinText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,color:colors.text,flex:1,marginRight:8},checkinDate: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,color:colors.textSecondary},safe:{flex:1,width:'100%',backgroundColor:colors.background,alignItems:'center'},kav:{flex:1,width:'100%'},content:{width:'100%',maxWidth:CONTENT_MAX_WIDTH,alignSelf:'center',padding:24,paddingBottom:45},back:{width:42,height:42,borderRadius:21,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,alignItems:'center',justifyContent:'center',marginTop:8,marginBottom:25},eyebrow: {fontFamily: FONT_ALIASES.chivo[700],fontSize:10,fontWeight:'700',letterSpacing:1.4,color:colors.green},title: {fontFamily: FONT_ALIASES.pliant[700],fontSize:30,fontWeight:'700',color:colors.text,marginTop:8},subtitle: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:14,lineHeight:22,color:colors.textSecondary,marginTop:9},stats:{flexDirection:'row',justifyContent:'space-between',marginTop:27},stat:{width:'31%',backgroundColor:colors.surface,borderRadius:17,borderWidth:1,borderColor:colors.border,paddingVertical:16,paddingHorizontal:11},statValue: {fontFamily: FONT_ALIASES.encode[700],fontSize:21,fontWeight:'700',color:colors.deepTeal},statLabel: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:10,lineHeight:15,color:colors.textSecondary,marginTop:4},section: {fontFamily: FONT_ALIASES.chivo[700],fontSize:19,fontWeight:'700',color:colors.text,marginTop:30},chart:{height:190,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,flexDirection:'row',justifyContent:'space-around',alignItems:'flex-end',padding:18,marginTop:14},column:{height:'100%',alignItems:'center',justifyContent:'flex-end'},barArea:{height:125,width:18,justifyContent:'flex-end'},bar:{width:18,backgroundColor:colors.green,borderRadius:9},day: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,color:colors.textSecondary,marginTop:8},insight:{backgroundColor:colors.softGreen,borderRadius:20,padding:20,marginTop:25},insightIcon:{width:42,height:42,borderRadius:13,backgroundColor:'#fff',justifyContent:'center',alignItems:'center',marginBottom:14},insightLabel: {fontFamily: FONT_ALIASES.chivo[700],fontSize:9,fontWeight:'700',letterSpacing:1.1,color:colors.green},insightTitle: {fontFamily: FONT_ALIASES.pliant[700],fontSize:17,lineHeight:24,fontWeight:'700',color:colors.text,marginTop:6},insightText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:19,color:colors.textSecondary,marginTop:6},empty:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,padding:22,marginTop:14},emptyTitle: {fontFamily: FONT_ALIASES.pliant[700],fontSize:16,fontWeight:'700',color:colors.text},emptyText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:20,color:colors.textSecondary,marginTop:7},disclaimer: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:10,lineHeight:16,color:colors.muted,marginTop:18}});
