import type { GLPK, LP, Options, Result } from 'glpk.js';
import { ingredients } from '../../constants/ingredients';
import { recipes } from '../../constants/recipes';
import { MAX_SOLUTIONS, PAGE_SIZE } from '../../constants/optimization';
import type { OptimizationInput, OptimizationResult, OptimizationSolution } from '../../types/cooking';
import { validateInput } from './validator';
import { makeSolution } from './calculator';

// The browser GLPK implementation runs its WASM solver in its own Web Worker.
export type Solver = Pick<GLPK, Exclude<keyof GLPK, 'solve' | 'write' | 'terminate'>> & { solve(lp: LP, options?: Options): Result | Promise<Result> };
type Bound = { low: number; high?: number };
export class Optimizer {
  private queue: Bound[][] = [];
  private found: OptimizationSolution[] = [];
  private baseline = 0;
  private maximum = 0;
  private minimum = 0;
  private input!: OptimizationInput;
  constructor(private g: Solver) {}
  private model(limit: number, objective: 'dishes' | 'requests', extra: LP['subjectTo'] = [], bounds?: Bound[]): LP {
    const g = this.g;
    return {
      name: 'cooking',
      objective: { direction: objective === 'dishes' ? g.GLP_MAX : g.GLP_MIN, name: objective,
        vars: (objective === 'dishes' ? recipes : ingredients).map(i => ({ name: i.id, coef: 1 })) },
      generals: [...recipes, ...ingredients].map(i => i.id),
      bounds: [...recipes.map((r, j) => ({ name: r.id, type: bounds?.[j].high === undefined ? g.GLP_LO : bounds[j].high === bounds[j].low ? g.GLP_FX : g.GLP_DB, lb: bounds?.[j].low ?? 0, ub: bounds?.[j].high ?? 0 })),
        ...ingredients.map(i => ({ name: i.id, type: g.GLP_DB, lb: 0, ub: limit }))].map(b => b.lb === b.ub && b.type === g.GLP_DB ? { ...b, type: g.GLP_FX } : b),
      subjectTo: [...ingredients.map(i => ({ name: `stock_${i.id}`, vars: [...recipes.filter(r => r.ingredients[i.id]).map(r => ({ name: r.id, coef: r.ingredients[i.id]! })), { name: i.id, coef: -1 }], bnds: { type: g.GLP_UP, lb: 0, ub: this.input.inventory[i.id] } })),
        { name: 'budget', vars: ingredients.map(i => ({ name: i.id, coef: 1 })), bnds: { type: g.GLP_UP, lb: 0, ub: limit } }, ...extra],
    };
  }
  private equality(name: string, ids: { id: string }[], value: number): LP['subjectTo'][number] {
    return { name, vars: ids.map(i => ({ name: i.id, coef: 1 })), bnds: { type: this.g.GLP_FX, lb: value, ub: value } };
  }
  private async solve(lp: LP, allowInfeasible = false) {
    const r = (await this.g.solve(lp, { msglev: this.g.GLP_MSG_OFF, presol: true, mipgap: 0, tmlim: 8 })).result;
    if (allowInfeasible && r.status === this.g.GLP_NOFEAS) return null;
    if (r.status !== this.g.GLP_OPT) throw new Error('制限時間内に最適性を確認できませんでした。入力を見直して再計算してください。');
    const quantities = recipes.map(i => {
      const n = r.vars[i.id];
      if (!Number.isFinite(n) || Math.abs(n - Math.round(n)) > 1e-6) throw new Error('整数解の精度を確認できませんでした。');
      return Math.round(n);
    });
    return makeSolution(this.input, quantities);
  }
  async start(input: OptimizationInput): Promise<OptimizationResult> {
    validateInput(input); this.input = structuredClone(input); this.found = []; this.queue = [];
    // Three separate solves implement strict lexicographic optimization.
    const noRequests = await this.solve(this.model(0, 'dishes'));
    if (noRequests!.totalRequests !== 0) throw new Error('リクエストなしの計算を検証できませんでした。');
    this.baseline = noRequests!.totalDishes;
    const first = await this.solve(this.model(input.requestLimit, 'dishes'));
    this.maximum = first!.totalDishes;
    const second = await this.solve(this.model(input.requestLimit, 'requests', [this.equality('total', recipes, this.maximum)]));
    if (second!.totalDishes !== this.maximum) throw new Error('最大作成数を検証できませんでした。');
    this.minimum = second!.totalRequests;
    this.queue.push(recipes.map(() => ({ low: 0 })));
    return this.more();
  }
  async more(): Promise<OptimizationResult> {
    const target = Math.min(MAX_SOLUTIONS, Math.max(PAGE_SIZE, Math.ceil((this.found.length - 1) / PAGE_SIZE) * PAGE_SIZE + PAGE_SIZE));
    // Keep one look-ahead solution, so "more" never promises an unknown pattern.
    while (this.queue.length && this.found.length < target + 1) {
      const bounds = this.queue.pop()!;
      const solution = await this.solve(this.model(this.input.requestLimit, 'requests', [this.equality('total', recipes, this.maximum), this.equality('requests', ingredients, this.minimum)], bounds), true);
      if (!solution) continue;
      if (solution.totalDishes !== this.maximum || solution.totalRequests !== this.minimum) throw new Error('最適解の検証に失敗しました。');
      this.found.push(solution);
      const x = recipes.map(r => solution.recipeQuantities[r.id]);
      // Disjoint partitions by the first recipe that differs from this solution.
      // No big-M constraints, duplicates, or enumeration of all integer tuples.
      for (let j = recipes.length - 1; j >= 0; j--) {
        for (const side of ['high', 'low'] as const) {
          const b = bounds.map(v => ({ ...v }));
          for (let k = 0; k < j; k++) b[k] = { low: x[k], high: x[k] };
          if (side === 'high') b[j].high = x[j] - 1;
          else b[j].low = x[j] + 1;
          if (b[j].high !== undefined && b[j].low > b[j].high!) continue;
          this.queue.push(b);
        }
      }
    }
    return { maxDishesWithoutRequests: this.baseline, maxDishesWithRequests: this.maximum,
      additionalDishes: this.maximum - this.baseline, minimumRequests: this.minimum,
      solutions: this.found.slice(0, target), hasMoreSolutions: this.found.length > target };
  }
}
