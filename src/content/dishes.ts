import type { Dish, Ingredient, Side } from './types';

export const INGREDIENTS: readonly Ingredient[] = [
  { id: 'chicken', name: 'ingredient.chicken' },
  { id: 'rice', name: 'ingredient.rice' },
  { id: 'seafood', name: 'ingredient.seafood' },
  { id: 'pork', name: 'ingredient.pork' },
  { id: 'lard', name: 'ingredient.lard' },
  { id: 'coconut', name: 'ingredient.coconut' },
  { id: 'oil', name: 'ingredient.oil' },
  { id: 'flour', name: 'ingredient.flour' },
  { id: 'beef', name: 'ingredient.beef' },
  { id: 'charcoal', name: 'ingredient.charcoal' },
  { id: 'coffee', name: 'ingredient.coffee' },
  { id: 'sugar', name: 'ingredient.sugar' },
  { id: 'eggs', name: 'ingredient.eggs' },
  { id: 'fish', name: 'ingredient.fish' },
  { id: 'mutton', name: 'ingredient.mutton' },
  { id: 'radish', name: 'ingredient.radish' },
  { id: 'vegetables', name: 'ingredient.vegetables' },
];

export const SIDES: readonly Side[] = [
  { id: 'barley', name: 'side.barley', costCents: 40 },
  { id: 'braisedEgg', name: 'side.braisedEgg', costCents: 30 },
  { id: 'kailan', name: 'side.kailan', costCents: 60 },
  { id: 'limeJuice', name: 'side.limeJuice', costCents: 40 },
  { id: 'otah', name: 'side.otah', costCents: 70 },
  { id: 'sugarcane', name: 'side.sugarcane', costCents: 50 },
  { id: 'iceKacang', name: 'side.iceKacang', costCents: 80 },
  { id: 'kopiO', name: 'side.kopiO', costCents: 30 },
  { id: 'fishBallSoup', name: 'side.fishBallSoup', costCents: 40 },
  { id: 'tehTarik', name: 'side.tehTarik', costCents: 40 },
  { id: 'friedEgg', name: 'side.friedEgg', costCents: 30 },
  { id: 'ketupat', name: 'side.ketupat', costCents: 50 },
  { id: 'cucumberOnion', name: 'side.cucumberOnion', costCents: 30 },
  { id: 'halfBoiledEggs', name: 'side.halfBoiledEggs', costCents: 40 },
  { id: 'papadum', name: 'side.papadum', costCents: 30 },
  { id: 'achar', name: 'side.achar', costCents: 30 },
];

export const DISHES: readonly Dish[] = [
  {
    id: 'chickenRice', name: 'dish.chickenRice', exposure: ['chicken', 'rice'], pace: 'fast', pricePct: 100, skill: 'medium', canBeHalal: true,
    idealSplit: { technique: 3, ingredients: 3, speed: 3, value: 1 }, pairings: ['barley', 'braisedEgg', 'kailan'], fromYear: 1965,
  },
  {
    id: 'charKwayTeow', name: 'dish.charKwayTeow', exposure: ['oil', 'seafood', 'lard'], pace: 'slow', pricePct: 104, skill: 'high', canBeHalal: false,
    idealSplit: { technique: 5, ingredients: 2, speed: 1, value: 2 }, pairings: ['limeJuice', 'otah', 'sugarcane'], fromYear: 1965,
  },
  { id: 'hokkienMee', name: 'dish.hokkienMee', exposure: ['seafood', 'pork'], pace: 'slow', pricePct: 106, skill: 'high', canBeHalal: false, idealSplit: { technique: 4, ingredients: 3, speed: 1, value: 2 }, pairings: ['limeJuice', 'sugarcane', 'barley'], fromYear: 1965 },
  { id: 'laksa', name: 'dish.laksa', exposure: ['coconut', 'seafood'], pace: 'fast', pricePct: 100, skill: 'medium', canBeHalal: true, idealSplit: { technique: 3, ingredients: 4, speed: 2, value: 1 }, pairings: ['otah', 'iceKacang', 'limeJuice'], fromYear: 1965 },
  { id: 'bakChorMee', name: 'dish.bakChorMee', exposure: ['pork', 'flour'], pace: 'medium', pricePct: 102, skill: 'medium', canBeHalal: false, idealSplit: { technique: 3, ingredients: 3, speed: 2, value: 2 }, pairings: ['fishBallSoup', 'kopiO', 'barley'], fromYear: 1965 },
  { id: 'rotiPrata', name: 'dish.rotiPrata', exposure: ['flour', 'oil'], pace: 'medium', pricePct: 106, skill: 'high', canBeHalal: true, idealSplit: { technique: 5, ingredients: 1, speed: 2, value: 2 }, pairings: ['tehTarik', 'friedEgg', 'kopiO'], fromYear: 1965 },
  { id: 'nasiLemak', name: 'dish.nasiLemak', exposure: ['coconut', 'rice', 'chicken'], pace: 'fast', pricePct: 100, skill: 'low', canBeHalal: true, idealSplit: { technique: 2, ingredients: 3, speed: 2, value: 3 }, pairings: ['friedEgg', 'otah', 'tehTarik'], fromYear: 1965 },
  { id: 'satay', name: 'dish.satay', exposure: ['chicken', 'beef', 'charcoal'], pace: 'slow', pricePct: 106, skill: 'medium', canBeHalal: true, idealSplit: { technique: 4, ingredients: 3, speed: 1, value: 2 }, pairings: ['ketupat', 'cucumberOnion', 'sugarcane'], fromYear: 1965 },
  { id: 'kopiToast', name: 'dish.kopiToast', exposure: ['coffee', 'sugar', 'eggs'], pace: 'fast', pricePct: 100, skill: 'low', canBeHalal: true, idealSplit: { technique: 2, ingredients: 2, speed: 3, value: 3 }, pairings: ['halfBoiledEggs', 'tehTarik', 'barley'], fromYear: 1965 },
  { id: 'wantonMee', name: 'dish.wantonMee', exposure: ['pork', 'flour'], pace: 'fast', pricePct: 100, skill: 'medium', canBeHalal: false, idealSplit: { technique: 3, ingredients: 3, speed: 2, value: 2 }, pairings: ['kailan', 'barley', 'limeJuice'], fromYear: 1965 },
  { id: 'carrotCake', name: 'dish.carrotCake', exposure: ['radish', 'eggs', 'oil'], pace: 'medium', pricePct: 104, skill: 'medium', canBeHalal: false, idealSplit: { technique: 4, ingredients: 2, speed: 2, value: 2 }, pairings: ['sugarcane', 'kopiO', 'barley'], fromYear: 1965 },
  { id: 'fishSoup', name: 'dish.fishSoup', exposure: ['fish'], pace: 'medium', pricePct: 106, skill: 'medium', canBeHalal: true, idealSplit: { technique: 2, ingredients: 5, speed: 2, value: 1 }, pairings: ['kailan', 'barley', 'sugarcane'], fromYear: 1965 },
  { id: 'nasiBiryani', name: 'dish.nasiBiryani', exposure: ['rice', 'mutton'], pace: 'slow', pricePct: 108, skill: 'high', canBeHalal: true, idealSplit: { technique: 5, ingredients: 3, speed: 1, value: 1 }, pairings: ['papadum', 'achar', 'tehTarik'], fromYear: 1965 },
  { id: 'meeRebus', name: 'dish.meeRebus', exposure: ['flour', 'eggs'], pace: 'fast', pricePct: 100, skill: 'low', canBeHalal: true, idealSplit: { technique: 3, ingredients: 2, speed: 3, value: 2 }, pairings: ['tehTarik', 'friedEgg', 'limeJuice'], fromYear: 1965 },
  { id: 'yongTauFoo', name: 'dish.yongTauFoo', exposure: ['fish', 'vegetables'], pace: 'medium', pricePct: 104, skill: 'low', canBeHalal: true, idealSplit: { technique: 2, ingredients: 4, speed: 2, value: 2 }, pairings: ['barley', 'sugarcane', 'kopiO'], fromYear: 1965 },
];
