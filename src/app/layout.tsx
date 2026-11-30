import '@mantine/core/styles.css';
import './globals.css';
import { Providers } from '../components/Providers';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: '料理と食材の最適化 | Cooking Planner', description: '食材在庫とリクエスト枠から、作れる料理の最大数と最適な組み合わせを計算します。' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>;
}
