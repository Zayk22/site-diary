import type { ReactNode } from 'react';
import { CheckIcon, DashIcon } from '@/components/ui/Icons';
import type { DailyLog } from '@/lib/types';

function Row({ label, recorded }: { label: string; recorded: boolean }) {
  return (
    <li className="status-row">
      <span className="status-row-icon">{recorded ? <CheckIcon /> : <DashIcon />}</span>
      <span className="status-row-label">{label}</span>
      <span className="status-row-word">{recorded ? 'Recorded' : 'Not recorded'}</span>
    </li>
  );
}

/**
 * The status panel for wide screens: a checklist from the log, then the send
 * buttons. CSS hides the panel below 1100px (display: none).
 */
export function ReportStatus({ log, children }: { log: DailyLog; children: ReactNode }) {
  return (
    <section className="report-status" aria-labelledby="report-status-title">
      <h2 id="report-status-title" className="report-status-title">
        Report status
      </h2>
      <ul className="status-list">
        <Row label="Weather" recorded={log.weather !== null} />
        <Row label="Workers" recorded={log.workersPresent !== null} />
        <Row label="Work done" recorded={log.workDone.trim() !== ''} />
        <Row label="Photos" recorded={log.photoIds.length > 0} />
      </ul>
      {children}
    </section>
  );
}
