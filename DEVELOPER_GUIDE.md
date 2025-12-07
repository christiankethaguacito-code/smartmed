# SmartMed App - Developer Guide

## 🚀 Quick Start

### Run Development Build
```bash
cd mobile-app/SmartMedApp
npm start
# In another terminal:
npm run android
```

### Clear All Caches
```bash
npm start -- --reset-cache
cd android && ./gradlew clean && cd ..
```

---

## 🎨 Animation System

### Components
```tsx
// Animated button with press effect
<AnimatedButton onPress={handlePress} loading={loading}>
  <Text>Click Me</Text>
</AnimatedButton>

// Fade in on mount
<FadeInView>
  <Text>Content</Text>
</FadeInView>

// Slide in from direction
<SlideInView direction="up">
  <Text>Content</Text>
</SlideInView>
```

### Hooks
```tsx
const {fadeAnim, slideAnim} = useAnimation();
const {pulseAnim, startPulse, stopPulse} = usePulseAnimation();
const {shakeAnim, shake} = useShakeAnimation();
```

---

## 🔄 State Management

```tsx
import {useAppContext} from '../context/AppContext';

const {
  connected,
  deviceStatus,
  schedules,
  refreshDevice,
  refreshSchedules,
} = useAppContext();
```

---

## 🛠️ Key Features

- ✅ **Auto-refresh**: 10-second intervals on HomeScreen
- ✅ **Mock Mode**: Toggle in Developer Screen
- ✅ **Silent Logging**: View in Logger Screen
- ✅ **Custom Time Picker**: Pure JavaScript
- ✅ **Animations**: Smooth 60fps throughout
- ✅ **Global State**: AppContext for synchronization

---

## 📁 New Files

1. `src/utils/animations.ts` - Animation utilities
2. `src/hooks/useAnimation.ts` - Animation hooks
3. `src/context/AppContext.tsx` - Global state
4. `src/components/AnimatedButton.tsx` - Animated button
5. `src/components/AnimatedViews.tsx` - Animated views
6. `src/components/TimePickerModal.tsx` - Custom picker

---

## 🐛 Troubleshooting

**TypeScript errors?**
- Restart TS Server: `Ctrl+Shift+P` → "TypeScript: Restart TS Server"

**Build issues?**
```bash
cd android && ./gradlew clean && cd ..
rm -rf node_modules && npm install
```

**Animations slow?**
- Test on release build
- Check `useNativeDriver: true` is set

---

See `COMPREHENSIVE_IMPROVEMENTS.md` for detailed documentation.
