import React,{useCallback,useEffect,useRef,useState} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowLeft, BookOpen, CalendarDays, ChevronRight, Clock3, FileText, Headphones, Heart, ListChecks, LockKeyhole, Mic, Play, Rss, Search, ShieldCheck, ShoppingCart, Sparkles } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useLayoutMetrics, useResponsiveContentStyle } from '../../theme/responsive';
import { allArticles } from '../../lib/learnContent';
import { listRegistrations, registerForSession, unregisterFromSession, Registration } from '../../lib/registrations';
import { loadLibrary, LibraryItem, ResourceCategory, loadContentDetail, loadResourceCategories, loadResourceDetail, parseResourceSections, loadResourceRecommended, loadResourceRecentlyAdded, resourceCategoryLabel, searchResources } from '../../lib/contentLibrary';
import { safeHttpsUrl, resolvePodcastSlugFromEpisodes, cleanEpisodeNotes } from '../../lib/podcast';
import { loadSavedContent, ContentSummary, saveContent, unsaveContent } from '../../lib/content';
import { listProgress, recordResourceView, completeResource, ResourceProgressItem } from '../../lib/resourceHub';
import { FONT_ALIASES } from '../../theme/typography';

const Shell=({navigation,children,hideBack}:{navigation:any;children:React.ReactNode;hideBack?:boolean})=>{
  const { contentWidth, horizontalPadding } = useLayoutMetrics();
  return <SafeAreaView style={s.safe}><ScrollView style={{ width: '100%' }} contentContainerStyle={[s.content,{ maxWidth: contentWidth, paddingHorizontal: horizontalPadding, alignSelf: 'center' }]} showsVerticalScrollIndicator={false}>{hideBack?null:<Pressable style={s.back} onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={6}><ArrowLeft size={22} color={colors.text}/></Pressable>}{children}</ScrollView></SafeAreaView>;
};

const Row=({icon:Icon,title,subtitle,onPress}:{icon:any;title:string;subtitle:string;onPress:()=>void})=><Pressable style={s.row} onPress={onPress}><View style={s.rowIcon}><Icon size={21} color={colors.deepTeal}/></View><View style={s.rowText}><Text style={s.rowTitle}>{title}</Text><Text style={s.rowSub}>{subtitle}</Text></View><ChevronRight size={19} color={colors.muted}/></Pressable>;



export function ResourcesHubScreen({navigation}:any){
  const [items,setItems]=useState<LibraryItem[]>([]);
  const [saved,setSaved]=useState<ContentSummary[]>([]);
  const [categories,setCategories]=useState<ResourceCategory[]>([]);
  const [recommended,setRecommended]=useState<LibraryItem[]>([]);
  const [recently,setRecently]=useState<LibraryItem[]>([]);
  const [continueItems,setContinueItems]=useState<ResourceProgressItem[]>([]);
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState<{library?:boolean;categories?:boolean;recommended?:boolean;recently?:boolean}>({});
  const [reloadKey,setReloadKey]=useState(0);
  const { columnsFor, gridItemWidth, gutter } = useLayoutMetrics();
  const quickCols = columnsFor(2, 140);
  const quickWidth = gridItemWidth(quickCols);
  useEffect(()=>{
    let active=true;
    setLoading(true);
    setFailed({});
    // One failing section must not blank the whole hub, and an offline request
    // must not be presented as an empty catalogue. Each request settles
    // independently so its section can offer its own retry.
    const settle=<T,>(promise:Promise<T>)=>promise.then((value)=>({value})).catch(()=>null);
    Promise.all([
      settle(loadLibrary('resource',{throwOnError:true})),
      settle(loadSavedContent()),
      settle(loadResourceCategories({throwOnError:true})),
      settle(loadResourceRecommended(6,{throwOnError:true})),
      settle(loadResourceRecentlyAdded(6,{throwOnError:true})),
    ]).then(([library,savedItems,categoryItems,recommendedItems,recentlyItems])=>{
      if(!active)return;
      if(library)setItems(library.value);
      if(savedItems)setSaved(savedItems.value);
      if(categoryItems)setCategories(categoryItems.value);
      if(recommendedItems)setRecommended(recommendedItems.value);
      if(recentlyItems)setRecently(recentlyItems.value);
      setFailed({
        library:!library,
        categories:!categoryItems,
        recommended:!recommendedItems,
        recently:!recentlyItems,
      });
    }).finally(()=>{if(active)setLoading(false);});
    listProgress().then((p)=>{if(active)setContinueItems(p.continue.slice(0,3));}).catch(()=>{/* anonymous or offline */});
    return()=>{active=false;};
  },[reloadKey]);
  const ICONS:Record<string,any>={book:BookOpen,heart:Heart,shield:ShieldCheck,calendar:CalendarDays,headphones:Headphones,cart:ShoppingCart};
  const featured=items.slice(0,6);
  // A guide is shown once. With a small catalogue the newest and recommended
  // lists overlap completely, which used to render the same cards three times.
  const featuredSlugs=new Set(featured.map((i)=>i.slug));
  const recommendedItems=recommended.filter((i)=>!featuredSlugs.has(i.slug));
  const recommendedSlugs=new Set(recommendedItems.map((i)=>i.slug));
  const recentlyItems=recently.filter((i)=>!featuredSlugs.has(i.slug)&&!recommendedSlugs.has(i.slug));
  const retry=()=>setReloadKey((key)=>key+1);
  const failedHint=<View style={s.stateCard} accessibilityRole="alert"><Text style={s.stateTitle}>We couldn't load this section.</Text><Text style={s.stateCopy}>Check your connection and try again.</Text><Pressable onPress={retry} accessibilityRole="button" accessibilityLabel="Try loading this section again" style={({pressed})=>[s.retry,pressed&&s.pressed]}><Text style={s.retryText}>Try again</Text></Pressable></View>;
  const resourceCard=(item:LibraryItem)=><Pressable key={item.slug} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={()=>navigation.navigate('ResourceDetail',{slug:item.slug,title:item.title})} accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.subtitle||'Guide'}`}><Text style={s.label}>{resourceCategoryLabel(item.category).toUpperCase()}</Text><Text style={s.cardTitle}>{item.title}</Text><Text style={s.cardSummary}>{item.subtitle}</Text><Text style={s.read}>{item.durationMinutes?`${item.durationMinutes} min read`:'Guide'}</Text></Pressable>;
  const savedParams=(item:ContentSummary)=>{
    switch(item.route){
      case 'Article': return {articleId:item.id,title:item.title};
      case 'MythDetail': return {mythId:String(item.id).replace(/^myth-/,''),claim:item.title};
      case 'RecipeDetail': return {recipeId:String(item.id).replace(/^recipe-/,''),title:item.title};
      default: return {slug:item.slug||item.id,title:item.title};
    }
  };
  const quickActions: { title: string; subtitle: string; icon: any; action: () => void }[] = [
    { title:'My Resources', subtitle:'Progress, plans, lists and saved items', icon:Heart, action:()=>navigation.navigate('MyResources') },
    { title:'Plan My Meals', subtitle:'Weekly meal plans and balanced plates', icon:CalendarDays, action:()=>navigation.navigate('MealPlans') },
    { title:'Grocery Lists', subtitle:'Build and tick off your shopping list', icon:ShoppingCart, action:()=>navigation.navigate('GroceryLists') },
    { title:'Nutrition Reference', subtitle:'Macros, micronutrients and food groups', icon:ShieldCheck, action:()=>navigation.navigate('NutritionReference') },
    { title:'Blog & Articles', subtitle:'Current evidence-based education', icon:FileText, action:()=>navigation.navigate('Blog') },
    { title:'Webinars & Classes', subtitle:'Live and recorded nutrition classes', icon:Play, action:()=>navigation.navigate('Webinars') },
    { title:'Podcast', subtitle:'Nutrition conversations with context', icon:Headphones, action:()=>navigation.navigate('Podcast') },
  ];
  const tools: { title: string; subtitle: string; icon: any; action: () => void }[] = [
    { title:'Weekly Meal Planner', subtitle:'Fill a 7-day plan and export it to groceries', icon:CalendarDays, action:()=>navigation.navigate('MealPlans') },
    { title:'Worksheets', subtitle:'Guided exercises you can finish in minutes', icon:FileText, action:()=>navigation.navigate('Worksheets') },
    { title:'Checklists', subtitle:'Repeating routines with saved progress', icon:ListChecks, action:()=>navigation.navigate('Checklists') },
    { title:'Templates', subtitle:'Printable structures for meals and habits', icon:Sparkles, action:()=>navigation.navigate('ResourceTemplates') },
    { title:'Food Label Reader', subtitle:'Read nutrition labels step by step', icon:BookOpen, action:()=>navigation.navigate('LabelReading') },
  ];
  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>RESOURCES</Text>
    <Text style={s.title} accessibilityRole="header">Practical guidance to return to.</Text>
    <Text style={s.copy}>Evidence-based guides, tools, and learning resources for everyday nutrition decisions.</Text>
    <Pressable style={s.searchBar} onPress={()=>navigation.navigate('ResourceSearch')} accessibilityRole="button" accessibilityLabel="Search resources, guides and tools"><Search size={18} color={colors.muted}/><Text style={s.searchText}>Search resources, guides, tools…</Text></Pressable>
    <Pressable style={s.savedBar} onPress={()=>navigation.navigate('SavedContent')} accessibilityRole="button" accessibilityLabel={`Saved resources. ${saved.length} saved`}><Heart size={16} color={colors.deepTeal}/><Text style={s.savedBarText}>Saved resources</Text><Text style={s.savedBarCount}>{saved.length}</Text></Pressable>
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Featured Resources</Text>
      <Text style={s.sectionSub}>Hand-picked guides from the True Diet library.</Text>
      {loading ? <Text style={s.hint}>Loading resources…</Text> : failed.library ? failedHint : featured.length===0 ? <Text style={s.hint}>No resources are published yet.</Text> : featured.map(resourceCard)}
    </View>
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Quick Actions</Text>
      <View style={[s.quickGrid,{ gap: gutter }]}>{quickActions.map((q)=>(<Pressable key={q.title} style={({pressed})=>[s.quickItem,{ width: quickWidth, flexBasis: 'auto', flexGrow: 0 },pressed&&s.pressed]} onPress={q.action} accessibilityRole="button" accessibilityLabel={`${q.title}. ${q.subtitle}`}><View style={s.quickIcon}><q.icon size={20} color={colors.deepTeal}/></View><View style={s.quickBody}><Text style={s.quickTitle}>{q.title}</Text><Text style={s.quickSub}>{q.subtitle}</Text></View></Pressable>))}</View>
    </View>
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Browse Categories</Text>
      {loading ? <Text style={s.hint}>Loading categories…</Text> : failed.categories ? failedHint : categories.length===0 ? <Text style={s.hint}>No categories are available yet.</Text> : <View style={s.categoryGrid}>{categories.map((c:ResourceCategory)=>{ const Icon = ICONS[c.icon || 'book'] || BookOpen; return <Pressable key={c.slug} style={({pressed})=>[s.categoryCard,pressed&&s.pressed]} onPress={()=>navigation.navigate('ResourceCategory',{category:c.slug,title:c.title})} accessibilityRole="button" accessibilityLabel={`${c.title}. ${c.description}`}><View style={s.categoryIcon}><Icon size={20} color={colors.deepTeal}/></View><View style={s.rowText}><Text style={s.categoryTitle}>{c.title}</Text><Text style={s.categorySub}>{c.description}</Text></View><ChevronRight size={18} color={colors.muted}/></Pressable>; })}</View>}
    </View>
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Practical Tools</Text>
      {tools.map((t)=>(<Pressable key={t.title} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={t.action} accessibilityRole="button" accessibilityLabel={`${t.title}. ${t.subtitle}`}><View style={s.cardHead}><View style={s.rowIcon}><t.icon size={20} color={colors.deepTeal}/></View><ChevronRight size={18} color={colors.muted}/></View><Text style={s.cardTitle}>{t.title}</Text><Text style={s.cardSummary}>{t.subtitle}</Text></Pressable>))}
    </View>
    {(loading || failed.recommended || recommendedItems.length>0) && <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Recommended Resources</Text>
      {loading ? <Text style={s.hint}>Loading recommendations…</Text> : failed.recommended ? failedHint : recommendedItems.map(resourceCard)}
    </View>}
    {(loading || failed.recently || recentlyItems.length>0) && <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Recently Added</Text>
      {loading ? <Text style={s.hint}>Loading recent resources…</Text> : failed.recently ? failedHint : recentlyItems.map(resourceCard)}
    </View>}
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">My Saved Resources</Text>
      {saved.length===0 ? <Text style={s.hint}>Nothing saved yet. Tap save on any resource to keep it here.</Text> : saved.map((item:ContentSummary)=><Pressable key={item.id} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={()=>navigation.navigate(item.route||'ResourceDetail',savedParams(item))} accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.subtitle||''}`}><Text style={s.label}>{(item.type||'').toUpperCase()}</Text><Text style={s.cardTitle}>{item.title}</Text><Text style={s.cardSummary}>{item.subtitle}</Text></Pressable>)}
    </View>
    {continueItems.length>0 && <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">Continue Where You Left Off</Text>
      {continueItems.map((p)=><Pressable key={p.slug} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={()=>navigation.navigate('ResourceDetail',{slug:p.slug,title:p.title})} accessibilityRole="button" accessibilityLabel={`${p.title}. ${p.progress}% explored`}><Text style={s.label}>{p.type.toUpperCase()}</Text><Text style={s.cardTitle}>{p.title}</Text><Text style={s.cardSummary}>{p.progress}% explored</Text></Pressable>)}
    </View>}
  </Shell>;
}

export function ResourceDetailScreen({navigation,route}:any){
  const slug=typeof route?.params?.slug==='string'?route.params.slug.trim():'';
  const fallbackTitle=route?.params?.title||'A practical nutrition guide.';
  const fallbackCopy='Use this evidence-based resource at your own pace. It is designed to help you build understanding, not follow rigid food rules.';
  const [resource,setResource]=useState<(LibraryItem & { body?: string }) | null>(null);
  const [status,setStatus]=useState<'loading'|'loaded'|'not_found'|'error'|'locked'|'unauthorized'>(slug?'loading':'not_found');
  const [reloadKey,setReloadKey]=useState(0);
  const [saving,setSaving]=useState(false);
  const [saved,setSaved]=useState(false);
  const [finishing,setFinishing]=useState(false);
  const [done,setDone]=useState(false);
  const savingRef=useRef(false);
  const finishingRef=useRef(false);
  const title=resource?.title||fallbackTitle;
  const savedId=slug||`resource-${title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`;
  // Only the body that actually exists is rendered. The old generic fallback
  // sections invented a four-part guide for resources that have no body yet.
  const sections=parseResourceSections(resource?.body,resource?.subtitle);

  useEffect(()=>{
    let active=true;
    setDone(false);
    setResource(null);
    setSaved(false);

    if(!slug){
      setStatus('not_found');
      return()=>{active=false;};
    }

    setStatus('loading');
    (async()=>{
      const result=await loadResourceDetail(slug);
      if(!active)return;
      if(result.status==='loaded'){
        setResource(result.resource);
        setStatus('loaded');
        recordResourceView(slug);
        const items=await loadSavedContent().catch(()=>[]);
        if(active)setSaved(items.some((item)=>item.id===savedId||item.slug===savedId));
        return;
      }
      setStatus(result.status==='locked'?'locked':result.status==='unauthorized'?'unauthorized':result.status==='not_found'?'not_found':'error');
    })();

    return()=>{active=false;};
  },[slug,reloadKey]);

  const onSave=async()=>{
    // The ref blocks a second tap that lands before React re-renders the
    // disabled button, so one resource can never be saved twice.
    if(savingRef.current||status!=='loaded'||!resource)return;
    savingRef.current=true;
    setSaving(true);
    try{
      if(saved){
        await unsaveContent(savedId);
        setSaved(false);
        Alert.alert('Removed','This resource was removed from your saved content.');
      }else{
        await saveContent(savedId,{title,subtitle:resource?.subtitle||'Guide',route:'ResourceDetail',type:'resource'});
        setSaved(true);
        Alert.alert('Saved','This resource was added to your saved content.');
      }
    }catch(e:any){
      Alert.alert(saved?'Could not remove':'Could not save',e?.message||'Please try again.');
    }finally{
      savingRef.current=false;
      setSaving(false);
    }
  };

  const onFinish=async()=>{
    if(!slug||finishingRef.current||done)return;
    finishingRef.current=true;
    setFinishing(true);
    try{
      await completeResource(slug);
      setDone(true);
      Alert.alert('Nice work','Marked as complete. Find it under My Resources > Completed.');
    }catch(e:any){
      Alert.alert('Could not update',e?.message||'Please sign in and try again.');
    }finally{
      finishingRef.current=false;
      setFinishing(false);
    }
  };

  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>{status==='locked'?'PREMIUM RESOURCE':'RESOURCE'}</Text>
    {status==='loading'?<>
      <Text style={s.title} accessibilityRole="header">{fallbackTitle}</Text>
      <View style={s.loadingRow}>
        <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading this resource"/>
        <Text style={s.hint}>Loading this resource…</Text>
      </View>
    </>:status==='not_found'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>This resource isn't available.</Text>
      <Text style={s.stateCopy}>It may have been removed, or the link may be out of date. Go back to the library to keep browsing.</Text>
      <Pressable onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to the resource library" style={({pressed})=>[s.retry,pressed&&s.pressed]}>
        <Text style={s.retryText}>Back to library</Text>
      </Pressable>
    </View>:status==='error'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't load this resource.</Text>
      <Text style={s.stateCopy}>Please check your connection and try again, or go back to the library.</Text>
      <Pressable onPress={()=>setReloadKey((key)=>key+1)} accessibilityRole="button" accessibilityLabel="Try again to load this resource" style={({pressed})=>[s.retry,pressed&&s.pressed]}>
        <Text style={s.retryText}>Try again</Text>
      </Pressable>
    </View>:status==='unauthorized'?<View style={s.stateCard} accessibilityRole="alert">
      <LockKeyhole size={30} color={colors.deepTeal}/>
      <Text style={s.stateTitle}>Sign in to open this resource.</Text>
      <Text style={s.stateCopy}>This resource is part of True Diet membership and is available to signed-in members. Sign in to continue reading.</Text>
      <Pressable onPress={()=>navigation.navigate('Login')} accessibilityRole="button" accessibilityLabel="Sign in to open this resource" style={({pressed})=>[s.cta,pressed&&s.pressed]}>
        <Text style={s.ctaText}>Sign in</Text>
      </Pressable>
      <Pressable onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to the resource library" style={({pressed})=>[s.link,pressed&&s.pressed]}>
        <Text style={s.linkText}>Back to the library</Text>
      </Pressable>
    </View>:status==='locked'?<>
      <Text style={s.title} accessibilityRole="header">{fallbackTitle}</Text>
      <View style={s.stateCard}>
        <LockKeyhole size={30} color={colors.deepTeal}/>
        <Text style={s.stateTitle}>This resource is part of True Diet membership.</Text>
        <Text style={s.stateCopy}>Upgrade to open the full resource and the rest of the premium library. Free guides stay available without a membership.</Text>
        <Pressable onPress={()=>navigation.navigate('FreePremium')} accessibilityRole="button" accessibilityLabel="View membership options" style={({pressed})=>[s.cta,pressed&&s.pressed]}>
          <Text style={s.ctaText}>View membership options</Text>
        </Pressable>
        <Pressable onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to the resource library" style={({pressed})=>[s.link,pressed&&s.pressed]}>
          <Text style={s.linkText}>Back to library</Text>
        </Pressable>
      </View>
    </>:<>
      <Text style={s.title} accessibilityRole="header">{title}</Text>
      {resource?.category?<Text style={s.meta}>{resourceCategoryLabel(resource.category)}</Text>:null}
      <Text style={s.copy}>{resource?.subtitle||fallbackCopy}</Text>
      {sections.length>0?<View style={s.callout}>
        <Text style={s.calloutLabel}>HOW TO USE THIS</Text>
        <Text style={s.calloutText}>Read a section at a time. Notice what feels realistic for your life, and start there — small, steady steps are easier to keep.</Text>
      </View>:null}
      {sections.map((item,index)=>
        <View key={`${item.heading}-${index}`} style={s.section}>
          <Text style={s.sectionTitle} accessibilityRole="header">{item.heading}</Text>
          <Text style={s.sectionText}>{item.body}</Text>
        </View>
      )}
      <Text style={s.disclaimer}>True Diet provides education, not diagnosis or medical nutrition therapy.</Text>
      {resource?<Pressable
        style={({pressed})=>[s.cta,saved&&s.doneStyle,saving&&{opacity:0.6},pressed&&!saving&&s.pressed]}
        disabled={saving}
        onPress={onSave}
        accessibilityRole="button"
        accessibilityLabel={saving?'Updating saved resource':saved?'Remove saved resource':'Save Resource'}
        accessibilityState={{disabled:saving,selected:saved}}
      >
        <Text style={[s.ctaText,saved&&{color:colors.deepTeal}]}>{saving?'Saving…':saved?'Saved ✓':'Save Resource'}</Text>
      </Pressable>:null}
      {resource&&slug?<Pressable
        style={({pressed})=>[s.cta,s.doneStyle,(finishing||done)&&{opacity:0.6},pressed&&!finishing&&!done&&s.pressed]}
        disabled={finishing||done}
        onPress={onFinish}
        accessibilityRole="button"
        accessibilityLabel={done?'Resource completed':finishing?'Marking resource complete':'Mark Complete'}
        accessibilityState={{disabled:finishing||done,selected:done}}
      >
        <Text style={[s.ctaText,done&&{color:colors.deepTeal}]}>{done?'Completed ✓':finishing?'Saving…':'Mark Complete'}</Text>
      </Pressable>:null}
    </>}
  </Shell>;
}

export function ResourceSearchScreen({navigation}:any){
  const contentStyle=useResponsiveContentStyle(s.content);
  const [query,setQuery]=useState('');
  const [debounced,setDebounced]=useState('');
  const [type,setType]=useState('all');
  const [category,setCategory]=useState('all');
  const [results,setResults]=useState<LibraryItem[]>([]);
  const [loading,setLoading]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>{setDebounced(query.trim());},300);return()=>{clearTimeout(t);};},[query]);
  useEffect(()=>{let active=true;setLoading(true);searchResources(debounced||'resource',type==='all'?'resource':type,category==='all'?undefined:category).then((r)=>{if(active)setResults(r);}).catch(()=>{if(active)setResults([]);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[debounced,type,category]);
  const TYPE_OPTIONS=[{value:'all',label:'All'},{value:'resource',label:'Guides'},{value:'article',label:'Articles'},{value:'myth',label:'Myths'},{value:'podcast',label:'Podcasts'},{value:'webinar',label:'Webinars'},{value:'class',label:'Classes'}];
  return <SafeAreaView style={s.safe}><ScrollView style={{ width: '100%' }} contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled"><Pressable style={s.back} onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={6}><ArrowLeft size={22} color={colors.text}/></Pressable><Text style={s.eyebrow}>SEARCH</Text><Text style={s.title}>Find what you need.</Text><Text style={s.copy}>Search True Diet guides, articles, myths, podcasts, and classes.</Text><View style={s.searchBar}><Search size={18} color={colors.muted}/><TextInput value={query} onChangeText={setQuery} placeholder="Search resources…" placeholderTextColor={colors.muted} style={s.searchInput}/></View><View style={s.chipRow}>{TYPE_OPTIONS.map((o)=><Pressable key={o.value} style={type===o.value?s.chipActive:s.chip} onPress={()=>setType(o.value)}><Text style={type===o.value?s.chipTextActive:s.chipText}>{o.label}</Text></Pressable>)}</View>{loading?<Text style={s.hint}>Searching…</Text>:<><Text style={s.resultCount}>{results.length} result{results.length===1?'':'s'}</Text>{results.length===0?<Text style={s.hint}>No results found. Try a different search.</Text>:results.map((r:LibraryItem)=><Pressable key={r.slug} style={s.card} onPress={()=>navigation.navigate('ResourceDetail',{slug:r.slug})}><Text style={s.label}>{resourceCategoryLabel(r.category).toUpperCase()}</Text><Text style={s.cardTitle}>{r.title}</Text><Text style={s.cardSummary}>{r.subtitle}</Text><Text style={s.read}>{r.durationMinutes?`${r.durationMinutes} min read`:'Guide'}</Text></Pressable>)}</>}</ScrollView></SafeAreaView>;
}

export function ResourceCategoryScreen({navigation,route}:any){
  const contentStyle=useResponsiveContentStyle(s.content);
  const category=(route?.params?.category || 'general').toLowerCase();
  const [items,setItems]=useState<LibraryItem[]>([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;setLoading(true);loadLibrary('resource').then((all)=>{if(!active)return;const filtered=all.filter((i)=>Boolean(i.category)&&i.category!.toLowerCase()===category);setItems(filtered);}).catch(()=>{if(active)setItems([]);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[category]);
  const title=(route?.params?.title as string) || category.split('-').map((w)=>w[0].toUpperCase()+w.slice(1)).join(' ');
  return <SafeAreaView style={s.safe}><ScrollView style={{ width: '100%' }} contentContainerStyle={contentStyle}><Pressable style={s.back} onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={6}><ArrowLeft size={22} color={colors.text}/></Pressable><Text style={s.eyebrow}>CATEGORY</Text><Text style={s.title}>{title}</Text><Text style={s.copy}>Resources in this category.</Text>{loading?<Text style={s.hint}>Loading resources…</Text>:<><Text style={s.resultCount}>{items.length} resource{items.length===1?'':'s'}</Text>{items.length===0?<Text style={s.hint}>No resources in this category yet.</Text>:items.map((item:LibraryItem)=><Pressable key={item.slug} style={s.card} onPress={()=>navigation.navigate('ResourceDetail',{slug:item.slug})}><Text style={s.label}>{resourceCategoryLabel(item.category).toUpperCase()}</Text><Text style={s.cardTitle}>{item.title}</Text><Text style={s.cardSummary}>{item.subtitle}</Text><Text style={s.read}>{item.durationMinutes?`${item.durationMinutes} min read`:'Guide'}</Text></Pressable>)}</>}</ScrollView></SafeAreaView>;
}

export function NutritionReferenceScreen({navigation}:any){
  const [categories,setCategories]=useState<ResourceCategory[]>([]);
  const [items,setItems]=useState<LibraryItem[]>([]);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;Promise.all([loadResourceCategories(),loadLibrary('resource')]).then(([c,i])=>{if(active){setCategories(c);setItems(i);}}).catch(()=>{/* offline keeps the static copy below */}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  const ICONS:Record<string,any>={book:BookOpen,heart:Heart,shield:ShieldCheck,calendar:CalendarDays,headphones:Headphones,cart:ShoppingCart};
  return <Shell navigation={navigation}><Text style={s.eyebrow}>REFERENCE</Text><Text style={s.title}>Nutrition answers, at a glance.</Text><Text style={s.copy}>Quick-reference guides for the questions that come up at the supermarket, the dinner table and the gym.</Text>{loading?<Text style={s.hint}>Loading reference topics…</Text>:<><View style={s.categoryGrid}>{categories.map((c)=>{const Icon=ICONS[c.icon||'book']||BookOpen;return <Pressable key={c.slug} style={s.categoryCard} onPress={()=>navigation.navigate('ResourceCategory',{category:c.slug})}><View style={s.categoryIcon}><Icon size={20} color={colors.deepTeal}/></View><View style={s.rowText}><Text style={s.categoryTitle}>{c.title}</Text><Text style={s.categorySub}>{c.description}</Text></View></Pressable>;})}</View><View style={s.section}><Text style={s.sectionTitle}>Reference Guides</Text>{items.length===0?<Text style={s.hint}>No guides are available in this section right now.</Text>:items.slice(0,10).map((i)=><Pressable key={i.slug} style={s.card} onPress={()=>navigation.navigate('ResourceDetail',{slug:i.slug})}><Text style={s.label}>{(i.category||'').toUpperCase()}</Text><Text style={s.cardTitle}>{i.title}</Text><Text style={s.cardSummary}>{i.subtitle}</Text></Pressable>)}</View></>}</Shell>;
}

export function BlogScreen({navigation}:any){
  // Every article in the verified library, not an arbitrary first nine: the
  // page is the blog index and the list already scrolls.
  const articles=allArticles();
  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>BLOG & ARTICLES</Text>
    <Text style={s.title} accessibilityRole="header">Current nutrition, clearly explained.</Text>
    <Text style={s.copy}>Research context, practical education, and thoughtful answers to nutrition questions.</Text>
    {articles.length===0?<Text style={s.hint}>No articles are available right now. Please check back soon.</Text>:null}
    <View style={s.list}>
      {articles.map(({topic,article})=>(
        <Pressable
          key={article.id}
          style={({pressed})=>[s.card,pressed&&s.pressed]}
          onPress={()=>navigation.navigate('Article',{articleId:article.id,title:article.title,category:topic.title})}
          accessibilityRole="button"
          accessibilityLabel={`${article.title}. ${topic.title}. ${article.readTime} read`}
          accessibilityHint="Opens the article"
        >
          <Text style={s.label}>{topic.title.toUpperCase()}</Text>
          <Text style={s.cardTitle}>{article.title}</Text>
          <Text style={s.cardSummary}>{article.summary}</Text>
          <Text style={s.read}>{article.readTime} read</Text>
        </Pressable>
      ))}
    </View>
  </Shell>;
}



export function WebinarsScreen({navigation}:any){
  const [items,setItems]=useState<LibraryItem[]>([]);
  const [regs,setRegs]=useState<Registration[]>([]);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState('');
  const [reloadKey,setReloadKey]=useState(0);
  useEffect(()=>{
    let active=true;
    setLoading(true);setLoadError('');
    Promise.all([loadLibrary('webinar',{throwOnError:true}),loadLibrary('class',{throwOnError:true})])
      .then(([a,b])=>{if(active)setItems([...a,...b]);})
      .catch((e:any)=>{if(active)setLoadError(e?.message||'Could not load sessions.');})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[reloadKey]);
  useFocusEffect(useCallback(()=>{let active=true;listRegistrations().then(r=>{if(active)setRegs(r);}).catch(()=>undefined);return()=>{active=false;};},[]));
  const onUnregister=(reg:Registration)=>{
    Alert.alert('Cancel registration',`Remove your spot for ${reg.title}?`,[
      {text:'Keep',style:'cancel'},
      {text:'Remove',style:'destructive',onPress:async()=>{
        try{
          await unregisterFromSession(reg.slug);
          setRegs(prev=>prev.filter(r=>r.slug!==reg.slug));
        }catch(e:any){
          Alert.alert('Could not update',e?.message||'Please try again.');
        }
      }},
    ]);
  };
  // Live sessions are listed first, then recorded classes. Within the live
  // group a published start time is used for ordering (unknown times last) and
  // sessions whose start time has passed are not advertised as upcoming. The
  // list API has no `status` filter, so this is the only reliable signal.
  const now=Date.now();
  const sessions=items
    .map((i:LibraryItem)=>{
      const start=i.startsAt?new Date(i.startsAt).getTime():NaN;
      return {slug:i.slug,title:i.title,meta:i.subtitle,live:i.type==='webinar'||(!i.type&&i.slug.startsWith('webinar-')),startsAt:Number.isFinite(start)?start:Number.POSITIVE_INFINITY,detail:i.durationMinutes?i.durationMinutes+' min · '+i.category:(i.subtitle||''),mediaUrl:i.mediaUrl};
    })
    .filter((s)=>!s.live||s.startsAt>=now)
    .sort((a,b)=>a.live!==b.live?(a.live?-1:1):a.live? a.startsAt-b.startsAt : 0);
  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>WEBINARS & CLASSES</Text>
    <Text style={s.title}>Learn with Maureen.</Text>
    <Text style={s.copy}>Live sessions and recorded classes on practical, evidence-based nutrition topics.</Text>
    {regs.length>0?<><Text style={s.label}>YOUR REGISTRATIONS</Text><View style={s.list}>{regs.map(r=><View key={r.id} style={s.row}><View style={s.rowIcon}><CalendarDays size={21} color={colors.deepTeal}/></View><View style={s.rowText}><Text style={s.rowTitle}>{r.title}</Text><Text style={s.rowSub}>Registered · {new Date(r.registeredAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</Text></View><Pressable onPress={()=>onUnregister(r)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Cancel registration for ${r.title}`} style={{minHeight:44,minWidth:64,alignItems:'flex-end',justifyContent:'center'}}><Text style={s.regRemove}>Remove</Text></Pressable></View>)}</View></>:null}
    {loading?<View style={s.loadingRow}><ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading webinars and classes"/><Text style={s.hint}>Loading sessions…</Text></View>:loadError?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't load sessions.</Text>
      <Text style={s.stateCopy}>Please check your connection and try again.</Text>
      <Pressable onPress={()=>setReloadKey(key=>key+1)} accessibilityRole="button" accessibilityLabel="Try again to load sessions" style={({pressed})=>[s.retry,pressed&&s.pressed]}><Text style={s.retryText}>Try again</Text></Pressable>
    </View>:<>
      {items.length?null:<Text style={s.hint}>No sessions are scheduled right now.</Text>}
      <View style={s.list}>{sessions.map((w:any)=><Pressable key={w.slug} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={()=>navigation.navigate('WebinarDetail',{slug:w.slug,title:w.title,meta:w.meta,live:w.live,mediaUrl:w.mediaUrl})} accessibilityRole="button" accessibilityLabel={`${w.live?'Live webinar':'Recorded class'}: ${w.title}. ${w.meta||''}`} accessibilityHint="Opens the session details"><View style={s.cardHead}><View style={[s.badge,w.live?s.badgeLive:s.badgeRec]}><Text style={[s.badgeText,w.live?s.badgeTextLive:s.badgeTextRec]}>{w.live?'LIVE':'RECORDED'}</Text></View><CalendarDays size={16} color={colors.muted}/></View><Text style={s.cardTitle}>{w.title}</Text><Text style={s.cardSummary}>{w.meta}</Text><Text style={s.read}>{w.detail}</Text></Pressable>)}</View>
    </>}
  </Shell>;
}

function formatSessionStart(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})} · ${date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}`;
}

export function WebinarDetailScreen({navigation,route}:any){
  const paramSlug=typeof route?.params?.slug==='string'?route.params.slug.trim():'';
  const fallbackTitle=route?.params?.title||'A True Diet class';
  const fallbackMeta=route?.params?.meta||'Live class';
  const fallbackLive=route?.params?.live!==false;
  const fallbackMediaUrl=route?.params?.mediaUrl as string|undefined;
  const [item,setItem]=useState<ContentSummary|null>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'not_found'|'error'|'locked'|'unauthorized'>(paramSlug?'loading':'ready');
  const [reloadKey,setReloadKey]=useState(0);
  const [registration,setRegistration]=useState<Registration|null>(null);
  const [busy,setBusy]=useState(false);
  const [needsSignIn,setNeedsSignIn]=useState(false);
  const [error,setError]=useState('');
  const busyRef=useRef(false);
  const registeredLocallyRef=useRef(false);
  const title=item?.title||fallbackTitle;
  const live=item?item.type==='webinar':fallbackLive;
  const mediaUrl=item?.mediaUrl||fallbackMediaUrl;
  const meta=item?.startsAt?formatSessionStart(item.startsAt):(item?.subtitle||fallbackMeta);
  const slug=item?.slug||paramSlug;
  // Screen 26 detail metadata: capacity and join link come from the same
  // content-detail response (joinUrl is only present for registrants/staff).
  const contentMeta=item;
  const maybeJoinUrl=item?.joinUrl;

  useEffect(()=>{
    let active=true;
    setError('');
    setNeedsSignIn(false);
    setRegistration(null);
    registeredLocallyRef.current=false;
    if(!paramSlug){
      setItem(null);
      setStatus('ready');
      return()=>{active=false;};
    }
    setItem(null);
    setStatus('loading');
    loadContentDetail(paramSlug).then((result)=>{
      if(!active)return;
      if(result.status==='loaded'){
        setItem(result.item);
        setStatus('ready');
        return;
      }
      setStatus(result.status==='locked'?'locked':result.status==='unauthorized'?'unauthorized':result.status==='not_found'?'not_found':'error');
    }).catch(()=>{if(active)setStatus('error');});
    return()=>{active=false;};
  },[paramSlug,reloadKey]);

  useFocusEffect(useCallback(()=>{
    let active=true;
    listRegistrations({skipUnauthorizedHandler:true}).then((rows)=>{
      if(!active||registeredLocallyRef.current)return;
      const match=rows.find((row)=>Boolean(slug)?row.slug===slug:row.title===fallbackTitle);
      setRegistration(match||null);
    }).catch(()=>{/* anonymous or offline: the register button stays available */});
    return()=>{active=false;};
  },[slug,fallbackTitle]));

  const openRecording=()=>{
    // Only open a real published recording; never imply one exists.
    if(!mediaUrl){Alert.alert('Recording unavailable','This recording is not available to play yet.');return;}
    Linking.openURL(mediaUrl).catch(()=>Alert.alert('Unable to Open Recording','Could not launch the recording on your device.'));
  };

  // Compute remaining seat availability from the content detail's capacity
  // and current registration count. Capacity is the maximum; currentRegistrations
  // is the actual number of registrations. Remaining = capacity - currentRegistrations.
  // NULL capacity means unlimited; never arithmetic with null/undefined.
  const cap = contentMeta?.capacity;
  const reg = contentMeta?.currentRegistrations;

  let capacityInfo: string;
  if (cap === null || cap === undefined) {
    // NULL capacity = unlimited
    capacityInfo = 'Unlimited seats';
  } else if (cap === 0) {
    // Explicit zero capacity
    capacityInfo = 'Full (0 seats)';
  } else if (reg === undefined) {
    // Capacity known but registration count unavailable
    capacityInfo = `Maximum capacity: ${cap}`;
  } else if (cap - reg <= 0) {
    // At or over capacity
    capacityInfo = 'Full (0 seats)';
  } else {
    // Normal case: remaining seats
    capacityInfo = `${cap - reg} seats available of ${cap}`;
  }

  const onRegister=async()=>{
    if(busyRef.current||registration)return;
    busyRef.current=true;
    setBusy(true);setError('');setNeedsSignIn(false);
    try{
      // The registration is stored in the database, so it can be listed on
      // any device the member signs in from.
      const saved=await registerForSession({
        title,
        slug:slug||title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
        kind:live?'webinar':'class',
      },{skipUnauthorizedHandler:true});
      registeredLocallyRef.current=true;
      setRegistration(saved);
      navigation.navigate('WebinarConfirmation',{title});
    }catch(e:any){
      // 409 from the server (capacity full) comes through as a caught error.
      if(e?.status===409){setError('This webinar is at full capacity. Please try again later.');}
      else if(e?.status===401){setNeedsSignIn(true);}
      else{setError(e?.message||'Could not register for this session.');}
    }finally{
      busyRef.current=false;
      setBusy(false);
    }
  };

  const backToWebinars=<Pressable onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to webinars" style={({pressed})=>[s.link,pressed&&s.pressed]}><Text style={s.linkText}>Back to webinars</Text></Pressable>;

  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>{status==='locked'?'PREMIUM CLASS':live?'LIVE WEBINAR':'RECORDED CLASS'}</Text>
    {status==='loading'?<>
      <Text style={s.title} accessibilityRole="header">{fallbackTitle}</Text>
      <View style={s.loadingRow}>
        <ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading this session"/>
        <Text style={s.hint}>Loading this session…</Text>
      </View>
    </>:status==='not_found'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>This session isn't available.</Text>
      <Text style={s.stateCopy}>It may have been removed, or the link may be out of date. Go back to Webinars to keep browsing.</Text>
      <Pressable onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to webinars" style={({pressed})=>[s.retry,pressed&&s.pressed]}>
        <Text style={s.retryText}>Back to webinars</Text>
      </Pressable>
    </View>:status==='error'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't load this session.</Text>
      <Text style={s.stateCopy}>Please check your connection and try again, or go back to Webinars.</Text>
      <Pressable onPress={()=>setReloadKey((key)=>key+1)} accessibilityRole="button" accessibilityLabel="Try again to load this session" style={({pressed})=>[s.retry,pressed&&s.pressed]}>
        <Text style={s.retryText}>Try again</Text>
      </Pressable>
    </View>:status==='unauthorized'?<View style={s.stateCard} accessibilityRole="alert">
      <LockKeyhole size={30} color={colors.deepTeal}/>
      <Text style={s.stateTitle}>Sign in to open this session.</Text>
      <Text style={s.stateCopy}>This session is part of True Diet membership and is available to signed-in members. Sign in to continue.</Text>
      <Pressable onPress={()=>navigation.navigate('Login')} accessibilityRole="button" accessibilityLabel="Sign in to open this session" style={({pressed})=>[s.cta,pressed&&s.pressed]}>
        <Text style={s.ctaText}>Sign in</Text>
      </Pressable>
      {backToWebinars}
    </View>:status==='locked'?<>
      <Text style={s.title} accessibilityRole="header">{fallbackTitle}</Text>
      <View style={s.stateCard}>
        <LockKeyhole size={30} color={colors.deepTeal}/>
        <Text style={s.stateTitle}>This class is part of True Diet membership.</Text>
        <Text style={s.stateCopy}>Upgrade to open this session and the rest of the premium class library.</Text>
        <Pressable onPress={()=>navigation.navigate('FreePremium')} accessibilityRole="button" accessibilityLabel="View membership options" style={({pressed})=>[s.cta,pressed&&s.pressed]}>
          <Text style={s.ctaText}>View membership options</Text>
        </Pressable>
        {backToWebinars}
      </View>
    </>:<>
      <Text style={s.title} accessibilityRole="header">{title}</Text>
      <Text style={s.meta}>{meta}</Text>
      <View style={s.callout}>
        <Text style={s.calloutLabel}>WHAT YOU'LL LEARN</Text>
        {/* The approved Screen 26 copy describes this specific webinar; other sessions keep the neutral description so their content is not mislabelled. */}
        <Text style={s.calloutText}>{slug==='webinar-nutrition-labels-without-fear'?'A practical class on reading nutrition labels with context. Includes time for educational questions.':'A practical, evidence-based walkthrough with time for educational questions. No rigid food rules - just context you can apply.'}</Text>
      </View>
      {/* Capacity and join link display */}
      {maybeJoinUrl && <View style={s.stateCard} accessibilityRole="summary">
        <Text style={s.stateTitle}>{live ? 'Join link' : 'Recording available'}</Text>
        <Text style={s.stateCopy}>
          {maybeJoinUrl}
        </Text>
        {contentMeta?.capacity !== undefined && <Text style={s.stateNote}>Seats: {capacityInfo}</Text>}
      </View>}
      <View style={s.section}>
        <Text style={s.sectionTitle}>Format</Text>
        <Text style={s.sectionText}>{live?(item?.durationMinutes?`${item.durationMinutes} minutes, presentation plus time for questions.`:'A live presentation with time for educational questions.'):(item?.durationMinutes?`${item.durationMinutes} minute recorded lesson you can watch at your own pace.`:'A recorded lesson you can watch at your own pace.')}</Text>
      </View>
      <View style={s.section}>
        <Text style={s.sectionTitle}>Who it is for</Text>
        <Text style={s.sectionText}>Anyone who wants clearer, calmer nutrition understanding.</Text>
      </View>
      <View style={s.section}>
        <Text style={s.sectionTitle}>{live?'What to bring':'Before you watch'}</Text>
        <Text style={s.sectionText}>{live?'A question you have been wondering about - and curiosity.':'A little quiet time and something to take notes with, if that helps.'}</Text>
      </View>
      {registration?<View style={s.stateCard} accessibilityRole="summary">
        <CalendarDays size={30} color={colors.green}/>
        <Text style={s.stateTitle}>You're registered.</Text>
        <Text style={s.stateCopy}>Your spot for {title} is saved. You can review or remove this registration in Webinars.</Text>
        <Text style={s.stateNote}>A join link and reminder will appear here once the host publishes them.</Text>
        <Pressable onPress={()=>navigation.navigate('Webinars')} accessibilityRole="button" accessibilityLabel="View my webinar registrations" style={({pressed})=>[s.cta,pressed&&s.pressed]}>
          <Text style={s.ctaText}>View my registrations</Text>
        </Pressable>
      </View>:<>
        {needsSignIn?<View style={s.stateCard} accessibilityRole="alert">
          <Text style={s.stateTitle}>Sign in to register.</Text>
          <Text style={s.stateCopy}>Create an account or sign in to save your spot for this session.</Text>
          <Pressable onPress={()=>navigation.navigate('Login')} accessibilityRole="button" accessibilityLabel="Sign in to register" style={({pressed})=>[s.cta,pressed&&s.pressed]}>
            <Text style={s.ctaText}>Sign in</Text>
          </Pressable>
        </View>:null}
        {error?<Text style={s.error}>{error}</Text>:null}
        {/* Show full state when at capacity (no seats remaining). */}
        {contentMeta?.capacity != null && contentMeta.currentRegistrations !== undefined && contentMeta.capacity - contentMeta.currentRegistrations <= 0 && <Text style={s.error}>This webinar is at full capacity.</Text>}
        <Pressable
          style={({pressed})=>[s.cta,busy&&{opacity:.6},pressed&&!busy&&s.pressed]}
          disabled={busy || (contentMeta?.capacity != null && contentMeta.currentRegistrations !== undefined && contentMeta.capacity - contentMeta.currentRegistrations <= 0)}
          onPress={()=>live?onRegister():openRecording()}
          accessibilityRole="button"
          accessibilityLabel={busy?'Registering for webinar':live?'Register for Webinar':'Watch Recording'}
        >
          <Text style={s.ctaText}>{busy?'Registering...':(live?'Register for Webinar':'Watch Recording')}</Text>
        </Pressable>
      </>}
    </>}
  </Shell>;
}

export function RecordedClassesScreen({navigation}:any){
  const [items,setItems]=useState<LibraryItem[]>([]);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState('');
  const [reloadKey,setReloadKey]=useState(0);
  useEffect(()=>{
    let active=true;
    setLoading(true);setLoadError('');
    loadLibrary('class',{throwOnError:true})
      .then(r=>{if(active)setItems(r);})
      .catch((e:any)=>{if(active)setLoadError(e?.message||'Could not load recordings.');})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[reloadKey]);
  const recorded=items.map((i:LibraryItem)=>({slug:i.slug,title:i.title,meta:i.subtitle,detail:i.durationMinutes?`${i.durationMinutes} min${i.category?' · '+i.category:''}`:(i.subtitle||''),mediaUrl:i.mediaUrl}));
  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>RECORDED CLASSES</Text>
    <Text style={s.title} accessibilityRole="header">Keep learning on your time.</Text>
    <Text style={s.copy}>Replay practical, evidence-based lessons whenever you need them.</Text>
    {loading?<View style={s.loadingRow}><ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading recorded classes"/><Text style={s.hint}>Loading recordings…</Text></View>:loadError?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't load recordings.</Text>
      <Text style={s.stateCopy}>Please check your connection and try again.</Text>
      <Pressable onPress={()=>setReloadKey(key=>key+1)} accessibilityRole="button" accessibilityLabel="Try again to load recordings" style={({pressed})=>[s.retry,pressed&&s.pressed]}><Text style={s.retryText}>Try again</Text></Pressable>
    </View>:<>
      {items.length?null:<Text style={s.hint}>No recordings are available right now.</Text>}
      <View style={s.list}>{recorded.map((w:any)=><Pressable key={w.slug} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={()=>navigation.navigate('WebinarDetail',{slug:w.slug,title:w.title,meta:w.meta,live:false,mediaUrl:w.mediaUrl})} accessibilityRole="button" accessibilityLabel={`Recorded class: ${w.title}. ${w.meta||''}`} accessibilityHint="Opens the class details"><View style={s.cardHead}><View style={[s.badge,s.badgeRec]}><Text style={[s.badgeText,s.badgeTextRec]}>RECORDED</Text></View><Play size={16} color={colors.muted}/></View><Text style={s.cardTitle}>{w.title}</Text><Text style={s.read}>{w.detail}</Text></Pressable>)}</View>
    </>}
  </Shell>;
}



export function PodcastScreen({navigation}:any){
  const [items,setItems]=useState<LibraryItem[]>([]);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState('');
  const [reloadKey,setReloadKey]=useState(0);
  useEffect(()=>{
    let active=true;
    setLoading(true);setLoadError('');
    loadLibrary('podcast',{throwOnError:true})
      .then(r=>{if(active)setItems(r);})
      .catch((e:any)=>{if(active)setLoadError(e?.message||'Could not load episodes.');})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[reloadKey]);
  // Newest episode first (spec: sorted by episodeNumber desc); episodes
  // without a number keep their server order after the numbered ones.
  const episodes=items
    .slice()
    .sort((a,b)=>(b.episodeNumber??Number.NEGATIVE_INFINITY)-(a.episodeNumber??Number.NEGATIVE_INFINITY))
    .map((i:LibraryItem)=>({slug:i.slug,title:i.title,meta:i.subtitle}));
  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>TRUE DIET PODCAST</Text>
    <Text style={s.title} accessibilityRole="header">Nutrition conversations with context.</Text>
    <Text style={s.copy}>Practical discussions about how nutrition information reaches us and how to think about food with more context.</Text>
    {loading?<View style={s.loadingRow}><ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading podcast episodes"/><Text style={s.hint}>Loading episodes…</Text></View>:loadError?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't load episodes.</Text>
      <Text style={s.stateCopy}>Please check your connection and try again.</Text>
      <Pressable onPress={()=>setReloadKey(key=>key+1)} accessibilityRole="button" accessibilityLabel="Try again to load episodes" style={({pressed})=>[s.retry,pressed&&s.pressed]}><Text style={s.retryText}>Try again</Text></Pressable>
    </View>:<>
      {items.length?null:<Text style={s.hint}>No episodes are available right now.</Text>}
      <View style={s.list}>{episodes.map((e)=><Pressable key={e.slug} style={({pressed})=>[s.card,pressed&&s.pressed]} onPress={()=>navigation.navigate('PodcastDetail',{slug:e.slug,title:e.title,meta:e.meta})} accessibilityRole="button" accessibilityLabel={`Podcast episode: ${e.title}. ${e.meta||''}`} accessibilityHint="Opens the episode details"><View style={s.cardHead}><View style={[s.badge,s.badgeRec]}><Text style={[s.badgeText,s.badgeTextRec]}>EPISODE</Text></View><Headphones size={16} color={colors.muted}/></View><Text style={s.cardTitle}>{e.title}</Text><Text style={s.cardSummary}>{e.meta}</Text></Pressable>)}</View>
    </>}
  </Shell>;
}

export function PodcastDetailScreen({navigation,route}:any){
  const params=route?.params||{};
  const routeTitle=typeof params.title==='string'?params.title:'';
  const [item,setItem]=useState<(LibraryItem & { body?: string })|null>(null);
  const [status,setStatus]=useState<'loading'|'ready'|'missing'|'not_found'|'ambiguous'|'locked'|'error'>('loading');
  const [reloadKey,setReloadKey]=useState(0);

  useEffect(()=>{
    let active=true;
    setItem(null);setStatus('loading');
    (async()=>{
      try{
        // Prefer the canonical slug. Legacy ids (stripped `podcast-` prefix) and
        // title-only entries (Saved Content) are resolved against real records.
        let resolution;
        const directSlug=typeof params.slug==='string'?params.slug.trim():'';
        if(directSlug){
          resolution={slug:directSlug};
        }else{
          const episodes=await loadLibrary('podcast',{throwOnError:true});
          if(!active)return;
          resolution=resolvePodcastSlugFromEpisodes(episodes,params);
        }
        if(!active)return;
        if('error' in resolution){setStatus(resolution.error);return;}
        // The route never supplies the listen link as authoritative data -
        // the canonical record is fetched from the API.
        const result=await loadResourceDetail(resolution.slug);
        if(!active)return;
        if(result.status==='loaded'){setItem(result.resource);setStatus('ready');}
        else if(result.status==='not_found')setStatus('not_found');
        else if(result.status==='locked')setStatus('locked');
        else if(result.status==='unauthorized')setStatus('not_found');
        else setStatus('error');
      }catch{if(active)setStatus('error');}
    })();
    return()=>{active=false;};
  },[params.slug,params.id,params.title,reloadKey]);

  const title=item?.title||routeTitle||'A calmer way to think about food.';
  const meta=item?[item.episodeNumber?`Episode ${item.episodeNumber}`:null,item.durationMinutes?`${item.durationMinutes} min`:null,item.category].filter(Boolean).join(' · '):'';
  const notes=cleanEpisodeNotes(item?.body);
  // Only a genuine https URL with a hostname is ever offered or opened.
  const listenHref=safeHttpsUrl(item?.listenUrl);

  const openListen=()=>{
    if(!listenHref)return;
    Linking.openURL(listenHref).catch(()=>Alert.alert('Unable to Open Episode','Could not launch the episode on your device.'));
  };
  const retry=<Pressable onPress={()=>setReloadKey(key=>key+1)} accessibilityRole="button" accessibilityLabel="Try again to load this episode" style={({pressed})=>[s.retry,pressed&&s.pressed]}><Text style={s.retryText}>Try again</Text></Pressable>;
  const browse=<Pressable style={s.link} onPress={()=>navigation.navigate('Podcast')} accessibilityRole="button" accessibilityLabel="Go to the podcast list"><Text style={s.linkText}>Browse podcasts</Text></Pressable>;

  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>PODCAST EPISODE</Text>
    <Text style={s.title} accessibilityRole="header">{status==='ready'?title:'A calmer way to think about food.'}</Text>
    <Text style={s.copy}>Episode notes, useful takeaways, related resources, and a link to listen on your preferred podcast platform.</Text>
    {status==='loading'?<View style={s.loadingRow}><ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading this episode"/><Text style={s.hint}>Loading this episode…</Text></View>:null}
    {status==='error'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't load this episode.</Text>
      <Text style={s.stateCopy}>Please check your connection and try again.</Text>
      {retry}
    </View>:null}
    {status==='not_found'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>This episode isn't available.</Text>
      <Text style={s.stateCopy}>It may have been removed, or the link may be out of date.</Text>
      {browse}
    </View>:null}
    {status==='missing'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>No episode was selected.</Text>
      <Text style={s.stateCopy}>Open an episode from Podcast or Search to see its details.</Text>
      {browse}
    </View>:null}
    {status==='ambiguous'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>We couldn't tell which episode you meant.</Text>
      <Text style={s.stateCopy}>More than one episode matches that link.</Text>
      {browse}
    </View>:null}
    {status==='locked'?<View style={s.stateCard} accessibilityRole="alert">
      <Text style={s.stateTitle}>This episode is part of True Diet membership.</Text>
      <Text style={s.stateCopy}>Sign in with an active membership to listen.</Text>
      <Pressable onPress={()=>navigation.navigate('FreePremium')} accessibilityRole="button" accessibilityLabel="View membership options" style={({pressed})=>[s.cta,pressed&&s.pressed]}><Text style={s.ctaText}>View membership options</Text></Pressable>
    </View>:null}
    {status==='ready'?<>
      {meta?<Text style={s.meta}>{meta}</Text>:null}
      <View style={s.callout}>
        <Text style={s.calloutLabel}>EPISODE NOTES</Text>
        {notes?<Text style={s.calloutText}>{notes}</Text>:<Text style={s.calloutText}>Episode notes aren't available for this episode yet.</Text>}
      </View>
      {listenHref?<Pressable style={({pressed})=>[s.cta,pressed&&s.pressed]} onPress={openListen} accessibilityRole="button" accessibilityLabel="Open Listen Link" accessibilityHint="Opens the episode on its podcast platform"><Text style={s.ctaText}>Open Listen Link</Text></Pressable>:<Text style={s.hint}>A listen link isn't available for this episode yet.</Text>}
    </>:null}
  </Shell>;
}

const s=StyleSheet.create({regRemove: {fontFamily: FONT_ALIASES.sofia[700],fontSize:12,fontWeight:'700',color:'#B91C1C'},hint: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.textSecondary,marginTop:12},loadingRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:20},stateCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,padding:24,alignItems:'center',marginTop:24},stateTitle: {fontFamily: FONT_ALIASES.pliant[800],fontSize:18,fontWeight:'800',color:colors.text,textAlign:'center'},stateCopy: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:20,color:colors.textSecondary,textAlign:'center',marginTop:8},stateNote: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.muted,textAlign:'center',marginTop:8},retry:{minHeight:44,justifyContent:'center',paddingHorizontal:16,marginTop:8},retryText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:13,fontWeight:'700',color:colors.deepTeal},pressed:{opacity:0.82},error: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:19,color:'#B91C1C',marginTop:16},safe:{flex:1,width:'100%',backgroundColor:colors.softBlue,alignItems:'center'},content:{width:'100%',maxWidth:CONTENT_MAX_WIDTH,alignSelf:'center',padding:24,paddingBottom:45,backgroundColor:colors.background},back:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,alignItems:'center',justifyContent:'center',marginBottom:25},eyebrow: {fontFamily: FONT_ALIASES.chivo[700],color:colors.greenInk,fontSize:10,fontWeight:'700',letterSpacing:1.4},title: {fontFamily: FONT_ALIASES.pliant[700],fontSize:30,lineHeight:38,fontWeight:'700',color:colors.text,marginTop:8},copy: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:14,lineHeight:22,color:colors.textSecondary,marginTop:9},meta: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,color:colors.textSecondary,marginTop:10},list:{marginTop:26,gap:11},row:{minHeight:76,flexDirection:'row',alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:14},rowIcon:{width:44,height:44,borderRadius:14,backgroundColor:colors.softGreen,alignItems:'center',justifyContent:'center'},rowText:{flex:1,marginHorizontal:14},rowTitle: {fontFamily: FONT_ALIASES.chivo[700],fontSize:15,fontWeight:'700',color:colors.text},rowSub: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,color:colors.textSecondary,marginTop:3},card:{backgroundColor:colors.surface,borderRadius:20,borderWidth:1,borderColor:colors.border,padding:18,marginBottom:11},cardHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},label: {fontFamily: FONT_ALIASES.sofia[700],color:colors.greenInk,fontSize:9,letterSpacing:1.1,fontWeight:'700'},cardTitle: {fontFamily: FONT_ALIASES.chivo[700],fontSize:17,lineHeight:24,fontWeight:'700',color:colors.text,marginTop:10},cardSummary: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:20,color:colors.textSecondary,marginTop:7},read: {fontFamily: FONT_ALIASES.sofia[700],color:colors.deepTeal,fontSize:12,fontWeight:'700',marginTop:12},badge:{paddingHorizontal:10,paddingVertical:5,borderRadius:10},badgeLive:{backgroundColor:colors.softOrange},badgeRec:{backgroundColor:colors.softBlue},badgeText: {fontFamily: FONT_ALIASES.chivo[700],fontSize:10,letterSpacing:1,fontWeight:'700'},badgeTextLive:{color:colors.orangeInk},badgeTextRec:{color:colors.deepTeal},play:{width:38,height:38,borderRadius:13,backgroundColor:colors.deepTeal,alignItems:'center',justifyContent:'center'},callout:{backgroundColor:colors.softGreen,borderRadius:20,padding:20,marginTop:25},calloutLabel: {fontFamily: FONT_ALIASES.chivo[700],color:colors.greenInk,fontSize:10,fontWeight:'700',letterSpacing:1.2},calloutText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',color:colors.text,fontSize:15,lineHeight:23,marginTop:8},section:{marginTop:30},sectionTitle: {fontFamily: FONT_ALIASES.chivo[700],fontSize:21,fontWeight:'700',color:colors.text,marginBottom:9},sectionText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:15,lineHeight:25,color:colors.textSecondary},cta:{minHeight:56,paddingVertical:14,paddingHorizontal:16,borderRadius:17,backgroundColor:colors.deepTeal,alignItems:'center',justifyContent:'center',marginTop:30},doneStyle:{backgroundColor:colors.softGreen,borderWidth:1,borderColor:colors.green},ctaText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:15,fontWeight:'700',color:'#fff',flexShrink:1,textAlign:'center'},link:{marginTop:16,alignItems:'center'},linkText: {fontFamily: FONT_ALIASES.sofia[700],color:colors.deepTeal,fontSize:13,fontWeight:'700'},searchBar:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:16,paddingHorizontal:16,paddingVertical:13},searchText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:14,color:colors.textSecondary,flex:1},searchInput: {flex:1,fontSize:14,color:colors.text,fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400'},savedBar:{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:14,paddingHorizontal:14,paddingVertical:12},savedBarText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:13,fontWeight:'700',color:colors.deepTeal},savedBarCount: {fontFamily: FONT_ALIASES.encode[400], fontWeight: '400',fontSize:12,color:colors.textSecondary,marginLeft:'auto'},sectionSub: {fontFamily: FONT_ALIASES.chivo[700], fontWeight: '700',fontSize:13,color:colors.textSecondary,marginTop:4},quickGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},quickItem:{flexBasis:'48%',flexGrow:0,minWidth:0,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:16,padding:14,minHeight:92,flexDirection:'column',alignItems:'flex-start'},quickIcon:{width:40,height:40,borderRadius:12,backgroundColor:colors.softGreen,alignItems:'center',justifyContent:'center'},quickBody:{marginTop:10,alignSelf:'stretch'},quickTitle: {fontFamily: FONT_ALIASES.sofia[700],fontSize:13,fontWeight:'700',color:colors.text},quickSub: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:16,color:colors.textSecondary,marginTop:3},categoryGrid:{flexDirection:'row',flexWrap:'wrap',gap:10},categoryCard:{flexBasis:'100%',flexGrow:0,minWidth:0,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:16,padding:14,minHeight:76,flexDirection:'row',alignItems:'center'},categoryIcon:{width:40,height:40,borderRadius:12,backgroundColor:colors.softGreen,alignItems:'center',justifyContent:'center'},categoryTitle: {fontFamily: FONT_ALIASES.chivo[700],fontSize:13,fontWeight:'700',color:colors.text},categorySub: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:16,color:colors.textSecondary,marginTop:3},resultCount: {fontFamily: FONT_ALIASES.encode[400], fontWeight: '400',fontSize:13,color:colors.textSecondary,marginTop:14},chipRow:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:14},chip:{borderWidth:1,borderColor:colors.border,borderRadius:999,paddingHorizontal:12,paddingVertical:7,backgroundColor:colors.surface},chipActive:{backgroundColor:colors.deepTeal,borderColor:colors.deepTeal},chipText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:12,fontWeight:'700',color:colors.textSecondary},chipTextActive: {fontFamily: FONT_ALIASES.sofia[700],fontSize:12,fontWeight:'700',color:'#fff'},disclaimer: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:17,color:colors.muted,marginTop:22}});
