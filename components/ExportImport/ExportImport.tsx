'use client';

import { useEffect, useRef, useState } from 'react';
import { useSiteDiary } from '@/components/SiteDiaryProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useOfflineStatus } from '@/components/offlineStatus';
import { CheckIcon, DashIcon, DataIcon, UploadIcon } from '@/components/ui/Icons';
import { todayLocal } from '@/lib/date';
import { lastBackupLine, readLastBackup, writeLastBackup } from '@/lib/lastBackup';
import { exportAppData, importAppData } from '@/lib/storage/textStore';
import type { TextStorage } from '@/lib/storage/textStore';
import type { AppData } from '@/lib/types';

/** The browser's local storage, or null when it is turned off. Never throws. */
function browserStorage(): TextStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function scrollToTop(): void {
  window.scrollTo(0, 0);
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "2 sites, 14 logs and 5 material requests". */
function describe(data: AppData): string {
  return `${count(data.sites.length, 'site', 'sites')}, ${count(
    data.dailyLogs.length,
    'log',
    'logs',
  )} and ${count(data.materialRequests.length, 'material request', 'material requests')}`;
}

/** Starts a file download in the browser. Returns false if the browser cannot do it. */
function startDownload(text: string, fileName: string): boolean {
  try {
    if (typeof Blob === 'undefined' || typeof URL === 'undefined') return false;
    if (typeof URL.createObjectURL !== 'function') return false;
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // Give the browser a moment to start the download before the address is freed.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('The file could not be read as text.'));
    };
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsText(file);
  });
}

interface PendingRestore {
  data: AppData;
  fileName: string;
}

/** The Data screen: download a backup, restore from a backup. No network. */
export function ExportImport() {
  const { data, replaceAllData, showNotice } = useSiteDiary();
  const offline = useOfflineStatus();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingRestore | null>(null);
  // Set when the download could not start. The person can copy the text by hand.
  const [fallbackText, setFallbackText] = useState<string | null>(null);
  // Date of the last backup download. Read after the first render, because storage is not
  // there while the page is built.
  const [lastBackup, setLastBackup] = useState<string | null>(null);

  useEffect(() => {
    setLastBackup(readLastBackup(browserStorage()));
  }, []);

  const noSites = data.sites.length === 0;

  function notify(variant: 'success' | 'error', text: string) {
    showNotice({ variant, text });
    scrollToTop();
  }

  function download() {
    const text = exportAppData(data);
    const today = todayLocal();
    const fileName = `site-diary-backup-${today}.json`;
    if (startDownload(text, fileName)) {
      setFallbackText(null);
      // A failed write is silent. The download itself worked.
      if (writeLastBackup(browserStorage(), today)) setLastBackup(today);
      notify('success', `Your backup is saved as ${fileName}. Photos are not in it.`);
    } else {
      setFallbackText(text);
      notify(
        'error',
        'Your browser could not start the download. The backup text is shown below. Copy it and keep it in a safe place.',
      );
    }
  }

  async function onFileChosen(file: File | undefined) {
    if (!file) return;
    let text: string;
    try {
      text = await readFileText(file);
    } catch {
      notify('error', `The file ${file.name} could not be read. Your data is not changed.`);
      return;
    }
    const checked = importAppData(text);
    if (!checked.ok) {
      notify(
        'error',
        `The file ${file.name} cannot be used. ${checked.reason} Your data is not changed.`,
      );
      return;
    }
    setPending({ data: checked.data, fileName: file.name });
  }

  function confirmRestore() {
    if (!pending) return;
    const restored = pending.data;
    setPending(null);
    const result = replaceAllData(restored);
    if (result.ok) {
      setFallbackText(null);
      notify(
        'success',
        `Restored ${describe(restored)}. Photos were not restored. Earlier photos may show "Photo missing".`,
      );
    } else {
      // The shell's "not saved" Notice already says this and gives the reason.
      // No second message here. Scroll up so the person sees it.
      scrollToTop();
    }
  }

  return (
    <section aria-labelledby="data-title" className="data-screen">
      <h1 id="data-title">Your data</h1>

      <div className="card">
        <h2>What a backup holds</h2>
        <p>
          A backup file holds your sites, daily logs and material requests. It is text only.
        </p>
        <p className="data-photos-line">
          Photos are not included in the backup file. Your photos stay only on this device, in
          this browser.
        </p>
        <p className="data-last-line">
          There is no account. The app never uploads your data. It only leaves this device when
          you choose to send or share it.
        </p>
        <p className="offline-line">
          {offline === 'ready' ? <CheckIcon /> : <DashIcon />}
          <span>
            {offline === 'ready'
              ? 'Ready to work offline'
              : offline === 'unsupported'
                ? 'Offline use is not supported in this browser.'
                : 'Not ready for offline use yet. Open the app once while you have a signal.'}
          </span>
        </p>
      </div>

      <div className="card">
        <h2>Download a backup</h2>
        <p>
          {noSites
            ? 'There is nothing to back up yet. Add a site first.'
            : `The backup will hold ${describe(data)}.`}
        </p>
        <Button
          variant="primary"
          block
          disabled={noSites}
          disabledWord="Nothing to back up yet"
          onClick={download}
        >
          <span className="photo-add-label">
            <DataIcon />
            Download backup
          </span>
        </Button>
        <p className="last-backup-line">{lastBackupLine(lastBackup)}</p>
        {fallbackText !== null ? (
          <div className="data-fallback">
            <label htmlFor="backup-text" className="field-label">
              Backup text
            </label>
            <p className="field-hint">
              Copy all of this text and paste it into a note or an email to yourself. Save it
              with a name that ends in .json.
            </p>
            <textarea
              id="backup-text"
              className="field-control data-fallback-text"
              readOnly
              value={fallbackText}
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
        ) : null}
      </div>

      <div className="card">
        <h2>Restore from a backup</h2>
        <p>
          Pick a backup file. Your sites, logs and requests on this device will be replaced by
          the ones in the file. You will be asked to confirm first.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="data-file-input"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            // Reset so the same file can be chosen again.
            const done = onFileChosen(file);
            void done.finally(() => {
              input.value = '';
            });
          }}
        />
        <Button block onClick={() => fileInput.current?.click()}>
          <span className="photo-add-label">
            <UploadIcon />
            Restore from backup
          </span>
        </Button>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title="Replace your data?"
        confirmLabel="Replace my data"
        danger
        onCancel={() => setPending(null)}
        onConfirm={confirmRestore}
      >
        {pending ? (
          <>
            <p className="data-wrap">
              The file {pending.fileName} has {describe(pending.data)}.
            </p>
            <p>
              All the data now on this device will be replaced: {describe(data)}. This cannot be
              undone. To be safe, download a backup first.
            </p>
            <p>Photos are not part of a backup. They are not changed.</p>
          </>
        ) : null}
      </ConfirmDialog>
    </section>
  );
}
