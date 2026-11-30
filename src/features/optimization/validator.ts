import { ingredients } from '../../constants/ingredients';
import type { OptimizationInput } from '../../types/cooking';
export function parseQuantity(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
export function validateInput(input: OptimizationInput) {
  if (ingredients.some(i => !Number.isSafeInteger(input.inventory[i.id]) || input.inventory[i.id] < 0))
    throw new Error('在庫は0以上の安全に扱える整数で入力してください。');
  if (!Number.isInteger(input.requestLimit) || input.requestLimit < 0 || input.requestLimit > 50)
    throw new Error('リクエスト可能数は0〜50の整数で入力してください。');
}
