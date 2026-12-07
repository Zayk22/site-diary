'use client';

import { ChevronIcon } from '@/components/ui/Icons';

export interface AppHeaderProps {
  /** Text under "Site Diary". For example the site name, or "No site yet". */
  siteName: string;
  /** Shown under the site name when not empty. */
  location?: string;
  onChangeSite: () => void;
}

/** Black header: brand, "Change site" button, site name and location. */
export function AppHeader({ siteName, location, onChangeSite }: AppHeaderProps) {
  return (
    <header className="app-header on-dark">
      <div className="app-header-inner">
        <div className="app-header-top">
          <span className="app-brand">
            {/* Plain img: the site is a static export, so next/image is not used. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.svg" width={32} height={32} alt="" />
            <span>Site Diary</span>
          </span>
          <button type="button" className="header-btn" onClick={onChangeSite}>
            Change site
            <ChevronIcon />
          </button>
        </div>
        <p className="app-site-name">{siteName}</p>
        {location ? <p className="app-site-location">{location}</p> : null}
      </div>
    </header>
  );
}
