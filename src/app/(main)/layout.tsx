import { MainLayoutShell } from './MainLayoutShell';

export default function MainLayout(props: { children: React.ReactNode }) {
  return <MainLayoutShell>{props.children}</MainLayoutShell>;
}
