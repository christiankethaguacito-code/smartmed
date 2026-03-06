import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  Animated,
  Vibration,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import {showToast} from '../components/Toast';
import {LoggerService} from '../services/LoggerService';

// ─── Types ──────────────────────────────────────────────────────────────────

interface SlotCalibration {
  homeAngle: number;
  dispenseAngle: number;
  holdTime: number;
  moveDelay: number;
  jiggleAngle: number;
  jiggleCount: number;
  jiggleDelay: number;
}

interface CalibrationData {
  slot1: SlotCalibration;
  slot2: SlotCalibration;
}

type SyncStatus = 'synced' | 'unsynced' | 'saving' | 'error' | 'loading';

// ─── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_CAL: SlotCalibration = {homeAngle: 0, dispenseAngle: 180, holdTime: 500, moveDelay: 500, jiggleAngle: 15, jiggleCount: 5, jiggleDelay: 150};

const FIELD_CONFIG = {
  homeAngle: {min: 0, max: 180, step: 1, unit: '°', label: 'Home Angle', icon: 'home', color: '#667eea',
    description: 'Rest position angle (0°–180°). Servo starts here, then rotates to 0° before doing a full 180° dispense sweep.'},
  dispenseAngle: {min: 0, max: 180, step: 1, unit: '°', label: 'Dispense Angle', icon: 'medication', color: '#4CAF50',
    description: 'Fixed at 180° (full rotation). Sequence: Home → 0° → 180° → Home. The pill drops during the 180° sweep.'},
  holdTime: {min: 50, max: 5000, step: 25, unit: 'ms', label: 'Hold Time', icon: 'hourglass-bottom', color: '#FF9800',
    description: 'How long to stay at the dispense angle. Must be long enough for the pill to fall through the hole.'},
  moveDelay: {min: 50, max: 5000, step: 25, unit: 'ms', label: 'Move Delay', icon: 'speed', color: '#9C27B0',
    description: 'Time allowed for the servo to travel between home and dispense. Increase if servo is slow or disk is heavy.'},
  jiggleAngle: {min: 0, max: 45, step: 1, unit: '°', label: 'Jiggle Angle', icon: 'vibration', color: '#00BCD4',
    description: 'Angle to jiggle to before dispensing. Helps seat the pill in the disk hole. Set to 0 to disable.'},
  jiggleCount: {min: 0, max: 20, step: 1, unit: 'x', label: 'Jiggle Count', icon: 'repeat', color: '#009688',
    description: 'Number of back-and-forth jiggles (home → jiggle angle → home). More jiggles = better pill seating.'},
  jiggleDelay: {min: 50, max: 1000, step: 25, unit: 'ms', label: 'Jiggle Delay', icon: 'timer', color: '#607D8B',
    description: 'Time between each jiggle movement. Faster = more aggressive shaking, slower = gentler.'},
};

// ─── Reusable NumberInput Component ─────────────────────────────────────────

interface NumberInputProps {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  unit?: string;
  disabled?: boolean;
  accentColor?: string;
}

const NumberInput: React.FC<NumberInputProps> = ({
  value, onChange, min, max, step, unit = '', disabled = false, accentColor = '#667eea',
}) => {
  const [textValue, setTextValue] = useState(String(value));

  useEffect(() => {
    setTextValue(String(value));
  }, [value]);

  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v)));

  const handleEndEditing = () => {
    const parsed = parseInt(textValue, 10);
    if (isNaN(parsed)) {
      setTextValue(String(value));
      return;
    }
    const clamped = clamp(parsed);
    setTextValue(String(clamped));
    onChange(clamped);
  };

  const increment = (multiplier: number = 1) => {
    const newVal = clamp(value + step * multiplier);
    onChange(newVal);
  };

  const decrement = (multiplier: number = 1) => {
    const newVal = clamp(value - step * multiplier);
    onChange(newVal);
  };

  return (
    <View style={numStyles.container}>
      <TouchableOpacity
        style={[numStyles.stepBtn, numStyles.bigStepBtn, {borderColor: accentColor}]}
        onPress={() => decrement(10)}
        onLongPress={() => decrement(50)}
        disabled={disabled || value <= min}>
        <Text style={[numStyles.stepBtnText, {color: accentColor}]}>{'−−'}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[numStyles.stepBtn, {borderColor: accentColor}]}
        onPress={() => decrement(1)}
        onLongPress={() => decrement(5)}
        disabled={disabled || value <= min}>
        <Text style={[numStyles.stepBtnText, {color: accentColor}]}>{'−'}</Text>
      </TouchableOpacity>
      <View style={numStyles.inputWrapper}>
        <TextInput
          style={[numStyles.input, disabled && numStyles.inputDisabled]}
          value={textValue}
          onChangeText={setTextValue}
          onEndEditing={handleEndEditing}
          onSubmitEditing={handleEndEditing}
          keyboardType="numeric"
          selectTextOnFocus
          editable={!disabled}
        />
        {unit ? <Text style={numStyles.unit}>{unit}</Text> : null}
      </View>
      <TouchableOpacity
        style={[numStyles.stepBtn, {borderColor: accentColor}]}
        onPress={() => increment(1)}
        onLongPress={() => increment(5)}
        disabled={disabled || value >= max}>
        <Text style={[numStyles.stepBtnText, {color: accentColor}]}>{'+'}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[numStyles.stepBtn, numStyles.bigStepBtn, {borderColor: accentColor}]}
        onPress={() => increment(10)}
        onLongPress={() => increment(50)}
        disabled={disabled || value >= max}>
        <Text style={[numStyles.stepBtnText, {color: accentColor}]}>{'+ +'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const numStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 36,
    height: 40,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fafafe',
  },
  bigStepBtn: {
    width: 40,
    backgroundColor: '#f0f0ff',
  },
  stepBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9ff',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#ddd',
    paddingHorizontal: 8,
    minHeight: 44,
  },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#222',
    textAlign: 'center',
    paddingVertical: 4,
  },
  inputDisabled: {
    color: '#999',
  },
  unit: {
    fontSize: 13,
    color: '#888',
    fontWeight: '500',
    marginLeft: 2,
  },
});

// ─── Sync Status Badge ──────────────────────────────────────────────────────

const SyncBadge: React.FC<{status: SyncStatus; lastSync: Date | null}> = ({status, lastSync}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status === 'saving' || status === 'loading') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {toValue: 0.4, duration: 600, useNativeDriver: true}),
          Animated.timing(pulseAnim, {toValue: 1, duration: 600, useNativeDriver: true}),
        ]),
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [status]);

  const config: Record<SyncStatus, {icon: string; color: string; text: string; bg: string}> = {
    synced: {icon: 'cloud-done', color: '#4CAF50', text: 'Synced with device', bg: '#e8f5e9'},
    unsynced: {icon: 'cloud-off', color: '#FF9800', text: 'Unsaved changes', bg: '#fff3e0'},
    saving: {icon: 'cloud-upload', color: '#2196F3', text: 'Saving...', bg: '#e3f2fd'},
    error: {icon: 'cloud-off', color: '#f44336', text: 'Sync failed', bg: '#ffebee'},
    loading: {icon: 'cloud-download', color: '#9C27B0', text: 'Loading...', bg: '#f3e5f5'},
  };

  const c = config[status];

  return (
    <Animated.View style={[syncBadgeStyles.badge, {backgroundColor: c.bg, opacity: pulseAnim}]}>
      <Icon name={c.icon} size={16} color={c.color} />
      <Text style={[syncBadgeStyles.badgeText, {color: c.color}]}>{c.text}</Text>
      {lastSync && status === 'synced' && (
        <Text style={syncBadgeStyles.timestamp}>
          {lastSync.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit'})}
        </Text>
      )}
    </Animated.View>
  );
};

const syncBadgeStyles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 11,
    color: '#777',
    marginLeft: 4,
  },
});

// ─── Main CalibrationScreen ─────────────────────────────────────────────────

const CalibrationScreen = ({navigation}: any) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [activeSlot, setActiveSlot] = useState<1 | 2>(1);

  const [cal1, setCal1] = useState<SlotCalibration>({...DEFAULT_CAL});
  const [cal2, setCal2] = useState<SlotCalibration>({...DEFAULT_CAL});

  const [deviceCal, setDeviceCal] = useState<CalibrationData | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const [lastTestResult, setLastTestResult] = useState<{
    slot: number; homeAngle: number; dispenseAngle: number; holdTime: number; moveDelay: number; timestamp: Date;
  } | null>(null);

  const [nudgeAngle, setNudgeAngle] = useState(90);

  const currentCal = activeSlot === 1 ? cal1 : cal2;
  const setCurrentCal = activeSlot === 1 ? setCal1 : setCal2;

  const hasUnsavedChanges = useCallback(() => {
    if (!deviceCal) return false;
    const d1 = deviceCal.slot1;
    const d2 = deviceCal.slot2;
    return (
      cal1.homeAngle !== d1.homeAngle || cal1.dispenseAngle !== d1.dispenseAngle ||
      cal1.holdTime !== d1.holdTime || cal1.moveDelay !== d1.moveDelay ||
      cal1.jiggleAngle !== d1.jiggleAngle || cal1.jiggleCount !== d1.jiggleCount ||
      cal1.jiggleDelay !== d1.jiggleDelay ||
      cal2.homeAngle !== d2.homeAngle || cal2.dispenseAngle !== d2.dispenseAngle ||
      cal2.holdTime !== d2.holdTime || cal2.moveDelay !== d2.moveDelay ||
      cal2.jiggleAngle !== d2.jiggleAngle || cal2.jiggleCount !== d2.jiggleCount ||
      cal2.jiggleDelay !== d2.jiggleDelay
    );
  }, [cal1, cal2, deviceCal]);

  useEffect(() => {
    if (syncStatus === 'loading' || syncStatus === 'saving') return;
    setSyncStatus(hasUnsavedChanges() ? 'unsynced' : deviceCal ? 'synced' : 'error');
  }, [cal1, cal2, deviceCal, hasUnsavedChanges]);

  useEffect(() => { fetchCalibration(); }, []);

  const fetchCalibration = async () => {
    setLoading(true);
    setSyncStatus('loading');
    try {
      const data = await DeviceService.getCalibration();
      if (data) {
        const s1: SlotCalibration = {
          homeAngle: data.slot1?.homeAngle ?? 0, dispenseAngle: data.slot1?.dispenseAngle ?? 180,
          holdTime: data.slot1?.holdTime ?? 500, moveDelay: data.slot1?.moveDelay ?? 500,
          jiggleAngle: data.slot1?.jiggleAngle ?? 15, jiggleCount: data.slot1?.jiggleCount ?? 5,
          jiggleDelay: data.slot1?.jiggleDelay ?? 150,
        };
        const s2: SlotCalibration = {
          homeAngle: data.slot2?.homeAngle ?? 0, dispenseAngle: data.slot2?.dispenseAngle ?? 180,
          holdTime: data.slot2?.holdTime ?? 500, moveDelay: data.slot2?.moveDelay ?? 500,
          jiggleAngle: data.slot2?.jiggleAngle ?? 15, jiggleCount: data.slot2?.jiggleCount ?? 5,
          jiggleDelay: data.slot2?.jiggleDelay ?? 150,
        };
        setCal1(s1); setCal2(s2);
        setDeviceCal({slot1: {...s1}, slot2: {...s2}});
        setLastSync(new Date());
        setSyncStatus('synced');
      }
    } catch (error) {
      LoggerService.error('Failed to load calibration', {error});
      showToast.error('Failed to load calibration. Check WiFi connection.');
      setSyncStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSyncStatus('saving');
    try {
      await DeviceService.setCalibration({slot1: cal1, slot2: cal2});

      // Small delay to let ESP32 finish flash writes before verifying
      await new Promise(resolve => setTimeout(resolve, 500));

      // Verify by re-fetching
      let verifyData = null;
      try {
        verifyData = await DeviceService.getCalibration();
      } catch (verifyError) {
        LoggerService.warning('Verification fetch failed, save likely succeeded', {error: verifyError});
      }

      if (verifyData) {
        const v1: SlotCalibration = {
          homeAngle: verifyData.slot1?.homeAngle ?? 0, dispenseAngle: verifyData.slot1?.dispenseAngle ?? 180,
          holdTime: verifyData.slot1?.holdTime ?? 500, moveDelay: verifyData.slot1?.moveDelay ?? 500,
          jiggleAngle: verifyData.slot1?.jiggleAngle ?? 15, jiggleCount: verifyData.slot1?.jiggleCount ?? 5,
          jiggleDelay: verifyData.slot1?.jiggleDelay ?? 150,
        };
        const v2: SlotCalibration = {
          homeAngle: verifyData.slot2?.homeAngle ?? 0, dispenseAngle: verifyData.slot2?.dispenseAngle ?? 180,
          holdTime: verifyData.slot2?.holdTime ?? 500, moveDelay: verifyData.slot2?.moveDelay ?? 500,
          jiggleAngle: verifyData.slot2?.jiggleAngle ?? 15, jiggleCount: verifyData.slot2?.jiggleCount ?? 5,
          jiggleDelay: verifyData.slot2?.jiggleDelay ?? 150,
        };
        const s1Match = v1.homeAngle === cal1.homeAngle && v1.dispenseAngle === cal1.dispenseAngle &&
          v1.holdTime === cal1.holdTime && v1.moveDelay === cal1.moveDelay &&
          v1.jiggleAngle === cal1.jiggleAngle && v1.jiggleCount === cal1.jiggleCount &&
          v1.jiggleDelay === cal1.jiggleDelay;
        const s2Match = v2.homeAngle === cal2.homeAngle && v2.dispenseAngle === cal2.dispenseAngle &&
          v2.holdTime === cal2.holdTime && v2.moveDelay === cal2.moveDelay &&
          v2.jiggleAngle === cal2.jiggleAngle && v2.jiggleCount === cal2.jiggleCount &&
          v2.jiggleDelay === cal2.jiggleDelay;

        setCal1(v1); setCal2(v2);
        setDeviceCal({slot1: {...v1}, slot2: {...v2}});
        setLastSync(new Date());
        setSyncStatus('synced');
        try { Vibration.vibrate(100); } catch (_) {}
        if (s1Match && s2Match) {
          showToast.success('Calibration saved & verified on device!');
        } else {
          showToast.info('Saved. Some values were adjusted by device limits.');
        }
      } else {
        setDeviceCal({slot1: {...cal1}, slot2: {...cal2}});
        setLastSync(new Date());
        setSyncStatus('synced');
        showToast.success('Calibration saved (could not verify).');
      }
    } catch (error) {
      LoggerService.error('Failed to save calibration', {error});
      setSyncStatus('error');
      showToast.error('Save failed. Check WiFi connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestRotate = async () => {
    setTesting(true);
    setLastTestResult(null);
    try {
      const result = await DeviceService.testRotate({
        slot: activeSlot, homeAngle: currentCal.homeAngle,
        dispenseAngle: currentCal.dispenseAngle, holdTime: currentCal.holdTime,
        moveDelay: currentCal.moveDelay,
      });
      setLastTestResult({
        slot: activeSlot,
        homeAngle: result?.homeAngle ?? currentCal.homeAngle,
        dispenseAngle: result?.dispenseAngle ?? currentCal.dispenseAngle,
        holdTime: result?.holdTime ?? currentCal.holdTime,
        moveDelay: result?.moveDelay ?? currentCal.moveDelay,
        timestamp: new Date(),
      });
      try { Vibration.vibrate(50); } catch (_) {}
      showToast.success(`Slot ${activeSlot} dispense cycle complete — check disk position`);
    } catch (error) {
      LoggerService.error('Test rotate failed', {error});
      showToast.error('Test failed. Check WiFi connection.');
    } finally {
      setTesting(false);
    }
  };

  const handleNudge = async (angle: number) => {
    setNudging(true);
    try {
      await DeviceService.nudgeServo({slot: activeSlot, angle, holdMs: 1000});
      try { Vibration.vibrate(30); } catch (_) {}
      showToast.success(`Slot ${activeSlot} moved to ${angle}°`);
    } catch (error) {
      LoggerService.error('Nudge failed', {error});
      showToast.error('Nudge failed.');
    } finally {
      setNudging(false);
    }
  };

  const handleReset = () => {
    Alert.alert('Reset Calibration',
      `Reset Slot ${activeSlot} to defaults?\n\nHome: 0°\nDispense: 180°\nHold: 500 ms\nMove: 500 ms\nJiggle: 15° x5`,
      [{text: 'Cancel', style: 'cancel'}, {text: 'Reset', style: 'destructive', onPress: () => {
        setCurrentCal({...DEFAULT_CAL});
        showToast.info(`Slot ${activeSlot} reset — Save to apply.`);
      }}],
    );
  };

  const handleResetBoth = () => {
    Alert.alert('Reset Both Slots', 'Reset both slots to factory defaults?',
      [{text: 'Cancel', style: 'cancel'}, {text: 'Reset Both', style: 'destructive', onPress: () => {
        setCal1({...DEFAULT_CAL}); setCal2({...DEFAULT_CAL});
        showToast.info('Both slots reset — Save to apply.');
      }}],
    );
  };

  const handleCopySlot = () => {
    const source = activeSlot === 1 ? cal1 : cal2;
    const target = activeSlot === 1 ? 2 : 1;
    Alert.alert('Copy Settings', `Copy Slot ${activeSlot} → Slot ${target}?`,
      [{text: 'Cancel', style: 'cancel'}, {text: 'Copy', onPress: () => {
        if (activeSlot === 1) setCal2({...source}); else setCal1({...source});
        showToast.success(`Copied to Slot ${target}. Save to apply.`);
      }}],
    );
  };

  const updateField = (field: keyof SlotCalibration, value: number) => {
    if (activeSlot === 1) setCal1(prev => ({...prev, [field]: value}));
    else setCal2(prev => ({...prev, [field]: value}));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Connecting to device...</Text>
        <Text style={styles.loadingSubtext}>Fetching calibration data</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
        <View style={styles.headerContent}>
          <Icon name="tune" size={28} color="#fff" />
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Servo Calibration</Text>
            <Text style={styles.headerSubtitle}>180° position control — angle-based</Text>
          </View>
          <TouchableOpacity onPress={fetchCalibration} style={styles.refreshBtn}>
            <Icon name="refresh" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.headerSync}>
          <SyncBadge status={syncStatus} lastSync={lastSync} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Slot Selector */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="swap-horiz" size={22} color="#667eea" />
            <Text style={styles.sectionTitle}>Active Slot</Text>
          </View>
          <View style={styles.slotRow}>
            <TouchableOpacity
              style={[styles.slotBtn, activeSlot === 1 && styles.slotBtnActive]}
              onPress={() => setActiveSlot(1)}>
              <Icon name="looks-one" size={24} color={activeSlot === 1 ? '#fff' : '#667eea'} />
              <Text style={[styles.slotBtnText, activeSlot === 1 && styles.slotBtnTextActive]}>
                Slot 1 (GPIO 18)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.slotBtn, activeSlot === 2 && styles.slotBtnActive2]}
              onPress={() => setActiveSlot(2)}>
              <Icon name="looks-two" size={24} color={activeSlot === 2 ? '#fff' : '#764ba2'} />
              <Text style={[styles.slotBtnText, activeSlot === 2 && styles.slotBtnTextActive]}>
                Slot 2 (GPIO 5)
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.quickActionBtn} onPress={handleCopySlot}>
              <Icon name="content-copy" size={16} color="#667eea" />
              <Text style={styles.quickActionText}>Copy to Slot {activeSlot === 1 ? 2 : 1}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Values Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Slot {activeSlot} — Current Values</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Home</Text>
              <Text style={[styles.summaryValue, {color: '#667eea'}]}>{currentCal.homeAngle}°</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Dispense</Text>
              <Text style={[styles.summaryValue, {color: '#4CAF50'}]}>{currentCal.dispenseAngle}°</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Hold</Text>
              <Text style={[styles.summaryValue, {color: '#FF9800'}]}>{currentCal.holdTime}ms</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Move</Text>
              <Text style={[styles.summaryValue, {color: '#FF5722'}]}>{currentCal.moveDelay}ms</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Jiggle</Text>
              <Text style={[styles.summaryValue, {color: '#00BCD4'}]}>{currentCal.jiggleAngle}°x{currentCal.jiggleCount}</Text>
            </View>
          </View>
          {/* Travel bar */}
          <View style={styles.travelBar}>
            <View style={[styles.travelFill, {width: `${Math.abs(currentCal.dispenseAngle - currentCal.homeAngle) / 1.8}%`}]} />
            <Text style={styles.travelText}>
              Travel: {Math.abs(currentCal.dispenseAngle - currentCal.homeAngle)}°
            </Text>
          </View>
        </View>

        {/* Home Angle */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.homeAngle.icon} size={22} color={FIELD_CONFIG.homeAngle.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.homeAngle.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.homeAngle.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Angle (°)</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.homeAngle.min}° – {FIELD_CONFIG.homeAngle.max}°</Text>
          </View>
          <NumberInput value={currentCal.homeAngle} onChange={v => updateField('homeAngle', v)}
            min={FIELD_CONFIG.homeAngle.min} max={FIELD_CONFIG.homeAngle.max} step={FIELD_CONFIG.homeAngle.step}
            unit="°" accentColor={FIELD_CONFIG.homeAngle.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>0° = fully one side</Text>
            <Text style={styles.fieldHint}>Resting position of disk</Text>
          </View>
        </View>

        {/* Dispense Angle */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.dispenseAngle.icon} size={22} color={FIELD_CONFIG.dispenseAngle.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.dispenseAngle.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.dispenseAngle.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Angle (°)</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.dispenseAngle.min}° – {FIELD_CONFIG.dispenseAngle.max}°</Text>
          </View>
          <NumberInput value={currentCal.dispenseAngle} onChange={v => updateField('dispenseAngle', v)}
            min={FIELD_CONFIG.dispenseAngle.min} max={FIELD_CONFIG.dispenseAngle.max} step={FIELD_CONFIG.dispenseAngle.step}
            unit="°" accentColor={FIELD_CONFIG.dispenseAngle.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>180° = fully other side</Text>
            <Text style={styles.fieldHint}>Hole aligns with funnel</Text>
          </View>
        </View>

        {/* Hold Time */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.holdTime.icon} size={22} color={FIELD_CONFIG.holdTime.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.holdTime.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.holdTime.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Duration (ms)</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.holdTime.min} – {FIELD_CONFIG.holdTime.max} ms</Text>
          </View>
          <NumberInput value={currentCal.holdTime} onChange={v => updateField('holdTime', v)}
            min={FIELD_CONFIG.holdTime.min} max={FIELD_CONFIG.holdTime.max} step={FIELD_CONFIG.holdTime.step}
            unit="ms" accentColor={FIELD_CONFIG.holdTime.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>Time at dispense position</Text>
            <Text style={styles.fieldHint}>Let pill fall through</Text>
          </View>
        </View>

        {/* Move Delay */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.moveDelay.icon} size={22} color={FIELD_CONFIG.moveDelay.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.moveDelay.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.moveDelay.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Duration (ms)</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.moveDelay.min} – {FIELD_CONFIG.moveDelay.max} ms</Text>
          </View>
          <NumberInput value={currentCal.moveDelay} onChange={v => updateField('moveDelay', v)}
            min={FIELD_CONFIG.moveDelay.min} max={FIELD_CONFIG.moveDelay.max} step={FIELD_CONFIG.moveDelay.step}
            unit="ms" accentColor={FIELD_CONFIG.moveDelay.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>Time for servo to move</Text>
            <Text style={styles.fieldHint}>Increase if servo is slow</Text>
          </View>
        </View>

        {/* Jiggle Angle */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.jiggleAngle.icon} size={22} color={FIELD_CONFIG.jiggleAngle.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.jiggleAngle.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.jiggleAngle.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Angle (°)</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.jiggleAngle.min}° – {FIELD_CONFIG.jiggleAngle.max}°</Text>
          </View>
          <NumberInput value={currentCal.jiggleAngle} onChange={v => updateField('jiggleAngle', v)}
            min={FIELD_CONFIG.jiggleAngle.min} max={FIELD_CONFIG.jiggleAngle.max} step={FIELD_CONFIG.jiggleAngle.step}
            unit="°" accentColor={FIELD_CONFIG.jiggleAngle.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>10–20° is typical</Text>
            <Text style={styles.fieldHint}>0° = jiggle disabled</Text>
          </View>
        </View>

        {/* Jiggle Count */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.jiggleCount.icon} size={22} color={FIELD_CONFIG.jiggleCount.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.jiggleCount.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.jiggleCount.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Repetitions</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.jiggleCount.min} – {FIELD_CONFIG.jiggleCount.max}</Text>
          </View>
          <NumberInput value={currentCal.jiggleCount} onChange={v => updateField('jiggleCount', v)}
            min={FIELD_CONFIG.jiggleCount.min} max={FIELD_CONFIG.jiggleCount.max} step={FIELD_CONFIG.jiggleCount.step}
            unit="x" accentColor={FIELD_CONFIG.jiggleCount.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>3–5 is recommended</Text>
            <Text style={styles.fieldHint}>0 = jiggle disabled</Text>
          </View>
        </View>

        {/* Jiggle Delay */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name={FIELD_CONFIG.jiggleDelay.icon} size={22} color={FIELD_CONFIG.jiggleDelay.color} />
            <Text style={styles.sectionTitle}>{FIELD_CONFIG.jiggleDelay.label}</Text>
          </View>
          <Text style={styles.description}>{FIELD_CONFIG.jiggleDelay.description}</Text>
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Duration (ms)</Text>
            <Text style={styles.fieldRange}>{FIELD_CONFIG.jiggleDelay.min} – {FIELD_CONFIG.jiggleDelay.max} ms</Text>
          </View>
          <NumberInput value={currentCal.jiggleDelay} onChange={v => updateField('jiggleDelay', v)}
            min={FIELD_CONFIG.jiggleDelay.min} max={FIELD_CONFIG.jiggleDelay.max} step={FIELD_CONFIG.jiggleDelay.step}
            unit="ms" accentColor={FIELD_CONFIG.jiggleDelay.color} disabled={saving} />
          <View style={styles.fieldHints}>
            <Text style={styles.fieldHint}>100–200ms is typical</Text>
            <Text style={styles.fieldHint}>Speed of each jiggle</Text>
          </View>
        </View>

        {/* Test & Nudge */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="science" size={22} color="#2196F3" />
            <Text style={styles.sectionTitle}>Test & Fine-Tune — Slot {activeSlot}</Text>
          </View>
          <Text style={styles.description}>
            Test the full dispense cycle with current values (no save needed). Use nudge to move servo to any angle.
          </Text>

          <TouchableOpacity
            style={[styles.testBtn, (testing || saving) && styles.btnDisabled]}
            onPress={handleTestRotate}
            disabled={testing || nudging || saving}>
            {testing ? <ActivityIndicator size="small" color="#fff" /> :
              <Icon name="rotate-right" size={22} color="#fff" />}
            <Text style={styles.testBtnText}>
              {testing ? 'Dispensing...' : 'Test Full Dispense Cycle'}
            </Text>
          </TouchableOpacity>

          {lastTestResult && (
            <View style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Icon name="check-circle" size={18} color="#4CAF50" />
                <Text style={styles.resultTitle}>Last Test Result</Text>
                <Text style={styles.resultTime}>
                  {lastTestResult.timestamp.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit'})}
                </Text>
              </View>
              <View style={styles.resultGrid}>
                <Text style={styles.resultItem}>Slot: {lastTestResult.slot}</Text>
                <Text style={styles.resultItem}>Home: {lastTestResult.homeAngle}°</Text>
                <Text style={styles.resultItem}>Dispense: {lastTestResult.dispenseAngle}°</Text>
                <Text style={styles.resultItem}>Hold: {lastTestResult.holdTime}ms</Text>
                <Text style={styles.resultItem}>Move: {lastTestResult.moveDelay}ms</Text>
              </View>
            </View>
          )}

          <View style={styles.nudgeSection}>
            <View style={styles.nudgeHeader}>
              <Icon name="open-with" size={18} color="#555" />
              <Text style={styles.nudgeTitle}>Nudge — Move to Angle</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Target Angle</Text>
              <Text style={styles.fieldRange}>0° – 180°</Text>
            </View>
            <NumberInput value={nudgeAngle} onChange={setNudgeAngle}
              min={0} max={180} step={5}
              unit="°" accentColor="#2196F3" disabled={saving} />
            <View style={styles.nudgeRow}>
              <TouchableOpacity
                style={[styles.nudgeBtn, styles.nudgeBtnBack, (nudging || testing) && styles.btnDisabled]}
                onPress={() => handleNudge(currentCal.homeAngle)}
                disabled={nudging || testing || saving}>
                <Icon name="home" size={20} color="#fff" />
                <Text style={styles.nudgeBtnText}>Go Home ({currentCal.homeAngle}°)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.nudgeBtn, styles.nudgeBtnFwd, (nudging || testing) && styles.btnDisabled]}
                onPress={() => handleNudge(nudgeAngle)}
                disabled={nudging || testing || saving}>
                <Icon name="my-location" size={20} color="#fff" />
                <Text style={styles.nudgeBtnText}>Go to {nudgeAngle}°</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.quickAngles}>
              {[0, 45, 90, 135, 180].map(a => (
                <TouchableOpacity key={a} style={[styles.quickAngleBtn, nudgeAngle === a && styles.quickAngleBtnActive]}
                  onPress={() => setNudgeAngle(a)}>
                  <Text style={[styles.quickAngleText, nudgeAngle === a && styles.quickAngleTextActive]}>{a}°</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Calibration Guide */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="lightbulb" size={22} color="#FFC107" />
            <Text style={styles.sectionTitle}>Calibration Guide</Text>
          </View>

          <View style={styles.stepItem}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>1</Text></View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Set Home Angle</Text>
              <Text style={styles.stepDesc}>This is the resting position. Normally 0°. The disk hole should face the pill magazine.</Text>
            </View>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>2</Text></View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Set Dispense Angle</Text>
              <Text style={styles.stepDesc}>Use "Nudge" to find the angle where the hole aligns with the funnel. Typically 180°.</Text>
            </View>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>3</Text></View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Adjust Hold Time</Text>
              <Text style={styles.stepDesc}>How long to pause at dispense angle for pill to drop. Start at 500ms, increase if pill sticks.</Text>
            </View>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>4</Text></View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Test Dispense Cycle</Text>
              <Text style={styles.stepDesc}>Hit "Test Full Dispense Cycle" — servo goes to dispense angle, holds, returns home.</Text>
            </View>
          </View>
          <View style={styles.stepItem}>
            <View style={styles.stepNumber}><Text style={styles.stepNumberText}>5</Text></View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Save to Device</Text>
              <Text style={styles.stepDesc}>Once satisfied, tap Save. Values persist across reboots. Recalibrate anytime.</Text>
            </View>
          </View>

          <View style={styles.tipBox}>
            <Icon name="info" size={16} color="#2196F3" />
            <Text style={styles.tipBoxText}>
              180° servos are precise and repeatable — they always go to the exact angle. No brake/overshoot correction needed!
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.btnDisabled]}
            onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator size="small" color="#fff" /> :
              <Icon name="save" size={22} color="#fff" />}
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving & Verifying...' : hasUnsavedChanges() ? 'Save Changes to Device' : 'Save Calibration'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={fetchCalibration} disabled={loading}>
            <Icon name="cloud-download" size={20} color="#667eea" />
            <Text style={styles.secondaryBtnText}>Reload from Device</Text>
          </TouchableOpacity>

          <View style={styles.resetRow}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
              <Icon name="restore" size={18} color="#FF5722" />
              <Text style={styles.resetBtnText}>Reset Slot {activeSlot}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.resetBtn} onPress={handleResetBoth}>
              <Icon name="restart-alt" size={18} color="#FF5722" />
              <Text style={styles.resetBtnText}>Reset Both</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{height: 40}} />
      </ScrollView>
    </View>
  );
};

// ─── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {flex: 1, backgroundColor: '#f0f2f5'},
  loadingContainer: {flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5'},
  loadingText: {marginTop: 16, fontSize: 17, fontWeight: '600', color: '#444'},
  loadingSubtext: {marginTop: 4, fontSize: 13, color: '#888'},
  header: {paddingTop: 12, paddingBottom: 14, paddingHorizontal: 20},
  headerContent: {flexDirection: 'row', alignItems: 'center', gap: 12},
  headerTextContainer: {flex: 1},
  headerTitle: {fontSize: 22, fontWeight: '700', color: '#fff'},
  headerSubtitle: {fontSize: 12, color: '#fff', opacity: 0.85, marginTop: 2},
  refreshBtn: {padding: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)'},
  headerSync: {marginTop: 10},
  container: {flex: 1},
  section: {
    backgroundColor: '#fff', marginTop: 10, marginHorizontal: 14, borderRadius: 12,
    padding: 16, shadowColor: '#000', shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08, shadowRadius: 3, elevation: 2,
  },
  sectionHeader: {flexDirection: 'row', alignItems: 'center', marginBottom: 6},
  sectionTitle: {fontSize: 16, fontWeight: '700', color: '#333', marginLeft: 8},
  description: {fontSize: 12, color: '#777', marginBottom: 12, lineHeight: 17},
  slotRow: {flexDirection: 'row', gap: 10},
  slotBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 12, borderRadius: 10, backgroundColor: '#f5f5ff', borderWidth: 2, borderColor: '#e0e0e0', gap: 6,
  },
  slotBtnActive: {backgroundColor: '#667eea', borderColor: '#667eea'},
  slotBtnActive2: {backgroundColor: '#764ba2', borderColor: '#764ba2'},
  slotBtnText: {fontSize: 14, fontWeight: '600', color: '#667eea'},
  slotBtnTextActive: {color: '#fff'},
  quickActions: {flexDirection: 'row', marginTop: 10, justifyContent: 'flex-end'},
  quickActionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12,
    paddingVertical: 6, borderRadius: 16, backgroundColor: '#f0f0ff',
  },
  quickActionText: {fontSize: 12, color: '#667eea', fontWeight: '500'},
  summaryCard: {
    backgroundColor: '#fff', marginTop: 10, marginHorizontal: 14, borderRadius: 12,
    padding: 14, shadowColor: '#000', shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08, shadowRadius: 3, elevation: 2,
  },
  summaryTitle: {fontSize: 13, fontWeight: '600', color: '#666', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5},
  summaryGrid: {flexDirection: 'row', justifyContent: 'space-between'},
  summaryItem: {alignItems: 'center', flex: 1},
  summaryLabel: {fontSize: 11, color: '#999', marginBottom: 4},
  summaryValue: {fontSize: 18, fontWeight: '700'},
  travelBar: {marginTop: 10, height: 22, backgroundColor: '#f0f0f0', borderRadius: 11, overflow: 'hidden', justifyContent: 'center'},
  travelFill: {position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#667eea', borderRadius: 11, opacity: 0.3},
  travelText: {textAlign: 'center', fontSize: 11, fontWeight: '600', color: '#555'},
  fieldRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8},
  fieldLabel: {fontSize: 13, fontWeight: '600', color: '#555'},
  fieldRange: {fontSize: 11, color: '#aaa', fontWeight: '500'},
  fieldHints: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 6},
  fieldHint: {fontSize: 11, color: '#bbb'},
  testBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#2196F3', padding: 14, borderRadius: 10, gap: 8, marginBottom: 12,
  },
  testBtnText: {color: '#fff', fontSize: 15, fontWeight: '600'},
  resultCard: {backgroundColor: '#f0fff0', borderRadius: 10, padding: 12, marginBottom: 12, borderLeftWidth: 3, borderLeftColor: '#4CAF50'},
  resultHeader: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8},
  resultTitle: {fontSize: 13, fontWeight: '600', color: '#2e7d32', flex: 1},
  resultTime: {fontSize: 11, color: '#888'},
  resultGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  resultItem: {fontSize: 12, color: '#555', backgroundColor: '#e8f5e9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden'},
  nudgeSection: {backgroundColor: '#f8f9ff', borderRadius: 10, padding: 12},
  nudgeHeader: {flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10},
  nudgeTitle: {fontSize: 14, fontWeight: '600', color: '#444'},
  nudgeRow: {flexDirection: 'row', gap: 10, marginTop: 10},
  nudgeBtn: {flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 8, gap: 6},
  nudgeBtnBack: {backgroundColor: '#FF9800'},
  nudgeBtnFwd: {backgroundColor: '#4CAF50'},
  nudgeBtnText: {color: '#fff', fontSize: 14, fontWeight: '600'},
  quickAngles: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, gap: 6},
  quickAngleBtn: {flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8, backgroundColor: '#eef0ff', borderWidth: 1, borderColor: '#ddd'},
  quickAngleBtnActive: {backgroundColor: '#667eea', borderColor: '#667eea'},
  quickAngleText: {fontSize: 12, fontWeight: '600', color: '#667eea'},
  quickAngleTextActive: {color: '#fff'},
  stepItem: {flexDirection: 'row', marginBottom: 14, alignItems: 'flex-start'},
  stepNumber: {width: 28, height: 28, borderRadius: 14, backgroundColor: '#667eea', alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 2},
  stepNumberText: {color: '#fff', fontSize: 14, fontWeight: '700'},
  stepContent: {flex: 1},
  stepTitle: {fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 2},
  stepDesc: {fontSize: 12, color: '#777', lineHeight: 17},
  tipBox: {flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#e3f2fd', borderRadius: 8, padding: 12, marginTop: 4},
  tipBoxText: {flex: 1, fontSize: 12, color: '#1565c0', lineHeight: 17},
  actionsSection: {marginHorizontal: 14, marginTop: 14},
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#4CAF50', padding: 16, borderRadius: 12, gap: 8, marginBottom: 10,
  },
  saveBtnText: {color: '#fff', fontSize: 16, fontWeight: '700'},
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff', padding: 14, borderRadius: 12, gap: 8,
    borderWidth: 1.5, borderColor: '#667eea', marginBottom: 10,
  },
  secondaryBtnText: {color: '#667eea', fontSize: 15, fontWeight: '600'},
  resetRow: {flexDirection: 'row', gap: 10},
  resetBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff', padding: 12, borderRadius: 10, borderWidth: 1.5, borderColor: '#FF5722', gap: 6,
  },
  resetBtnText: {color: '#FF5722', fontSize: 13, fontWeight: '600'},
  btnDisabled: {opacity: 0.5},
});

export default CalibrationScreen;
