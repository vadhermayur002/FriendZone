import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { API_BASE_URL } from "../config/api";

export default function Register() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,          // ✅ email
          fullName,       // ✅ WhatsApp name
          username: email, // 👈 backend username ke liye
          password
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Registration failed");
        setLoading(false);
        return;
      }

      // 🔥 AUTO LOGIN + GO TO MAIN PAGE
      login(
        data.token,
        data.mongoId,
        data.userId,
        data.fullName,
        data.profilePic || ""
      );

      navigate("/"); // ✅ DIRECT CHAT PAGE
    } catch (err) {
      setError("Server not reachable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <form style={styles.card} onSubmit={submit}>
        <h2 style={{ marginBottom: 20 }}>Create Account</h2>

        {/* EMAIL */}
        <input
          style={styles.input}
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {/* FULL NAME */}
        <input
          style={styles.input}
          placeholder="Full Name (WhatsApp name)"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        {/* PASSWORD */}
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
          {loading ? "Creating..." : "Register"}
        </button>
      </form>
    </div>
  );
}

/* ================= STYLES ================= */

const styles = {
  page: {
    height: "100vh",
    background: "#f0f2f5",
    display: "flex",
    justifyContent: "center",
    alignItems: "center"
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
    marginBottom: 14,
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
  error: {
    color: "red",
    fontSize: 13,
    marginBottom: 10
  }
};
