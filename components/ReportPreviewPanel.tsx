const BLANK_REPORT = [
  'DAILY SITE REPORT',
  'Site: -',
  'Date: -',
  'Weather: -',
  'Workers: -',
  'Work done: -',
  'Materials: -',
].join('\n');

export interface ReportPreviewPanelProps {
  /** Report text to show. When missing or empty, a blank report with dashes is shown. */
  text?: string;
}

/** Report preview for wide screens. CSS hides it below 1100px (display: none). */
export function ReportPreviewPanel({ text }: ReportPreviewPanelProps) {
  return (
    <section className="report-preview" aria-label="Report preview">
      <h2 className="report-preview-title">Report preview</h2>
      <pre className="report-preview-text">{text ? text : BLANK_REPORT}</pre>
      {text ? (
        <p className="report-preview-note">
          This is a preview. Empty parts show &quot;Not recorded&quot; here. The report you send
          leaves them out.
        </p>
      ) : null}
    </section>
  );
}
