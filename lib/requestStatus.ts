// The order of a Material_Request's Status, one step at a time. Pure: no React, no browser.
//
// A move changes only the status. To save one, call updateMaterialRequest(data, id, { status }) from
// lib/appData.ts: it spreads the change onto the request and leaves every other field, the other
// requests and the array order as they were. There is no second code path for moves.
import type { RequestStatus } from "./types";

// Records, not if-chains: adding a status to RequestStatus will not compile until it is placed here.
const NEXT: Record<RequestStatus, RequestStatus | null> = {
  requested: "ordered",
  ordered: "delivered",
  delivered: null,
};

const PREVIOUS: Record<RequestStatus, RequestStatus | null> = {
  requested: null,
  ordered: "requested",
  delivered: "ordered",
};

/** The next step after this status, or null when the request is delivered. */
export function nextStatus(status: RequestStatus): RequestStatus | null {
  return NEXT[status];
}

/** The step before this status, or null when the request is still requested. */
export function previousStatus(status: RequestStatus): RequestStatus | null {
  return PREVIOUS[status];
}
