import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface PhotosSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

export const PhotosScene: React.FC<PhotosSceneProps> = ({ weddingData, startFrame = 630 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 240;

  const kenBurnsZoom = interpolate(
    sceneFrame,
    [0, 240],
    [1, 1.15],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.linear }
  );

  const textFadeIn = interpolate(
    sceneFrame,
    [40, 100],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const crossfade = interpolate(
    sceneFrame,
    [120, 240],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeInOutQuart }
  );

  return (
    <AbsoluteFill style={sceneStyles.container}>
      <div style={sceneStyles.background}>
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />
        
        {/* Main photo frame */}
        <div style={sceneStyles.photosContainer}>
          <div style={sceneStyles.photoFrame}>
            {weddingData.media.couple ? (
              <img
                src={
                  weddingData.media.couple.startsWith('http') || weddingData.media.couple.startsWith('/')
                    ? weddingData.media.couple
                    : `/storage/uploads/${weddingData.media.couple}`
                }
                alt={`${weddingData.project.bride_name} & ${weddingData.project.groom_name}`}
                style={{
                  ...sceneStyles.couplePhoto,
                  transform: `scale(${kenBurnsZoom})`,
                }}
              />
            ) : (
              <div
                style={{
                  ...sceneStyles.couplePhoto,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#C8A45D',
                  fontSize: '24px',
                  fontFamily: '"DM Sans", sans-serif',
                }}
              >
                Couple Photo
              </div>
            )}
            <div style={sceneStyles.photoOverlay} />
          </div>
          
          {/* Photo text */}
          <div
            style={{
              ...sceneStyles.photoText,
              opacity: textFadeIn,
            }}
          >
            <div style={sceneStyles.photoMainText}>
              दो दिल, एक नई शुरुआत
            </div>
            <div style={sceneStyles.photoSubText}>
              Two hearts, one beautiful journey
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};