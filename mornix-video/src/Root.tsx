import React from 'react';
import { Composition, Folder } from 'remotion';
import {
  defaultProps,
  mornixLaunchSchema,
  MornixLaunchProps,
  SCENES,
  VIDEO_CONFIG,
} from './constants';
import { MornixVideo } from './MornixVideo';
import { AboutDeveloper } from './scenes/AboutDeveloper';
import { FocusSleep } from './scenes/FocusSleep';
import { Hook } from './scenes/Hook';
import { Outro } from './scenes/Outro';
import { SmartAlarms } from './scenes/SmartAlarms';

const HookStandalone: React.FC<MornixLaunchProps> = (props) => (
  <Hook props={props} durationInFrames={SCENES.hook.durationInFrames} />
);

const SmartAlarmsStandalone: React.FC<MornixLaunchProps> = (props) => (
  <SmartAlarms
    props={props}
    durationInFrames={SCENES.smartAlarms.durationInFrames}
  />
);

const FocusSleepStandalone: React.FC<MornixLaunchProps> = (props) => (
  <FocusSleep
    props={props}
    durationInFrames={SCENES.focusSleep.durationInFrames}
  />
);

const AboutDeveloperStandalone: React.FC<MornixLaunchProps> = (props) => (
  <AboutDeveloper
    props={props}
    durationInFrames={SCENES.aboutDeveloper.durationInFrames}
  />
);

const OutroStandalone: React.FC<MornixLaunchProps> = (props) => (
  <Outro props={props} durationInFrames={SCENES.outro.durationInFrames} />
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Full 40-second Silent Launch Video (1920x1080 @ 60fps = 2,400 frames) */}
      <Composition
        id="MornixVideo"
        component={MornixVideo}
        durationInFrames={VIDEO_CONFIG.durationInFrames}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
        schema={mornixLaunchSchema}
        defaultProps={defaultProps}
      />

      {/* Isolated scene previews for rapid tuning before Filmora export */}
      <Folder name="Scenes">
        <Composition
          id={SCENES.hook.id}
          component={HookStandalone}
          durationInFrames={SCENES.hook.durationInFrames}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={mornixLaunchSchema}
          defaultProps={defaultProps}
        />
        <Composition
          id={SCENES.smartAlarms.id}
          component={SmartAlarmsStandalone}
          durationInFrames={SCENES.smartAlarms.durationInFrames}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={mornixLaunchSchema}
          defaultProps={defaultProps}
        />
        <Composition
          id={SCENES.focusSleep.id}
          component={FocusSleepStandalone}
          durationInFrames={SCENES.focusSleep.durationInFrames}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={mornixLaunchSchema}
          defaultProps={defaultProps}
        />
        <Composition
          id={SCENES.aboutDeveloper.id}
          component={AboutDeveloperStandalone}
          durationInFrames={SCENES.aboutDeveloper.durationInFrames}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={mornixLaunchSchema}
          defaultProps={defaultProps}
        />
        <Composition
          id={SCENES.outro.id}
          component={OutroStandalone}
          durationInFrames={SCENES.outro.durationInFrames}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
          schema={mornixLaunchSchema}
          defaultProps={defaultProps}
        />
      </Folder>
    </>
  );
};
