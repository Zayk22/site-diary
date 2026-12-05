'use client';

import { NAV_ITEMS } from '@/components/BottomTabs';
import type { ScreenId } from '@/components/BottomTabs';

export interface SideRailProps {
  active: ScreenId;
  /** True while a screen other than the five destinations (the site manager) is open. */
  noneActive?: boolean;
  onSelect: (id: ScreenId) => void;
}

/**
 * Left navigation rail for wide screens (1100px and up). Same destinations as the
 * bottom tabs, from the same NAV_ITEMS list. CSS shows only one of the two navs at a
 * time, so only one is in the accessibility tree.
 */
export function SideRail({ active, noneActive = false, onSelect }: SideRailProps) {
  return (
    <nav aria-label="Main" className="rail on-dark">
      <ul className="rail-list">
        {NAV_ITEMS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="rail-item"
              aria-current={!noneActive && item.id === active ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="rail-note">Saved on this device</p>
    </nav>
  );
}
