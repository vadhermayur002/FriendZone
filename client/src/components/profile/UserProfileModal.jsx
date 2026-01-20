import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../config/api";

export default function UserProfileModal({ userId, onClose, currentUser }) {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchUserProfile() {
      try {
        const res = await fetch(`${API_BASE_URL}/user/${userId}`);
        
        if (!res.ok) {
          throw new Error("Failed to load profile");
        }
        
        const data = await res.json();
        setUserData(data);
      } catch (err) {
        console.error("Profile fetch error:", err);
        setError("Failed to load user profile");
      } finally {
        setLoading(false);
      }
    }

    if (userId) {
      fetchUserProfile();
    }
  }, [userId]);

  if (loading) {
    return (
      <div style={styles.overlay} onClick={onClose}>
        <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
          <div style={styles.loading}>Loading profile...</div>
        </div>
      </div>
    );
  }

  if (error || !userData) {
    return (
      <div style={styles.overlay} onClick={onClose}>
        <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
          <div style={styles.error}>{error || "User not found"}</div>
          <button onClick={onClose} style={styles.closeBtn}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button style={styles.closeIcon} onClick={onClose}>✕</button>

        {/* Profile Photo */}
        <div style={styles.avatarContainer}>
          <div style={styles.avatar}>
            {userData.profilePic ? (
              <img
                src={`${API_BASE_URL}${userData.profilePic}`}
                alt={userData.fullName}
                style={styles.img}
              />
            ) : (
              userData.fullName?.[0]?.toUpperCase()
            )}
          </div>
        </div>

        {/* Name */}
        <h2 style={styles.name}>{userData.fullName}</h2>

        {/* Bio */}
        {userData.bio && (
          <p style={styles.bio}>"{userData.bio}"</p>
        )}

        {/* User Info */}
        <div style={styles.infoSection}>
          <div style={styles.row}>
            <span style={styles.label}>Username</span>
            <span style={styles.value}>{userData.username}</span>
          </div>

          <div style={styles.row}>
            <span style={styles.label}>User ID</span>
            <span style={styles.value}>{userData.userId}</span>
          </div>

          {userData.phone && (
            <div style={styles.row}>
              <span style={styles.label}>📞 Phone</span>
              <span style={styles.value}>{userData.phone}</span>
            </div>
          )}

          {userData.whatsapp && (
            <div style={styles.row}>
              <span style={styles.label}>💬 WhatsApp</span>
              <span style={styles.value}>{userData.whatsapp}</span>
            </div>
          )}

          <div style={styles.row}>
            <span style={styles.label}>Status</span>
            <span style={userData.online ? styles.online : styles.offline}>
              {userData.online ? "Online" : "Offline"}
            </span>
          </div>

          {!userData.online && userData.lastSeen && (
            <div style={styles.row}>
              <span style={styles.label}>Last Seen</span>
              <span style={styles.value}>
                {new Date(userData.lastSeen).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div style={styles.actions}>
          <button style={styles.closeBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000
  },
  modal: {
    background: "#fff",
    borderRadius: 12,
    width: "90%",
    maxWidth: 420,
    padding: 24,
    maxHeight: "90vh",
    overflowY: "auto",
    position: "relative",
    boxShadow: "0 10px 40px rgba(0,0,0,0.2)"
  },
  closeIcon: {
    position: "absolute",
    top: 12,
    right: 12,
    background: "transparent",
    border: "none",
    fontSize: 24,
    cursor: "pointer",
    color: "#667781",
    padding: 4
  },
  loading: {
    textAlign: "center",
    padding: 40,
    color: "#667781"
  },
  error: {
    textAlign: "center",
    padding: 20,
    color: "#c33",
    background: "#fee",
    borderRadius: 4,
    marginBottom: 15
  },
  avatarContainer: {
    display: "flex",
    justifyContent: "center",
    marginBottom: 16
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: "50%",
    background: "#00a884",
    color: "#fff",
    fontSize: 42,
    fontWeight: "bold",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)"
  },
  img: {
    width: "100%",
    height: "100%",
    objectFit: "cover"
  },
  name: {
    margin: "0 0 12px",
    fontSize: 24,
    fontWeight: 600,
    textAlign: "center",
    color: "#111"
  },
  bio: {
    margin: "0 0 20px",
    fontSize: 14,
    color: "#667781",
    textAlign: "center",
    fontStyle: "italic",
    padding: "0 10px"
  },
  infoSection: {
    marginTop: 20,
    padding: "16px 0"
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 14,
    fontSize: 14,
    padding: "8px 0",
    borderBottom: "1px solid #f0f2f5"
  },
  label: {
    color: "#667781",
    fontWeight: 500
  },
  value: {
    fontWeight: 600,
    color: "#111",
    textAlign: "right"
  },
  online: {
    color: "#00a884",
    fontWeight: 600
  },
  offline: {
    color: "#999",
    fontWeight: 600
  },
  actions: {
    marginTop: 20,
    display: "flex",
    gap: 10
  },
  closeBtn: {
    flex: 1,
    padding: 12,
    background: "#00a884",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    cursor: "pointer",
    fontSize: 15,
    fontWeight: 500
  }
};
