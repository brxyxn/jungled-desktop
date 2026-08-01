export type SunlightCategory = 'full-sun' | 'partial-sun' | 'bright-indirect' | 'low-light';

// Offline dataset and Perenual use different sunlight vocabularies; exact
// matches cover both, keyword fallback handles anything else Perenual sends.
const EXACT: Record<string, SunlightCategory> = {
  'full sun': 'full-sun',
  'some direct sun': 'partial-sun',
  'part sun': 'partial-sun',
  'part sun/part shade': 'partial-sun',
  'part shade': 'bright-indirect',
  'filtered shade': 'bright-indirect',
  'bright indirect': 'bright-indirect',
  'medium indirect': 'bright-indirect',
  'low light': 'low-light',
  'full shade': 'low-light',
  'deep shade': 'low-light',
};

function categorize(raw: string): SunlightCategory | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  const exact = EXACT[s];
  if (exact) return exact;
  // Order matters: "some direct sun" contains "sun", "full shade" contains nothing sunny.
  if (s.includes('full shade') || s.includes('low')) return 'low-light';
  if (s.includes('indirect') || s.includes('filtered') || s.includes('dappled')) return 'bright-indirect';
  if (s.includes('part') || s.includes('partial') || s.includes('some')) return 'partial-sun';
  if (s.includes('sun')) return 'full-sun';
  return null;
}

const SUNNIEST_FIRST: SunlightCategory[] = ['full-sun', 'partial-sun', 'bright-indirect', 'low-light'];

export function sunlightCategory(sunlight: string[] | undefined): SunlightCategory | null {
  const found = new Set((sunlight ?? []).map(categorize));
  for (const cat of SUNNIEST_FIRST) {
    if (found.has(cat)) return cat;
  }
  return null;
}

export function sunlightLabel(cat: SunlightCategory): string {
  switch (cat) {
    case 'full-sun':
      return 'Full sun';
    case 'partial-sun':
      return 'Partial sun';
    case 'bright-indirect':
      return 'Bright indirect light';
    case 'low-light':
      return 'Low light';
  }
}
