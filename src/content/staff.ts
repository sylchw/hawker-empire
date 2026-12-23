import type { StaffCandidate, Trait } from './types';

export const TRAITS: readonly Trait[] = [
  { id: 'regularsLoveHer', name: 'trait.regularsLoveHer', description: 'trait.regularsLoveHer.desc' },
  { id: 'lateNeverSick', name: 'trait.lateNeverSick', description: 'trait.lateNeverSick.desc' },
  { id: 'quickHands', name: 'trait.quickHands', description: 'trait.quickHands.desc' },
  { id: 'carefulCook', name: 'trait.carefulCook', description: 'trait.carefulCook.desc' },
];

export const STAFF_CANDIDATES: readonly StaffCandidate[] = [
  { id: 'auntieMei', name: 'staff.auntieMei', skill: 70, speed: 50, stamina: 60, loyalty: 80, trait: 'regularsLoveHer', wageCents: 220_000 },
  { id: 'ahBoon', name: 'staff.ahBoon', skill: 45, speed: 80, stamina: 75, loyalty: 50, trait: 'quickHands', wageCents: 180_000 },
  { id: 'uncleRaj', name: 'staff.uncleRaj', skill: 65, speed: 55, stamina: 85, loyalty: 65, trait: 'lateNeverSick', wageCents: 200_000 },
  { id: 'siti', name: 'staff.siti', skill: 60, speed: 60, stamina: 65, loyalty: 70, trait: 'carefulCook', wageCents: 200_000 },
];
