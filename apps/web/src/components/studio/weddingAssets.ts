export interface WeddingSvgAsset {
  id: string;
  label: string;
  category:
    | 'ganesh'
    | 'mandala'
    | 'floral'
    | 'ornaments'
    | 'corners'
    | 'borders'
    | 'dividers'
    | 'icons'
    | 'ribbons'
    | 'seals'
    | 'frames'
    | 'motifs'
    | 'palaces'
    | 'symbols';
  svg: string;
}

export const WEDDING_ASSET_CATEGORIES: { id: WeddingSvgAsset['category'] | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ganesh', label: 'Ganesh' },
  { id: 'mandala', label: 'Mandala' },
  { id: 'floral', label: 'Floral' },
  { id: 'ornaments', label: 'Gold Ornaments' },
  { id: 'corners', label: 'Corners' },
  { id: 'borders', label: 'Borders' },
  { id: 'dividers', label: 'Dividers' },
  { id: 'icons', label: 'Wedding Icons' },
  { id: 'ribbons', label: 'Ribbons' },
  { id: 'seals', label: 'Wax Seals' },
  { id: 'frames', label: 'Frames' },
  { id: 'motifs', label: 'Motifs' },
  { id: 'palaces', label: 'Palaces' },
  { id: 'symbols', label: 'Symbols' },
];

export const WEDDING_SVG_ASSETS: WeddingSvgAsset[] = [
  {
    id: 'ganesh-om',
    label: 'Sacred Om Crest',
    category: 'ganesh',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="44" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="50" r="36" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"/><text x="50" y="62" text-anchor="middle" font-size="38" fill="currentColor" font-family="serif">ॐ</text></svg>`,
  },
  {
    id: 'ganesh-tilak',
    label: 'Shubh Tilak Emblem',
    category: 'ganesh',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M50 14C62 28 70 42 70 58C70 72 60 84 50 86C40 84 30 72 30 58C30 42 38 28 50 14Z" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="56" r="6" fill="currentColor"/><path d="M35 30L50 10L65 30" stroke="currentColor" stroke-width="2"/></svg>`,
  },
  {
    id: 'mandala-lotus',
    label: 'Lotus Mandala',
    category: 'mandala',
    svg: `<svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" stroke="currentColor" stroke-width="1.8"/><circle cx="60" cy="60" r="34" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M60 12L70 44L104 36L76 60L104 84L70 76L60 108L50 76L16 84L44 60L16 36L50 44Z" stroke="currentColor" stroke-width="1.6" fill="currentColor" fill-opacity="0.1"/></svg>`,
  },
  {
    id: 'floral-marigold',
    label: 'Marigold Blossom',
    category: 'floral',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="12" fill="currentColor"/><circle cx="50" cy="24" r="11" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.25"/><circle cx="50" cy="76" r="11" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.25"/><circle cx="24" cy="50" r="11" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.25"/><circle cx="76" cy="50" r="11" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.25"/></svg>`,
  },
  {
    id: 'ornament-crown',
    label: 'Royal Crown Ornament',
    category: 'ornaments',
    svg: `<svg viewBox="0 0 120 80" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 62L28 24L48 44L60 14L72 44L92 24L104 62H16Z" stroke="currentColor" stroke-width="2.5" fill="currentColor" fill-opacity="0.15"/><rect x="16" y="64" width="88" height="6" rx="3" fill="currentColor"/></svg>`,
  },
  {
    id: 'corner-filigree',
    label: 'Antique Corner Flourish',
    category: 'corners',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 88V18C10 13.5 13.5 10 18 10H88" stroke="currentColor" stroke-width="3"/><path d="M22 76V26C22 23.8 23.8 22 26 22H76" stroke="currentColor" stroke-width="1.5"/><circle cx="16" cy="16" r="4" fill="currentColor"/></svg>`,
  },
  {
    id: 'border-double-arch',
    label: 'Double Arch Border',
    category: 'borders',
    svg: `<svg viewBox="0 0 160 40" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="8" y1="16" x2="152" y2="16" stroke="currentColor" stroke-width="2"/><line x1="8" y1="24" x2="152" y2="24" stroke="currentColor" stroke-width="1"/><path d="M72 20L80 10L88 20L80 30Z" fill="currentColor"/></svg>`,
  },
  {
    id: 'divider-diamond',
    label: 'Diamond Gold Divider',
    category: 'dividers',
    svg: `<svg viewBox="0 0 200 32" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="16" x2="82" y2="16" stroke="currentColor" stroke-width="1.5"/><path d="M100 6L110 16L100 26L90 16Z" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.2"/><line x1="118" y1="16" x2="190" y2="16" stroke="currentColor" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'icon-kalash',
    label: 'Mangal Kalash',
    category: 'icons',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M36 42H64C72 52 72 72 60 84H40C28 72 28 52 36 42Z" stroke="currentColor" stroke-width="2.5" fill="currentColor" fill-opacity="0.14"/><circle cx="50" cy="30" r="10" stroke="currentColor" stroke-width="2"/><path d="M32 36C38 26 44 26 50 34C56 26 62 26 68 36" stroke="currentColor" stroke-width="2"/></svg>`,
  },
  {
    id: 'ribbon-banner',
    label: 'Royal Ribbon Banner',
    category: 'ribbons',
    svg: `<svg viewBox="0 0 180 54" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 14H156V38H24V14Z" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.12"/><path d="M24 22L8 16L14 28L8 40L24 34M156 22L172 16L166 28L172 40L156 34" stroke="currentColor" stroke-width="1.8"/></svg>`,
  },
  {
    id: 'seal-wax',
    label: 'Royal Wax Seal',
    category: 'seals',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="36" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="50" r="26" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M50 32L55 45H68L57 53L61 66L50 58L39 66L43 53L32 45H45L50 32Z" fill="currentColor"/></svg>`,
  },
  {
    id: 'frame-jharokha',
    label: 'Jharokha Arch Frame',
    category: 'frames',
    svg: `<svg viewBox="0 0 120 140" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 128V58C16 32 40 18 60 10C80 18 104 32 104 58V128H16Z" stroke="currentColor" stroke-width="3"/><path d="M26 120V60C26 40 45 28 60 22C75 28 94 40 94 60V120H26Z" stroke="currentColor" stroke-width="1.4"/></svg>`,
  },
  {
    id: 'motif-paisley',
    label: 'Rajasthani Paisley',
    category: 'motifs',
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M56 14C78 18 84 42 74 62C64 82 36 86 24 72C12 58 24 38 42 36C52 35 58 24 56 14Z" stroke="currentColor" stroke-width="2.5" fill="currentColor" fill-opacity="0.14"/><circle cx="48" cy="58" r="8" stroke="currentColor" stroke-width="2"/></svg>`,
  },
  {
    id: 'palace-dome',
    label: 'Heritage Palace Dome',
    category: 'palaces',
    svg: `<svg viewBox="0 0 140 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M70 10V22M40 54C40 34 56 24 70 22C84 24 100 34 100 54H40Z" stroke="currentColor" stroke-width="2.2" fill="currentColor" fill-opacity="0.12"/><rect x="26" y="54" width="88" height="32" stroke="currentColor" stroke-width="2"/><path d="M58 86V68C58 62 64 58 70 58C76 58 82 62 82 68V86" stroke="currentColor" stroke-width="2"/></svg>`,
  },
  {
    id: 'symbol-hearts',
    label: 'Intertwined Hearts',
    category: 'symbols',
    svg: `<svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M40 62C22 48 16 36 22 26C28 16 40 20 44 28C48 20 60 16 66 26C72 36 66 48 48 62" stroke="currentColor" stroke-width="2.5"/><path d="M60 66C44 54 38 42 44 34C49 26 59 30 62 36C65 30 75 26 80 34C86 42 80 54 64 66" stroke="currentColor" stroke-width="2"/></svg>`,
  },
];
