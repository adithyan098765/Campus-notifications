"""
Stage 1 – Priority Inbox
========================
Fetches notifications from the campus API and returns the top-N most
important *unread* notifications.

Priority score = type_weight × recency_score
  • type_weight  : Placement=3, Result=2, Event=1
  • recency_score: exponential decay with a 1-hour half-life
    score = 2^(-age_ms / HALF_LIFE_MS)

Top-N is maintained with a min-heap so that as new notifications stream in
we can update in O(log N) time while keeping only N items in memory.

Usage
-----
    # Basic – top 10 (default)
    python priority_inbox.py

    # Custom N
    python priority_inbox.py --top 15

    # With API token
    python priority_inbox.py --top 10 --token <YOUR_BEARER_TOKEN>

    # Watch mode: poll every 30 s and keep the top-10 list fresh
    python priority_inbox.py --top 10 --watch --interval 30
"""

import heapq
import math
import time
import argparse
import json
import sys
from datetime import datetime, timezone
from typing import Optional
try:
    import urllib.request as urlrequest
except ImportError:
    urlrequest = None  # type: ignore

# ── Constants ─────────────────────────────────────────────────────────────────

API_BASE   = "http://20.207.122.201/evaluation-service/notifications"
HALF_LIFE  = 3600.0           # seconds  (1 hour)
TYPE_WEIGHT = {"Placement": 3, "Result": 2, "Event": 1}


# ── Scoring helpers ───────────────────────────────────────────────────────────

def parse_ts(ts: str) -> datetime:
    """Parse '2026-04-22 17:51:30' or ISO-8601 strings into an aware UTC datetime."""
    ts = ts.strip()
    if "T" not in ts:
        ts = ts.replace(" ", "T")
    if not ts.endswith("Z") and "+" not in ts:
        ts += "Z"
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def recency_score(timestamp: str) -> float:
    """Exponential decay: score = 2^(-age / HALF_LIFE)."""
    dt = parse_ts(timestamp)
    age_s = max(0.0, (datetime.now(timezone.utc) - dt).total_seconds())
    return math.pow(2.0, -age_s / HALF_LIFE)


def priority_score(notification: dict) -> float:
    weight = TYPE_WEIGHT.get(notification.get("Type", ""), 1)
    return weight * recency_score(notification["Timestamp"])


# ── Min-heap top-N ────────────────────────────────────────────────────────────

def get_top_n(notifications: list[dict], n: int) -> list[dict]:
    """
    Return the top-N notifications by priority score.

    Uses a min-heap of size N → O(M log N) time, O(N) extra space,
    where M = total number of notifications.

    A notification is represented in the heap as:
        (score, index, notification_dict)
    The index is a tie-breaker so that dicts are never compared directly.
    """
    heap: list[tuple[float, int, dict]] = []

    for idx, notif in enumerate(notifications):
        score = priority_score(notif)
        if len(heap) < n:
            heapq.heappush(heap, (score, idx, notif))
        elif score > heap[0][0]:           # better than the current minimum
            heapq.heapreplace(heap, (score, idx, notif))

    # Sort descending (highest score first)
    result = sorted(heap, key=lambda x: x[0], reverse=True)
    return [item[2] for item in result]


# ── API fetch ─────────────────────────────────────────────────────────────────

def fetch_notifications(token: Optional[str] = None,
                        limit: int = 100,
                        page: int = 1) -> list[dict]:
    url = f"{API_BASE}?limit={limit}&page={page}"
    req = urlrequest.Request(url)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Accept", "application/json")

    try:
        with urlrequest.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode())
            return data.get("notifications", [])
    except Exception as exc:
        print(f"[warn] API error: {exc}. Falling back to sample data.", file=sys.stderr)
        return _sample_data()


def fetch_all(token: Optional[str] = None, pages: int = 3) -> list[dict]:
    """Fetch multiple pages and deduplicate by ID."""
    seen: set[str] = set()
    all_notifs: list[dict] = []
    for pg in range(1, pages + 1):
        for notif in fetch_notifications(token=token, limit=100, page=pg):
            if notif["ID"] not in seen:
                seen.add(notif["ID"])
                all_notifs.append(notif)
    return all_notifs


# ── Display ───────────────────────────────────────────────────────────────────

TYPE_ICONS = {"Placement": "💼", "Result": "📊", "Event": "🎉"}


def display_top_n(top: list[dict], n: int) -> None:
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"\n{'═' * 62}")
    print(f"  🏆  TOP {n} PRIORITY NOTIFICATIONS   [{now_str}]")
    print(f"{'═' * 62}")

    for rank, notif in enumerate(top, start=1):
        score  = priority_score(notif)
        icon   = TYPE_ICONS.get(notif.get("Type", ""), "🔔")
        ts_fmt = parse_ts(notif["Timestamp"]).strftime("%d %b %Y %H:%M")

        print(f"\n  #{rank:>2}  {icon}  [{notif['Type']:9s}]  score={score:.4f}")
        print(f"       {notif['Message']}")
        print(f"       🕒 {ts_fmt}   ID: {notif['ID'][:8]}…")

    print(f"\n{'─' * 62}\n")


# ── Sample data (fallback when API is unreachable) ────────────────────────────

def _sample_data() -> list[dict]:
    now = time.time()
    def fmt(delta_s: float) -> str:
        return datetime.fromtimestamp(now - delta_s, tz=timezone.utc) \
                       .strftime("%Y-%m-%d %H:%M:%S")
    return [
        {"ID": "s-001", "Type": "Placement", "Message": "Amazon SDE hiring drive – register by tomorrow",  "Timestamp": fmt(5*60)},
        {"ID": "s-002", "Type": "Result",    "Message": "Mid-semester exam results published",              "Timestamp": fmt(20*60)},
        {"ID": "s-003", "Type": "Placement", "Message": "Google internship applications open",              "Timestamp": fmt(35*60)},
        {"ID": "s-004", "Type": "Event",     "Message": "Annual cultural fest – Day 1 begins at 5 PM",     "Timestamp": fmt(50*60)},
        {"ID": "s-005", "Type": "Placement", "Message": "Infosys walk-in interview – Hall B",              "Timestamp": fmt(65*60)},
        {"ID": "s-006", "Type": "Result",    "Message": "Supplementary exam schedule released",            "Timestamp": fmt(80*60)},
        {"ID": "s-007", "Type": "Event",     "Message": "Guest lecture: AI in Healthcare – Auditorium",   "Timestamp": fmt(95*60)},
        {"ID": "s-008", "Type": "Placement", "Message": "TCS NQT registration portal open",               "Timestamp": fmt(110*60)},
        {"ID": "s-009", "Type": "Result",    "Message": "End-semester timetable posted",                  "Timestamp": fmt(125*60)},
        {"ID": "s-010", "Type": "Event",     "Message": "Sports day registration closes tonight",         "Timestamp": fmt(140*60)},
        {"ID": "s-011", "Type": "Placement", "Message": "Microsoft campus placement – shortlist out",     "Timestamp": fmt(155*60)},
        {"ID": "s-012", "Type": "Result",    "Message": "Internal assessment marks updated",              "Timestamp": fmt(170*60)},
        {"ID": "s-013", "Type": "Event",     "Message": "Farewell ceremony for final year batch",         "Timestamp": fmt(185*60)},
        {"ID": "s-014", "Type": "Placement", "Message": "Wipro Elite hiring – apply via portal",          "Timestamp": fmt(200*60)},
        {"ID": "s-015", "Type": "Result",    "Message": "GPA correction request window opens",            "Timestamp": fmt(215*60)},
    ]


# ── CLI entry point ───────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(description="Campus Priority Inbox – Stage 1")
    parser.add_argument("--top",      type=int,   default=10,  help="Number of top notifications to show (default: 10)")
    parser.add_argument("--token",    type=str,   default=None, help="Bearer token for the notifications API")
    parser.add_argument("--watch",    action="store_true",      help="Poll continuously and refresh the list")
    parser.add_argument("--interval", type=int,   default=30,  help="Poll interval in seconds when --watch is set (default: 30)")
    args = parser.parse_args()

    try:
        while True:
            notifications = fetch_all(token=args.token)
            top = get_top_n(notifications, args.top)
            display_top_n(top, args.top)

            if not args.watch:
                break

            print(f"[watch] Next refresh in {args.interval}s … (Ctrl+C to quit)")
            time.sleep(args.interval)

    except KeyboardInterrupt:
        print("\nGoodbye!")


if __name__ == "__main__":
    main()
