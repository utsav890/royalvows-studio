import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface OpeningSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

export const OpeningScene: React.FC<OpeningSceneProps> = ({ weddingData, startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 180;

  // Animations
  const doorsOpen = interpolate(
    sceneFrame,
    [0, 60],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const particlesFloat = interpolate(
    sceneFrame,
    [0, 180],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.linear }
  );

  const textFadeIn = interpolate(
    sceneFrame,
    [40, 100],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const lightSweep = interpolate(
    sceneFrame,
    [80, 160],
    [-1, 2],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeInOutQuart }
  );

  const scaleIn = interpolate(
    sceneFrame,
    [20, 80],
    [0.9, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  return (
    <AbsoluteFill style={sceneStyles.container}>
      {/* Background */}
      <div style={sceneStyles.background}>
        {/* Burgundy gradient background */}
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Palace doors */}
        <div style={sceneStyles.doorsContainer}>
          <div
            style={{
              ...sceneStyles.door,
              ...sceneStyles.doorLeft,
              transform: `translateX(${-50 * doorsOpen}%)`,
            }}
          >
            <div style={sceneStyles.doorOrnament} />
          </div>
          <div
            style={{
              ...sceneStyles.door,
              ...sceneStyles.doorRight,
              transform: `translateX(${50 * doorsOpen}%)`,
            }}
          >
            <div style={sceneStyles.doorOrnament} />
          </div>
        </div>

        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />

        {/* Floating gold particles */}
        <div style={sceneStyles.particlesContainer}>
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              style={{
                ...sceneStyles.particle,
                left: `${(i * 7 + sceneFrame * 0.5) % 110}%`,
                top: `${(i * 13 + 10) % 90}%`,
                animationDelay: `${-i * 150}ms`,
                transform: `translateY(${-20 * particlesFloat}px) scale(${0.5 + 0.5 * particlesFloat})`,
                opacity: 0.3 + 0.7 * particlesFloat,
              }}
            />
          ))}
        </div>

        {/* Light sweep effect */}
        <div
          style={{
            ...sceneStyles.lightSweep,
            left: `${lightSweep * 100}%`,
          }}
        />

        {/* Text content */}
        <div style={sceneStyles.textContainer}>
          <div
            style={{
              ...sceneStyles.mainText,
              opacity: textFadeIn,
              transform: `scale(${scaleIn})`,
            }}
          >
            शुभ विवाह
          </div>
          <div
            style={{
              ...sceneStyles.subText,
              opacity: textFadeIn * 0.8,
              transform: `scale(${scaleIn})`,
            }}
          >
            A Celebration of Love
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};