import fc from "fast-check";
import type { ReportInput } from "@/lib/report";
import type { DailyLog, MaterialRequest, Site } from "@/lib/types";
import {
  dailyLogArb,
  materialRequestsForSiteArb,
  siteArb,
  whitespaceOnlyArb,
} from "./arbitraries";

export interface ReportCase {
  site: Site;
  log: DailyLog;
  requests: MaterialRequest[];
}

/** A site, one of its logs (problems sometimes blank) and its requests of any status. */
export const reportCaseArb: fc.Arbitrary<ReportCase> = siteArb.chain((site) =>
  fc.record({
    site: fc.constant(site),
    log: fc
      .tuple(dailyLogArb(fc.constant(site.id)), fc.option(whitespaceOnlyArb, { nil: null }))
      .map(([log, blank]) => (blank === null ? log : { ...log, problems: blank })),
    requests: materialRequestsForSiteArb(site.id, 10),
  }),
);

export function toReportInput(c: ReportCase): ReportInput {
  return {
    siteName: c.site.name,
    logDate: c.log.logDate,
    weather: c.log.weather,
    workersPresent: c.log.workersPresent,
    workDone: c.log.workDone,
    problems: c.log.problems,
    photoCount: c.log.photoIds.length,
    openRequests: c.requests,
  };
}

export const linesOf = (text: string): string[] => text.split("\n");

/** Materials item lines: they start with "- ". No other report line does. */
export const materialLines = (text: string): string[] =>
  linesOf(text).filter((line) => line.startsWith("- "));
