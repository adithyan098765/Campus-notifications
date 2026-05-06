export interface Notification {
  ID: string;
  Type: "Placement" | "Result" | "Event";
  Message: string;
  Timestamp: string;
}

export interface ScoredNotification extends Notification {
  score: number;
}

export const TYPE_WEIGHT: Record<string, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

const HALF_LIFE_MS = 3600 * 1000; // 1 hour

export function recencyScore(timestamp: string): number {
  const dt = new Date(timestamp.replace(" ", "T") + (timestamp.includes("Z") ? "" : "Z"));
  const ageMs = Math.max(0, Date.now() - dt.getTime());
  return Math.pow(2, -ageMs / HALF_LIFE_MS);
}

export function priorityScore(notification: Notification): number {
  const weight = TYPE_WEIGHT[notification.Type] ?? 1;
  return weight * recencyScore(notification.Timestamp);
}

/** Return top-N notifications by priority score using a min-heap approach */
export function getTopN(notifications: Notification[], n: number): ScoredNotification[] {
  const scored: ScoredNotification[] = notifications.map((notif) => ({
    ...notif,
    score: priorityScore(notif),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, n);
}

export function formatTimestamp(ts: string): string {
  const dt = new Date(ts.replace(" ", "T") + (ts.includes("Z") ? "" : "Z"));
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(ts: string): string {
  const dt = new Date(ts.replace(" ", "T") + (ts.includes("Z") ? "" : "Z"));
  const diffMs = Date.now() - dt.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.floor(diffHrs / 24)}d ago`;
}

// ── API ───────────────────────────────────────────────────────────────────────
const API_BASE = "http://20.207.122.201/evaluation-service/notifications";
const TOKEN = import.meta.env.VITE_API_TOKEN || "";

export async function fetchNotifications(
  limit = 100,
  page = 1,
  notification_type?: string
): Promise<{ notifications: Notification[]; source: "api" | "sample" }> {
  let url = `${API_BASE}?limit=${limit}&page=${page}`;
  if (notification_type && notification_type !== "All")
    url += `&notification_type=${notification_type}`;

  const headers: HeadersInit = {};
  if (TOKEN) headers["Authorization"] = `Bearer ${TOKEN}`;

  try {
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { notifications: data.notifications ?? [], source: "api" };
  } catch {
    return { notifications: sampleData(), source: "sample" };
  }
}

function sampleData(): Notification[] {
  const now = Date.now();
  const fmt = (ms: number) =>
    new Date(ms).toISOString().replace("T", " ").substring(0, 19);
  return [
    { ID: "s-001", Type: "Placement", Message: "Amazon SDE hiring drive – register by tomorrow", Timestamp: fmt(now - 5 * 60000) },
    { ID: "s-002", Type: "Result",    Message: "Mid-semester exam results published",             Timestamp: fmt(now - 20 * 60000) },
    { ID: "s-003", Type: "Placement", Message: "Google internship applications open",             Timestamp: fmt(now - 35 * 60000) },
    { ID: "s-004", Type: "Event",     Message: "Annual cultural fest – Day 1 begins at 5 PM",    Timestamp: fmt(now - 50 * 60000) },
    { ID: "s-005", Type: "Placement", Message: "Infosys walk-in interview – Hall B",             Timestamp: fmt(now - 65 * 60000) },
    { ID: "s-006", Type: "Result",    Message: "Supplementary exam schedule released",           Timestamp: fmt(now - 80 * 60000) },
    { ID: "s-007", Type: "Event",     Message: "Guest lecture: AI in Healthcare – Auditorium",  Timestamp: fmt(now - 95 * 60000) },
    { ID: "s-008", Type: "Placement", Message: "TCS NQT registration portal open",              Timestamp: fmt(now - 110 * 60000) },
    { ID: "s-009", Type: "Result",    Message: "End-semester timetable posted",                  Timestamp: fmt(now - 125 * 60000) },
    { ID: "s-010", Type: "Event",     Message: "Sports day registration closes tonight",         Timestamp: fmt(now - 140 * 60000) },
    { ID: "s-011", Type: "Placement", Message: "Microsoft campus placement – shortlist out",    Timestamp: fmt(now - 155 * 60000) },
    { ID: "s-012", Type: "Result",    Message: "Internal assessment marks updated",              Timestamp: fmt(now - 170 * 60000) },
    { ID: "s-013", Type: "Event",     Message: "Farewell ceremony for final year batch",        Timestamp: fmt(now - 185 * 60000) },
    { ID: "s-014", Type: "Placement", Message: "Wipro Elite hiring – apply via portal",         Timestamp: fmt(now - 200 * 60000) },
    { ID: "s-015", Type: "Result",    Message: "GPA correction request window opens",           Timestamp: fmt(now - 215 * 60000) },
    { ID: "s-016", Type: "Event",     Message: "Annual hackathon – team registration open",     Timestamp: fmt(now - 230 * 60000) },
    { ID: "s-017", Type: "Placement", Message: "Deloitte consulting drive – eligibility check", Timestamp: fmt(now - 245 * 60000) },
    { ID: "s-018", Type: "Result",    Message: "Project viva marks uploaded",                   Timestamp: fmt(now - 260 * 60000) },
    { ID: "s-019", Type: "Event",     Message: "Tech symposium – paper submission deadline",    Timestamp: fmt(now - 275 * 60000) },
    { ID: "s-020", Type: "Placement", Message: "Cognizant GenC Elevate – aptitude test link",  Timestamp: fmt(now - 290 * 60000) },
  ];
}
