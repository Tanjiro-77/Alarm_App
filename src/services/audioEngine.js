import { AppState, Platform, Vibration } from 'react-native';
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
    this.playbackStatusSub = null;
    this.loopWatchdogTimer = null;
    this.crescendoTimer = null;
    this.previewTimeout = null;
    this.sleepPlayer = null;
    this.sleepFadeTimer = null;
    this.mixerPlayers = new Map();
    this.mixerVolumes = {};
    this.webFallbackAudio = null;
    this.webEndedHandler = null;
    this.lastTickAt = 0;

    // Session & recovery state so looping alarms play continuously until stopped.
    this.alarmSessionId = 0;
    this.isAlarmLooping = false;
    this.isPreview = false;
    this.activeAlarmConfig = null;
    this.currentAlarmVolume = 0.9;
    this.targetAlarmVolume = 0.9;
    this.lastObservedTime = -1;
    this.stallCount = 0;
    this.restartingPlayer = false;
    this.appStateSub = null;
  }

  async configureAudioSession() {
    if (!ExpoAudio?.setAudioModeAsync) return;
    try {
      await ExpoAudio.setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMixPersistent',
      });
    } catch {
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
  }

  triggerHaptic(type = 'light', enabled = true) {
    if (!enabled || Platform.OS === 'web') return;

    // Throttle high-frequency wheel ticks so rapid scrolling feels like a crisp mechanical dial.
    if (type === 'tick') {
      const now = Date.now();
      if (now - this.lastTickAt < 38) return;
      this.lastTickAt = now;
    }

    // On Android, expo-haptics' performAndroidHapticsAsync delegates to
    // view.performHapticFeedback() without ignore flags, so it silently no-ops
    // when system touch feedback is disabled or on OEM ROMs. impactAsync/selectionAsync
    // use hardcoded low amplitudes (30/255) that are barely perceptible on many motors.
    // React Native's Vibration API uses DEFAULT_AMPLITUDE and works identically in both
    // Expo Go and standalone APKs with android.permission.VIBRATE.
    if (Platform.OS === 'android') {
      try {
        switch (type) {
          case 'tick':
            Vibration.vibrate(12);
            break;
          case 'light':
            Vibration.vibrate(18);
            break;
          case 'medium':
            Vibration.vibrate(32);
            break;
          case 'heavy':
            Vibration.vibrate(52);
            break;
          case 'success':
            Vibration.vibrate([0, 26, 55, 42]);
            break;
          case 'warning':
            Vibration.vibrate([0, 35, 65, 35]);
            break;
          case 'error':
            Vibration.vibrate([0, 48, 55, 36, 55, 48]);
            break;
          default:
            Vibration.vibrate(18);
            break;
        }
        return;
      } catch {
        // Fall through to expo-haptics if Vibration fails.
      }
    }

    try {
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
      } else if (type === 'light') {
        Haptics?.impactAsync?.(Haptics.ImpactFeedbackStyle?.Light);
      } else {
        Haptics?.selectionAsync?.();
      }
    } catch {
      try {
        Vibration.vibrate(type === 'heavy' ? 48 : type === 'medium' ? 28 : 16);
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
    this.currentAlarmVolume = safe;
    this.targetAlarmVolume = safe;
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

  _teardownActivePlayer() {
    if (this.playbackStatusSub) {
      try {
        this.playbackStatusSub.remove?.();
      } catch {
        // ignore
      }
      this.playbackStatusSub = null;
    }

    if (this.activePlayer) {
      const player = this.activePlayer;
      this.activePlayer = null;
      try {
        player.clearLockScreenControls?.();
      } catch {
        // ignore
      }
      try {
        player.pause?.();
      } catch {
        // ignore
      }
      try {
        player.remove?.();
      } catch {
        // ignore
      }
    }

    if (this.webFallbackAudio) {
      const audio = this.webFallbackAudio;
      this.webFallbackAudio = null;
      if (this.webEndedHandler) {
        try {
          audio.removeEventListener?.('ended', this.webEndedHandler);
        } catch {
          // ignore
        }
        this.webEndedHandler = null;
      }
      try {
        audio.pause?.();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  _clearAlarmTimers() {
    if (this.crescendoTimer) {
      clearInterval(this.crescendoTimer);
      this.crescendoTimer = null;
    }
    if (this.loopWatchdogTimer) {
      clearInterval(this.loopWatchdogTimer);
      this.loopWatchdogTimer = null;
    }
    if (this.previewTimeout) {
      clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    if (this.appStateSub) {
      try {
        this.appStateSub.remove?.();
      } catch {
        // ignore
      }
      this.appStateSub = null;
    }
  }

  _stopAlarmSync() {
    // Advance session token immediately so any in-flight startAlarmSound aborts.
    this.alarmSessionId += 1;
    this.isAlarmLooping = false;
    this.isPreview = false;
    this.activeAlarmConfig = null;
    this.lastObservedTime = -1;
    this.stallCount = 0;
    this.restartingPlayer = false;

    this._clearAlarmTimers();
    this.stopVibration();
    this._teardownActivePlayer();
  }

  async stopAlarmSound() {
    this._stopAlarmSync();
  }

  async stopPreviewSound() {
    if (this.previewTimeout) {
      clearTimeout(this.previewTimeout);
      this.previewTimeout = null;
    }
    // Never stop an active looping alarm from a preview timer or unmount cleanup.
    if (!this.isPreview || this.isAlarmLooping) return;
    await this.stopAlarmSound();
  }

  async _resolveAlarmUri({ soundId, customUri, isCustomSound, soundDef }) {
    let uri = null;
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

    if (!uri && isCustomSound) {
      uri = await getSoundUri(getAlarmSound('morning_clock'));
    }
    return uri;
  }

  _resumeOrSeekNativePlayer(player, seekToStart = false) {
    if (!player) return;
    try {
      player.loop = true;
      player.volume = this.currentAlarmVolume;
      if (seekToStart && typeof player.seekTo === 'function') {
        const result = player.seekTo(0);
        if (result && typeof result.then === 'function') {
          result
            .catch(() => {})
            .finally(() => {
              if (this.activePlayer === player && this.isAlarmLooping) {
                try {
                  player.loop = true;
                  player.volume = this.currentAlarmVolume;
                  player.play?.();
                } catch {
                  // ignore
                }
              }
            });
          return;
        }
      }
      player.play?.();
    } catch {
      // ignore
    }
  }

  _createAndStartNativePlayer(uri, loop, initialVolume, sessionId) {
    let player;
    try {
      player = ExpoAudio.createAudioPlayer(
        uri,
        loop ? { keepAudioSessionActive: true, updateInterval: 500 } : undefined
      );
    } catch {
      player = ExpoAudio.createAudioPlayer(uri);
    }

    player.loop = loop;
    player.volume = initialVolume;

    if (loop && Platform.OS !== 'web') {
      try {
        player.setActiveForLockScreen?.(
          true,
          { title: 'Mornix Alarm', artist: 'Alarm Ringing' },
          { showSeekForward: false, showSeekBackward: false }
        );
      } catch {
        // Ignore gracefully when foreground media service is unavailable (e.g. Expo Go).
      }
    }

    if (loop && typeof player.addListener === 'function') {
      try {
        this.playbackStatusSub = player.addListener('playbackStatusUpdate', (status) => {
          if (sessionId !== this.alarmSessionId || !this.isAlarmLooping) return;
          if (this.activePlayer !== player || !status) return;

          if (status.error) {
            this._restartNativeAlarmPlayer(sessionId);
            return;
          }

          if (status.didJustFinish === true || status.playbackState === 'ended') {
            this._resumeOrSeekNativePlayer(player, true);
          }
        });
      } catch {
        this.playbackStatusSub = null;
      }
    }

    player.play();
    this.activePlayer = player;
    this.lastObservedTime = -1;
    this.stallCount = 0;
    return player;
  }

  async _restartNativeAlarmPlayer(sessionId) {
    if (
      this.restartingPlayer ||
      sessionId !== this.alarmSessionId ||
      !this.isAlarmLooping ||
      !this.activeAlarmConfig?.uri
    ) {
      return;
    }
    this.restartingPlayer = true;
    try {
      this._teardownActivePlayer();
      await this.configureAudioSession();
      if (sessionId !== this.alarmSessionId || !this.isAlarmLooping) return;
      this._createAndStartNativePlayer(
        this.activeAlarmConfig.uri,
        true,
        this.currentAlarmVolume,
        sessionId
      );
    } catch {
      // Will retry on the next watchdog tick.
    } finally {
      if (sessionId === this.alarmSessionId) {
        this.restartingPlayer = false;
      }
    }
  }

  _ensureLoopingPlayback(sessionId) {
    if (sessionId !== this.alarmSessionId || !this.isAlarmLooping) return;

    const player = this.activePlayer;
    if (player) {
      try {
        if (player.loop !== true) {
          player.loop = true;
        }
        const duration = typeof player.duration === 'number' ? player.duration : 0;
        const currentTime = typeof player.currentTime === 'number' ? player.currentTime : 0;
        const nearEnd = duration > 0 && currentTime >= duration - 0.35;
        const isBuffering = Boolean(player.isBuffering);
        const isPlaying = Boolean(player.playing) && !player.paused;

        if (isPlaying) {
          if (typeof player.currentTime === 'number' && duration > 0 && this.lastObservedTime === currentTime) {
            this.stallCount += 1;
          } else {
            this.stallCount = 0;
          }
          this.lastObservedTime = currentTime;
          if (this.stallCount >= 3) {
            this.stallCount = 0;
            this._restartNativeAlarmPlayer(sessionId);
          }
          return;
        }

        if (isBuffering && this.stallCount < 2) {
          this.stallCount += 1;
          return;
        }

        this.stallCount += 1;
        if (this.stallCount >= 3) {
          this.stallCount = 0;
          this._restartNativeAlarmPlayer(sessionId);
          return;
        }

        this._resumeOrSeekNativePlayer(player, nearEnd);
      } catch {
        this._restartNativeAlarmPlayer(sessionId);
      }
      return;
    }

    const audio = this.webFallbackAudio;
    if (audio) {
      try {
        audio.loop = true;
        audio.volume = this.currentAlarmVolume;
        if (audio.ended || audio.paused) {
          if (audio.ended || (audio.duration > 0 && audio.currentTime >= audio.duration - 0.35)) {
            audio.currentTime = 0;
          }
          audio.play?.().catch?.(() => {});
        }
      } catch {
        // ignore
      }
      return;
    }

    if (this.activeAlarmConfig?.uri && ExpoAudio?.createAudioPlayer) {
      this._restartNativeAlarmPlayer(sessionId);
    }
  }

  _startLoopWatchdog(sessionId) {
    if (this.loopWatchdogTimer) {
      clearInterval(this.loopWatchdogTimer);
      this.loopWatchdogTimer = null;
    }

    // Watchdog guarantees audio recovers if the OS interrupts focus or a codec fails to loop.
    this.loopWatchdogTimer = setInterval(() => {
      this._ensureLoopingPlayback(sessionId);
    }, 1500);

    if (AppState?.addEventListener && Platform.OS !== 'web') {
      if (this.appStateSub) {
        try {
          this.appStateSub.remove?.();
        } catch {
          // ignore
        }
      }
      this.appStateSub = AppState.addEventListener('change', (state) => {
        if (state === 'active' && sessionId === this.alarmSessionId && this.isAlarmLooping) {
          this._ensureLoopingPlayback(sessionId);
        }
      });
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
    isPreview = false,
  } = {}) {
    // Claim the new session synchronously before the first await so a concurrent
    // stopAlarmSound() always invalidates this invocation.
    this._stopAlarmSync();
    const sessionId = this.alarmSessionId;
    this.isPreview = Boolean(isPreview);

    await this.configureAudioSession();
    if (sessionId !== this.alarmSessionId) return;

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
    this.targetAlarmVolume = targetVolume;
    this.currentAlarmVolume = initialVolume;

    let uri = null;
    try {
      uri = await this._resolveAlarmUri({ soundId, customUri, isCustomSound, soundDef });
    } catch {
      uri = null;
    }
    if (sessionId !== this.alarmSessionId || !uri) return;

    if (loop) {
      this.isAlarmLooping = true;
      this.activeAlarmConfig = { uri, soundId };
    }

    if (ExpoAudio?.createAudioPlayer) {
      try {
        this._createAndStartNativePlayer(uri, loop, initialVolume, sessionId);

        if (crescendo) {
          let step = 0;
          const totalSteps = 25;
          this.crescendoTimer = setInterval(() => {
            if (sessionId !== this.alarmSessionId) {
              clearInterval(this.crescendoTimer);
              this.crescendoTimer = null;
              return;
            }
            step += 1;
            const progress = Math.min(1, step / totalSteps);
            const nextVol = initialVolume + (targetVolume - initialVolume) * progress;
            this.currentAlarmVolume = nextVol;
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

        if (loop) {
          this._startLoopWatchdog(sessionId);
        }
        return;
      } catch {
        // Fallback below if web or player failed
      }
    }

    // Web audio fallback
    if (Platform.OS === 'web' && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(uri);
        audio.loop = loop;
        audio.volume = targetVolume;
        this.currentAlarmVolume = targetVolume;
        if (loop) {
          this.webEndedHandler = () => {
            if (sessionId !== this.alarmSessionId || !this.isAlarmLooping) return;
            try {
              audio.currentTime = 0;
              audio.loop = true;
              audio.play?.().catch?.(() => {});
            } catch {
              // ignore
            }
          };
          audio.addEventListener?.('ended', this.webEndedHandler);
        }
        audio.play?.().catch?.(() => {});
        this.webFallbackAudio = audio;
        if (loop) {
          this._startLoopWatchdog(sessionId);
        }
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
      isPreview: true,
    });
    const sessionId = this.alarmSessionId;
    this.previewTimeout = setTimeout(() => {
      if (sessionId === this.alarmSessionId && this.isPreview && !this.isAlarmLooping) {
        this.stopPreviewSound();
      }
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
      const fadeDurationMs = Math.min(60000, Math.max(5000, Math.round(totalMs * 0.2)));
      const fadeDelayMs = Math.max(0, totalMs - fadeDurationMs);
      const startVol = safeVolume;
      const steps = 12;
      const stepMs = Math.max(300, Math.round(fadeDurationMs / steps));

      this.sleepFadeTimer = setTimeout(() => {
        let step = 0;
        this.sleepFadeTimer = setInterval(() => {
          step += 1;
          const remainingRatio = Math.max(0, 1 - step / steps);
          this.setSleepAmbienceVolume(startVol * remainingRatio);
          if (step >= steps) {
            this.stopSleepAmbience();
          }
        }, stepMs);
      }, fadeDelayMs);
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
      clearInterval(this.sleepFadeTimer);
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

  /**
   * Interactive Multi-Track Sound Mixer (Rain, Brown Noise, Wind Chimes, Fireplace)
   * Lets users layer multiple ambient tracks simultaneously with independent volume sliders.
   */
  async setMixerTrack(soundId, volume = 0) {
    const safeVol = Math.max(0, Math.min(1, Number(volume) || 0));
    this.mixerVolumes[soundId] = safeVol;

    const existing = this.mixerPlayers.get(soundId);
    if (safeVol <= 0.01) {
      if (existing) {
        try {
          existing.pause?.();
          existing.remove?.();
        } catch {
          // ignore
        }
        this.mixerPlayers.delete(soundId);
      }
      return;
    }

    if (existing) {
      try {
        existing.volume = safeVol;
        if (existing.paused) existing.play?.();
      } catch {
        // ignore
      }
      return;
    }

    await this.configureAudioSession();
    const { getSleepSound } = require('../constants/sounds');
    const soundDef = getSleepSound(soundId);
    if (!soundDef?.asset) return;

    if (ExpoAudio?.createAudioPlayer) {
      try {
        const uri = (await getSoundUri(soundDef)) || soundDef.asset;
        const player = ExpoAudio.createAudioPlayer(uri);
        player.loop = true;
        player.volume = safeVol;
        player.play();
        this.mixerPlayers.set(soundId, player);
        return;
      } catch {
        // Fallback below
      }
    }

    if (Platform.OS === 'web' && typeof Audio !== 'undefined') {
      try {
        const uri = await getSoundUri(soundDef);
        if (typeof uri === 'string') {
          const audio = new Audio(uri);
          audio.loop = true;
          audio.volume = safeVol;
          audio.play().catch(() => {});
          this.mixerPlayers.set(soundId, audio);
        }
      } catch {
        // ignore
      }
    }
  }

  async applyMixerPreset(volumes = {}) {
    const entries = Object.entries(volumes);
    await Promise.all(entries.map(([id, vol]) => this.setMixerTrack(id, vol)));
  }

  isMixerActive() {
    return this.mixerPlayers.size > 0;
  }

  async stopMixer() {
    for (const [, player] of this.mixerPlayers.entries()) {
      try {
        player.pause?.();
        player.remove?.();
      } catch {
        // ignore
      }
    }
    this.mixerPlayers.clear();
  }
}

export const audioEngine = new AlarmAudioEngine();
