import type { IngredientQuantities, RecipeId } from "../types/cooking";
export const recipes: {
  id: RecipeId;
  name: string;
  ingredients: Partial<IngredientQuantities>;
}[] = [
  {
    id: "mashedPotato",
    name: "マッシュポテト",
    ingredients: { potato: 2, milk: 1, egg: 1 },
  },
  {
    id: "cranberryJam",
    name: "グランベリージャム",
    ingredients: { cranberry: 2, seasoning: 1, water: 1 },
  },
  {
    id: "pumpkinPie",
    name: "カボチャパイ",
    ingredients: { pumpkin: 2, milk: 1, flour: 1 },
  },
  {
    id: "roastedGreenBean",
    name: "サヤインゲンの焼き物",
    ingredients: { greenBean: 2, butter: 1, water: 1 },
  },
  {
    id: "roastedTurkey",
    name: "ローストターキー",
    ingredients: { turkey: 2, butter: 1, seasoning: 1 },
  },
  {
    id: "cornbread",
    name: "とうもろこしパン",
    ingredients: { corn: 2, egg: 1, flour: 1 },
  },
];
