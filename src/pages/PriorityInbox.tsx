import { useState, useEffect } from "react";
import {
  Box, Container, Typography, CircularProgress, Alert, Chip,
  IconButton, Tooltip, Paper, Select, MenuItem, FormControl,
  InputLabel, Stack, ToggleButton, ToggleButtonGroup,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import StarIcon from "@mui/icons-material/Star";
import WorkIcon from "@mui/icons-material/Work";
import AssessmentIcon from "@mui/icons-material/Assessment";
import EventIcon from "@mui/icons-material/Event";
import Navbar from "../components/Navbar";
import NotificationCard from "../components/NotificationCard";
import type { Notification, ScoredNotification } from "../lib/notifications";
import { fetchNotifications, getTopN } from "../lib/notifications";

const N_OPTIONS    = [5, 10, 15, 20];
const TYPE_FILTERS = ["All", "Placement", "Result", "Event"];

function loadReadIds(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem("readIds") || "[]")); }
  catch { return new Set(); }
}
function saveReadIds(ids: Set<string>) {
  try { localStorage.setItem("readIds", JSON.stringify([...ids])); } catch {}
}

export default function PriorityInbox() {
  const [all, setAll]           = useState<Notification[]>([]);
  const [topN, setTopN]         = useState<ScoredNotification[]>([]);
  const [loading, setLoading]   = useState(true);
  const [readIds, setReadIds]   = useState<Set<string>>(loadReadIds);
  const [n, setN]               = useState(10);
  const [typeFilter, setType]   = useState("All");
  const [source, setSource]     = useState("sample");

  const reload = async () => {
    setLoading(true);
    const pages = await Promise.all([1, 2, 3].map(pg => fetchNotifications(100, pg)));
    const seen  = new Set<string>();
    const merged = pages.flatMap(p => p.notifications).filter(item => {
      if (seen.has(item.ID)) return false; seen.add(item.ID); return true;
    });
    setAll(merged);
    setSource(pages[0].source);
    setLoading(false);
  };

  useEffect(() => { reload(); }, []);

  useEffect(() => {
    const filtered = typeFilter === "All" ? all : all.filter(item => item.Type === typeFilter);
    setTopN(getTopN(filtered, n));
  }, [all, n, typeFilter]);

  const markRead = (id: string) => setReadIds(prev => { const next = new Set(prev); next.add(id); saveReadIds(next); return next; });
  const unread   = all.filter(item => !readIds.has(item.ID)).length;

  const stats = [
    { label: "Placement", color: "#1565c0", bg: "#e3f2fd", icon: <WorkIcon fontSize="small" /> },
    { label: "Result",    color: "#2e7d32", bg: "#e8f5e9", icon: <AssessmentIcon fontSize="small" /> },
    { label: "Event",     color: "#e65100", bg: "#fff3e0", icon: <EventIcon fontSize="small" /> },
  ].map(s => ({ ...s, count: topN.filter(item => item.Type === s.label).length }));

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Navbar unreadCount={unread} />
      <Container maxWidth="md" sx={{ py: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", mb: 3, gap: 1 }}>
          <StarIcon sx={{ color: "secondary.main", fontSize: 28 }} />
          <Typography variant="h5" sx={{ flexGrow: 1 }}>Priority Inbox</Typography>
          {source === "sample" && <Chip label="Demo data" size="small" color="warning" variant="outlined" />}
          <Tooltip title="Refresh"><IconButton onClick={reload} size="small"><RefreshIcon /></IconButton></Tooltip>
        </Box>

        <Paper sx={{ p: 2, mb: 2, borderRadius: 2 }}>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Top N</InputLabel>
              <Select label="Top N" value={n} onChange={e => setN(Number(e.target.value))}>
                {N_OPTIONS.map(v => <MenuItem key={v} value={v}>Top {v}</MenuItem>)}
              </Select>
            </FormControl>
            <Box>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.5 }}>Filter by Type</Typography>
              <ToggleButtonGroup value={typeFilter} exclusive onChange={(_, v) => v && setType(v)} size="small">
                {TYPE_FILTERS.map(t => (
                  <ToggleButton key={t} value={t} sx={{ textTransform: "none", fontSize: "0.78rem" }}>{t}</ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          </Box>
        </Paper>

        {!loading && topN.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap" }}>
            {stats.map(s => (
              <Chip key={s.label} icon={<Box sx={{ color: s.color + " !important" }}>{s.icon}</Box>}
                label={`${s.label}: ${s.count}`} size="small"
                sx={{ bgcolor: s.bg, color: s.color, fontWeight: 600 }}
              />
            ))}
            <Chip label={`Top ${topN.length} of ${all.length}`} variant="outlined" size="small" />
          </Stack>
        )}

        {loading
          ? <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
          : topN.length === 0
            ? <Alert severity="info">No notifications to display.</Alert>
            : topN.map((notif, idx) => (
                <NotificationCard key={notif.ID} notification={notif}
                  isRead={readIds.has(notif.ID)} rank={idx + 1}
                  onClick={() => markRead(notif.ID)}
                />
              ))
        }

        {!loading && (
          <Paper sx={{ mt: 3, p: 2, borderRadius: 2, bgcolor: "#f8f9ff", border: "1px solid #c5cae9" }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Priority formula:</strong> score = type_weight × recency_score &nbsp;|&nbsp;
              Placement=3, Result=2, Event=1 &nbsp;|&nbsp; Recency decays exponentially (half-life = 1 h).
              Top-N via min-heap — O(M log N) time, O(N) space.
            </Typography>
          </Paper>
        )}
      </Container>
    </Box>
  );
}
