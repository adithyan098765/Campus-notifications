import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    mode: "light",
    primary:    { main: "#1a237e", light: "#534bae", dark: "#000051" },
    secondary:  { main: "#ff6f00", light: "#ffa000", dark: "#c43e00" },
    background: { default: "#f4f6fb", paper: "#ffffff" },
    success:    { main: "#2e7d32" },
    warning:    { main: "#e65100" },
  },
  typography: {
    fontFamily: "'Segoe UI', 'Roboto', 'Arial', sans-serif",
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
          transition: "box-shadow 0.2s ease, transform 0.2s ease",
          "&:hover": {
            boxShadow: "0 6px 24px rgba(0,0,0,0.14)",
            transform: "translateY(-2px)",
          },
        },
      },
    },
    MuiChip:   { styleOverrides: { root: { fontWeight: 600, fontSize: "0.72rem" } } },
    MuiButton: { styleOverrides: { root: { textTransform: "none", fontWeight: 600, borderRadius: 8 } } },
  },
});

export default theme;
