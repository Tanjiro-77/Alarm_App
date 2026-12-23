import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
} from 'remotion';

interface SceneTransitionProps {
  children: React.ReactNode;
  durationInFrames: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  enterScale?: number;
  exitScale?: number;
  enterX?: number;
  enterY?: number;
  exitY?: number;
}

/**
 * Ultra-smooth 60fps fade + pan/zoom transition wrapper.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  children,
  durationInFrames,
  fadeInFrames = 24,
  fadeOutFrames = 28,
  enterScale = 0.97,
  exitScale = 1.035,
  enterX = 0,
  enterY = 22,
  exitY = -18,
}) => {
  const frame = useCurrentFrame();

  const enterProgress =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          easing: Easing.out(Easing.cubic),
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  const exitProgress =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [durationInFrames - fadeOutFrames, durationInFrames],
          [0, 1],
          {
            easing: Easing.in(Easing.cubic),
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          },
        )
      : 0;

  const opacity = enterProgress * (1 - exitProgress);
  const scale =
    interpolate(enterProgress, [0, 1], [enterScale, 1]) *
    interpolate(exitProgress, [0, 1], [1, exitScale]);
  const tx = interpolate(enterProgress, [0, 1], [enterX, 0]);
  const ty =
    interpolate(enterProgress, [0, 1], [enterY, 0]) +
    interpolate(exitProgress, [0, 1], [0, exitY]);

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
        transformOrigin: 'center center',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
