"use server";

import { getTriageQueueSnapshot, type QueueSnapshot } from "@/lib/ai/triage-request-queue";

export async function getTriageQueueStatus(): Promise<QueueSnapshot> {
  return getTriageQueueSnapshot();
}
