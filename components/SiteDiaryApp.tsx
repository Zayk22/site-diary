'use client';

import { useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { BottomTabs } from '@/components/BottomTabs';
import type { ScreenId } from '@/components/BottomTabs';
import { ReportPreviewPanel } from '@/components/ReportPreviewPanel';
import { SideRail } from '@/components/SideRail';
import { SiteDiaryProvider, useSiteDiary } from '@/components/SiteDiaryProvider';
import { EmptyState } from '@/components/SampleLoader';
import { LogEditor } from '@/components/LogEditor';
import { MaterialManager } from '@/components/MaterialManager';
import { SiteManager } from '@/components/SiteManager';
import { TapeStrip } from '@/components/TapeStrip';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';

function Placeholder({ title }: { title: string }) {
  return (
    <section aria-labelledby="screen-title">
      <h1 id="screen-title">{title}</h1>
      <p>Coming soon.</p>
    </section>
  );
}

function ScreenContent({
  screen,
  onSaved,
  onPreviewChange,
}: {
  screen: ScreenId;
  onSaved: () => void;
  onPreviewChange: (text: string) => void;
}) {
  switch (screen) {
    case 'log':
      return <LogEditor onSaved={onSaved} onPreviewChange={onPreviewChange} />;
    case 'history':
      return <Placeholder title="History" />;
    case 'materials':
      return <MaterialManager />;
    case 'report':
      return <Placeholder title="Report" />;
    case 'data':
      return <Placeholder title="Data" />;
  }
}

function Messages() {
  const { notice, clearNotice, corrupted, indexedDbAvailable, saveError } = useSiteDiary();
  return (
    <div>
      {notice ? (
        <Notice variant={notice.variant}>
          {notice.text}
          <Button block className="mt-3" onClick={clearNotice}>
            Close this message
          </Button>
        </Notice>
      ) : null}
      {corrupted ? (
        <Notice variant="warning">
          Your saved data could not be read, so the app started empty. The old data is left
          untouched until the next save.
        </Notice>
      ) : null}
      {saveError ? (
        <Notice variant="error">
          Your last change was not saved. It is only kept until you close this page. {saveError}
        </Notice>
      ) : null}
      {!indexedDbAvailable ? (
        <Notice variant="warning">
          Photos are not available on this device. You can still write logs without photos.
        </Notice>
      ) : null}
    </div>
  );
}

function Shell() {
  const [screen, setScreen] = useState<ScreenId>('log');
  const [managingSites, setManagingSites] = useState(false);
  // Report text for the preview column. The Log editor keeps it up to date while it is open.
  const [previewText, setPreviewText] = useState('');
  const { data, addSite, loadSample } = useSiteDiary();
  const noSites = data.sites.length === 0;
  const current = data.sites.find((s) => s.id === data.currentSiteId) ?? null;

  const siteName = noSites ? 'No site yet' : current ? current.name : 'None picked';
  const location = current ? current.location : '';

  // The site manager works with or without sites, so "Change site" is never a dead button.
  const showManager = managingSites;
  const showEmpty = noSites && !managingSites;

  // Shared by the bottom tabs and the side rail.
  const selectScreen = (id: ScreenId) => {
    setManagingSites(false);
    setScreen(id);
  };

  // The report preview shows on the Log screen and the first-run screen only.
  const showPreview = showEmpty || (!showManager && screen === 'log');
  // The Log and Materials screens have a pinned action bar, which needs extra room below.
  const hasActionBar =
    !showEmpty && !showManager && (screen === 'log' || screen === 'materials') && current !== null;
  const pageClass = ['page', showPreview ? 'page-has-preview' : '', hasActionBar ? 'page-with-action' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <div className="app-chrome">
        <AppHeader
          siteName={siteName}
          location={location}
          onChangeSite={() => setManagingSites(true)}
        />
        <TapeStrip />
      </div>
      <SideRail active={screen} noneActive={managingSites} onSelect={selectScreen} />
      <div className="app-body">
        <div className={pageClass}>
          <div className="page-messages">
            <Messages />
          </div>
          <div className="work-panel">
            <main>
              {showEmpty ? (
                <div className="first-run-card">
                  <EmptyState addSite={addSite} loadSample={loadSample} />
                </div>
              ) : showManager ? (
                <SiteManager onDone={() => setManagingSites(false)} />
              ) : (
                <ScreenContent
                  screen={screen}
                  onSaved={() => setScreen('report')}
                  onPreviewChange={setPreviewText}
                />
              )}
            </main>
          </div>
          {showPreview ? <ReportPreviewPanel text={previewText} /> : null}
        </div>
      </div>
      <BottomTabs active={screen} noneActive={managingSites} onSelect={selectScreen} />
    </>
  );
}

export function SiteDiaryApp() {
  return (
    <SiteDiaryProvider>
      <Shell />
    </SiteDiaryProvider>
  );
}
