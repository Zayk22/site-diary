'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { todayLocal } from '@/lib/date';
import { formatLongDate } from '@/lib/dateNames';
import { buildReport } from '@/lib/report';
import { sortDailyLogsNewestFirst, sortMaterialRequests } from '@/lib/sorting';
import { getPhoto } from '@/lib/storage/photoStore';
import type { DailyLog, Site } from '@/lib/types';
import { ReportStatus } from './ReportStatus';
import { SendButtons } from './SendButtons';
import {
  SENDER_MESSAGES,
  canShareFiles,
  copyReport,
  openInWhatsApp,
  shareReport,
} from './senderActions';

export interface ReportScreenProps {
  /** A log chosen on purpose (the History screen). Used when it belongs to the current site. */
  selectedLogId?: string | null;
  /** The log just saved, by date. Used when no id is given. */
  selectedLogDate?: string | null;
  /** The element beside the slip where the status panel is drawn (wide screens). */
  statusSlot: HTMLElement | null;
  /** Switches to the Log screen. */
  onGoToLog: () => void;
}

/** Which log the report is for: the chosen one, else today's, else the newest saved one. */
function pickLog(
  logs: DailyLog[],
  siteId: string,
  selectedLogId: string | null | undefined,
  selectedLogDate: string | null | undefined,
): DailyLog | undefined {
  const own = logs.filter((l) => l.siteId === siteId);
  if (selectedLogId) {
    const byId = own.find((l) => l.id === selectedLogId);
    if (byId) return byId;
  }
  if (selectedLogDate) {
    const byDate = own.find((l) => l.logDate === selectedLogDate);
    if (byDate) return byDate;
  }
  const today = todayLocal();
  return own.find((l) => l.logDate === today) ?? sortDailyLogsNewestFirst(own)[0];
}

export function ReportScreen(props: ReportScreenProps) {
  const { data } = useSiteDiary();
  const site = data.sites.find((s) => s.id === data.currentSiteId) ?? null;

  if (!site) {
    return (
      <section aria-labelledby="report-title">
        <h1 id="report-title">Report</h1>
        <p>No site is picked. Use the Change site button at the top to pick or add one.</p>
      </section>
    );
  }

  const log = pickLog(data.dailyLogs, site.id, props.selectedLogId, props.selectedLogDate);
  if (!log) {
    return (
      <section aria-labelledby="report-title">
        <h1 id="report-title">Report</h1>
        <p>There is no saved log yet. Write today&apos;s log first.</p>
        <Button variant="primary" block onClick={props.onGoToLog}>
          Go to the Log screen
        </Button>
      </section>
    );
  }

  return <ReportBody key={log.id} site={site} log={log} {...props} />;
}

/** Reads the log's photos from the Photo_Store as files. A photo that cannot be read is counted. */
async function loadPhotoFiles(ids: readonly string[]): Promise<{ files: File[]; missing: number }> {
  const files: File[] = [];
  let missing = 0;
  for (const id of ids) {
    try {
      const stored = await getPhoto(id);
      if (stored) {
        files.push(
          new File([stored.blob], `photo-${files.length + 1}.jpg`, {
            type: stored.blob.type || 'image/jpeg',
          }),
        );
      } else {
        missing += 1;
      }
    } catch {
      missing += 1;
    }
  }
  return { files, missing };
}

/** Whether this device can share files. One small test image stands in for the photos. */
function detectShareSupport(): boolean {
  if (typeof navigator === 'undefined') return false;
  return canShareFiles(navigator, [new File([''], 'photo.jpg', { type: 'image/jpeg' })]);
}

function ReportBody({
  site,
  log,
  statusSlot,
}: ReportScreenProps & { site: Site; log: DailyLog }) {
  const { data, showNotice } = useSiteDiary();
  const [manualAsk, setManualAsk] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [shareWorks] = useState<boolean>(detectShareSupport);
  const boxId = useId();
  const boxRef = useRef<HTMLTextAreaElement | null>(null);

  // The one text. The slip shows it and every send action sends it.
  const text = useMemo(
    () =>
      buildReport({
        siteName: site.name,
        logDate: log.logDate,
        weather: log.weather,
        workersPresent: log.workersPresent,
        workDone: log.workDone,
        problems: log.problems,
        photoCount: log.photoIds.length,
        openRequests: sortMaterialRequests(
          data.materialRequests.filter((r) => r.siteId === site.id && r.status !== 'delivered'),
        ),
      }),
    [site.id, site.name, log, data.materialRequests],
  );

  // When copying fails, the text box shows and takes focus, so it is selected and ready to copy.
  useEffect(() => {
    if (manualAsk > 0) boxRef.current?.focus();
  }, [manualAsk]);

  function toTop(): void {
    window.scrollTo(0, 0);
  }

  async function copy(): Promise<void> {
    const result = await copyReport(navigator, text);
    if (result.kind === 'copied') {
      showNotice({ variant: 'success', text: SENDER_MESSAGES.copied });
    } else {
      setManualAsk((n) => n + 1);
      showNotice({ variant: 'error', text: SENDER_MESSAGES.copyManual });
    }
    toTop();
  }

  function whatsApp(): void {
    const result = openInWhatsApp(text, (url) => {
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    showNotice(
      result.kind === 'opened'
        ? { variant: 'success', text: SENDER_MESSAGES.whatsappOpening }
        : { variant: 'error', text: SENDER_MESSAGES.whatsappFailed },
    );
    toTop();
  }

  async function share(): Promise<void> {
    setSharing(true);
    try {
      const { files, missing } = await loadPhotoFiles(log.photoIds);
      const result = await shareReport(navigator, text, files);
      const left =
        missing > 0
          ? ` ${missing} ${missing === 1 ? 'photo' : 'photos'} could not be read and ${
              missing === 1 ? 'was' : 'were'
            } left out.`
          : '';
      if (result.kind === 'shared') {
        showNotice({ variant: 'success', text: SENDER_MESSAGES.shared + left });
        toTop();
      } else if (result.kind === 'unsupported') {
        showNotice({ variant: 'warning', text: SENDER_MESSAGES.shareUnsupported });
        toTop();
      } else if (result.kind === 'failed') {
        showNotice({ variant: 'error', text: SENDER_MESSAGES.shareFailed });
        toTop();
      }
      // 'cancelled': the person closed the share sheet. Nothing changes and nothing is shown.
    } finally {
      setSharing(false);
    }
  }

  const buttons = (
    <SendButtons
      canShare={shareWorks}
      sharing={sharing}
      onWhatsApp={whatsApp}
      onCopy={() => void copy()}
      onShare={() => void share()}
    />
  );

  const photoCount = log.photoIds.length;

  return (
    <section className="report-screen" aria-labelledby="report-title">
      <h1 id="report-title">Daily report</h1>
      <p className="report-lead">This is exactly what will be sent.</p>
      <p className="small">
        {site.name}, {formatLongDate(log.logDate)}
      </p>

      {manualAsk > 0 ? (
        <div className="field">
          <label htmlFor={boxId} className="field-label">
            Report text
          </label>
          <textarea
            id={boxId}
            ref={boxRef}
            readOnly
            rows={10}
            value={text}
            onFocus={(event) => event.currentTarget.select()}
            className="field-control report-manual-box"
          />
        </div>
      ) : null}

      <div className="report-slip">
        <pre className="report-slip-text">{text}</pre>
      </div>

      <p className="report-photos">
        Photos in this log: <strong>{photoCount}</strong>
      </p>
      <p className="report-photos-note">
        {shareWorks ? SENDER_MESSAGES.photosShareAvailable : SENDER_MESSAGES.photosNotInWhatsApp}
      </p>

      {shareWorks ? null : <Notice variant="info">{SENDER_MESSAGES.shareUnsupported}</Notice>}

      <div className="action-bar report-action-bar">
        <div className="action-bar-inner">{buttons}</div>
      </div>

      {statusSlot
        ? createPortal(<ReportStatus log={log}>{buttons}</ReportStatus>, statusSlot)
        : null}
    </section>
  );
}
