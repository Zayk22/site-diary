'use client';

import { useRef, useState } from 'react';
import { describeLogDate } from '@/components/LogEditor/dateText';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { CameraIcon, CloudIcon, DashIcon, RainIcon, SunIcon } from '@/components/ui/Icons';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { todayLocal } from '@/lib/date';
import { filterLogsByDateSearch, sortDailyLogsNewestFirst } from '@/lib/sorting';
import type { DailyLog, Weather } from '@/lib/types';

export interface HistoryViewProps {
  /** Called with the Log_Date of the chosen log, so the app can open it in the Log editor. */
  onOpenLog: (logDate: string) => void;
}

function WeatherLine({ weather }: { weather: Weather | null }) {
  switch (weather) {
    case 'sunny':
      return (
        <>
          <SunIcon />
          <span>Sunny</span>
        </>
      );
    case 'cloudy':
      return (
        <>
          <CloudIcon />
          <span>Cloudy</span>
        </>
      );
    case 'rain':
      return (
        <>
          <RainIcon />
          <span>Rain</span>
        </>
      );
    case null:
      return (
        <>
          <DashIcon />
          <span>Weather not recorded</span>
        </>
      );
  }
}

function workersText(count: number | null): string {
  if (count === null) return 'Workers not recorded';
  return count === 1 ? '1 worker' : `${count} workers`;
}

function photosText(count: number): string {
  if (count === 0) return 'No photos';
  return count === 1 ? '1 photo' : `${count} photos`;
}

function LogCard({ log, onOpen }: { log: DailyLog; onOpen: (logDate: string) => void }) {
  const shown = describeLogDate(log.logDate);
  return (
    <li>
      <button type="button" className="history-card" onClick={() => onOpen(log.logDate)}>
        <span className="history-date">
          <span className="history-day">{shown.day}</span>
          <span className="history-date-text">
            <span className="history-weekday">{shown.weekday}</span>
            <span>{shown.monthYear}</span>
          </span>
        </span>
        <span className="history-facts">
          <span className="history-fact">
            <WeatherLine weather={log.weather} />
          </span>
          <span className="history-fact">{workersText(log.workersPresent)}</span>
          <span className="history-fact">
            <CameraIcon />
            <span>{photosText(log.photoIds.length)}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

/** The History screen: the logs of the current site, newest first, with a date search. */
export function HistoryView({ onOpenLog }: HistoryViewProps) {
  const { data } = useSiteDiary();
  const [search, setSearch] = useState('');
  const searchWrap = useRef<HTMLDivElement>(null);

  const site = data.sites.find((s) => s.id === data.currentSiteId) ?? null;
  if (!site) {
    return (
      <section aria-labelledby="history-title">
        <h1 id="history-title">History</h1>
        <p>No site is picked. Use the Change site button at the top to pick or add one.</p>
      </section>
    );
  }

  const siteLogs = sortDailyLogsNewestFirst(data.dailyLogs.filter((l) => l.siteId === site.id));
  const shownLogs = filterLogsByDateSearch(siteLogs, search);

  function clearSearch() {
    setSearch('');
    searchWrap.current?.querySelector('input')?.focus();
  }

  if (siteLogs.length === 0) {
    return (
      <section aria-labelledby="history-title">
        <h1 id="history-title">History</h1>
        <Notice variant="info">There are no logs yet.</Notice>
        <Button variant="primary" block onClick={() => onOpenLog(todayLocal())}>
          Start today&apos;s log
        </Button>
      </section>
    );
  }

  return (
    <section aria-labelledby="history-title" className="history-view">
      <h1 id="history-title">History</h1>

      <div ref={searchWrap}>
        <TextField
          label="Search by date"
          hint="Type a month, a day or part of a date, for example December or 2026-12."
          type="text"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <p className="history-count">
        {shownLogs.length} of {siteLogs.length} {siteLogs.length === 1 ? 'log' : 'logs'}
      </p>

      {shownLogs.length === 0 ? (
        <>
          <Notice variant="info">No logs match &quot;{search}&quot;.</Notice>
          <Button block onClick={clearSearch}>
            Clear search
          </Button>
        </>
      ) : (
        <ul className="history-list">
          {shownLogs.map((log) => (
            <LogCard key={log.id} log={log} onOpen={onOpenLog} />
          ))}
        </ul>
      )}
    </section>
  );
}
