/* eslint-env jest */

const createMockPlayer = () => {
  const listeners = {};
  return {
    loop: false,
    volume: 1,
    playing: true,
    paused: false,
    isBuffering: false,
    currentTime: 0,
    duration: 5,
    play: jest.fn(function () {
      this.playing = true;
      this.paused = false;
    }),
    pause: jest.fn(function () {
      this.playing = false;
      this.paused = true;
    }),
    remove: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    setActiveForLockScreen: jest.fn(),
    clearLockScreenControls: jest.fn(),
    addListener: jest.fn((event, cb) => {
      listeners[event] = cb;
      return {
        remove: jest.fn(() => {
          delete listeners[event];
        }),
      };
    }),
    emit: (event, payload) => {
      listeners[event]?.(payload);
    },
  };
};

let mockPlayers = [];
const mockSetAudioModeAsync = jest.fn(() => Promise.resolve());
const mockCreateAudioPlayer = jest.fn(() => {
  const p = createMockPlayer();
  mockPlayers.push(p);
  return p;
});

jest.mock('expo-asset', () => ({
  Asset: {
    fromModule: jest.fn(() => ({
      uri: 'file:///mock/alarm.wav',
      localUri: 'file:///mock/alarm.wav',
      downloadAsync: jest.fn(() => Promise.resolve()),
    })),
  },
}));

jest.mock('expo-audio', () => ({
  setAudioModeAsync: (...args) => mockSetAudioModeAsync(...args),
  createAudioPlayer: (...args) => mockCreateAudioPlayer(...args),
}));

jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  notificationAsync: jest.fn(),
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
}));

const { Vibration } = require('react-native');
const { audioEngine } = require('../audioEngine');

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('audioEngine infinite alarm looping', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPlayers = [];
    mockSetAudioModeAsync.mockClear();
    mockCreateAudioPlayer.mockClear();
    jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
    jest.spyOn(Vibration, 'cancel').mockImplementation(() => {});
  });

  afterEach(async () => {
    await audioEngine.stopAlarmSound();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('configures persistent audio focus and lock-screen looping player', async () => {
    await audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.85,
      crescendo: false,
      vibrate: true,
      loop: true,
    });

    expect(mockSetAudioModeAsync).toHaveBeenCalledWith({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMixPersistent',
    });
    expect(mockCreateAudioPlayer).toHaveBeenCalledWith('file:///mock/alarm.wav', {
      keepAudioSessionActive: true,
      updateInterval: 500,
    });
    const player = mockPlayers[0];
    expect(player.loop).toBe(true);
    expect(player.volume).toBe(0.85);
    expect(player.play).toHaveBeenCalledTimes(1);
    expect(player.setActiveForLockScreen).toHaveBeenCalled();
  });

  test('immediately seeks and replays when didJustFinish fires while alarm is active', async () => {
    await audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.9,
      crescendo: false,
      vibrate: false,
      loop: true,
    });

    const player = mockPlayers[0];
    player.playing = false;
    player.paused = true;
    player.currentTime = 5.0;

    player.emit('playbackStatusUpdate', { didJustFinish: true, playbackState: 'ended' });
    await flushPromises();

    expect(player.seekTo).toHaveBeenCalledWith(0);
    expect(player.loop).toBe(true);
    expect(player.play).toHaveBeenCalledTimes(2);
  });

  test('watchdog resumes unexpectedly paused playback and rebuilds after repeated stalls', async () => {
    await audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.8,
      crescendo: false,
      vibrate: false,
      loop: true,
    });

    const player1 = mockPlayers[0];
    // Simulate OS audio focus loss pausing the player at ~5s
    player1.playing = false;
    player1.paused = true;
    player1.currentTime = 4.9;

    jest.advanceTimersByTime(1500);
    await flushPromises();
    expect(player1.seekTo).toHaveBeenCalledWith(0);
    expect(player1.play).toHaveBeenCalledTimes(2);

    // Simulate persistent failure to resume -> watchdog rebuilds player on 3rd tick
    player1.playing = false;
    player1.paused = true;
    player1.play.mockImplementation(() => {
      player1.playing = false;
      player1.paused = true;
    });
    jest.advanceTimersByTime(1500);
    await flushPromises();
    jest.advanceTimersByTime(1500);
    await flushPromises();
    jest.advanceTimersByTime(1500);
    await flushPromises();

    expect(mockCreateAudioPlayer).toHaveBeenCalledTimes(2);
    const player2 = mockPlayers[1];
    expect(player2.loop).toBe(true);
    expect(player2.volume).toBe(0.8);
    expect(player2.play).toHaveBeenCalledTimes(1);
    expect(player1.remove).toHaveBeenCalled();
  });

  test('rebuilds player when playbackStatusUpdate reports an error', async () => {
    await audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.75,
      crescendo: false,
      vibrate: false,
      loop: true,
    });

    const player1 = mockPlayers[0];
    player1.emit('playbackStatusUpdate', { error: 'Decoder error' });
    await flushPromises();

    expect(mockCreateAudioPlayer).toHaveBeenCalledTimes(2);
    expect(mockPlayers[1].play).toHaveBeenCalledTimes(1);
  });

  test('keeps playing indefinitely until stopAlarmSound is called', async () => {
    await audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.9,
      crescendo: true,
      vibrate: true,
      loop: true,
    });

    const player = mockPlayers[0];
    // Simulate advancing position across multiple loop cycles well past 5s
    for (let i = 1; i <= 10; i++) {
      player.currentTime = (i * 1.5) % 5;
      jest.advanceTimersByTime(1500);
      await flushPromises();
    }
    expect(player.pause).not.toHaveBeenCalled();
    expect(player.volume).toBeGreaterThan(0.08);

    await audioEngine.stopAlarmSound();
    expect(player.clearLockScreenControls).toHaveBeenCalled();
    expect(player.pause).toHaveBeenCalled();
    expect(player.remove).toHaveBeenCalled();
    expect(Vibration.cancel).toHaveBeenCalled();

    // Advancing timers after stop must not restart playback
    const createCount = mockCreateAudioPlayer.mock.calls.length;
    jest.advanceTimersByTime(10000);
    await flushPromises();
    expect(mockCreateAudioPlayer).toHaveBeenCalledTimes(createCount);
  });

  test('preview timeout and stopPreviewSound never stop an active looping alarm', async () => {
    await audioEngine.previewAlarmSound('classic_alarm', 0.6);
    const previewPlayer = mockPlayers[0];
    expect(previewPlayer.loop).toBe(false);

    await audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.9,
      crescendo: false,
      vibrate: false,
      loop: true,
    });
    const alarmPlayer = mockPlayers[1];
    expect(previewPlayer.pause).toHaveBeenCalled();

    await audioEngine.stopPreviewSound();
    jest.advanceTimersByTime(5000);
    await flushPromises();

    expect(alarmPlayer.pause).not.toHaveBeenCalled();
    expect(alarmPlayer.remove).not.toHaveBeenCalled();
  });

  test('stopAlarmSound aborts an in-flight startAlarmSound call', async () => {
    let resolveMode;
    mockSetAudioModeAsync.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveMode = resolve;
        })
    );

    const startPromise = audioEngine.startAlarmSound({
      soundId: 'classic_alarm',
      volume: 0.9,
      loop: true,
    });

    await audioEngine.stopAlarmSound();
    resolveMode();
    await startPromise;

    expect(mockCreateAudioPlayer).not.toHaveBeenCalled();
  });
});
