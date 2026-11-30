import { emptyInventory, ingredients } from '../../constants/ingredients';
import { recipes } from '../../constants/recipes';
import type { OptimizationInput, OptimizationSolution, RecipeQuantities } from '../../types/cooking';
export function makeSolution(input: OptimizationInput, quantities: number[]): OptimizationSolution {
  const consumed = emptyInventory(), requested = emptyInventory(), remaining = emptyInventory();
  let total = 0n, requests = 0n;
  quantities.forEach(n => { if (!Number.isSafeInteger(n) || n < 0) throw new Error('計算精度を確認できませんでした。'); total += BigInt(n); });
  for (const i of ingredients) {
    const use = recipes.reduce((s, r, j) => s + BigInt(r.ingredients[i.id] ?? 0) * BigInt(quantities[j]), 0n);
    const stock = BigInt(input.inventory[i.id]);
    const req = use > stock ? use - stock : 0n;
    const left = stock + req - use;
    if ([use, req, left].some(n => n > BigInt(Number.MAX_SAFE_INTEGER))) throw new Error('計算結果が安全に扱える整数範囲を超えています。');
    consumed[i.id] = Number(use); requested[i.id] = Number(req); remaining[i.id] = Number(left); requests += req;
  }
  if (requests > BigInt(input.requestLimit) || total > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('計算結果の整合性を確認できませんでした。');
  return { id: quantities.join('-'), totalDishes: Number(total), recipeQuantities: Object.fromEntries(recipes.map((r, j) => [r.id, quantities[j]])) as RecipeQuantities,
    consumedIngredients: consumed, requestedIngredients: requested, remainingIngredients: remaining, totalRequests: Number(requests), unusedRequests: input.requestLimit - Number(requests) };
}
