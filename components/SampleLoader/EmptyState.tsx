'use client';

import type { OpResult } from '@/components/SiteDiaryProvider';
import { SiteForm } from '@/components/SiteManager/SiteForm';
import { TryItButton } from './SampleLoader';

export interface EmptyStateProps {
  addSite: (input: { name: string; location: string }) => OpResult;
  loadSample: () => unknown;
}

/** Shown while no site exists. Takes everything by props, so it renders on its own. */
export function EmptyState({ addSite, loadSample }: EmptyStateProps) {
  return (
    <section aria-labelledby="empty-title">
      <h1 id="empty-title">Start your site diary</h1>
      <p>Add the site you are working on, or look around with made-up data first.</p>
      <SiteForm submitLabel="Add site" clearOnSuccess onSubmit={addSite} />
      <p className="or-rule">or</p>
      <TryItButton onTryIt={() => void loadSample()} />
      <p className="small" style={{ marginTop: 16 }}>
        Everything stays on this device. No account, no signal needed after loading.
      </p>
    </section>
  );
}
