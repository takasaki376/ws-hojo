import { beforeAll, describe, expect, it } from "vitest";
import createGLPK from "glpk.js/node";
import { Optimizer, type Solver } from "./optimizer";
import { emptyInventory, ingredients } from "../../constants/ingredients";
import { recipes } from "../../constants/recipes";
import { makeSolution } from "./calculator";
import { parseQuantity, validateInput } from "./validator";
import type {
  IngredientQuantities,
  OptimizationInput,
} from "../../types/cooking";
let solver: Solver;
beforeAll(async () => {
  solver = await createGLPK();
});
const input = (
  stock: Partial<IngredientQuantities> = {},
  requestLimit = 0,
): OptimizationInput => ({
  inventory: { ...emptyInventory(), ...stock },
  requestLimit,
});
const optimize = (stock: Partial<IngredientQuantities> = {}, requests = 0) =>
  new Optimizer(solver).start(input(stock, requests));
describe("仕様の計算例", () => {
  it("TC01: 全て0", async () => {
    const r = await optimize();
    expect(r.maxDishesWithRequests).toBe(0);
    expect(r.minimumRequests).toBe(0);
    expect(Object.values(r.solutions[0].remainingIngredients)).toEqual(
      Array(12).fill(0),
    );
    expect(r.hasMoreSolutions).toBe(false);
  });
  it("TC02: 単一料理", async () => {
    const r = await optimize({ potato: 10, milk: 5, egg: 5 });
    expect(r.maxDishesWithRequests).toBe(5);
    expect(r.solutions[0].recipeQuantities.mashedPotato).toBe(5);
    expect(r.minimumRequests).toBe(0);
  });
  it("TC03: 共通食材の競合と全6解の追加取得", async () => {
    const o = new Optimizer(solver);
    let r = await o.start(
      input({ potato: 10, milk: 5, corn: 10, flour: 5, egg: 5 }),
    );
    expect(r.solutions).toHaveLength(5);
    expect(r.hasMoreSolutions).toBe(true);
    r = await o.more();
    expect(r.solutions).toHaveLength(6);
    expect(r.hasMoreSolutions).toBe(false);
    expect(new Set(r.solutions.map((s) => s.id)).size).toBe(6);
    for (const s of r.solutions)
      expect(
        s.recipeQuantities.mashedPotato + s.recipeQuantities.cornbread,
      ).toBe(5);
  });
  it("TC04: 卵を3個取得", async () => {
    const r = await optimize({ potato: 10, milk: 5, egg: 2 }, 3);
    expect([
      r.maxDishesWithoutRequests,
      r.maxDishesWithRequests,
      r.additionalDishes,
    ]).toEqual([2, 5, 3]);
    expect(r.solutions[0].requestedIngredients.egg).toBe(3);
  });
  it("TC05: 最小1リクエスト", async () => {
    const r = await optimize({ potato: 10, milk: 5, egg: 4 }, 3);
    expect([
      r.maxDishesWithRequests,
      r.minimumRequests,
      r.solutions[0].unusedRequests,
    ]).toEqual([5, 1, 2]);
    expect(r.solutions[0].requestedIngredients.egg).toBe(1);
  });
  it("TC06: 複数食材", async () => {
    const r = await optimize({ potato: 10, milk: 3, egg: 3 }, 4);
    expect([
      r.maxDishesWithoutRequests,
      r.maxDishesWithRequests,
      r.minimumRequests,
    ]).toEqual([3, 5, 4]);
    expect(r.solutions[0].requestedIngredients.milk).toBe(2);
    expect(r.solutions[0].requestedIngredients.egg).toBe(2);
  });
  it("TC07: 主食材取得", async () => {
    const r = await optimize({ potato: 1, milk: 1, egg: 1 }, 1);
    expect(r.maxDishesWithRequests).toBe(1);
    expect(r.solutions[0].requestedIngredients.potato).toBe(1);
  });
  it("TC08: 全てリクエスト・5件ずつ20件と未列挙表示", async () => {
    const o = new Optimizer(solver);
    let r = await o.start(input({}, 50));
    expect([
      r.maxDishesWithRequests,
      r.minimumRequests,
      r.solutions[0].unusedRequests,
    ]).toEqual([12, 48, 2]);
    for (const n of [5, 10, 15, 20]) {
      expect(r.solutions).toHaveLength(n);
      expect(r.hasMoreSolutions).toBe(true);
      if (n < 20) r = await o.more();
    }
    expect(new Set(r.solutions.map((s) => s.id)).size).toBe(20);
  });
  it("TC09: 3個では作れない", async () => {
    const r = await optimize({}, 3);
    expect([
      r.maxDishesWithRequests,
      r.minimumRequests,
      r.solutions[0].unusedRequests,
    ]).toEqual([0, 0, 3]);
  });
  it("TC10: 卵1個でいずれかの料理を1個作る2解", async () => {
    const r = await optimize({ potato: 2, milk: 1, corn: 2, flour: 1 }, 1);
    expect(r.maxDishesWithRequests).toBe(1);
    expect(r.minimumRequests).toBe(1);
    expect(r.solutions).toHaveLength(2);
    expect(r.hasMoreSolutions).toBe(false);
    expect(r.solutions.every((s) => s.requestedIngredients.egg === 1)).toBe(
      true,
    );
  });
});
it("小規模入力を総当たりと比較し、最大数・最小リクエスト・全解を検証", async () => {
  let seed = 13245;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed;
  };
  for (let t = 0; t < 24; t++) {
    const data = input(
      Object.fromEntries(ingredients.map((i) => [i.id, random() % 5])),
      random() % 4,
    );
    let max = -1,
      min = Infinity;
    let ids: string[] = [];
    function visit(x: number[]) {
      if (x.length < 6) {
        const j = x.length,
          main = ingredients[j].id;
        const bound = Math.floor(
          (data.inventory[main] + data.requestLimit) / 2,
        );
        for (let n = 0; n <= bound; n++) visit([...x, n]);
        return;
      }
      try {
        const s = makeSolution(data, x);
        if (
          s.totalDishes > max ||
          (s.totalDishes === max && s.totalRequests < min)
        ) {
          max = s.totalDishes;
          min = s.totalRequests;
          ids = [];
        }
        if (s.totalDishes === max && s.totalRequests === min) ids.push(s.id);
      } catch {
        /* infeasible */
      }
    }
    visit([]);
    const o = new Optimizer(solver);
    let r = await o.start(data);
    while (r.hasMoreSolutions && r.solutions.length < 20) r = await o.more();
    expect([r.maxDishesWithRequests, r.minimumRequests]).toEqual([max, min]);
    expect(r.solutions.every((s) => ids.includes(s.id))).toBe(true);
    if (ids.length <= 20)
      expect(r.solutions.map((s) => s.id).sort()).toEqual(ids.sort());
  }
});
it("大量在庫も小さい上限で切り捨てない", async () => {
  const r = await optimize(
    { potato: 2_000_000, milk: 1_000_000, egg: 1_000_000 },
    3,
  );
  expect([r.maxDishesWithRequests, r.minimumRequests]).toEqual([1_000_000, 0]);
});
it("カボチャパイはミルクを使い、秘伝調味料では代用できない", async () => {
  const milk = await optimize({ pumpkin: 2, milk: 1, flour: 1 });
  expect(milk.maxDishesWithRequests).toBe(1);
  expect(milk.solutions[0].recipeQuantities.pumpkinPie).toBe(1);
  expect(milk.solutions[0].consumedIngredients.milk).toBe(1);
  expect(milk.solutions[0].consumedIngredients.seasoning).toBe(0);
  const seasoning = await optimize({ pumpkin: 2, seasoning: 1, flour: 1 });
  expect(seasoning.maxDishesWithRequests).toBe(0);
  const request = await optimize({ pumpkin: 2, seasoning: 1, flour: 1 }, 1);
  expect(request.solutions[0].requestedIngredients.milk).toBe(1);
});
it("不正入力を拒否、安全整数の境界を認識", () => {
  for (const v of ["", "-1", "1.5", "1e3", "9007199254740992"])
    expect(parseQuantity(v)).toBeNull();
  expect(parseQuantity("9007199254740991")).toBe(Number.MAX_SAFE_INTEGER);
  expect(() => validateInput(input({}, 51))).toThrow();
  expect(() => validateInput(input({ egg: -1 }))).toThrow();
  expect(() =>
    validateInput(input({ egg: Number.MAX_SAFE_INTEGER + 1 })),
  ).toThrow();
});
it("最適性未確認のソルバー結果を返さない", async () => {
  const fake = {
    ...solver,
    solve: () => ({
      name: "fake",
      time: 0,
      result: { status: solver.GLP_FEAS, z: 0, vars: {} },
    }),
  };
  await expect(new Optimizer(fake).start(input())).rejects.toThrow("最適性");
});
