import type { Metadata } from 'next';
import 'antd-mobile/es/global';
import '@/styles/global.css';
import { AppConfig } from '@/utils/AppConfig';

export const metadata: Metadata = {
  title: AppConfig.name,
  description: AppConfig.description,
};

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-stone-50 text-zinc-950 antialiased">{props.children}</body>
    </html>
  );
}
