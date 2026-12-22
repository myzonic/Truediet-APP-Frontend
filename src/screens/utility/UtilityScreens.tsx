import React,{useEffect,useState} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../../theme/layout';
import { ArrowLeft, Bell, CalendarDays, CheckCircle2, ChevronDown, ChevronUp, CircleHelp, Clock3, CreditCard, LockKeyhole, MessageSquare, Phone, ShieldCheck, Sparkles, Star, Video } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useLayoutMetrics } from '../../theme/responsive';
import { loadPlans, loadSubscription, startCheckout, Plan } from '../../lib/subscription';
import { formatPlanPrice, planIntervalLabel, isMembershipPlan, describeCurrentTier, packageKey, packageLabel, sortPackages, reconcilePackageSelection } from '../../lib/planPricing';
import { loadNotifications, markNotificationRead, markAllNotificationsRead, NotificationItem } from '../../lib/notificationInbox';
import { parseNotificationDeeplink } from '../../lib/notificationTarget';
import { useAuth } from '../../context/AuthContext';
import { cancelAppointment, clearAppointment, listAppointments, loadAppointment } from '../../lib/appointments';
import { canShowMeetingUrl } from '../../lib/cal';
import { disablePushNotifications, getPermissionState, isPushSupported, readStoredPushToken, requestPushPermissionAndRegister } from '../../lib/notifications';
import { apiFetch } from '../../lib/api-client';
import { FONT_ALIASES } from '../../theme/typography';

const Shell=({navigation,children}:{navigation:any;children:React.ReactNode})=>{const {contentWidth,horizontalPadding}=useLayoutMetrics();return <SafeAreaView style={s.safe}><ScrollView style={{ width: '100%' }} contentContainerStyle={[s.content,{maxWidth:contentWidth,paddingHorizontal:horizontalPadding}]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}><Pressable style={s.back} onPress={()=>navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8}><ArrowLeft size={22} color={colors.text}/></Pressable>{children}</ScrollView></SafeAreaView>;};

const Accordion=({q,a}:{q:string;a:string})=>{const [open,setOpen]=useState(false);return <Pressable style={s.faq} onPress={()=>setOpen(!open)}><View style={s.faqHead}><Text style={s.faqQ}>{q}</Text>{open?<ChevronUp size={19} color={colors.muted}/>:<ChevronDown size={19} color={colors.muted}/>}</View>{open?<Text style={s.faqA}>{a}</Text>:null}</Pressable>;};

const faqs:[string,string][]=[
  ['How do I create an account?','Tap Create Account from the welcome screen and enter your details. Your profile and saved content stay linked to that account.'],
  ['Is True Diet medical advice?','No. True Diet provides general nutrition education. It does not diagnose, treat, or replace care from your healthcare team.'],
  ['How do I save content?','Use the Save action on any article, recipe, or resource. Saved items appear under Profile → Saved Content.'],
  ['How do I manage my membership?','Open Profile → Membership to view your access, renewal information, and available options.'],
  ['How do I delete my account?','Go to Profile → Privacy & Data Controls. Account deletion requires identity verification and removes your personal data.'],
];

export function SupportScreen({navigation}:any){
  return <Shell navigation={navigation}><Text style={s.eyebrow}>HELP & SUPPORT</Text><Text style={s.title}>How can we help?</Text><Text style={s.copy}>Find answers or contact the True Diet team for account and app support.</Text><View style={s.infoRow}><View style={s.infoIcon}><CircleHelp size={22} color={colors.deepTeal}/></View><View style={s.infoCopy}><Text style={s.infoTitle}>Frequently asked questions</Text><Text style={s.infoSub}>Account, content, membership, and app support</Text></View></View><View style={s.list}>{faqs.map(([q,a])=><Accordion key={q} q={q} a={a}/>)}</View><Pressable style={s.cta} onPress={()=>navigation.navigate('Dietitian')}><MessageSquare size={18} color="#fff"/><Text style={s.ctaText}>Contact True Diet</Text></Pressable><Text style={s.note}>For medical emergencies, contact your local emergency services. True Diet is not for urgent care.</Text></Shell>;
}

const legal:[string,string][]=[
  ['Terms of Use','True Diet provides general nutrition education for your personal use. Keep your sign-in details private and use the app for its intended educational purpose. For medical decisions, speak with a qualified healthcare professional.'],
  ['Privacy Policy','Your account details, nutrition profile, food logs and saved content are stored on True Diet’s servers and linked to your sign-in. In Privacy & Data Controls you can review consent choices, export your data, and delete your account.'],
  ['Educational Disclaimer','True Diet provides general nutrition education. It does not provide medical diagnosis, treatment, or a substitute for care from a qualified professional.'],
  ['Data Handling','The information you enter is used to deliver the app’s features, including your profile, tracking and saved content. You can manage your data and delete your account at any time from Privacy & Data Controls.'],
];

export function LegalScreen({navigation}:any){
  return <Shell navigation={navigation}><Text style={s.eyebrow}>LEGAL</Text><Text style={s.title}>Terms, privacy, and disclaimers.</Text><Text style={s.copy}>Read True Diet’s Terms of Use, Privacy Policy, educational disclaimer, and data-processing information.</Text><View style={s.banner}><ShieldCheck size={20} color={colors.orange}/><Text style={s.bannerText}>True Diet offers nutrition education, not medical care. For personal medical advice, speak with your healthcare professional.</Text></View><View style={s.list}>{legal.map(([q,a])=><Accordion key={q} q={q} a={a}/>)}</View></Shell>;
}

export function NotificationsScreen({navigation}:any){
  const { user } = useAuth();
  const [busy,setBusy]=useState(false);
  const [token,setToken]=useState<string|undefined>();
  const [error,setError]=useState('');
  const [needsProject,setNeedsProject]=useState(false);
  const [permission,setPermission]=useState<'granted'|'denied'|'undetermined'>('undetermined');
  const [devices,setDevices]=useState(0);
  const [history,setHistory]=useState<Array<{id:string;title:string;body:string;category:string;createdAt:string}>>([]);
  // In-app notification inbox (Screen 34).
  const [items,setItems]=useState<NotificationItem[]>([]);
  const [unread,setUnread]=useState(0);
  const [inboxLoading,setInboxLoading]=useState(true);
  const [inboxError,setInboxError]=useState('');
  const [inboxReloadKey,setInboxReloadKey]=useState(0);
  const [markingAll,setMarkingAll]=useState(false);

  useEffect(()=>{
    let active=true;
    (async()=>{
      try{
        const [stored,state] = await Promise.all([readStoredPushToken(),getPermissionState()]);
        if(!active)return;
        setToken(stored?.token);
        setPermission(state);
        if(stored?.token){
          const res = await apiFetch<{tokens:Array<{isActive?:boolean}>}>('/api/push-tokens',{method:'GET'});
          if(active)setDevices((res?.tokens||[]).filter(t=>t.isActive!==false).length);
        }
        const h = await apiFetch<{notifications:any[]}>('/api/push-tokens/history',{method:'GET'});
        if(active)setHistory((h?.notifications||[]).slice(0,10));
      }catch{/* offline: keep what we have */}
    })();
    return ()=>{active=false;};
  },[]);

  // Inbox: the server is the only source of the list and unread count.
  useEffect(()=>{
    if(!user){setItems([]);setUnread(0);setInboxLoading(false);setInboxError('');return;}
    let active=true;
    setInboxLoading(true);setInboxError('');
    loadNotifications()
      .then(r=>{if(!active)return;setItems(r.items);setUnread(r.unread);})
      .catch((e:any)=>{if(active)setInboxError(e?.message||'Could not load your notifications.');})
      .finally(()=>{if(active)setInboxLoading(false);});
    return ()=>{active=false;};
  },[user?.id,inboxReloadKey]);

  const enable=async()=>{
    if(busy)return;
    setBusy(true);setError('');setNeedsProject(false);
    const r=await requestPushPermissionAndRegister();
    setBusy(false);
    if(r.token){
      setToken(r.token);
      setPermission('granted');
      setDevices(d=>Math.max(d,1));
    }else{
      setError(r.error||'Could not enable notifications.');
      setNeedsProject(!!r.needsProjectId);
      if(r.permissionDenied)setPermission('denied');
    }
  };
  const disable=async()=>{if(busy)return;setBusy(true);await disablePushNotifications();setToken(undefined);setDevices(0);setError('');setBusy(false);};
  const copy=async()=>{if(!token)return;try{if(Platform.OS==='web'){await (globalThis as any).navigator?.clipboard?.writeText(token);Alert.alert('Push token','Copied to your clipboard.');}else{await Share.share({message:token});}}catch{Alert.alert('Push token',token);}};

  const openNotification=async(item:NotificationItem)=>{
    if(!item.readAt){
      try{
        await markNotificationRead(item.id);
        setItems(prev=>prev.map(x=>x.id===item.id?{...x,readAt:new Date().toISOString()}:x));
        setUnread(u=>Math.max(0,u-1));
      }catch{
        // Leave it unread locally; opening the target still works.
      }
    }
    // Only whitelisted in-app screens can be opened from a deeplink.
    const target=parseNotificationDeeplink(item.deeplink);
    if(target) navigation.navigate(target.screen,target.params);
  };

  const markAll=async()=>{
    if(markingAll)return;
    setMarkingAll(true);
    try{
      await markAllNotificationsRead();
      setUnread(0);
      setItems(prev=>prev.map(x=>({...x,readAt:x.readAt||new Date().toISOString()})));
    }catch(e:any){
      setInboxError(e?.message||'Could not update your notifications.');
    }finally{
      setMarkingAll(false);
    }
  };
  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>NOTIFICATIONS</Text>
    <Text style={s.title}>Stay in the loop.</Text>
    <Text style={s.copy}>Messages, appointments, webinar reminders, and new educational content will appear here.</Text>
    {user?<>
      <View style={s.inboxHead}>
        <Text style={s.sectionLabel}>Your notifications{unread>0?` (${unread} unread)`:''}</Text>
        {unread>0?<Pressable style={s.markAll} onPress={markAll} disabled={markingAll} accessibilityRole="button" accessibilityLabel={`Mark all ${unread} notifications as read`}><Text style={s.markAllText}>{markingAll?'Updating…':'Mark all read'}</Text></Pressable>:null}
      </View>
      {inboxLoading?<Text style={s.priceNote}>Loading notifications…</Text>:null}
      {inboxError?<View style={s.empty} accessibilityRole="alert">
        <Text style={s.emptyTitle}>We couldn't load your notifications.</Text>
        <Text style={s.emptyText}>Please check your connection and try again.</Text>
        <Pressable style={s.markAll} onPress={()=>setInboxReloadKey(k=>k+1)} accessibilityRole="button" accessibilityLabel="Try again to load notifications"><Text style={s.markAllText}>Try again</Text></Pressable>
      </View>:null}
      {!inboxLoading&&!inboxError&&items.length===0?<View style={s.empty}>
        <Bell size={30} color={colors.muted}/>
        <Text style={s.emptyTitle}>No new notifications</Text>
        <Text style={s.emptyText}>You are all caught up.</Text>
      </View>:null}
      {items.length?<View style={s.list}>{items.map(n=>
        <Pressable key={n.id} style={s.infoRow} onPress={()=>openNotification(n)} accessibilityRole="button" accessibilityLabel={`${n.readAt?'':'Unread. '}${n.title}. ${n.body}`} accessibilityHint={parseNotificationDeeplink(n.deeplink)?'Opens the related screen':'Marks this notification as read'}>
          <View style={s.infoIcon}><Bell size={18} color={n.readAt?colors.muted:colors.deepTeal}/></View>
          <View style={s.infoCopy}>
            <Text style={s.infoTitle}>{n.title}</Text>
            <Text style={s.infoSub}>{n.body}</Text>
          </View>
          {n.readAt?null:<View style={s.unreadDot}/>}
        </Pressable>
      )}</View>:null}
    </>:<View style={s.empty}>
      <Bell size={30} color={colors.muted}/>
      <Text style={s.emptyTitle}>Sign in to see your notifications</Text>
      <Text style={s.emptyText}>Messages, appointments, webinar reminders, and new educational content will appear here.</Text>
      <Pressable style={s.markAll} onPress={()=>navigation.navigate('Login')} accessibilityRole="button" accessibilityLabel="Sign in"><Text style={s.markAllText}>Sign In</Text></Pressable>
    </View>}
    <View style={s.pushCard}>
      <Text style={s.pushTitle}>{token?'Notifications are on':'Turn on notifications'}</Text>
      <Text style={s.pushCopy}>
        {token
          ? `This device is registered${devices>1?` along with ${devices-1} other device${devices-1===1?'':'s'}`:''}. Reminders arrive even when the app is closed.`
          : 'We will ask your device for permission. We only send reminders you asked for - never marketing, never health details.'}
      </Text>
      {error?<Text style={s.pushError}>{error}</Text>:null}
      {permission==='denied'&&!token?<Text style={s.pushHint}>Notifications are off for True Diet in your device settings. Open Settings to allow them, then come back.</Text>:null}
      {needsProject?<Text style={s.pushHint}>Notifications cannot be enabled in this build.</Text>:null}
      {!isPushSupported()?<Text style={s.pushHint}>Push registration requires the iOS or Android build.</Text>:null}
      {token?<View style={s.pushBtns}><Pressable style={s.secondary} onPress={copy}><Text style={s.secondaryText}>Copy token</Text></Pressable><Pressable style={s.secondary} onPress={disable} disabled={busy}><Text style={[s.secondaryText,{color:colors.red}]}>{busy?'Removing…':'Disable on this device'}</Text></Pressable></View>:<Pressable style={[s.cta,!isPushSupported()&&s.ctaOff]} disabled={busy||!isPushSupported()} onPress={enable}>{busy?<ActivityIndicator color="#fff"/>:<><Bell size={18} color="#fff"/><Text style={s.ctaText}>Turn on notifications</Text></>}</Pressable>}
    </View>
    <Text style={s.sectionLabel}>What you’ll get</Text>
    <View style={s.list}>{[['Secure messages','Replies from your dietitian'],['Appointments','Reminders and changes'],['Webinars','Upcoming live sessions'],['New content','Fresh articles and resources']].map(([title,sub])=><View key={title} style={s.infoRow}><View style={s.infoIcon}><Bell size={20} color={colors.deepTeal}/></View><View style={s.infoCopy}><Text style={s.infoTitle}>{title}</Text><Text style={s.infoSub}>{sub}</Text></View></View>)}</View>
    {history.length?<><Text style={s.sectionLabel}>Recent</Text><View style={s.list}>{history.map(h=><View key={h.id} style={s.infoRow}><View style={s.infoIcon}><Bell size={18} color={colors.muted}/></View><View style={s.infoCopy}><Text style={s.infoTitle}>{h.title}</Text><Text style={s.infoSub}>{h.body}</Text></View></View>)}</View></>:null}
  </Shell>;
}

const freeFeatures=['Learning hub and topics','Selected resources and articles','Basic meal and habit tracking','Myths & misinformation library'];
const premiumFeatures=['Everything in Free','Expanded article and resource library','Live and recorded classes','Podcast episodes and notes','Saved-content library'];

export function FreePremiumScreen({navigation}:any){
  const { user } = useAuth();
  const [plans,setPlans]=useState<Plan[]>([]);
  const [paymentsConfigured,setPaymentsConfigured]=useState(false);
  const [currentTier,setCurrentTier]=useState<'Free'|'Premium'>('Free');
  const [selectedPackageId,setSelectedPackageId]=useState('');
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState('');
  const [reloadKey,setReloadKey]=useState(0);
  useEffect(()=>{
    let active=true;
    setLoading(true);setLoadError('');
    (async()=>{
      try{
        const r=await loadPlans();
        if(!active)return;
        setPlans(Array.isArray(r?.plans)?r.plans:[]);
        setPaymentsConfigured(Boolean(r?.paymentsConfigured));
        if(user){
          // Current tier is a server fact, never inferred from local state.
          const sub=await loadSubscription();
          if(active)setCurrentTier(describeCurrentTier(sub?.subscription,sub?.entitlements));
        }
      }catch(e:any){
        if(active)setLoadError(e?.message||'Could not load membership options.');
      }finally{
        if(active)setLoading(false);
      }
    })();
    return ()=>{active=false;};
  },[user?.id,reloadKey]);

  const premiumPlans=sortPackages(plans.filter(isMembershipPlan));
  // One selection drives the whole screen. A stale ID is reconciled against
  // the current server catalogue instead of silently falling back elsewhere.
  useEffect(()=>{
    setSelectedPackageId(current=>reconcilePackageSelection(current,premiumPlans));
  },[plans]);
  const selectedPlan=premiumPlans.find(p=>packageKey(p)===selectedPackageId)||null;

  const explore=()=>{
    // Logged-out members go to sign in first (official acceptance test).
    if(!user){navigation.navigate('Login');return;}
    if(!selectedPlan){Alert.alert('Membership options unavailable','No membership package is available right now. Please try again later.');return;}
    // Official destination is Checkout. Payment itself stays provider-gated on
    // the server, so no purchase can be implied or completed here.
    navigation.navigate('Checkout',{plan:selectedPlan});
  };

  return <Shell navigation={navigation}>
    <Text style={s.eyebrow}>MEMBERSHIP</Text>
    <Text style={s.title} accessibilityRole="header">Choose your level of support.</Text>
    <Text style={s.copy}>Start with trusted education for free, then upgrade when you want expanded tools and experiences.</Text>
    {loading?<View style={[s.tier,{alignItems:'center'}]}><ActivityIndicator color={colors.deepTeal} accessibilityLabel="Loading membership options"/><Text style={s.priceNote}>Loading membership options…</Text></View>:null}
    {loadError?<View style={s.empty} accessibilityRole="alert">
      <Text style={s.emptyTitle}>We couldn't load membership options.</Text>
      <Text style={s.emptyText}>Please check your connection and try again.</Text>
      <Pressable style={s.link} onPress={()=>setReloadKey(k=>k+1)} accessibilityRole="button" accessibilityLabel="Try again to load membership options"><Text style={s.linkText}>Try again</Text></Pressable>
    </View>:null}
    {!loading&&!loadError?<>
      <Text style={s.priceNote}>{user?`You're currently on the ${currentTier} plan.`:'Sign in to see your current plan.'}</Text>
      <View style={s.tier}>
        <View style={s.tierHead}><Text style={s.tierName}>Free</Text><Star size={18} color={colors.muted}/></View>
        <Text style={s.feature}>Learning hub, selected resources, basic tracking</Text>
        {freeFeatures.map(f=><Text key={f} style={s.feature}>• {f}</Text>)}
      </View>
      <View style={[s.tier,s.tierPremium]}>
        <View style={s.tierHead}><Text style={s.tierName}>Premium</Text><Sparkles size={18} color={colors.green}/></View>
        <Text style={s.feature}>Expanded content, classes, saved libraries, and more</Text>
        {premiumFeatures.map(f=><Text key={f} style={s.feature}>• {f}</Text>)}
        {premiumPlans.length?<View accessibilityRole="radiogroup" accessibilityLabel="Premium packages">
          {premiumPlans.map(p=>{
            const key=packageKey(p);
            const selected=key===selectedPackageId;
            return <Pressable key={key} onPress={()=>setSelectedPackageId(key)} accessibilityRole="radio" accessibilityState={{selected}} accessibilityLabel={`${packageLabel(p)}. ${formatPlanPrice(p)}. ${planIntervalLabel(p.interval)}`} style={[s.planOption,selected&&s.planOptionSelected]}>
              <View style={s.planOptionHead}>
                <Text style={s.planOptionName}>{p.label||p.name}</Text>
                <Text style={s.planOptionPrice}>{formatPlanPrice(p)}</Text>
              </View>
              <Text style={s.planOptionMeta}>{planIntervalLabel(p.interval)}</Text>
              {selected?<Text style={s.planOptionSelectedText}>Selected</Text>:null}
            </Pressable>;
          })}
        </View>:<Text style={s.priceNote}>Premium pricing is shown at checkout.</Text>}
      </View>
      {!paymentsConfigured?<Text style={s.note}>Online payment isn't available yet. Your dietitian confirms pricing and enrollment before any charge.</Text>:null}
      <Pressable style={[s.cta,user&&!selectedPlan?s.ctaOff:null]} onPress={explore} disabled={Boolean(user)&&!selectedPlan} accessibilityRole="button" accessibilityLabel={user?'Continue with the selected membership package':'Sign in to explore membership'} accessibilityHint={user?'Opens checkout for the selected package':'Opens the sign-in screen'}>
        <Text style={s.ctaText}>Explore Membership</Text>
      </Pressable>
    </>:null}
  </Shell>;
}

export function CheckoutScreen({navigation,route}:any){
  const plan=route.params?.plan;
  const [loading,setLoading]=useState(false);
  const [paymentsConfigured,setPaymentsConfigured]=useState<boolean|null>(null);
  useEffect(()=>{
    let active=true;
    loadPlans().then((result)=>{if(active)setPaymentsConfigured(Boolean(result?.paymentsConfigured));}).catch(()=>{if(active)setPaymentsConfigured(false);});
    return ()=>{active=false;};
  },[]);
  const begin=async()=>{
    if(loading)return;
    if(!plan){Alert.alert('Choose a package','Select a membership package before continuing.');return;}
    if(paymentsConfigured!==true){Alert.alert('Online billing unavailable','Online billing is not available in the app yet. Contact True Diet to confirm pricing and enrollment.');return;}
    setLoading(true);
    try{
      // Only the stable package identity is sent; the server owns price and duration.
      const res=await startCheckout(packageKey(plan));
      if(res?.url){await Linking.openURL(res.url);}
      else{Alert.alert('Checkout unavailable','We could not start secure checkout. Please try again.');}
    }catch(e:any){
      Alert.alert('Checkout unavailable',e?.message||'Secure checkout could not be started. Please try again later.');
    }finally{setLoading(false);}
  };
  const billingReady=paymentsConfigured===true;
  return <Shell navigation={navigation}><Text style={s.eyebrow}>MEMBERSHIP</Text><Text style={s.title}>{billingReady?'Complete your membership.':'Membership details'}</Text><Text style={s.copy}>{billingReady?'Review your selection and continue to secure checkout. Payment is handled by our provider — True Diet never stores your card details.':'Online billing is not available in the app yet. Your dietitian will confirm pricing and enrollment before any charge.'}</Text><View style={s.summary}><View style={s.summaryRow}><Text style={s.summaryLabel}>Plan</Text><Text style={s.summaryValue}>{plan?packageLabel(plan):'No package selected'}</Text></View>{plan?.interval?<View style={s.summaryRow}><Text style={s.summaryLabel}>Billing</Text><Text style={s.summaryValue}>{planIntervalLabel(plan.interval)}</Text></View>:null}{plan?<View style={s.summaryRow}><Text style={s.summaryLabel}>Price</Text><Text style={s.summaryValue}>{formatPlanPrice(plan)}</Text></View>:null}<View style={[s.summaryRow,s.summaryLast]}><Text style={s.summaryLabel}>Payment</Text><Text style={s.summaryValue}>{billingReady?'Secure provider checkout':'Contact True Diet'}</Text></View></View>{billingReady?<View style={s.secure}><LockKeyhole size={19} color={colors.deepTeal}/><Text style={s.secureText}>Card details are entered on the provider’s secure page, not inside the app.</Text></View>:null}<Pressable style={[s.cta,(!plan||!billingReady)&&s.ctaOff]} onPress={begin} disabled={loading||!plan||!billingReady} accessibilityRole="button" accessibilityState={{disabled:loading||!plan||!billingReady}}>{loading?<ActivityIndicator color="#fff"/>:<><CreditCard size={18} color="#fff"/><Text style={s.ctaText}>{billingReady?'Continue to Secure Checkout':'Online Billing Unavailable'}</Text></>}</Pressable></Shell>;
}

export function WebinarConfirmationScreen({navigation,route}:any){
  const title=route.params?.title||'Your webinar';
  return <Shell navigation={navigation}><View style={s.confirmIcon}><CheckCircle2 size={40} color={colors.green}/></View><Text style={s.eyebrow}>REGISTRATION CONFIRMED</Text><Text style={s.title}>You’re registered.</Text><Text style={s.copy}>Your spot for {title} is saved. You can review or remove your registration in Webinars.</Text><View style={s.list}><View style={s.infoRow}><View style={s.infoIcon}><CalendarDays size={20} color={colors.deepTeal}/></View><View style={s.infoCopy}><Text style={s.infoTitle}>{title}</Text><Text style={s.infoSub}>Registration saved to your account</Text></View></View></View><Pressable style={s.cta} onPress={()=>navigation.goBack()}><Text style={s.ctaText}>Done</Text></Pressable></Shell>;
}

export function AppointmentDetailScreen({navigation,route}:any){
  const params=route.params||{};
  const [stored,setStored]=useState<any>(null);
  const [history,setHistory]=useState<any[]>([]);
  const [busy,setBusy]=useState(false);
  const [loadError,setLoadError]=useState('');
  const refresh=async()=>{
    try{
      setLoadError('');
      const [current,list]=await Promise.all([loadAppointment(),listAppointments()]);
      setStored(current);
      setHistory((list||[]).filter((a:any)=>a.id&&a.id!==current?.id));
    }catch(e:any){
      // Surface the failure instead of silently showing an empty appointment.
      setLoadError(e?.message||'Could not load your appointment details. Please try again.');
    }
  };
  useEffect(()=>{refresh();},[]);
  // Route params win, but any field they omit falls back to the appointment saved
  // at booking time — that is where the video room id lives, so joining from
  // "View appointment details" still lands in the same room.
  // A notification tap names a specific appointment, so prefer that row even
  // when it is no longer the "current" one (e.g. a reminder for a past visit).
  const namedId=params.appointmentId;
  const named=namedId?(stored?.id===namedId?stored:(history.find((a:any)=>a.id===namedId)||null)):null;
  const savedStored=named||((stored&&(!params.slot||params.slot===stored.slot))?stored:null);
  // The appointment the member is looking at is the one Cancel must act on,
  // whether it is the current visit or one opened from a notification.
  const shownId=named?.id||stored?.id;
  const onCancel=()=>{
    const id=shownId;
    if(!id||busy)return;
    Alert.alert('Cancel this visit','Your appointment will be cancelled. You can book another time from Telehealth.',[
      {text:'Keep Visit',style:'cancel'},
      {text:'Cancel Visit',style:'destructive',onPress:async()=>{
        setBusy(true);
        try{
          await cancelAppointment(id);
          if(id===stored?.id){ await clearAppointment(); }
          await refresh();
          Alert.alert('Visit cancelled','Your appointment has been cancelled.');
        }catch(e:any){
          Alert.alert('Could not cancel',e?.message||'Please try again.');
        }finally{setBusy(false);}
      }},
    ]);
  };
  const pick=(key:string)=>params[key]??savedStored?.[key];
  const slot=pick('slot');
  const meetingUrl=pick('meetingUrl');
  const bookingId=pick('bookingId');
  const phoneNumber=pick('phoneNumber');
  const visitType=pick('visitType')==='phone'?'phone':'video';
  const isConfirmed=Boolean(bookingId);
  const showMeetingUrl=canShowMeetingUrl(visitType,meetingUrl)?meetingUrl:null;

  const join=()=>{
    if(visitType==='phone'){
      const target=typeof phoneNumber==='string'&&phoneNumber.trim()?phoneNumber.trim():'the phone number you provided at booking';
      Alert.alert(
        'Phone Consultation',
        `Maureen Ashbarry, MS, RD will call you directly at ${target} at the scheduled time. Please ensure your device is available.`
      );
      return;
    }
    // Video visits open the real Cal.com meeting link in the device browser.
    if(showMeetingUrl){
      Linking.openURL(showMeetingUrl).catch(()=>Alert.alert('Unable to Open Link','Could not launch the meeting link on your device.'));
    }else{
      Alert.alert('No meeting link','This visit does not have a meeting link yet. Please contact True Diet.');
    }
  };

  return (
    <Shell navigation={navigation}>
      <Text style={s.eyebrow}>APPOINTMENT CONFIRMATION</Text>
      <Text style={s.title}>Your nutrition visit.</Text>
      <Text style={s.copy}>
        Review your consultation details below. Your session is scheduled directly with Maureen Ashbarry, MS, RD.
      </Text>
      {loadError?<Text style={{fontFamily:FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:19,color:colors.red,marginTop:12}}>{loadError}</Text>:null}
      
      {/* Consultation Card */}
      <View style={s.infoRow}>
        <View style={s.infoIcon}>
          {visitType==='phone' ? (
            <Phone size={22} color={colors.deepTeal}/>
          ) : (
            <Video size={22} color={colors.deepTeal}/>
          )}
        </View>
        <View style={s.infoCopy}>
          <Text style={s.infoTitle}>
            {visitType==='phone' ? 'Phone Nutrition Consultation' : 'Virtual Nutrition Consultation'}
          </Text>
          <Text style={s.infoSub}>
            15 minutes · {visitType==='phone' ? 'Direct voice phone call' : 'Secure HD video visit'}
          </Text>
        </View>
      </View>

      {/* Appointment Summary */}
      <View style={s.summary}>
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>Scheduled Time</Text>
          <Text style={s.summaryValue}>{slot||'Not scheduled'}</Text>
        </View>
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>Consultation Format</Text>
          <Text style={s.summaryValue}>{visitType==='phone' ? 'Phone Call' : 'Video Visit'}</Text>
        </View>
        {visitType==='phone'&&typeof phoneNumber==='string'&&phoneNumber.trim()?(
          <View style={s.summaryRow}>
            <Text style={s.summaryLabel}>Call Phone Number</Text>
            <Text style={s.summaryValue}>{phoneNumber.trim()}</Text>
          </View>
        ):null}
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>Status</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {isConfirmed ? (
              <CheckCircle2 size={16} color={colors.green} />
            ) : (
              <Clock3 size={16} color={colors.muted} />
            )}
            <Text
              style={[
                s.summaryValue,
                { color: isConfirmed ? colors.green : colors.textSecondary },
              ]}
            >
              {isConfirmed ? 'Confirmed' : 'Requested'}
            </Text>
          </View>
        </View>
        <View style={[s.summaryRow,s.summaryLast]}>
          <Text style={s.summaryLabel}>Provider</Text>
          <Text style={s.summaryValue}>Maureen Ashbarry, RD</Text>
        </View>
      </View>

      {/* Preparation checklist card */}
      <View style={{ backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 18, marginTop: 18 }}>
        <Text style={{ fontFamily: FONT_ALIASES.sofia[700], fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 8 }}>
          Before Your Visit
        </Text>
        <Text style={{ fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 18, color: colors.textSecondary }}>
          • Have any recent food logs, labels, or questions handy.
        </Text>
        <Text style={{ fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 18, color: colors.textSecondary, marginTop: 4 }}>
          • Choose a quiet, comfortable space with good connection.
        </Text>
        <Text style={{ fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400', fontSize: 12, lineHeight: 18, color: colors.textSecondary, marginTop: 4 }}>
          • Feel free to message Maureen beforehand via Ask the Dietitian.
        </Text>
      </View>

      {/* Primary Action Button */}
      <Pressable style={s.cta} onPress={join}>
        {visitType==='phone' ? <Phone size={18} color="#fff"/> : <Video size={18} color="#fff"/>}
        <Text style={s.ctaText}>
          {visitType==='phone' ? 'Phone Call Instructions' : 'Join Video Consultation'}
        </Text>
      </Pressable>

      {showMeetingUrl?(
        <Pressable style={s.link} onPress={()=>Linking.openURL(showMeetingUrl).catch(()=>Alert.alert('Unable to Open Link','Could not launch the meeting link on your device.'))}>
          <Text style={s.linkText}>Open calendar meeting link →</Text>
        </Pressable>
      ):null}

      {/* Reschedule Link */}
      <Pressable style={s.link} onPress={()=>navigation.navigate('Telehealth')}>
        <Text style={s.linkText}>Reschedule or change visit →</Text>
      </Pressable>

      {/* Cancel action - only when the visit is persisted server-side */}
      {shownId?(
        <Pressable style={s.link} onPress={onCancel} disabled={busy}>
          <Text style={[s.linkText,{color:colors.red}]}>{busy?'Cancelling…':'Cancel this visit →'}</Text>
        </Pressable>
      ):null}

      {/* Visit history - every other appointment row for this account */}
      {history.length>0?(
        <>
          <Text style={s.sectionLabel}>Visit history</Text>
          <View style={s.list}>
            {history.map((h:any)=>(
              <View key={h.id} style={s.infoRow}>
                <View style={s.infoIcon}>
                  <CalendarDays size={20} color={colors.deepTeal}/>
                </View>
                <View style={s.infoCopy}>
                  <Text style={s.infoTitle}>{h.slot}</Text>
                  <Text style={s.infoSub}>{h.visitType==='phone'?'Phone':'Video'} · {h.status}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      ):null}
    </Shell>
  );
}

const s=StyleSheet.create({safe:{flex:1,backgroundColor:colors.softBlue,alignItems:'center'},content:{width:'100%',maxWidth:CONTENT_MAX_WIDTH,padding:24,paddingBottom:45,backgroundColor:colors.background},back:{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,alignItems:'center',justifyContent:'center',marginBottom:25},eyebrow: {fontFamily: FONT_ALIASES.chivo[700],color:colors.green,fontSize:10,fontWeight:'700',letterSpacing:1.4},title: {fontFamily: FONT_ALIASES.pliant[700],fontSize:30,lineHeight:38,fontWeight:'700',color:colors.text,marginTop:8},copy: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:14,lineHeight:22,color:colors.textSecondary,marginTop:9},list:{marginTop:22,gap:11},infoRow:{minHeight:72,flexDirection:'row',alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:14},infoIcon:{width:44,height:44,borderRadius:14,backgroundColor:colors.softGreen,alignItems:'center',justifyContent:'center'},infoCopy:{flex:1,marginLeft:14},infoTitle: {fontFamily: FONT_ALIASES.chivo[600],fontSize:14,fontWeight:'600',color:colors.text},infoSub: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:17,color:colors.textSecondary,marginTop:3},faq:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:16},faqHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},faqQ: {fontFamily: FONT_ALIASES.chivo[600],fontSize:14,fontWeight:'600',color:colors.text,flex:1,paddingRight:12},faqA: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:21,color:colors.textSecondary,marginTop:11},banner:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:colors.softOrange,borderRadius:18,padding:16,marginTop:22},bannerText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.text,flex:1},empty:{alignItems:'center',backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,padding:26,marginTop:22},emptyIcon:{width:60,height:60,borderRadius:20,backgroundColor:colors.softGreen,alignItems:'center',justifyContent:'center',marginBottom:14},emptyTitle: {fontFamily: FONT_ALIASES.pliant[700],fontSize:18,fontWeight:'700',color:colors.text},emptyText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:20,color:colors.textSecondary,marginTop:8,textAlign:'center'},tier:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,padding:20,marginTop:22},tierPremium:{borderColor:colors.green,backgroundColor:colors.softGreen},tierHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},tierName: {fontFamily: FONT_ALIASES.chivo[700],fontSize:20,fontWeight:'700',color:colors.text},feature: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:14,lineHeight:24,color:colors.text},priceNote: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:17,color:colors.textSecondary,marginTop:12},inboxHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:28,gap:10},markAll:{minHeight:44,justifyContent:'center'},markAllText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:12,fontWeight:'700',color:colors.deepTeal},unreadDot:{width:8,height:8,borderRadius:4,backgroundColor:colors.green,marginLeft:8},summary:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,paddingHorizontal:18,marginTop:24},summaryRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:58,borderBottomWidth:1,borderBottomColor:colors.border},summaryLast:{borderBottomWidth:0},summaryLabel: {fontFamily: FONT_ALIASES.chivo[600], fontWeight: '600',fontSize:14,color:colors.textSecondary,flexShrink:1,paddingRight:12},summaryValue: {fontFamily: FONT_ALIASES.encode[700],fontSize:14,fontWeight:'700',color:colors.text,flexShrink:1,textAlign:'right'},secure:{flexDirection:'row',alignItems:'center',gap:10,marginTop:18},secureText: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.textSecondary,flex:1},confirmIcon:{width:72,height:72,borderRadius:24,backgroundColor:colors.softGreen,alignItems:'center',justifyContent:'center',marginBottom:20},cta:{minHeight:56,paddingVertical:14,paddingHorizontal:16,borderRadius:17,backgroundColor:colors.deepTeal,flexDirection:'row',alignItems:'center',justifyContent:'center',marginTop:28},ctaText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:15,fontWeight:'700',color:'#fff',marginLeft:8,flexShrink:1,textAlign:'center'},link:{marginTop:16,alignItems:'center'},linkText: {fontFamily: FONT_ALIASES.sofia[700],color:colors.deepTeal,fontSize:13,fontWeight:'700'},note: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:17,color:colors.muted,marginTop:18,textAlign:'center'},pushCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,padding:20,marginTop:22},pushTitle: {fontFamily: FONT_ALIASES.chivo[700],fontSize:17,fontWeight:'700',color:colors.text},pushCopy: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:13,lineHeight:20,color:colors.textSecondary,marginTop:7},token: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:16,color:colors.deepTeal,backgroundColor:colors.softBlue,borderRadius:12,padding:12,marginTop:14},pushError: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:'#B91C1C',marginTop:10},pushHint: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:11,lineHeight:17,color:colors.muted,marginTop:10},pushBtns:{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:14},secondary:{flex:1,minWidth:120,minHeight:46,paddingVertical:10,paddingHorizontal:8,borderRadius:14,borderWidth:1,borderColor:colors.border,backgroundColor:colors.background,alignItems:'center',justifyContent:'center'},secondaryText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:13,fontWeight:'700',color:colors.deepTeal,flexShrink:1,textAlign:'center'},sectionLabel: {fontFamily: FONT_ALIASES.chivo[700],fontSize:17,fontWeight:'700',color:colors.text,marginTop:28},ctaOff:{opacity:0.45},planOption:{borderWidth:1,borderColor:colors.border,borderRadius:14,padding:14,marginTop:12,backgroundColor:colors.surface},planOptionSelected:{borderColor:colors.deepTeal,borderWidth:2,backgroundColor:colors.softBlue},planOptionHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},planOptionName: {fontFamily: FONT_ALIASES.chivo[700],fontSize:15,fontWeight:'700',color:colors.text,flex:1,minWidth:0},planOptionPrice: {fontFamily: FONT_ALIASES.encode[700],fontSize:15,fontWeight:'700',color:colors.deepTeal},planOptionMeta: {fontFamily: FONT_ALIASES.sofia[400], fontWeight: '400',fontSize:12,lineHeight:18,color:colors.textSecondary,marginTop:4},planOptionSelectedText: {fontFamily: FONT_ALIASES.sofia[700],fontSize:11,fontWeight:'700',color:colors.deepTeal,marginTop:6}});
