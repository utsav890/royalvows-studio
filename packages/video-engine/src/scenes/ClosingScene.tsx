import React, { Fragment } from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface ClosingSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

export const ClosingScene: React.FC<ClosingSceneProps> = ({ weddingData, startFrame = 1470 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 180;

  const messageFadeIn = interpolate(
    sceneFrame,
    [20, 80],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const namesFadeIn = interpolate(
    sceneFrame,
    [60, 120],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const ornamentReveal = interpolate(
    sceneFrame,
    [40, 100],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutBack }
  );

  const particlesFloat = interpolate(
    sceneFrame,
    [0, 180],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.linear }
  );

  const language = weddingData.project.language;

  const getClosingMessage = () => {
    if (language === 'hindi') {
      return 'हम आपको सादर आमंत्रित करते हैं हमारे साथ जश्न मनाने के लिए।';
    }
    if (language === 'english') {
      return 'We warmly invite you to celebrate with us.';
    }
    return 'हम आपको सादर आमंत्रित करते हैं हमारे साथ जश्न मनाने के लिए।\nWe warmly invite you to celebrate with us.';
  };

  return (
    <AbsoluteFill style={sceneStyles.container}>
      <div style={sceneStyles.background}>
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />
        
        {/* Closing particles */}
        <div style={sceneStyles.closingParticles}>
          {Array.from({ length: 25 }).map((_, i) => (
            <div
              key={i}
              style={{
                ...sceneStyles.particle,
                left: `${(i * 5 + sceneFrame * 0.4) % 110}%`,
                top: `${(i * 9 + 5) % 95}%`,
                animationDelay: `${-i * 100}ms`,
                transform: `translateY(${-30 * particlesFloat}px) scale(${0.5 + 0.5 * particlesFloat})`,
                opacity: 0.4 + 0.6 * particlesFloat,
              }}
            />
          ))}
        </div>
        
        <div style={sceneStyles.closingContainer}>
          {/* Closing ornament */}
          <div
            style={{
              ...sceneStyles.closingOrnament,
              opacity: ornamentReveal,
              transform: `scale(${ornamentReveal}) rotate(${sceneFrame * 0.5}deg)`,
            }}
          />
          
          {/* Message */}
          <div
            style={{
              ...sceneStyles.closingMessage,
              opacity: messageFadeIn,
              transform: `translateY(${20 * (1 - messageFadeIn)}px)`,
            }}
          >
            {getClosingMessage().split('\n').map((line, i) => (
              <Fragment key={i}>
                {line}
                {i < getClosingMessage().split('\n').length - 1 && <br />}
              </Fragment>
            ))}
          </div>
          
          {/* Names */}
          <div
            style={{
              ...sceneStyles.closingNames,
              opacity: namesFadeIn,
              transform: `translateY(${20 * (1 - namesFadeIn)}px)`,
            }}
          >
            {weddingData.project.bride_name} & {weddingData.project.groom_name}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};