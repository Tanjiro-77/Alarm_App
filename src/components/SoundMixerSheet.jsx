import React, { useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  GlassButton,
  GlassPress,
  GlassSheet,
  LiquidGlass,
  withAlpha,
} from './LiquidGlass';
import { audioEngine } from '../services/audioEngine';

const MIXER_TRACKS = [
  { id: 'sleep_rain', label: 'Rain', icon: 'rainy-outline', color: '#32ADE6' },
  { id: 'brown_noise', label: 'Brown Noise', icon: 'radio-outline', color: '#FF9F0A' },
  { id: 'wind_chimes', label: 'Wind Chimes', icon: 'sparkles-outline', color: '#BF5AF2' },
  { id: 'fireplace', label: 'Fireplace', icon: 'flame-outline', color: '#FF453A' },
];

const MIXER_PRESETS = [
  {
    name: 'Deep Sleep',
    icon: 'moon-outline',
    volumes: { sleep_rain: 0.65, brown_noise: 0.4, wind_chimes: 0, fireplace: 0 },
  },
  {
    name: 'Study Focus',
    icon: 'book-outline',
    volumes: { sleep_rain: 0.25, brown_noise: 0.55, wind_chimes: 0.15, fireplace: 0 },
  },
  {
    name: 'Cozy Cabin',
    icon: 'flame-outline',
    volumes: { sleep_rain: 0.45, brown_noise: 0, wind_chimes: 0.1, fireplace: 0.65 },
  },
];

function GlassVolumeSlider({ value, color, theme, onChange }) {
  const trackW = useRef(1);
  const isDark = theme?.isDark !== false;
  const clamped = Math.max(0, Math.min(1, Number(value) || 0));

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const x = evt.nativeEvent.locationX;
          onChange(Math.max(0, Math.min(1, x / Math.max(1, trackW.current))));
        },
        onPanResponderMove: (evt) => {
          const x = evt.nativeEvent.locationX;
          onChange(Math.max(0, Math.min(1, x / Math.max(1, trackW.current))));
        },
      }),
    [onChange]
  );

  return (
    <View
      onLayout={(e) => {
        trackW.current = Math.max(1, e.nativeEvent.layout.width);
      }}
      {...panResponder.panHandlers}
      style={[
        styles.sliderTrack,
        { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.sliderFill,
          { width: `${Math.round(clamped * 100)}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}

/**
 * Apple iOS 26 Liquid Glass Interactive Ambient Sound Mixer Sheet.
 */
export default function SoundMixerSheet({
  visible,
  onClose,
  theme,
  volumes,
  onVolumesChange,
  haptic,
  bottomInset = 20,
}) {
  const [playing, setPlaying] = useState(() => audioEngine.isMixerActive());
  const isDark = theme?.isDark !== false;
  const textColor = theme?.text || (isDark ? '#FFFFFF' : '#000000');
  const textMuted = theme?.textMuted || (isDark ? 'rgba(235,235,245,0.60)' : '#63636A');
  const accent = theme?.accent || '#0A84FF';

  const currentVols = {
    sleep_rain: 0.55,
    brown_noise: 0.3,
    wind_chimes: 0,
    fireplace: 0,
    ...(volumes || {}),
  };

  const handleTrackChange = (id, nextVol) => {
    const rounded = Math.round(nextVol * 100) / 100;
    const next = { ...currentVols, [id]: rounded };
    onVolumesChange?.(next);
    if (playing) {
      audioEngine.setMixerTrack(id, rounded);
    }
  };

  const handleTogglePlay = async () => {
    haptic?.('medium');
    if (playing) {
      await audioEngine.stopMixer();
      setPlaying(false);
    } else {
      await audioEngine.applyMixerPreset(currentVols);
      setPlaying(true);
    }
  };

  const handlePreset = async (preset) => {
    haptic?.('light');
    onVolumesChange?.(preset.volumes);
    await audioEngine.applyMixerPreset(preset.volumes);
    setPlaying(true);
  };

  return (
    <GlassSheet
      visible={visible}
      onClose={onClose}
      title="Ambient Sound Mixer"
      subtitle="Layer rain, noise & cozy tracks smoothly"
      theme={theme}
      bottomInset={bottomInset}
    >
      <View style={styles.body}>
        {/* Quick Preset Chips */}
        <View style={styles.presetRow}>
          {MIXER_PRESETS.map((preset) => (
            <GlassPress
              key={preset.name}
              onPress={() => handlePreset(preset)}
              style={[
                styles.presetChip,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)',
                },
              ]}
            >
              <Ionicons name={preset.icon} size={14} color={accent} />
              <Text style={[styles.presetLabel, { color: textColor }]}>{preset.name}</Text>
            </GlassPress>
          ))}
        </View>

        {/* Track Sliders */}
        <LiquidGlass
          tint={isDark ? theme?.card || '#1C1C1E' : '#FFFFFF'}
          intensity="subtle"
          radius={24}
        >
          <View style={styles.tracksWrap}>
            {MIXER_TRACKS.map((track) => {
              const val = currentVols[track.id] || 0;
              return (
                <View key={track.id} style={styles.trackRow}>
                  <View
                    style={[
                      styles.iconTile,
                      { backgroundColor: withAlpha(track.color, val > 0.01 ? 0.22 : 0.1) },
                    ]}
                  >
                    <Ionicons
                      name={track.icon}
                      size={18}
                      color={val > 0.01 ? track.color : textMuted}
                    />
                  </View>
                  <View style={styles.trackRight}>
                    <View style={styles.labelRow}>
                      <Text style={[styles.trackLabel, { color: textColor }]}>{track.label}</Text>
                      <Text style={[styles.trackPct, { color: val > 0.01 ? track.color : textMuted }]}>
                        {Math.round(val * 100)}%
                      </Text>
                    </View>
                    <GlassVolumeSlider
                      value={val}
                      color={track.color}
                      theme={theme}
                      onChange={(next) => handleTrackChange(track.id, next)}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </LiquidGlass>

        <GlassButton
          label={playing ? 'Stop Mix' : 'Play Mix'}
          icon={playing ? 'stop-circle-outline' : 'play-circle-outline'}
          variant="primary"
          theme={theme}
          onPress={handleTogglePlay}
          fullWidth
        />
      </View>
    </GlassSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 18,
    gap: 14,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  presetLabel: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
  },
  tracksWrap: {
    padding: 14,
    gap: 14,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackRight: {
    flex: 1,
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackLabel: {
    fontFamily: 'Ubuntu_500Medium',
    fontSize: 14,
  },
  trackPct: {
    fontFamily: 'Ubuntu_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  sliderTrack: {
    height: 12,
    borderRadius: 999,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 999,
  },
});
