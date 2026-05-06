import { Card, CardContent, Box, Typography, Chip, Tooltip } from "@mui/material";
import WorkIcon from "@mui/icons-material/Work";
import AssessmentIcon from "@mui/icons-material/Assessment";
import EventIcon from "@mui/icons-material/Event";
import FiberManualRecordIcon from "@mui/icons-material/FiberManualRecord";
import type { Notification } from "../lib/notifications";
import { timeAgo, formatTimestamp } from "../lib/notifications";

const TYPE_CONFIG = {
  Placement: { icon: <WorkIcon fontSize="small" />,       color: "#1565c0", bg: "#e3f2fd", chip: "primary"  as const },
  Result:    { icon: <AssessmentIcon fontSize="small" />, color: "#2e7d32", bg: "#e8f5e9", chip: "success"  as const },
  Event:     { icon: <EventIcon fontSize="small" />,      color: "#e65100", bg: "#fff3e0", chip: "warning"  as const },
};

interface Props {
  notification: Notification & { score?: number };
  isRead: boolean;
  rank?: number;
  onClick?: () => void;
}

export default function NotificationCard({ notification, isRead, rank, onClick }: Props) {
  const cfg = TYPE_CONFIG[notification.Type] ?? TYPE_CONFIG.Event;
  return (
    <Card onClick={onClick} sx={{
      mb: 1.5, cursor: "pointer",
      border: isRead ? "1px solid #e0e0e0" : `2px solid ${cfg.color}`,
      opacity: isRead ? 0.72 : 1, position: "relative", overflow: "visible",
    }}>
      {rank && (
        <Box sx={{
          position: "absolute", top: -10, left: 16,
          bgcolor: cfg.color, color: "#fff", borderRadius: "50%",
          width: 24, height: 24, display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, zIndex: 1,
        }}>#{rank}</Box>
      )}
      <CardContent sx={{ py: "12px !important", px: 2 }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
          <Box sx={{ bgcolor: cfg.bg, color: cfg.color, borderRadius: 2, p: 0.8, display: "flex", flexShrink: 0, mt: 0.3 }}>
            {cfg.icon}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5, flexWrap: "wrap" }}>
              <Chip label={notification.Type} color={cfg.chip} size="small" />
              {!isRead && <FiberManualRecordIcon sx={{ fontSize: 10, color: cfg.color }} />}
              {notification.score !== undefined && (
                <Typography variant="caption" sx={{ color: "text.secondary", ml: "auto" }}>
                  Score: {notification.score.toFixed(3)}
                </Typography>
              )}
            </Box>
            <Typography variant="body2" sx={{ fontWeight: isRead ? 400 : 600, mb: 0.5 }}>
              {notification.Message}
            </Typography>
            <Tooltip title={formatTimestamp(notification.Timestamp)} arrow>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {timeAgo(notification.Timestamp)}
              </Typography>
            </Tooltip>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
