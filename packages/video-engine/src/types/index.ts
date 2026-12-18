export interface WeddingData {
  project: {
    id: string;
    title: string;
    template_id: string;
    language: 'hindi' | 'english' | 'bilingual';
    bride_name: string;
    groom_name: string;
    wedding_date: string;
    wedding_time: string;
    venue_name: string;
    venue_address: string;
    invitation_message: string;
  };
  media: {
    couple: string | null;
    bride: string | null;
    groom: string | null;
    music: string | null;
  };
  events: Array<{
    name: string;
    event_date: string;
    event_time: string;
    venue: string;
  }>;
  config: {
    width: number;
    height: number;
    fps: number;
    duration_frames: number;
  };
}

export interface SceneConfig {
  id: string;
  duration: number;
  component: React.ComponentType<SceneProps>;
}

export interface SceneProps {
  weddingData: WeddingData;
  startFrame: number;
  endFrame: number;
}

export interface TemplateConfig {
  id: string;
  name: string;
  fps: number;
  width: number;
  height: number;
  duration: number;
  scenes: Array<{
    id: string;
    duration: number;
  }>;
  colorConfig: Record<string, string>;
}

export const ROYAL_BURGUNDY_CONFIG: TemplateConfig = {
  id: 'royal-burgundy',
  name: 'Royal Burgundy',
  fps: 30,
  width: 1080,
  height: 1920,
  duration: 1650,
  scenes: [
    { id: 'opening', duration: 180 },
    { id: 'ganesh', duration: 180 },
    { id: 'couple', duration: 270 },
    { id: 'photos', duration: 240 },
    { id: 'events', duration: 330 },
    { id: 'details', duration: 270 },
    { id: 'closing', duration: 180 },
  ],
  colorConfig: {
    primary: '#520D20',
    secondary: '#C8A45D',
    background: '#F8EBD5',
    accent: '#E8CFA0',
    dark: '#291711',
    deepWine: '#240B13',
  },
};