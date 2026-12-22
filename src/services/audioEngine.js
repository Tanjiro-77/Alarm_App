import { Platform, Vibration } from 'react-native';
import { getAlarmSound } from '../constants/sounds';

let ExpoAsset = null;
try {
  ExpoAsset = require('expo-asset').Asset;
} catch {
  ExpoAsset = null;
}

let ExpoAudio = null;
try {
  ExpoAudio = require('expo-audio');
} catch {
  ExpoAudio = null;
}

let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch {
  Haptics = null;
}

const VIBRATION_PATTERNS = {
  pulse: [0, 500, 350, 500, 600],
  heartbeat: [0, 180, 120, 260, 650],
  sos: [0, 180, 120, 180, 120, 180, 300, 450, 180, 450, 180, 450, 500],
  intense: [0, 800, 200, 800, 200],
};

// Cache resolved URIs for sound assets
const soundUriCache = new Map();

async function getSoundUri(soundDef) {
  if (!soundDef?.asset) return null;
  const cached = soundUriCache.get(soundDef.id);
  if (cached) return cached;
  
  try {
    if (!ExpoAsset?.fromModule) return soundDef.asset;
    // For expo-audio, we need a URI. Asset.fromModule returns the resolved URI.
    const asset = ExpoAsset.fromModule(soundDef.asset);
    await asset.downloadAsync();
    const uri = asset.localUri || asset.uri;
    soundUriCache.set(soundDef.id, uri);
    return uri;
  } catch {
    // Fallback to the raw module reference (works in some Expo versions)
    return soundDef.asset;
  }
}

class AlarmAudioEngine {
  constructor() {
    this.activePlayer = null;
    this.crescendoTimer = null;
    this.previewTimeout = null;
    this.sleepPlayer = null;
    this.sleepFadeTimer = null;
    this.webFallbackAudio = null;
  }

  async configureAudioSession() {
    if (!ExpoAudio?.setAudioModeAsync) return;
    try {
      await ExpoAudio.setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      });
    } catch {
      try {
        await ExpoAudio.setAudioModeAsync({
          playsInSilentMode: true,
        });
      } catch {
        // Ignore on unsupported platforms
      }
    }
  }

  triggerHaptic(type = 'light', enabled = true) {
    if (!enabled || Platform.OS === 'web') return;
    try {
      if (Platform.OS === 'android' && Haptics?.performAndroidHapticsAsync) {
        const A = Haptics.AndroidHaptics;
        const map = {
          success: A?.Confirm,
          warning: A?.Reject,
          error: A?.Reject,
          heavy: A?.Long_Press,
          medium: A?.Context_Click,
          light: A?.Clock_Tick,
        };
        const effect = map[type] || A?.Clock_Tick;
        if (effect) {
          Promise.resolve(Haptics.performAndroidHapticsAsync(effect)).catch(() => {
            Vibration.vibrate(type === 'heavy' ? 40 : type === 'medium' ? 22 : 12);
          });
          return;
        }
      }

      if (type === 'success') {
        Haptics?.notificationAsync?.(Haptics.NotificationFeedbackType?.Success);
      } else if (type === 'warning') {
        Haptics?.notificationAsync?.(Haptics.NotificationFeedbackType?.Warning);
      } else if (type === 'error') {
        Haptics?.notificationAsync?.(Haptics.NotificationFeedbackType?.Error);
      } else if (type === 'medium') {
        Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle?.Medium);
      } else if (type === 'heavy') {
        Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle?.Heavy);
      } else {
        Haptics?.selectionAsync?.();
      }
    } catch {
      try {
        Vibration.vibrate(type === 'heavy' ? 40 : type === 'medium' ? 22 : 12);
      } catch {
        // ignore
      }
    }
  }

  startVibration(patternName = 'pulse') {
    if (Platform.OS === 'web') return;
    try {
      const pattern = VIBRATION_PATTERNS[patternName] || VIBRATION_PATTERNS.pulse;
      Vibration.vibrate(pattern, true);
    } catch {
      // ignore
    }
  }

  stopVibration() {
    if (Platform.OS === 'web') return;
    try {
      Vibration.cancel();
    } catch {
      // ignore
    }
  }

  setAlarmVolume(volume) {
    const safe = Math.max(0.05, Math.min(1, volume));
    if (this.activePlayer) {
      try {
        this.activePlayer.volume = safe;
      } catch {
        // ignore
      }
    }
    if (this.webFallbackAudio) {
      try {
        this.webFallbackAudio.volume = safe;
      } catch {
        // ignore
      }
    }
  }

  async stopAlarmSound() {
    // Prevent multiple simultaneous calls from causing issues
    if (this._stopping) return;
    this._stopping = true;

    try {
      if (this.crescendoTimer) {
        clearInterval(this.crescendoTimer);
        this.crescendoTimer = null;
      }
      if (this.previewTimeout) {
        clearTimeout(this.previewTimeout);
        this.previewTimeout = null;
      }
      this.stopVibration();

      if (this.activePlayer) {
        try {
          this.activePlayer.pause?.();
          this.activePlayer.remove?.();
        } catch {
          // ignore
        }
        this.activePlayer = null;
      }

      if (this.webFallbackAudio) {
        try {
          this.webFallbackAudio.pause();
          this.webFallbackAudio.currentTime = 0;
          this.webFallbackAudio = null;
        } catch {
          // ignore
        }
      }
    } finally {
      this._stopping = false;
    }
  }

  async startAlarmSound({
    soundId = 'radar',
    volume = 0.9,
    crescendo = true,
    vibrate = true,
    vibrationPattern = 'pulse',
    loop = true,
    customUri = null,
  } = {}) {
    await this.stopAlarmSound();
    await this.configureAudioSession();

    if (vibrate) {
      this.startVibration(vibrationPattern);
    }

    // Handle custom sounds (imported by user)
    const isCustomSound = soundId.startsWith('custom_');
    let soundDef = null;
    
    if (!isCustomSound) {
      soundDef = getAlarmSound(soundId);
      if (!soundDef.asset || soundDef.id === 'silent') {
        return;
      }
    }

    const targetVolume = Math.max(0.1, Math.min(1.0, volume));
    const initialVolume = crescendo ? 0.08 : targetVolume;

    if (ExpoAudio?.createAudioPlayer) {
      try {
        let uri;
        if (isCustomSound && customUri) {
          uri = customUri;
        } else if (isCustomSound) {
          // Try to find the custom sound in storage
          const { getItem } = require('../services/storage');
          const raw = await getItem('@mornix_custom_sounds_v1');
          if (raw) {
            const customSounds = JSON.parse(raw);
            const customSound = customSounds.find((s) => s.id === soundId);
            if (customSound) uri = customSound.uri;
          }
        } else {
          uri = await getSoundUri(soundDef);
        }
        
        if (!uri && isCustomSound) {
          uri = await getSoundUri(getAlarmSound('morning_clock'));
        }
        if (!uri) return;
        
        const player = ExpoAudio.createAudioPlayer(uri);
        player.loop = loop;
        player.volume = initialVolume;
        player.play();
        this.activePlayer = player;

        if (crescendo) {
          let step = 0;
          const totalSteps = 25;
          this.crescendoTimer = setInterval(() => {
            step += 1;
            const progress = Math.min(1, step / totalSteps);
            const nextVol = initialVolume + (targetVolume - initialVolume) * progress;
            try {
              if (this.activePlayer) {
                this.activePlayer.volume = nextVol;
              }
            } catch {
              // ignore
            }
            if (step >= totalSteps && this.crescendoTimer) {
              clearInterval(this.crescendoTimer);
              this.crescendoTimer = null;
            }
          }, 1000);
        }
        return;
      } catch {
        // Fallback below if web or player failed
      }
    }

    // Web audio fallback
    if (Platform.OS === 'web' && typeof Audio !== 'undefined') {
      try {
        let uri;
        if (isCustomSound && customUri) {
          uri = customUri;
        } else if (isCustomSound) {
          const { getItem } = require('../services/storage');
          const raw = await getItem('@mornix_custom_sounds_v1');
          if (raw) {
            const customSounds = JSON.parse(raw);
            const customSound = customSounds.find((s) => s.id === soundId);
            if (customSound) uri = customSound.uri;
          }
        } else {
          uri = await getSoundUri(soundDef);
        }
        
        if (!uri) return;
        
        const audio = new Audio(uri);
        audio.loop = loop;
        audio.volume = targetVolume;
        audio.play().catch(() => {});
        this.webFallbackAudio = audio;
      } catch {
        // ignore
      }
    }
  }

  async previewAlarmSound(soundId, volume = 0.8) {
    await this.startAlarmSound({
      soundId,
      volume,
      crescendo: false,
      vibrate: false,
      loop: false,
    });
    this.previewTimeout = setTimeout(() => {
      this.stopAlarmSound();
    }, 3500);
  }

  async startSleepAmbience(soundId = 'sleep_rain', volume = 0.5, durationMinutes = 30) {
    await this.stopSleepAmbience();
    await this.configureAudioSession();

    const { getSleepSound } = require('../constants/sounds');
    const soundDef = getSleepSound(soundId);
    if (!soundDef?.asset) return;

    const safeVolume = Math.max(0.05, Math.min(1, volume));
    let started = false;

    if (ExpoAudio?.createAudioPlayer) {
      try {
        const uri = (await getSoundUri(soundDef)) || soundDef.asset;
        const player = ExpoAudio.createAudioPlayer(uri);
        player.loop = true;
        player.volume = safeVolume;
        player.play();
        this.sleepPlayer = player;
        this.currentSleepSoundId = soundId;
        started = true;
      } catch {
        // Fallback to web Audio below if available
      }
    }

    if (!started && Platform.OS === 'web' && typeof Audio !== 'undefined') {
      try {
        const uri = await getSoundUri(soundDef);
        if (typeof uri === 'string') {
          const audio = new Audio(uri);
          audio.loop = true;
          audio.volume = safeVolume;
          audio.play().catch(() => {});
          this.sleepPlayer = audio;
          this.currentSleepSoundId = soundId;
        }
      } catch {
        // ignore
      }
    }

    if (durationMinutes > 0) {
      const totalMs = durationMinutes * 60 * 1000;
      this.sleepFadeTimer = setTimeout(() => {
        this.stopSleepAmbience();
      }, totalMs);
    }
  }

  setSleepAmbienceVolume(volume) {
    if (this.sleepPlayer) {
      try {
        this.sleepPlayer.volume = Math.max(0.05, Math.min(1, volume));
      } catch {
        // ignore
      }
    }
  }

  async stopSleepAmbience() {
    if (this.sleepFadeTimer) {
      clearTimeout(this.sleepFadeTimer);
      this.sleepFadeTimer = null;
    }
    if (this.sleepPlayer) {
      try {
        this.sleepPlayer.pause?.();
        this.sleepPlayer.remove?.();
      } catch {
        // ignore
      }
      this.sleepPlayer = null;
    }
  }
}

export const audioEngine = new AlarmAudioEngine();
