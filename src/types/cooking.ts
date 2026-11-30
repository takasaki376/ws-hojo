export type IngredientId = 'potato' | 'cranberry' | 'pumpkin' | 'greenBean' | 'turkey' | 'corn' | 'milk' | 'egg' | 'seasoning' | 'water' | 'flour' | 'butter';
export type RecipeId = 'mashedPotato' | 'cranberryJam' | 'pumpkinPie' | 'roastedGreenBean' | 'roastedTurkey' | 'cornbread';
export type IngredientQuantities = Record<IngredientId, number>;
export type RecipeQuantities = Record<RecipeId, number>;
export interface OptimizationInput { inventory: IngredientQuantities; requestLimit: number }
export interface OptimizationSolution {
  id: string; totalDishes: number; recipeQuantities: RecipeQuantities;
  requestedIngredients: IngredientQuantities; consumedIngredients: IngredientQuantities;
  remainingIngredients: IngredientQuantities; totalRequests: number; unusedRequests: number;
}
export interface OptimizationResult {
  maxDishesWithoutRequests: number; maxDishesWithRequests: number; additionalDishes: number;
  minimumRequests: number; solutions: OptimizationSolution[]; hasMoreSolutions: boolean;
}
