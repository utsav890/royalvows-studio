const fs = require('fs');
let content = fs.readFileSync('apps/web/src/pages/WebsiteStudioPage.tsx', 'utf8');

// Replace remaining burgundy colors
content = content.replace(/bg-burgundy-900/g, 'bg-rv-deep-wine');
content = content.replace(/bg-burgundy-950/g, 'bg-rv-primary-burgundy');
content = content.replace(/text-burgundy-900/g, 'text-rv-primary-burgundy');

// Replace any remaining champagne/amber/emerald
content = content.replace(/bg-amber-100/g, 'bg-rv-warm-ivory');
content = content.replace(/text-amber-800/g, 'text-rv-muted-text');
content = content.replace(/bg-emerald-50/g, 'bg-rv-warm-ivory');
content = content.replace(/text-emerald-700/g, 'text-rv-muted-text');

fs.writeFileSync('apps/web/src/pages/WebsiteStudioPage.tsx', content);
console.log('Replaced remaining color classes');
