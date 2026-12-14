# Phase 4 Mobile Performance

**Status: BLOCKED** - no Android SDK, emulator, `adb` or profiling tools; no iOS environment. No native performance was verified and code review is not a substitute for device profiling.

Code-level review (no measured bottleneck):
- Auth initialisation: session restore from SecureStore with an offline-tolerant cached user (`AuthContext`), one foreground refresh every 5 min.
- Repeated API calls: screens reload on focus by design (`useFocusEffect`) with stale-response guards (`ProgressPatterns`, saved content).
- Lists: many screens render full arrays inside `ScrollView` rather than `FlatList` - a P2 observation, only worth changing if a device measurement shows jank.
- Images: local icons/fonts only in the audited screens.
- Timers: push-receipt worker interval is `unref`'d; no leak found in review.

Next step (requires device): Expo development build + React DevTools profiler / Android Studio profiler for startup time, JS thread, memory, and navigation transitions.
