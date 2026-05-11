'use client';

import { createContext, useContext, useState } from 'react';
import { defaultXinxiangUniversityId } from '@/content/mock/xinxiang-universities';

type HomeLocationContextValue = {
  selectedUniversityId: string;
  setSelectedUniversityId: (id: string) => void;
};

const HomeLocationContext = createContext<HomeLocationContextValue | null>(null);

export function HomeLocationProvider(props: { children: React.ReactNode }) {
  const [selectedUniversityId, setSelectedUniversityId] = useState<string>(
    defaultXinxiangUniversityId,
  );

  return (
    <HomeLocationContext value={{ selectedUniversityId, setSelectedUniversityId }}>
      {props.children}
    </HomeLocationContext>
  );
}

export function useHomeLocation(): HomeLocationContextValue {
  const ctx = useContext(HomeLocationContext);
  if (!ctx) {
    throw new Error('useHomeLocation must be used within HomeLocationProvider');
  }
  return ctx;
}
