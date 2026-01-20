import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { API_BASE_URL } from "../config/api";

export default function Login() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }

      // ✅ SAVE USER (ONE-TIME LOGIN)
      login(
        data.token,
        data.mongoId,
        data.userId,
        data.fullName,
        data.profilePic || ""
      );
    } catch (err) {
      setError("Server not reachable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={submit}>
        <h2 style={{ marginBottom: 20 }}>Login</h2>

        <input
          style={styles.input}
          placeholder="Username / Number"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        <input
          style={styles.input}
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <div style={styles.error}>{error}</div>}

        <button style={styles.btn} disabled={loading}>
          {loading ? "Please wait..." : "Login"}
        </button>

        {/* 🔥 REGISTER LINK (WORKING) */}
        <div
          style={styles.link}
          onClick={() => navigate("/register")}
        >
          New user? Register
        </div>
      </form>
    </div>
  );
}

/* ================= STYLES ================= */

const styles = {
  page: {
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f0f2f5"
  },
  card: {
    width: 360,
    padding: 30,
    background: "#fff",
    borderRadius: 12,
    boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
    textAlign: "center"
  },
  input: {
    width: "100%",
    padding: 12,
    marginBottom: 15,
    borderRadius: 6,
    border: "1px solid #ccc",
    fontSize: 14
  },
  btn: {
    width: "100%",
    padding: 12,
    background: "#111",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 14
  },
  link: {
    marginTop: 18,
    fontSize: 13,
    color: "#007bff",
    cursor: "pointer"
  },
  error: {
    color: "red",
    fontSize: 13,
    marginBottom: 10
  }
};
