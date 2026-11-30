'use client';
import { useState } from 'react';
import { Alert, Badge, Button, Container, Group, Paper, Text, Title, useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
import { ingredients } from '../constants/ingredients';
import { QuantityInput } from '../components/QuantityInput';
import { OptimizationResults } from '../components/OptimizationResults';
import { parseQuantity } from '../features/optimization/validator';
import { useOptimization } from '../hooks/useOptimization';
import type { IngredientId, IngredientQuantities, OptimizationInput } from '../types/cooking';
const empty = () => Object.fromEntries(ingredients.map(i => [i.id, '0'])) as Record<IngredientId, string>;
export default function Home() {
  const [values, setValues] = useState(empty), [limit, setLimit] = useState('0');
  const [calculatedInput, setCalculatedInput] = useState<OptimizationInput | null>(null);
  const { setColorScheme } = useMantineColorScheme();
  const colorScheme = useComputedColorScheme('light', { getInitialValueInEffect: true });
  const { result, busy, error, run, snapshot, canLoadMore } = useOptimization();
  const valid = ingredients.every(i => parseQuantity(values[i.id]) !== null) && parseQuantity(limit) !== null && Number(limit) <= 50;
  const input: OptimizationInput = { inventory: Object.fromEntries(ingredients.map(i => [i.id, Number(values[i.id])])) as IngredientQuantities, requestLimit: Number(limit) };
  const stale = !valid || JSON.stringify(input) !== snapshot;
  function calculate() { setCalculatedInput(structuredClone(input)); void run(input); }
  return <Container size={880} py="xl">
    <header><Group justify="space-between" gap="xs"><span className="brand">COOKING PLANNER</span><Button variant="subtle" color="gray" size="compact-md" onClick={() => setColorScheme(colorScheme === 'dark' ? 'light' : 'dark')}>{colorScheme === 'dark' ? 'ライトモード' : 'ダークモード'}</Button></Group>
      <Badge color="teal" variant="light" mt="xl">食材を、もっと上手に。</Badge><Title order={1} mt="md">料理と食材の最適化</Title><Text c="dimmed" mt="sm">今ある食材とリクエスト枠から、<br className="mobile-break" />いちばん多く作れる組み合わせを見つけます。</Text></header>
    <main><form onSubmit={e => { e.preventDefault(); if (valid && !busy) calculate(); }}>
      <Paper p="lg" radius="lg" withBorder mt="xl"><Group justify="space-between" align="center"><Title order={2}>食材の在庫</Title><Button variant="subtle" color="gray" onClick={() => setValues(empty())}>在庫をすべて0に戻す</Button></Group><Text size="sm" c="dimmed" mt="xs">現在持っている食材の数を入力してください。</Text>
        {(['main', 'common'] as const).map(category => <section key={category} className="inventory-group"><Title order={3}>{category === 'main' ? '主食材' : '共通食材'}</Title><div className="inventory-grid">{ingredients.filter(i => i.category === category).map(i => <QuantityInput key={i.id} label={i.name} icon={i.icon} value={values[i.id]} onChange={v => setValues(old => ({ ...old, [i.id]: v }))} />)}</div></section>)}
      </Paper>
      <Paper p="lg" radius="lg" withBorder mt="md"><Title order={2}>残りのリクエスト可能数</Title><Text size="sm" c="dimmed" mt="xs" mb="md">全食材の合計で最大50個。使い切る必要はありません。</Text><div className="request-control"><QuantityInput label="リクエスト可能数" value={limit} max={50} onChange={setLimit} /></div></Paper>
      <Button type="submit" color="teal" size="lg" fullWidth radius="md" mt="lg" loading={busy} disabled={!valid} className="calculate">{busy ? '最適な組み合わせを計算中…' : '最適な組み合わせを計算'}</Button>
      <Text ta="center" size="sm" c="dimmed" mt="sm">計算はブラウザ内で完結します。再読み込みで入力はリセットされます。</Text>
    </form>
    <div role="status" aria-live="polite">{busy && <Text ta="center" mt="md">料理の最大数と、最小限のリクエストを確認しています。</Text>}{error && <Alert color="red" title="計算を完了できませんでした" mt="lg">{error}</Alert>}</div>
    {result && calculatedInput && <OptimizationResults key={snapshot} result={result} input={calculatedInput} stale={stale} busy={busy} canLoadMore={canLoadMore} more={() => void run(calculatedInput, true)} />}
    {!result && !busy && !error && <div className="empty-state"><span aria-hidden="true">🍽️</span><Text fw={600} mt="sm">食材を入力して、料理の計画を立てましょう</Text><Text size="sm" c="dimmed" mt="xs">結果には作成数・リクエストする食材・残数が表示されます。</Text></div>}
    </main><footer>料理数を最大化し、その中でリクエスト数を最小化します。<br />リクエストした食材をすべて取得できる前提で計算します。</footer>
  </Container>;
}
