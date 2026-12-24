import type { Centre } from './types';

export type Portion = 'small' | 'normal' | 'large';
export type IngredientQuality = 'budget' | 'standard' | 'premium';
export type Crowd = Centre['crowd'];

export type Storage = 'fresh' | 'frozen';

export interface Offer {
  readonly portion: Portion;
  readonly quality: IngredientQuality;
  /** Fresh unless set; saves from before T2.10 have no value. */
  readonly storage?: Storage;
}

export const PORTIONS: readonly Portion[] = ['small', 'normal', 'large'];
export const QUALITIES: readonly IngredientQuality[] = ['budget', 'standard', 'premium'];
export const STORAGES: readonly Storage[] = ['fresh', 'frozen'];
export const DEFAULT_OFFER: Offer = { portion: 'normal', quality: 'standard' };
export const CROWDS: readonly Crowd[] = ['office', 'estate', 'tourist', 'mixed'];

type ByCrowd<K extends string> = Readonly<Record<Crowd, Readonly<Record<K, number>>>>;

export const OFFER = {
  /** Ingredient cost per plate as a percentage of normal. */
  portionCostPct: { small: 82, normal: 100, large: 118 } satisfies Record<Portion, number>,
  qualityCostPct: { budget: 78, standard: 100, premium: 125 } satisfies Record<IngredientQuality, number>,
  storageCostPct: { fresh: 100, frozen: 86 } satisfies Record<Storage, number>,
  /** How each crowd takes frozen ingredients, 100 = fresh. */
  storageAppealPct: {
    estate: { fresh: 100, frozen: 95 },
    office: { fresh: 100, frozen: 96 },
    mixed: { fresh: 100, frozen: 94 },
    tourist: { fresh: 100, frozen: 90 },
  } satisfies ByCrowd<Storage>,
  /** How each crowd judges value for money by portion, 100 = normal. */
  portionValuePct: {
    estate: { small: 82, normal: 100, large: 120 },
    office: { small: 94, normal: 100, large: 104 },
    mixed: { small: 90, normal: 100, large: 110 },
    tourist: { small: 88, normal: 100, large: 112 },
  } satisfies ByCrowd<Portion>,
  /** Quality appeal by crowd, 100 = standard. */
  qualityAppealPct: {
    estate: { budget: 92, standard: 100, premium: 106 },
    office: { budget: 82, standard: 100, premium: 130 },
    mixed: { budget: 88, standard: 100, premium: 116 },
    tourist: { budget: 86, standard: 100, premium: 120 },
  } satisfies ByCrowd<IngredientQuality>,
  /** How strongly each crowd reacts to the price against the going rate, 100 = the market curve. */
  priceSensitivityPct: { estate: 160, office: 100, mixed: 130, tourist: 100 } satisfies Record<Crowd, number>,
  minValuePct: 5,
  /** Price stepper size in cents. */
  priceStepCents: 10,
  /** Customer reaction words by appeal change: the first row whose minimum is met. */
  reactions: [
    { min: 112, word: 'love it' },
    { min: 103, word: 'like it' },
    { min: 98, word: 'hardly notice' },
    { min: 90, word: 'mind it' },
    { min: 0, word: 'do not like it' },
  ] as const,
} as const;

export const OFFER_TEXT = {
  heading: { price: 'Price a plate', portion: 'Portion', quality: 'Ingredients', storage: 'Fresh or frozen', halal: 'Halal certification' },
  halal: {
    about: 'Certification costs {cost} a month and brings in more customers. It rules out pork and lard.',
    get: 'Get certified',
    drop: 'Give up the certificate',
    on: 'Your stall is halal certified.',
    no: 'This dish uses pork or lard, so it cannot be certified halal.',
  },
  payment: {
    heading: 'Delivery and payment',
    delivery: 'Sell on the delivery apps',
    deliveryAbout: 'The apps bring extra orders, many more when dine-in is stopped, and keep a share of what they sell.',
    deliveryNotYet: 'Delivery apps arrive in 2016.',
    cashless: 'Take cashless payment ($150 to set up)',
    cashlessOn: 'You take cashless payment. Vouchers can be spent here.',
    cashlessNotYet: 'Cashless payment for hawkers starts in June 2020.',
  },
  storage: { fresh: 'Fresh ingredients', frozen: 'Frozen ingredients' },
  tasterFrozen: 'The tasters can tell the meat was frozen.',
  goingRate: 'Going rate',
  lower: 'Lower the price by 10 cents',
  raise: 'Raise the price by 10 cents',
  priceNote: 'Customers compare this with the going rate.',
  portion: { small: 'Small portions', normal: 'Normal portions', large: 'Large portions' },
  quality: { budget: 'Budget ingredients', standard: 'Standard ingredients', premium: 'Premium ingredients' },
  short: {
    portion: { small: 'Small', normal: 'Normal', large: 'Large' },
    quality: { budget: 'Budget', standard: 'Standard', premium: 'Premium' },
    storage: { fresh: 'Fresh', frozen: 'Frozen' },
  },
  crowd: { estate: 'estate', office: 'office', mixed: 'neighbourhood', tourist: 'tourist' } satisfies Record<Crowd, string>,
  same: 'the same cost a plate',
} as const;

/** Halal certification: a yearly cost, a larger customer group, and no pork or lard. Design estimates. */
export const HALAL = {
  /** Certification cost a year at price level 100, paid monthly. */
  yearlyCents: 80_000,
  demandPct: 110,
} as const;
