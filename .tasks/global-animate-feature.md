# Global Animate Feature

**Type:** feature
**Asked:** Implement a fully functional GLOBAL ANIMATE button in the existing RoyalVows Studio wedding website editor with Animation Studio panel, auto-animate functionality, presets, intensity/speed/scope controls, live preview integration, and persistent configuration.

## Summary

- The codebase has a rich animation system with 8 animation categories (Opening Gate, Hero Entrance, Card Reveal, Scroll Entrance, Card Accent, Ambient Particles, Countdown Tick, Section Transition, Background Ambience) and 15+ options per category
- The "Convert to Reel" modal (`CinematicReelModal.tsx`) already has 4 reel presets with coordinated animation settings
- Need to add an "Animate" button beside "Convert to Reel" that opens an Animation Studio panel
- The Animation Studio will provide 5 presets (Royal Cinematic, Traditional Grace, Floral Romance, Minimal Elegant, Golden Celebration) with intensity/speed/scope controls
- Auto-animate will map animations to active sections based on element type
- Settings must persist in project config and apply to both live preview and published HTML

## Design

### Files to Modify/Create

**New Files:**
1. `apps/web/src/components/studio/AnimationStudioModal.tsx` - Main Animation Studio modal with presets, controls, preview
2. `apps/web/src/website/animationEngine.ts` - Reusable animation engine (CSS keyframes, IntersectionObserver, variants)
3. `apps/web/src/website/animationPresets.ts` - Animation preset definitions and auto-mapping logic

**Modified Files:**
1. `apps/web/src/pages/WebsiteStudioPage.tsx` - Add Animate button, state for modal, integrate auto-apply
2. `apps/web/src/types/index.ts` - Add `AnimationStudioConfig` interface to `WebsiteContentConfig`
3. `apps/web/src/website/defaults.ts` - Add default animation studio config
4. `apps/web/src/website/exporter.ts` - Ensure animation settings are serialized to published HTML

### Animation Presets (5)

| Preset | Opening Gate | Hero Entrance | Card Reveal | Scroll | Accent | Particles | Countdown | Section Transition | Background Ambience |
|--------|-------------|---------------|-------------|--------|--------|-----------|-----------|-------------------|---------------------|
| Royal Cinematic | royal-doors | majestic-bloom | 3d-flip | fade-up | gold-shimmer | gold-sparkles | flip-digit | royal-curtain | starfield-sky |
| Traditional Grace | marigold-arch | arch-rise | curtain-split | stagger-rise | lift-glow | marigold-petals | flip-digit | marigold-wipe | marigold-aura |
| Floral Romance | pull-pearls | royal-glide | wax-seal-pop | zoom-soft | velvet-tilt | rose-petals | pulse-glow | peacock-fan | subtle-glow |
| Minimal Elegant | skip | none | fade-reveal | fade-up | none | off | static | none | none |
| Golden Celebration | lotus-bloom | mandala-unfold | lotus-bloom-reveal | blur-reveal | royal-border-pulse | diya-lights | flip-digit | lotus-bloom-transition | palace-lanterns |

### Intensity Levels
- **Subtle**: Reduced duration (0.7x), lower stagger, fewer particles, simpler effects
- **Balanced**: Default durations, normal stagger, standard particles
- **Cinematic**: Extended duration (1.3x), higher stagger, more particles, complex effects

### Speed Levels
- **Slow**: 1.5x duration, 1.5x delay
- **Normal**: 1.0x duration, 1.0x delay
- **Fast**: 0.7x duration, 0.7x delay

### Scope Options
- **All**: Apply to all enabled sections
- **Selected**: Apply only to currently selected section
- **Except Selected**: Apply to all except selected section

### Auto-Mapping Logic (per section type)

| Section | Elements to Animate | Animation Strategy |
|---------|---------------------|-------------------|
| Opening | Veil intro, monogram | Gate style + monogram draw |
| Blessing | Hindi text, ornament | SVG draw + text fade |
| Hero | Heading, names, divider, date, venue | Staggered fade/scale + decorative reveal |
| Couple | Photos, frames, names, intros | Scale reveal + frame draw + text slide |
| Events | Timeline, cards, icons | Timeline draw + card stagger + icon pop |
| Venue | Background, details, map icon | Slow zoom + fade in + icon pulse |
| Countdown | Numbers, frame, label | Smooth number transitions + frame draw |
| Moments | Carousel, polaroids, captions | Slide + scale + caption fade |
| Family | Text, names, blessing | Text reveal + ornamental line draw |
| Closing | Names, particles, message | Name reveal + particle burst + message fade |

## Acceptance Criteria

- [ ] Animate button appears in toolbar beside Convert to Reel with premium styling
- [ ] Animation Studio modal opens with 5 presets, intensity/speed/scope controls
- [ ] Auto Animate button applies coordinated animations to all active sections
- [ ] Each preset produces visibly different motion style
- [ ] Intensity changes affect motion (duration, stagger, particle count)
- [ ] Speed changes affect animation duration/delay
- [ ] Section-specific animation works (Selected/Except Selected)
- [ ] Preview Animation replays from beginning
- [ ] Replay works after auto-animate
- [ ] Reset Animations clears all animation settings
- [ ] Settings persist in project config (save/reload/undo/redo)
- [ ] Template switching remains functional
- [ ] Published invitation receives same animation settings
- [ ] Mobile animation works
- [ ] Reduced-motion mode respected
- [ ] Convert to Reel remains unaffected
- [ ] Existing project content unchanged

## Steps

1. **Add AnimationStudioConfig type** to `apps/web/src/types/index.ts` and add to `WebsiteContentConfig`
2. **Add default config** to `apps/web/src/website/defaults.ts`
3. **Create animationPresets.ts** with 5 presets and auto-mapping logic
4. **Create animationEngine.ts** with reusable variants, IntersectionObserver, CSS injection
5. **Create AnimationStudioModal.tsx** with premium UI matching CinematicReelModal style
6. **Modify WebsiteStudioPage.tsx**: Add Animate button, modal state, apply/reset handlers, integrate with history/undo
7. **Update exporter.ts** to serialize animation settings to published HTML
8. **Add CSS animation variants** to exporter and layout components
9. **Test build** and verify all acceptance criteria

## How to Check It

```bash
cd apps/web && npm run build
cd apps/api && python -m py_compile app/main.py
```

## Do Not Touch

- `CinematicReelModal.tsx` - Keep Convert to Reel separate
- `apps/api` - No backend changes needed
- Project content fields (bride_name, groom_name, etc.)
- Existing animation types in `types/index.ts` - extend only
- `RoyalBurgundyWebsite.tsx` - Core preview logic, only add engine integration

## Evidence

- **Code:** `apps/web/src/components/studio/CinematicReelModal.tsx` - Existing preset pattern (lines 31-104)
- **Code:** `apps/web/src/types/index.ts` - AnimationSettings interface (lines 205-215)
- **Code:** `apps/web/src/website/defaults.ts` - DEFAULT_ANIMATIONS (lines 10-20)
- **Code:** `apps/web/src/pages/WebsiteStudioPage.tsx` - Toolbar with Convert to Reel (lines 534-541)
- **Code:** `apps/web/src/website/exporter.ts` - Animation serialization to HTML (lines 69-81)

## Open Questions

1. Should animation engine use Framer Motion or pure CSS? (Current codebase uses CSS keyframes + IntersectionObserver)
2. Where to store per-element animation overrides? (Current: `elementStyles` in content config)
3. Should we add a "Custom" preset option for manual per-section editing?