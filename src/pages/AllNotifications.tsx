import { useState, useEffect, useCallback } from "react";
import {
  Box, Container, Typography, CircularProgress, Alert,
  Tabs, Tab, Chip, IconButton, Tooltip, Paper, Button,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import Navbar from "../components/Navbar";
import NotificationCard from "../components/NotificationCard";
import type { Notification } from "../lib/notifications";
import { fetchNotifications } from "../lib/notifications";

const TYPES = ["All", "Placement", "Result", "Event"];

function loadReadIds(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem("readIds") || "[]")); }
  catch { return new Set(); }
}
function saveReadIds(ids: Set<string>) {
  try { localStorage.setItem("readIds", JSON.stringify([...ids])); } catch {}
}

export default function AllNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [readIds, setReadIds]   = useState<Set<string>>(loadReadIds);
  const [tab, setTab]           = useState(0);
  const [page, setPage]         = useState(1);
  const [hasMore, setHasMore]   = useState(true);
  const [source, setSource]     = useState("sample");

  const activeType = TYPES[tab];

  const load = useCallback(async (reset: boolean) => {
    setLoading(true); setError("");
    const pg = reset ? 1 : page;
    const { notifications: newN, source: src } = await fetchNotifications(20, pg, activeType !== "All" ? activeType : undefined)
      .catch(() => ({ notifications: [] as Notification[], source: "sample" as const }));
    setSource(src);
    if (reset) { setNotifications(newN); setPage(2); }
    else        { setNotifications(p => [...p, ...newN]); setPage(p => p + 1); }
    setHasMore(newN.length >= 20);
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeType, page]);

  useEffect(() => { load(true); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const markRead = (id: string) => setReadIds(prev => { const n = new Set(prev); n.add(id); saveReadIds(n); return n; });
  const markAll  = () => setReadIds(prev => { const n = new Set([...prev, ...notifications.map(x => x.ID)]); saveReadIds(n); return n; });
  const unread   = notifications.filter(n => !readIds.has(n.ID)).length;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Navbar unreadCount={unread} />
      <Container maxWidth="md" sx={{ py: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", mb: 2, gap: 1 }}>
          <Typography variant="h5" sx={{ flexGrow: 1 }}>All Notifications</Typography>
          {source === "sample" && <Chip label="Demo data" size="small" color="warning" variant="outlined" />}
          <Tooltip title="Mark all read"><IconButton onClick={markAll} size="small" color="primary"><MarkEmailReadIcon /></IconButton></Tooltip>
          <Tooltip title="Refresh"><IconButton onClick={() => load(true)} size="small"><RefreshIcon /></IconButton></Tooltip>
        </Box>

        <Paper sx={{ mb: 2, borderRadius: 2 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" indicatorColor="primary" textColor="primary">
            {TYPES.map(t => <Tab key={t} label={t} />)}
          </Tabs>
        </Paper>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {notifications.map(n => (
          <NotificationCard key={n.ID} notification={n} isRead={readIds.has(n.ID)} onClick={() => markRead(n.ID)} />
        ))}

        {loading && <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress /></Box>}
        {!loading && notifications.length === 0 && <Alert severity="info">No notifications found.</Alert>}
        {!loading && hasMore && notifications.length > 0 && (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
            <Button variant="outlined" onClick={() => load(false)}>Load More</Button>
          </Box>
        )}
      </Container>
    </Box>
  );
}
