import { Composition, registerRoot } from 'remotion';
import { RoyalBurgundyComposition } from './compositions/RoyalBurgundyComposition';

registerRoot(() => {
  return (
    <>
      <Composition
        id="RoyalBurgundyComposition"
        component={RoyalBurgundyComposition}
        durationInFrames={1650}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          weddingData: {
            project: {
              id: '',
              title: '',
              template_id: 'royal-burgundy',
              language: 'bilingual',
              bride_name: 'Priya',
              groom_name: 'Raj',
              wedding_date: '2025-02-15',
              wedding_time: '18:30',
              venue_name: 'The Grand Palace',
              venue_address: 'Mumbai, Maharashtra',
              invitation_message: 'We warmly invite you to celebrate the union of our children.',
            },
            media: {
              couple: null,
              bride: null,
              groom: null,
              music: null,
            },
            events: [
              { name: 'Haldi', event_date: '2025-02-13', event_time: '10:00', venue: 'Home' },
              { name: 'Mehendi', event_date: '2025-02-14', event_time: '16:00', venue: 'Banquet Hall' },
              { name: 'Sangeet', event_date: '2025-02-14', event_time: '19:00', venue: 'Banquet Hall' },
              { name: 'Wedding', event_date: '2025-02-15', event_time: '18:30', venue: 'The Grand Palace' },
            ],
            config: {
              width: 1080,
              height: 1920,
              fps: 30,
              duration_frames: 1650,
            },
          },
        }}
      />
    </>
  );
});