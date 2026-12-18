import React from 'react';
import { Sequence } from 'remotion';
import { WeddingData } from '../types';
import { SCENE_DURATIONS } from '../config';
import { OpeningScene } from '../scenes/OpeningScene';
import { GaneshScene } from '../scenes/GaneshScene';
import { CoupleScene } from '../scenes/CoupleScene';
import { PhotosScene } from '../scenes/PhotosScene';
import { EventsScene } from '../scenes/EventsScene';
import { DetailsScene } from '../scenes/DetailsScene';
import { ClosingScene } from '../scenes/ClosingScene';

interface RoyalBurgundyCompositionProps {
  weddingData: WeddingData;
}

export const RoyalBurgundyComposition: React.FC<RoyalBurgundyCompositionProps> = ({ weddingData }) => {
  const scenes = [
    { component: OpeningScene, duration: SCENE_DURATIONS.opening },
    { component: GaneshScene, duration: SCENE_DURATIONS.ganesh },
    { component: CoupleScene, duration: SCENE_DURATIONS.couple },
    { component: PhotosScene, duration: SCENE_DURATIONS.photos },
    { component: EventsScene, duration: SCENE_DURATIONS.events },
    { component: DetailsScene, duration: SCENE_DURATIONS.details },
    { component: ClosingScene, duration: SCENE_DURATIONS.closing },
  ];

  let currentFrom = 0;

  return (
    <>
      {scenes.map((scene, index) => {
        const SceneComponent = scene.component;
        const from = currentFrom;
        currentFrom += scene.duration;
        return (
          <Sequence key={index} from={from} durationInFrames={scene.duration}>
            <SceneComponent weddingData={weddingData} startFrame={0} />
          </Sequence>
        );
      })}
    </>
  );
};