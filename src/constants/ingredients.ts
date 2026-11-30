import type { IngredientId, IngredientQuantities } from '../types/cooking';
export const ingredients: { id: IngredientId; name: string; category: 'main' | 'common'; icon: string }[] = [
  { id: 'potato', name: 'じゃがいも', category: 'main', icon: '🥔' },
  { id: 'cranberry', name: 'グランベリー', category: 'main', icon: '🫐' },
  { id: 'pumpkin', name: 'かぼちゃ', category: 'main', icon: '🎃' },
  { id: 'greenBean', name: 'いんげん', category: 'main', icon: '🫛' },
  { id: 'turkey', name: 'ターキー', category: 'main', icon: '🍗' },
  { id: 'corn', name: 'とうもろこし', category: 'main', icon: '🌽' },
  { id: 'milk', name: 'ミルク', category: 'common', icon: '🥛' },
  { id: 'egg', name: '卵', category: 'common', icon: '🥚' },
  { id: 'seasoning', name: '秘伝調味料', category: 'common', icon: '🧂' },
  { id: 'water', name: '水', category: 'common', icon: '💧' },
  { id: 'flour', name: '小麦粉', category: 'common', icon: '🌾' },
  { id: 'butter', name: 'バター', category: 'common', icon: '🧈' },
];
export const emptyInventory = () => Object.fromEntries(ingredients.map(i => [i.id, 0])) as IngredientQuantities;
