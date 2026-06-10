'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import {
  readCurrentSchoolPreference,
  saveCurrentSchoolPreference,
} from '@/libs/school/current-school';
import type { CurrentSchoolPreference } from '@/libs/school/current-school';

type CurrentSchoolContextValue = {
  currentSchool: CurrentSchoolPreference | null;
  isSchoolReady: boolean;
  updateCurrentSchool: (preference: CurrentSchoolPreference) => void;
};

const CurrentSchoolContext = createContext<CurrentSchoolContextValue | null>(null);

export function CurrentSchoolProvider(props: { children: React.ReactNode }) {
  const [currentSchool, setCurrentSchool] = useState<CurrentSchoolPreference | null>(null);
  const [isSchoolReady, setSchoolReady] = useState(false);

  useEffect(() => {
    setCurrentSchool(readCurrentSchoolPreference(window.localStorage));
    setSchoolReady(true);
  }, []);

  const updateCurrentSchool = (preference: CurrentSchoolPreference): void => {
    setCurrentSchool(preference);
    saveCurrentSchoolPreference(window.localStorage, preference);
  };

  return (
    <CurrentSchoolContext value={{ currentSchool, isSchoolReady, updateCurrentSchool }}>
      {props.children}
    </CurrentSchoolContext>
  );
}

export function useCurrentSchool(): CurrentSchoolContextValue {
  const context = useContext(CurrentSchoolContext);
  if (!context) {
    throw new Error('useCurrentSchool must be used within CurrentSchoolProvider');
  }
  return context;
}
