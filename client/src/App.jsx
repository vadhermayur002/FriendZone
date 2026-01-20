import { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthContext } from "./context/AuthContext";

/* ===== PAGES ===== */
import Login from "./pages/Login";
import Register from "./pages/Register";
import Chat from "./pages/Chat";
import Profile from "./pages/Profile";

export default function App() {
  const { user, loading } = useContext(AuthContext);

  /* ===== LOADING STATE ===== */
  if (loading) {
    return (
      <div style={{ padding: 40, fontFamily: "Segoe UI, sans-serif" }}>
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      {/* ================= NOT LOGGED IN ================= */}
      {!user && (
        <>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* any other route → login */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />
        </>
      )}

      {/* ================= LOGGED IN ================= */}
      {user && (
        <>
          <Route path="/" element={<Chat />} />
          <Route path="/profile" element={<Profile />} />

          {/* any other route → chat */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </>
      )}
    </Routes>
  );
}
