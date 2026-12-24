/** Regular customers. Names are fictional; nobody is described by nationality or race. */
export type Gift = 'pairingHint' | 'customerGroup' | 'helperCard' | 'photo';

export interface Regular {
  readonly id: string;
  readonly name: string;
  readonly favourite: string;
  /** Sprite parts from the customer sheet: top, hair, bottom. */
  readonly look: readonly [number, number, number];
  readonly gift: Gift;
  /** The three parts of their story, told as the heart meter fills. */
  readonly story: readonly [string, string, string];
}

export const REGULAR_RULES = {
  /** A new regular starts coming every this many months at a stall, up to the full list. */
  joinEveryMonths: 2,
  /** Heart gained a month: base, extra when the stall cooks their favourite, and when the price is fair. */
  heartBase: 3,
  heartFavourite: 5,
  heartFairPrice: 2,
  /** Price at or under this share of the dish's going rate counts as fair. */
  fairPricePct: 105,
  /** Story parts wait at these heart levels. */
  partAt: [34, 67, 100] as const,
  /** A waving regular waits this many months for a tap, then is a little hurt. */
  waitMonths: 3,
  ignoredHeart: -10,
  talkReputation: 1,
  /** A customer group gift: lasting extra demand. */
  groupDemandPct: 4,
} as const;

export const REGULARS: readonly Regular[] = [
  { id: 'mdmTan', name: 'Madam Tan', favourite: 'chickenRice', look: [0, 1, 0], gift: 'pairingHint', story: [
    'Madam Tan has eaten at this centre since it opened. She orders the same thing every Tuesday.',
    'She tells you her late husband proposed to her two stalls down, over a plate of noodles.',
    'She brings her granddaughter, and says this is where the family eats now.',
  ] },
  { id: 'uncleLim', name: 'Uncle Lim', favourite: 'charKwayTeow', look: [1, 0, 1], gift: 'helperCard', story: [
    'Uncle Lim reads the newspaper at your corner table, every page, slowly.',
    'He used to be a lorry driver and knows every hawker centre on the island.',
    'He offers to help at the counter on your busiest days. He is quicker than he looks.',
  ] },
  { id: 'jasmine', name: 'Jasmine', favourite: 'laksa', look: [2, 2, 2], gift: 'customerGroup', story: [
    'Jasmine works in the office tower nearby and always comes at 12:10.',
    'She has started bringing two colleagues, then four.',
    'Her whole team now does lunch at your stall on Fridays.',
  ] },
  { id: 'ahHock', name: 'Ah Hock', favourite: 'hokkienMee', look: [3, 3, 0], gift: 'photo', story: [
    'Ah Hock is a taxi driver who eats in exactly eight minutes.',
    'He keeps an old camera on the dashboard and photographs the stalls he likes.',
    'He gives you a print of your stall at night, lights on and a queue outside.',
  ] },
  { id: 'priya', name: 'Priya', favourite: 'rotiPrata', look: [0, 2, 1], gift: 'pairingHint', story: [
    'Priya is a nurse on night shifts and comes in for breakfast at seven.',
    'She says your food is the one thing that is always the same after a hard night.',
    'She whispers what her grandmother always drank with this dish.',
  ] },
  { id: 'mrNg', name: 'Mr Ng', favourite: 'bakChorMee', look: [1, 1, 2], gift: 'customerGroup', story: [
    'Mr Ng is a retired teacher who corrects the spelling on everyone\u2019s signs.',
    'He starts a little walking group that ends each morning at your stall.',
    'The walking group has grown, and they all eat with you now.',
  ] },
  { id: 'siti', name: 'Cik Siti', favourite: 'nasiLemak', look: [2, 0, 0], gift: 'helperCard', story: [
    'Cik Siti runs the provision shop downstairs and knows everyone\u2019s news.',
    'She tells you which days the market delivery is late, so you can plan.',
    'On a busy day she sends her nephew up to help you clear the queue.',
  ] },
  { id: 'brandon', name: 'Brandon', favourite: 'satay', look: [3, 1, 1], gift: 'photo', story: [
    'Brandon is a student who films everything on his phone.',
    'He makes a short clip of you at work and asks if he may keep it.',
    'He prints his favourite frame for your wall.',
  ] },
  { id: 'auntieRose', name: 'Auntie Rose', favourite: 'kopiToast', look: [0, 3, 2], gift: 'pairingHint', story: [
    'Auntie Rose has her kopi at six every morning, before anyone else is awake.',
    'She remembers when this was a car park full of carts.',
    'She tells you the trick her father used, back when he had a stall.',
  ] },
  { id: 'kumar', name: 'Mr Kumar', favourite: 'chickenRice', look: [1, 2, 0], gift: 'customerGroup', story: [
    'Mr Kumar coaches the school football team across the road.',
    'After a win he brings the whole team to eat.',
    'The parents now come too, every Saturday after the match.',
  ] },
  { id: 'meiLing', name: 'Mei Ling', favourite: 'laksa', look: [2, 1, 1], gift: 'photo', story: [
    'Mei Ling is a hospital cleaner who always says thank you twice.',
    'She tells you about her son, who is studying overseas.',
    'Her son visits and takes a photo of the two of you at the counter.',
  ] },
  { id: 'davidTeo', name: 'David Teo', favourite: 'charKwayTeow', look: [3, 2, 2], gift: 'helperCard', story: [
    'David Teo is a bus captain who eats between routes.',
    'He gives you the bus timetable so you know when the crowds will come.',
    'On his day off, he lends a hand at your busiest lunch.',
  ] },
];
