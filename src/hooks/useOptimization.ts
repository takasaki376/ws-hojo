'use client';
import { useEffect, useRef, useState } from 'react';
import type { GLPK } from 'glpk.js';
import { Optimizer } from '../features/optimization/optimizer';
import type { OptimizationInput, OptimizationResult } from '../types/cooking';
import { TIMEOUT_MS } from '../constants/optimization';
export function useOptimization() {
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const solver = useRef<GLPK | null>(null), optimizer = useRef<Optimizer | null>(null);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const snapshot = useRef('');
  const stop = () => { generation.current++; clearTimeout(timer.current); solver.current?.terminate(); solver.current = null; optimizer.current = null; };
  useEffect(() => () => { generation.current++; clearTimeout(timer.current); solver.current?.terminate(); }, []);
  async function run(input: OptimizationInput, more = false) {
    if (more && !optimizer.current) return;
    if (!more) { stop(); setResult(null); snapshot.current = JSON.stringify(input); }
    const id = generation.current;
    setBusy(true); setError('');
    timer.current = setTimeout(() => { if (generation.current === id) { stop(); setBusy(false); setError('計算が30秒を超えたため中止しました。再計算してください。'); } }, TIMEOUT_MS);
    try {
      if (!more) {
        const { default: createGLPK } = await import('glpk.js');
        const g = await createGLPK();
        if (generation.current !== id) { g.terminate(); return; }
        solver.current = g; optimizer.current = new Optimizer(g);
      }
      const next = more ? await optimizer.current!.more() : await optimizer.current!.start(input);
      if (generation.current === id) setResult(next);
    } catch (e) {
      if (generation.current === id) { setError(e instanceof Error ? e.message : '計算中にエラーが発生しました。'); stop(); setBusy(false); }
    } finally { if (generation.current === id) { clearTimeout(timer.current); setBusy(false); } }
  }
  return { result, busy, error, run, snapshot: snapshot.current, canLoadMore: !!optimizer.current };
}
