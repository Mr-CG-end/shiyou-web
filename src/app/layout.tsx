import type { Metadata } from 'next';
import 'antd-mobile/es/global';
import '@/styles/global.css';
import { AntdMobileReact19Patch } from '@/components/providers/AntdMobileReact19Patch';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AppConfig } from '@/utils/AppConfig';

export const metadata: Metadata = {
  title: AppConfig.name,
  description: AppConfig.description,
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <AntdMobileReact19Patch />
        <QueryProvider>{props.children}</QueryProvider>
      </body>
    </html>
  );
}
