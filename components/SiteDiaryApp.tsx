'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { BottomTabs } from '@/components/BottomTabs';
import type { ScreenId } from '@/components/BottomTabs';
import { ReportPreviewPanel } from '@/components/ReportPreviewPanel';
import { SideRail } from '@/components/SideRail';
import { SiteDiaryProvider, useSiteDiary } from '@/components/SiteDiaryProvider';
import { STARTUP_MESSAGES } from '@/components/startupMessages';
import { EmptyState } from '@/components/SampleLoader';
import { ExportImport } from '@/components/ExportImport';
import { HistoryView } from '@/components/HistoryView';
import { LogEditor } from '@/components/LogEditor';
import { MaterialManager } from '@/components/MaterialManager';
import { ReportScreen } from '@/components/Report';
import { SiteManager } from '@/components/SiteManager';
import { TapeStrip } from '@/components/TapeStrip';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';

/** The log the Report screen was opened for. Cleared when the user picks a tab. */
interface ReportTarget {
  id: string;
  logDate: string;
}

function ScreenContent({
  screen,
  onSaved,
  onPreviewChange,
  reportTarget,
  statusSlot,
  onGoToLog,
  openLogDate,
  onOpenLog,
}: {
  screen: ScreenId;
  onSaved: (saved: ReportTarget) => void;
  onPreviewChange: (text: string) => void;
  reportTarget: ReportTarget | null;
  statusSlot: HTMLElement | null;
  onGoToLog: () => void;
  openLogDate: string | null;
  onOpenLog: (logDate: string) => void;
}) {
  switch (screen) {
    case 'log':
      return (
        <LogEditor
          onSaved={onSaved}
          onPreviewChange={onPreviewChange}
          initialDate={openLogDate ?? undefined}
        />
      );
    case 'history':
      return <HistoryView onOpenLog={onOpenLog} />;
    case 'materials':
      return <MaterialManager />;
    case 'report':
      return (
        <ReportScreen
          selectedLogId={reportTarget?.id ?? null}
          selectedLogDate={reportTarget?.logDate ?? null}
          statusSlot={statusSlot}
          onGoToLog={onGoToLog}
        />
      );
    case 'data':
      return <ExportImport />;
  }
}

/** At most this many start-up or save-failure Notices show at once. */
const MAX_PERSISTENT = 2;

function Messages({ onDownloadBackup }: { onDownloadBackup: (() => void) | null }) {
  const { notice, clearNotice, corrupted, indexedDbAvailable, saveError } = useSiteDiary();
  const [corruptedClosed, setCorruptedClosed] = useState(false);
  const [photosClosed, setPhotosClosed] = useState(false);

  // Priority order: a failed save, then unreadable data, then no photos.
  // Only the first two that apply show. The photo button explains itself when its Notice is hidden.
  const persistent: ReactNode[] = [];
  if (saveError) {
    persistent.push(
      <Notice key="save" variant="error">
        {STARTUP_MESSAGES.notSaved}
        <span className="notice-extra">{saveError}</span>
        {onDownloadBackup ? (
          <Button block variant="primary" className="mt-3" onClick={onDownloadBackup}>
            {STARTUP_MESSAGES.downloadButton}
          </Button>
        ) : null}
      </Notice>,
    );
  }
  if (corrupted && !corruptedClosed) {
    persistent.push(
      <Notice key="corrupted" variant="error">
        {STARTUP_MESSAGES.dataUnreadable}
        <Button block className="mt-3" onClick={() => setCorruptedClosed(true)}>
          {STARTUP_MESSAGES.closeButton}
        </Button>
      </Notice>,
    );
  }
  if (!indexedDbAvailable && !photosClosed) {
    persistent.push(
      <Notice key="photos" variant="warning">
        {STARTUP_MESSAGES.photosUnavailable}
        <Button block className="mt-3" onClick={() => setPhotosClosed(true)}>
          {STARTUP_MESSAGES.closeButton}
        </Button>
      </Notice>,
    );
  }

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
      {persistent.slice(0, MAX_PERSISTENT)}
    </div>
  );
}

function Shell() {
  const [screen, setScreen] = useState<ScreenId>('log');
  const [managingSites, setManagingSites] = useState(false);
  // Report text for the preview column. The Log editor keeps it up to date while it is open.
  const [previewText, setPreviewText] = useState('');
  // The log just saved, so "Save and see report" lands on that log.
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  // The date History asked the Log editor to open. Null means today.
  const [openLogDate, setOpenLogDate] = useState<string | null>(null);
  // Where the Report screen draws its status panel (the second column from 1100px).
  const [statusSlot, setStatusSlot] = useState<HTMLElement | null>(null);
  const { data, addSite, loadSample } = useSiteDiary();
  const noSites = data.sites.length === 0;
  const current = data.sites.find((s) => s.id === data.currentSiteId) ?? null;

  const siteName = noSites ? 'No site yet' : current ? current.name : 'None picked';
  const location = current ? current.location : '';

  // The site manager works with or without sites, so "Change site" is never a dead button.
  const showManager = managingSites;
  // The Data screen stays open with no sites, so a backup can be restored on a new device.
  const showEmpty = noSites && !managingSites && screen !== 'data';

  // Shared by the bottom tabs and the side rail.
  const selectScreen = (id: ScreenId) => {
    setManagingSites(false);
    setReportTarget(null);
    setOpenLogDate(null);
    setScreen(id);
  };

  // History opens a chosen log in the Log editor. The nav then shows Log.
  const openLogFromHistory = (logDate: string) => {
    setReportTarget(null);
    setOpenLogDate(logDate);
    setScreen('log');
  };

  // The report preview shows on the Log screen and the first-run screen only.
  const showPreview = showEmpty || (!showManager && screen === 'log');
  // The Log and Materials screens have a pinned action bar, which needs extra room below.
  const hasActionBar =
    !showEmpty && !showManager && (screen === 'log' || screen === 'materials') && current !== null;
  // The Report screen has two columns from 1100px (slip and status panel) and a taller
  // pinned bar (two rows of buttons) below that. The bar only shows when there is a log.
  const showReport = !showEmpty && !showManager && screen === 'report';
  const reportHasLog =
    showReport && current !== null && data.dailyLogs.some((l) => l.siteId === current.id);
  const pageClass = [
    'page',
    showPreview || showReport ? 'page-has-preview' : '',
    hasActionBar || reportHasLog ? 'page-with-action' : '',
    reportHasLog ? 'page-with-action-tall' : '',
  ]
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
            <Messages
              onDownloadBackup={
                screen === 'data' && !managingSites ? null : () => selectScreen('data')
              }
            />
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
                  onSaved={(saved) => {
                    setReportTarget(saved);
                    setScreen('report');
                  }}
                  onPreviewChange={setPreviewText}
                  reportTarget={reportTarget}
                  statusSlot={statusSlot}
                  onGoToLog={() => selectScreen('log')}
                  openLogDate={openLogDate}
                  onOpenLog={openLogFromHistory}
                />
              )}
            </main>
          </div>
          {showPreview ? <ReportPreviewPanel text={previewText} /> : null}
          {showReport ? <div className="report-status-slot" ref={setStatusSlot} /> : null}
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
