'use client';

import type { ReactNode } from 'react';
import {
  DataIcon,
  HistoryIcon,
  LogIcon,
  MaterialsIcon,
  ReportIcon,
} from '@/components/ui/Icons';

export type ScreenId = 'log' | 'history' | 'materials' | 'report' | 'data';

/** The five destinations. Shared by the bottom tabs and the desktop side rail. */
export const NAV_ITEMS: ReadonlyArray<{ id: ScreenId; label: string; icon: ReactNode }> = [
  { id: 'log', label: 'Log', icon: <LogIcon /> },
  { id: 'history', label: 'History', icon: <HistoryIcon /> },
  { id: 'materials', label: 'Materials', icon: <MaterialsIcon /> },
  { id: 'report', label: 'Report', icon: <ReportIcon /> },
  { id: 'data', label: 'Data', icon: <DataIcon /> },
];

export interface BottomTabsProps {
  active: ScreenId;
  /** True while a screen other than the five tabs (the site manager) is open. */
  noneActive?: boolean;
  onSelect: (id: ScreenId) => void;
}

/** One row of five equal tabs, 68px high. */
export function BottomTabs({ active, noneActive = false, onSelect }: BottomTabsProps) {
  return (
    <nav aria-label="Main" className="tabs on-dark">
      <ul className="tabs-list">
        {NAV_ITEMS.map((tab) => (
          <li key={tab.id}>
            <button
              type="button"
              className="tab"
              aria-current={!noneActive && tab.id === active ? 'page' : undefined}
              onClick={() => onSelect(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
