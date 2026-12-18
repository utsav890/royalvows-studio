import { ROYAL_BURGUNDY_CONFIG, TemplateConfig } from '../types';

export const TEMPLATES: Record<string, TemplateConfig> = {
  'royal-burgundy': ROYAL_BURGUNDY_CONFIG,
};

export function getTemplateConfig(templateId: string): TemplateConfig {
  return TEMPLATES[templateId] || ROYAL_BURGUNDY_CONFIG;
}

export const VIDEO_DEFAULTS = {
  width: 1080,
  height: 1920,
  fps: 30,
  durationFrames: 1650,
} as const;

export const SCENE_DURATIONS = {
  opening: 180,
  ganesh: 180,
  couple: 270,
  photos: 240,
  events: 330,
  details: 270,
  closing: 180,
} as const;