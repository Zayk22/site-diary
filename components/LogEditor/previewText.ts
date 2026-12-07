// Interface helper for the live report preview. NOT part of lib/.
//
// The preview is NOT the exact report text. It differs in these ways only:
//   1. Every empty field gets a line "<Label>: Not recorded" in its normal place.
//      (Site, Date, Weather, Workers present, Work done, Problems, Photos.)
//      The real report leaves empty fields out, with their labels (Property 27).
//   2. When there are no open material requests, the preview ends with the
//      line "Materials needed: Not recorded". The real report leaves out the
//      whole materials section.
// Everything else is the output of buildReport, unchanged.
//
// The helper reads the real report and inserts the extra lines. It decides
// which fields are empty from the input, not by guessing from the text, so a
// work-done text that looks like a label cannot confuse it. If the real report
// does not look as expected, the real report is returned as it is.

import { formatLongDate } from '@/lib/dateNames';
import { buildReport, MATERIALS_HEADING, weatherText } from '@/lib/report';
import type { ReportInput } from '@/lib/report';

export const NOT_RECORDED = 'Not recorded';

interface FieldSpec {
  label: string;
  /** The value as the real report prints it, or null when the real report leaves it out. */
  value: string | null;
}

function fieldSpecs(input: ReportInput): FieldSpec[] {
  const text = (value: string): string | null => {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  };
  return [
    { label: 'Site', value: text(input.siteName) },
    { label: 'Date', value: text(formatLongDate(input.logDate)) },
    { label: 'Weather', value: input.weather === null ? null : text(weatherText(input.weather)) },
    {
      label: 'Workers present',
      value: input.workersPresent === null ? null : String(input.workersPresent),
    },
    { label: 'Work done', value: text(input.workDone) },
    { label: 'Problems', value: text(input.problems) },
    { label: 'Photos', value: input.photoCount > 0 ? String(input.photoCount) : null },
  ];
}

export function buildPreviewText(input: ReportInput): string {
  const report = buildReport(input);

  const lines: string[] = [];
  let position = 0;
  for (const spec of fieldSpecs(input)) {
    if (spec.value === null) {
      lines.push(`${spec.label}: ${NOT_RECORDED}`);
      continue;
    }
    const expected = `${spec.label}: ${spec.value}`;
    if (!report.startsWith(expected, position)) return report;
    lines.push(expected);
    position += expected.length + 1; // the line break after the field
  }

  const materials = report.slice(position).replace(/^\n+/, '');
  if (materials !== '' && !materials.startsWith(MATERIALS_HEADING)) return report;

  const materialsText = materials === '' ? `${MATERIALS_HEADING}: ${NOT_RECORDED}` : materials;
  return `${lines.join('\n')}\n\n${materialsText}`;
}
