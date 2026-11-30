import { Alert, Badge, Button, Paper, SimpleGrid, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { ingredients } from '../constants/ingredients';
import { recipes } from '../constants/recipes';
import { MAX_SOLUTIONS } from '../constants/optimization';
import type { OptimizationInput, OptimizationResult } from '../types/cooking';
const fmt = (n: number) => n.toLocaleString('ja-JP');
export function OptimizationResults({ result, input, stale, busy, more, canLoadMore }: { result: OptimizationResult; input: OptimizationInput; stale: boolean; busy: boolean; more: () => void; canLoadMore: boolean }) {
  const [selected, setSelected] = useState(0);
  const solution = result.solutions[Math.min(selected, result.solutions.length - 1)];
  const requested = ingredients.filter(i => solution.requestedIngredients[i.id] > 0).sort((a, b) => solution.requestedIngredients[b.id] - solution.requestedIngredients[a.id]);
  return <section className="results" aria-label="計算結果">
    {stale && <Alert color="orange" title="入力が変更されています">以下は前回の入力に対する結果です。最新の入力で再計算してください。</Alert>}
    <Paper className="summary" radius="lg" p="xl" withBorder>
      <Badge variant="light" color="teal">計算結果</Badge><Text mt="md" fw={600}>最大料理作成数</Text>
      <div className="hero-number">{fmt(result.maxDishesWithRequests)}<span>個</span></div>
      <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="md" className="stats">
        <div><Text size="sm" c="dimmed">リクエストなし</Text><Text fw={700} size="xl">{fmt(result.maxDishesWithoutRequests)} 個</Text></div>
        <div><Text size="sm" c="dimmed">リクエストあり</Text><Text fw={700} size="xl">{fmt(result.maxDishesWithRequests)} 個</Text></div>
        <div><Text size="sm" c="dimmed">料理の増加数</Text><Text fw={700} size="xl" c="teal">＋{fmt(result.additionalDishes)} 個</Text></div>
      </SimpleGrid>
      <Text mt="lg">リクエスト使用数 <strong>{fmt(result.minimumRequests)} / {input.requestLimit} 個</strong>　未使用 <strong>{solution.unusedRequests} 個</strong></Text>
      {result.additionalDishes === 0 && <Text mt="xs" c="dimmed">料理数は増えないため、リクエストは不要です。</Text>}
    </Paper>
    <Paper p="lg" radius="lg" withBorder>
      <Title order={2}>最適な組み合わせ</Title><Text c="dimmed" size="sm" mt="xs">すべて同じ最大料理数・最小リクエスト数です。</Text>
      <div className="patterns" role="group" aria-label="組み合わせの切り替え">{result.solutions.map((s, j) => <Button key={s.id} variant={selected === j ? 'filled' : 'light'} color="teal" aria-pressed={selected === j} onClick={() => setSelected(j)}>パターン{j + 1}</Button>)}</div>
      {result.hasMoreSolutions ? <><Text size="sm" c="dimmed">ほかにも最適な組み合わせがあります。現在{result.solutions.length}パターンを表示しています。</Text>
        {result.solutions.length < MAX_SOLUTIONS && canLoadMore && <Button mt="sm" variant="outline" color="teal" onClick={more} loading={busy} disabled={stale}>他の組み合わせを表示</Button>}
        {result.solutions.length >= MAX_SOLUTIONS && <Text size="sm" mt="xs">表示上限の{MAX_SOLUTIONS}パターンに達しました。全件は列挙していません。</Text>}</> : <Text size="sm" c="dimmed">全{result.solutions.length}パターンを表示しています。</Text>}
    </Paper>
    <Paper p="lg" radius="lg" withBorder><Title order={2}>リクエストする食材</Title><Text size="sm" c="dimmed" mt="xs">ゲーム内でこの数量をリクエストしてください。</Text>
      {requested.length ? <><div className="request-list">{requested.map(i => <div className="list-row" key={i.id}><span>{i.icon} {i.name}</span><strong>{fmt(solution.requestedIngredients[i.id])} 個</strong></div>)}</div><div className="list-row total"><span>合計</span><strong>{fmt(solution.totalRequests)} 個</strong></div></> : <Text mt="md">食材のリクエストは不要です</Text>}
    </Paper>
    <Paper p="lg" radius="lg" withBorder><Title order={2}>料理ごとの作成数</Title><div className="recipe-list">{recipes.map(r => <div className="list-row" key={r.id}><div><Text fw={500}>{r.name}</Text><Text size="sm" c="dimmed">{ingredients.filter(i => r.ingredients[i.id]).map(i => `${i.name}×${r.ingredients[i.id]}`).join('・')}</Text></div><strong>{fmt(solution.recipeQuantities[r.id])} 個</strong></div>)}</div><div className="list-row total"><span>合計</span><strong>{fmt(solution.totalDishes)} 個</strong></div></Paper>
    <Paper p="lg" radius="lg" withBorder><Title order={2}>食材の消費数・残数</Title><Text size="sm" c="dimmed" mt="xs">食材を開くと在庫と消費の内訳を確認できます。</Text>
      <div className="balance-list">{ingredients.map(i => <details key={i.id}><summary><span>{i.icon} {i.name}</span><span>残り <strong>{fmt(solution.remainingIngredients[i.id])}</strong> 個</span></summary><dl>{[
        ['現在庫', input.inventory[i.id]], ['リクエスト数', solution.requestedIngredients[i.id]], ['合計在庫', BigInt(input.inventory[i.id]) + BigInt(solution.requestedIngredients[i.id])], ['消費数', solution.consumedIngredients[i.id]], ['残数', solution.remainingIngredients[i.id]],
      ].map(([label, n]) => <div key={String(label)}><dt>{label}</dt><dd>{typeof n === 'string' ? n : n.toLocaleString('ja-JP')} 個</dd></div>)}</dl></details>)}</div>
    </Paper>
  </section>;
}
