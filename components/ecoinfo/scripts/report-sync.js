import { store } from "./ui.js";
import { api } from "./api.js";

let syncInProgress = null;

function buildReportFormData(report) {
  const formData = new FormData();
  for (const field of [
    "code",
    "wasteType",
    "severity",
    "landmark",
    "ward",
    "description",
    "reporterName",
    "reporterPhone",
    "anonymous",
    "lat",
    "lon",
    "occurredAt",
  ]) {
    formData.append(field, report[field] ?? "");
  }
  (Array.isArray(report.photos) ? report.photos : []).forEach((photo, index) => {
    formData.append(`photo${index}`, photo);
  });
  return formData;
}

async function syncQueue() {
  let synced = 0;
  let queue = store.get("report-queue", []);
  if (!Array.isArray(queue)) queue = [];

  while (queue.length) {
    const report = queue[0];
    const result = await api.createReport(buildReportFormData(report));
    const mine = store.get("my-reports", []);
    store.set(
      "my-reports",
      (Array.isArray(mine) ? mine : []).map((item) =>
        item.code === report.code
          ? {
              ...item,
              code: result.code,
              createdAt: result.createdAt || item.createdAt,
              status: result.status || "submitted",
              offline: false,
            }
          : item,
      ),
    );
    queue = queue.slice(1);
    store.set("report-queue", queue);
    synced += 1;
  }

  return { synced, remaining: queue.length };
}

export function syncQueuedReports() {
  if (!syncInProgress) {
    syncInProgress = syncQueue().finally(() => {
      syncInProgress = null;
    });
  }
  return syncInProgress;
}
