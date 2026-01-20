import { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { API_BASE_URL } from "../config/api";

export default function CreateGroupModal({
  users,
  myId,
  onClose,
  onCreated
}) {
  const { user } = useContext(AuthContext);
  const token = user?.token;

  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [profilePic, setProfilePic] = useState("");
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ================= TOGGLE USER ================= */
  function toggleUser(id) {
    if (id === myId) return; // 🔥 admin auto included

    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  }

  /* ================= CREATE GROUP ================= */
  async function createGroup() {
    if (!groupName.trim()) {
      setError("Group name required");
      return;
    }

    if (selected.length < 1) {
      setError("Select at least 1 member");
      return;
    }

    if (!token) {
      setError("Authentication error");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/groups/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name: groupName,
            description: description,
            profilePic: profilePic,
            members: selected
          })
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create group");
        setLoading(false);
        return;
      }

      onCreated({
        ...data,
        isGroup: true
      });

      onClose(); // 🔥 close modal after success
    } catch (err) {
      console.error(err);
      setError("Server error");
    } finally {
      setLoading(false);
    }
  }

  /* ================= UI ================= */
  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <h3 style={styles.title}>Create Group</h3>

        <input
          style={styles.input}
          placeholder="Group name"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
        />

        <input
          style={styles.input}
          placeholder="Group profile picture URL (optional)"
          value={profilePic}
          onChange={(e) => setProfilePic(e.target.value)}
        />

        <textarea
          style={styles.textarea}
          placeholder="Group description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
        />

        <div style={styles.list}>
          {users
            .filter((u) => u._id !== myId) // 🔥 hide self
            .map((u) => (
              <label key={u._id} style={styles.user}>
                <input
                  type="checkbox"
                  checked={selected.includes(u._id)}
                  onChange={() => toggleUser(u._id)}
                />
                <span style={{ marginLeft: 8 }}>
                  {u.fullName || u.username}
                </span>
              </label>
            ))}
        </div>

        {error && (
          <div style={styles.error}>{error}</div>
        )}

        <div style={styles.actions}>
          <button
            style={styles.cancel}
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            style={styles.create}
            onClick={createGroup}
            disabled={loading}
          >
            {loading ? "Creating..." : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */
const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.4)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999
  },
  modal: {
    width: 380,
    background: "#fff",
    borderRadius: 8,
    padding: 16,
    display: "flex",
    flexDirection: "column"
  },
  title: {
    marginBottom: 10
  },
  input: {
    padding: 8,
    fontSize: 14,
    marginBottom: 10,
    border: "1px solid #ddd",
    borderRadius: 4
  },
  textarea: {
    padding: 8,
    fontSize: 14,
    marginBottom: 10,
    border: "1px solid #ddd",
    borderRadius: 4,
    minHeight: 60,
    resize: "vertical",
    fontFamily: "inherit"
  },
  list: {
    flex: 1,
    overflowY: "auto",
    border: "1px solid #ddd",
    padding: 8,
    marginBottom: 10
  },
  user: {
    display: "flex",
    alignItems: "center",
    padding: "4px 0",
    cursor: "pointer"
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 10
  },
  cancel: {
    background: "none",
    border: "none",
    color: "#555",
    cursor: "pointer"
  },
  create: {
    background: "#00a884",
    border: "none",
    color: "#fff",
    padding: "6px 14px",
    borderRadius: 4,
    cursor: "pointer"
  },
  error: {
    color: "red",
    fontSize: 12,
    marginBottom: 8
  }
};
