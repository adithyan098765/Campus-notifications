import { AppBar, Toolbar, Typography, Button, Box, Badge } from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import StarIcon from "@mui/icons-material/Star";
import SchoolIcon from "@mui/icons-material/School";
import { Link, useLocation } from "react-router-dom";

interface NavbarProps { unreadCount?: number }

export default function Navbar({ unreadCount = 0 }: NavbarProps) {
  const { pathname } = useLocation();

  const btnSx = (path: string) => ({
    bgcolor: pathname === path ? "rgba(255,255,255,0.18)" : "transparent",
    "&:hover": { bgcolor: "rgba(255,255,255,0.12)" },
  });

  return (
    <AppBar position="sticky" elevation={0} sx={{ borderBottom: "1px solid rgba(255,255,255,0.15)" }}>
      <Toolbar sx={{ gap: 1 }}>
        <SchoolIcon sx={{ mr: 1 }} />
        <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: 0.5 }}>
          Campus Notify
        </Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button
            component={Link} to="/" color="inherit"
            startIcon={<Badge badgeContent={unreadCount} color="error"><NotificationsIcon /></Badge>}
            sx={btnSx("/")}
          >
            All Notifications
          </Button>
          <Button
            component={Link} to="/priority" color="inherit"
            startIcon={<StarIcon />}
            sx={btnSx("/priority")}
          >
            Priority Inbox
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
