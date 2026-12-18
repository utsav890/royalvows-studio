import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface GaneshSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

export const GaneshScene: React.FC<GaneshSceneProps> = ({ weddingData, startFrame = 180 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 180;

  const zoomIn = interpolate(
    sceneFrame,
    [0, 180],
    [0.8, 1.05],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const floralReveal = interpolate(
    sceneFrame,
    [30, 120],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const textFadeIn = interpolate(
    sceneFrame,
    [80, 140],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const goldenGlow = interpolate(
    sceneFrame,
    [0, 180],
    [0.3, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeInOutSine }
  );

  return (
    <AbsoluteFill style={sceneStyles.container}>
      <div style={sceneStyles.background}>
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />
        
        {/* Mandala background */}
        <div
          style={{
            ...sceneStyles.ganeshMandala,
            opacity: 0.2 * goldenGlow,
          }}
        />
        
        {/* Ganesh illustration placeholder */}
        <div style={{ ...sceneStyles.ganeshContainer, transform: `translate(-50%, -50%) scale(${zoomIn})` }}>
          <div
            style={{
              ...sceneStyles.ganeshImage,
              background: 'url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 200 200%22%3E%3Ccircle cx=%22100%22 cy=%22100%22 r=%2280%22 fill=%22%23291711%22 stroke=%22%23C8A45D%22 stroke-width=%223%22/%3E%3Ctext x=%22100%22 y=%22110%22 text-anchor=%22middle%22 font-size=%2240%22 fill=%22%23C8A45D%22 font-family=%22serif%22%3E🕉%3C/text%3E%3C/svg%3E") center/contain no-repeat',
            }}
          />
        </div>
        
        {/* Floral decorations */}
        <div
          style={{
            ...sceneStyles.ganeshFloral,
            opacity: floralReveal * 0.6,
            transform: `translateX(-50%) scaleY(${floralReveal})`,
            transformOrigin: 'bottom center',
          }}
        />
        
        {/* Text */}
        <div
          style={{
            ...sceneStyles.ganeshText,
            opacity: textFadeIn,
            transform: `translateX(-50%) translateY(${20 * (1 - textFadeIn)}px)`,
          }}
        >
          श्री गणेशाय नमः
        </div>
        
        {/* Golden glow overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse at center, rgba(200, 164, 93, 0) 0%, rgba(200, 164, 93, 0.08) 100%)',
            pointerEvents: 'none',
            opacity: goldenGlow,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};