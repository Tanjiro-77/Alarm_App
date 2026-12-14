export const ALARM_SOUNDS = [
  {
    id: 'radar',
    name: 'Radar Pulse',
    tag: 'Classic • Crisp',
    intensity: 'High',
    fileName: 'alarm_radar.wav',
    asset: require('../../assets/sounds/alarm_radar.wav'),
    description: 'Precision electronic pulses that cut through deep sleep',
  },
  {
    id: 'sunrise',
    name: 'Sunrise Chime',
    tag: 'Melodic • Warm',
    intensity: 'Gentle',
    fileName: 'alarm_sunrise.wav',
    asset: require('../../assets/sounds/alarm_sunrise.wav'),
    description: 'Ascending major-9th chimes for a calm morning wake',
  },
  {
    id: 'cyber',
    name: 'Cyber Siren',
    tag: 'Energetic • Synth',
    intensity: 'Extreme',
    fileName: 'alarm_cyber.wav',
    asset: require('../../assets/sounds/alarm_cyber.wav'),
    description: 'Dual-oscillator synth sweep for heavy sleepers',
  },
  {
    id: 'zen',
    name: 'Zen Bowl',
    tag: 'Mindful • 432 Hz',
    intensity: 'Soft',
    fileName: 'alarm_zen.wav',
    asset: require('../../assets/sounds/alarm_zen.wav'),
    description: 'Resonant singing bowl harmonics for peaceful mornings',
  },
  {
    id: 'urgency',
    name: 'Urgency Double',
    tag: 'Sharp • Urgent',
    intensity: 'Maximum',
    fileName: 'alarm_urgency.wav',
    asset: require('../../assets/sounds/alarm_urgency.wav'),
    description: 'High-contrast double tone designed never to be ignored',
  },
  {
    id: 'silent',
    name: 'Vibration Only',
    tag: 'Silent • Tactile',
    intensity: 'Stealth',
    fileName: null,
    asset: null,
    description: 'Haptic & vibration wake-up without audible ringtone',
  },
];

export const SLEEP_AMBIENCE = {
  id: 'sleep_rain',
  name: 'Midnight Rain & Pink Noise',
  fileName: 'sleep_rain.wav',
  asset: require('../../assets/sounds/sleep_rain.wav'),
  description: 'Filtered pink & brown rain ambience to mask sudden noises',
};

export function getAlarmSound(soundId) {
  return ALARM_SOUNDS.find((s) => s.id === soundId) || ALARM_SOUNDS[0];
}
