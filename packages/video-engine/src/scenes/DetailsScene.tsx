import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface DetailsSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

export const DetailsScene: React.FC<DetailsSceneProps> = ({ weddingData, startFrame = 1200 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 270;

  const itemStagger = (index: number) => interpolate(
    sceneFrame,
    [20 + index * 50, 100 + index * 50],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const goldLineDraw = interpolate(
    sceneFrame,
    [100, 200],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const mapPinBounce = interpolate(
    sceneFrame,
    [0, duration],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeInOutSine }
  );

  const details = [
    { label: 'विवाह तिथि', value: weddingData.project.wedding_date },
    { label: 'विवाह समय', value: weddingData.project.wedding_time },
    { label: 'स्थल', value: weddingData.project.venue_name },
    { label: 'पता', value: weddingData.project.venue_address },
  ];

  return (
    <AbsoluteFill style={sceneStyles.container}>
      <div style={sceneStyles.background}>
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />
        
        <div style={sceneStyles.detailsContainer}>
          {details.map((detail, index) => (
            <div
              key={index}
              style={{
                ...sceneStyles.detailItem,
                opacity: itemStagger(index),
                transform: `translateY(${20 * (1 - itemStagger(index))}px)`,
                animationDelay: `${index * 100}ms`,
              }}
            >
              <div style={sceneStyles.detailLabel}>{detail.label}</div>
              <div style={sceneStyles.detailValue}>{detail.value}</div>
              {index < details.length - 1 && (
                <div
                  style={{
                    ...sceneStyles.goldLine,
                    width: `${goldLineDraw * 100}px`,
                    opacity: index === 0 ? goldLineDraw : 1,
                  }}
                />
              )}
            </div>
          ))}
          
          {/* Map pin animation for venue */}
          <div
            style={{
              ...sceneStyles.mapPin,
              opacity: itemStagger(details.length - 1),
            }}
          >
            <div
              style={{
                ...sceneStyles.mapPinIcon,
                animationDelay: `${(details.length - 1) * 100}ms`,
              }}
            >
              📍
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};