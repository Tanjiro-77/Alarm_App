import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import {
  MornixLaunchProps,
  SCENES,
  VIDEO_CONFIG,
} from './constants';
import { AboutDeveloper } from './scenes/AboutDeveloper';
import { FocusSleep } from './scenes/FocusSleep';
import { Hook } from './scenes/Hook';
import { Outro } from './scenes/Outro';
import { SmartAlarms } from './scenes/SmartAlarms';

/**
 * Main Mornix v1.0.0 visual-only (silent) launch video.
 * 1920x1080 @ 60 fps · 40 seconds (2,400 frames).
 * Strictly NO <Audio> and NO speech captions/subtitles — ready for Filmora voiceover & music.
 */
export const MornixVideo: React.FC<MornixLaunchProps> = (props) => {
  const overlap = VIDEO_CONFIG.transitionFrames;

  const hookDuration = SCENES.hook.durationInFrames + overlap;
  const alarmsDuration = SCENES.smartAlarms.durationInFrames + overlap;
  const focusDuration = SCENES.focusSleep.durationInFrames + overlap;
  const devDuration = SCENES.aboutDeveloper.durationInFrames + overlap;
  const outroDuration = SCENES.outro.durationInFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: props.backgroundColor }}>
      {/* Scene 1: Cinematic Hook (0s – 5s | Frames 0–300) */}
      <Sequence
        name="01 · Cinematic Hook"
        from={SCENES.hook.from}
        durationInFrames={hookDuration}
      >
        <Hook props={props} durationInFrames={hookDuration} />
      </Sequence>

      {/* Scene 2: Smart Alarms Showcase (5s – 14s | Frames 300–840) */}
      <Sequence
        name="02 · Smart Alarms"
        from={SCENES.smartAlarms.from}
        durationInFrames={alarmsDuration}
      >
        <SmartAlarms props={props} durationInFrames={alarmsDuration} />
      </Sequence>

      {/* Scene 3: Deep Focus & Sleep (14s – 23s | Frames 840–1380) */}
      <Sequence
        name="03 · Focus & Sleep"
        from={SCENES.focusSleep.from}
        durationInFrames={focusDuration}
      >
        <FocusSleep props={props} durationInFrames={focusDuration} />
      </Sequence>

      {/* Scene 4: Meet the Developer (23s – 33s | Frames 1380–1980) */}
      <Sequence
        name="04 · Meet the Developer"
        from={SCENES.aboutDeveloper.from}
        durationInFrames={devDuration}
      >
        <AboutDeveloper props={props} durationInFrames={devDuration} />
      </Sequence>

      {/* Scene 5: Grand Finale & CTA (33s – 40s | Frames 1980–2400) */}
      <Sequence
        name="05 · Grand Finale & CTA"
        from={SCENES.outro.from}
        durationInFrames={outroDuration}
      >
        <Outro props={props} durationInFrames={outroDuration} />
      </Sequence>
    </AbsoluteFill>
  );
};
