import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface CoupleSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

export const CoupleScene: React.FC<CoupleSceneProps> = ({ weddingData, startFrame = 360 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 270;

  const nameReveal1 = interpolate(
    sceneFrame,
    [20, 100],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const nameReveal2 = interpolate(
    sceneFrame,
    [80, 160],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const ampersandReveal = interpolate(
    sceneFrame,
    [120, 200],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutBack }
  );

  const petalAnimation = interpolate(
    sceneFrame,
    [0, 270],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.linear }
  );

  const scaleIn = interpolate(
    sceneFrame,
    [0, 60],
    [0.9, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  return (
    <AbsoluteFill style={sceneStyles.container}>
      <div style={sceneStyles.background}>
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />
        
        {/* Decorative frame */}
        <div style={sceneStyles.coupleFrame} />
        
        {/* Rose petals */}
        <div style={sceneStyles.rosePetals}>
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              style={{
                ...sceneStyles.petal,
                left: `${(i * 8 + sceneFrame * 0.3) % 110}%`,
                top: `${(i * 11 + 15) % 85}%`,
                animationDelay: `${-i * 200}ms`,
                animationDuration: `${3 + i * 0.3}s`,
                opacity: 0.6 + 0.4 * petalAnimation,
              }}
            />
          ))}
        </div>
        
        {/* Names */}
        <div style={{ ...sceneStyles.coupleContainer, transform: `translate(-50%, -50%) scale(${scaleIn})` }}>
          <div style={sceneStyles.coupleNames}>
            <div
              style={{
                ...sceneStyles.brideName,
                opacity: nameReveal1,
                transform: `translateX(${-30 * (1 - nameReveal1)}px)`,
              }}
            >
              {weddingData.project.bride_name}
            </div>
            
            <div style={{ ...sceneStyles.ampersand, opacity: ampersandReveal, transform: `scale(${ampersandReveal})` }}>
              &
              <div style={sceneStyles.ampersandGlow} />
            </div>
            
            <div
              style={{
                ...sceneStyles.groomName,
                opacity: nameReveal2,
                transform: `translateX(${30 * (1 - nameReveal2)}px)`,
              }}
            >
              {weddingData.project.groom_name}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};