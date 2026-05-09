import { MainBottomNav } from './_components/MainBottomNav';

export default function MainLayout(props: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-sy-bg">
      <main className="flex flex-1 flex-col pb-[calc(96px+env(safe-area-inset-bottom))]">
        {props.children}
      </main>
      <MainBottomNav />
    </div>
  );
}
