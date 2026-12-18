import React, { Fragment } from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { WeddingData } from '../types';
import { sceneStyles } from '../components/SceneStyles';

interface EventsSceneProps {
  weddingData: WeddingData;
  startFrame?: number;
}

const EVENT_ICONS: Record<string, React.ReactNode> = {
  'Haldi': <div style={sceneStyles.eventIcon}>🎨</div>,
  'Mehendi': <div style={sceneStyles.eventIcon}>🌿</div>,
  'Sangeet': <div style={sceneStyles.eventIcon}>🎵</div>,
  'Wedding': <div style={sceneStyles.eventIcon}>💒</div>,
  'Reception': <div style={sceneStyles.eventIcon}>🎉</div>,
};

export const EventsScene: React.FC<EventsSceneProps> = ({ weddingData, startFrame = 870 }) => {
  const frame = useCurrentFrame();
  const sceneFrame = frame - startFrame;
  const duration = 330;

  const titleReveal = interpolate(
    sceneFrame,
    [0, 60],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  const cardsStagger = (index: number) => interpolate(
    sceneFrame,
    [60 + index * 40, 160 + index * 40],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.easeOutQuart }
  );

  // Filter events that have valid data
  const validEvents = weddingData.events.filter(e => e.name && e.event_date && e.event_time && e.venue);

  return (
    <AbsoluteFill style={sceneStyles.container}>
      <div style={sceneStyles.background}>
        <div style={sceneStyles.gradientOverlay} />
        
        {/* Gold border frame */}
        <div style={sceneStyles.goldBorder} />
        
        <div style={sceneStyles.eventsContainer}>
          {/* Title */}
          <div
            style={{
              ...sceneStyles.eventsTitle,
              opacity: titleReveal,
              transform: `translateY(${20 * (1 - titleReveal)}px)`,
            }}
          >
            विवाह समारोह
          </div>
          
          {/* Events grid */}
          <div style={sceneStyles.eventsGrid}>
            {validEvents.map((event, index) => (
              <Fragment key={index}>
                <div
                  style={{
                    ...sceneStyles.eventCard,
                    opacity: cardsStagger(index),
                    transform: `translateY(${30 * (1 - cardsStagger(index))}px)`,
                  }}
                >
                  <div style={sceneStyles.eventCardGlow} />
                  
                  <div style={sceneStyles.eventName}>
                    {EVENT_ICONS[event.name] || <div style={sceneStyles.eventIcon}>📅</div>}
                    {event.name}
                  </div>
                  
                  <div style={sceneStyles.eventDetails}>
                    <div style={sceneStyles.eventDetail}>
                      <div style={sceneStyles.eventIcon}>📅</div>
                      <span>{event.event_date}</span>
                    </div>
                    <div style={sceneStyles.eventDetail}>
                      <div style={sceneStyles.eventIcon}>🕐</div>
                      <span>{event.event_time}</span>
                    </div>
                    <div style={sceneStyles.eventDetail}>
                      <div style={sceneStyles.eventIcon}>📍</div>
                      <span>{event.venue}</span>
                    </div>
                  </div>
                </div>
              </Fragment>
            ))}
            
            {/* Fill empty slots if less than 4 events */}
            {validEvents.length < 4 && Array.from({ length: 4 - validEvents.length }).map((_, i) => (
              <div
                key={`empty-${i}`}
                style={{
                  ...sceneStyles.eventCard,
                  opacity: 0.1,
                  borderStyle: 'dashed',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};