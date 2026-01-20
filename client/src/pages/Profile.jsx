import { useContext, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import ProfileEditModal from "../components/profile/ProfileEditModal";
import ChangePasswordModal from "../components/profile/ChangePasswordModal";

export default function Profile() {
  const { user, logout, updateProfilePic } = useContext(AuthContext);
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [photo, setPhoto] = useState(user?.profilePic || "");
  const [uploading, setUploading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [userData, setUserData] = useState({
    fullName: user?.fullName || "",
    bio: user?.bio || "",
    phone: user?.phone || "",
    whatsapp: user?.whatsapp || ""
  });

  if (!user) {
    return <div style={{ padding: 40 }}>Loading...</div>;
  }

  /* ================= UPDATE PROFILE DATA ================= */
  function handleProfileUpdate(updatedUser) {
    setUserData({
      fullName: updatedUser.fullName || "",
      bio: updatedUser.bio || "",
      phone: updatedUser.phone || "",
      whatsapp: updatedUser.whatsapp || ""
    });

    // Update AuthContext if needed
    const updatedUserData = { ...user, ...updatedUser };
    sessionStorage.setItem("user", JSON.stringify(updatedUserData));
  }

  /* ================= UPLOAD PHOTO ================= */
  async function uploadPhoto(file) {
    if (!file) return;

    const formData = new FormData();
    formData.append("photo", file);

    setUploading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/upload/profile-pic`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${user.token}`
          },
          body: formData
        }
      );

      if (!res.ok) {
        const text = await res.text();
        console.error("Upload failed:", text);
        setUploading(false);
        return;
      }

      const data = await res.json();

      if (data.profilePic) {
        // ✅ UI update
        setPhoto(data.profilePic);

        // ✅ AuthContext + sessionStorage update
        updateProfilePic(data.profilePic);
      }
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* PROFILE PHOTO */}
        <div
          style={styles.avatar}
          onClick={() => fileRef.current.click()}
        >
          {photo ? (
            <img
              src={`${API_BASE_URL}${photo}`}
              alt="profile"
              style={styles.img}
            />
          ) : (
            user.fullName?.[0]
          )}
        </div>

        <input
          type="file"
          ref={fileRef}
          style={{ display: "none" }}
          accept="image/*"
          onChange={(e) =>
            uploadPhoto(e.target.files[0])
          }
        />

        <div
          style={styles.change}
          onClick={() => fileRef.current.click()}
        >
          {uploading ? "Uploading..." : "Change Photo"}
        </div>

        <h2 style={styles.name}>{userData.fullName}</h2>

        {userData.bio && (
          <p style={styles.bio}>{userData.bio}</p>
        )}

        <div style={styles.row}>
          <span style={styles.label}>Username</span>
          <span style={styles.value}>{user.username}</span>
        </div>

        <div style={styles.row}>
          <span style={styles.label}>User ID</span>
          <span style={styles.value}>{user.userId}</span>
        </div>

        {userData.phone && (
          <div style={styles.row}>
            <span style={styles.label}>Phone</span>
            <span style={styles.value}>{userData.phone}</span>
          </div>
        )}

        {userData.whatsapp && (
          <div style={styles.row}>
            <span style={styles.label}>WhatsApp</span>
            <span style={styles.value}>{userData.whatsapp}</span>
          </div>
        )}

        <div style={styles.row}>
          <span style={styles.label}>Status</span>
          <span style={styles.online}>Online</span>
        </div>

        {/* EDIT BUTTONS */}
        <div style={styles.editActions}>
          <button
            style={styles.editBtn}
            onClick={() => setShowEditModal(true)}
          >
            ✏️ Edit Profile
          </button>
          <button
            style={styles.passwordBtn}
            onClick={() => setShowPasswordModal(true)}
          >
            🔒 Change Password
          </button>
        </div>

        <div style={styles.actions}>
          <button
            style={styles.back}
            onClick={() => navigate("/")}
          >
            Back to Chat
          </button>

          <button style={styles.logout} onClick={logout}>
            Logout
          </button>
        </div>

        {/* MODALS */}
        {showEditModal && (
          <ProfileEditModal
            user={user}
            onClose={() => setShowEditModal(false)}
            onUpdate={handleProfileUpdate}
          />
        )}

        {showPasswordModal && (
          <ChangePasswordModal
            user={user}
            onClose={() => setShowPasswordModal(false)}
          />
        )}
      </div>
    </div>
  );
}

/* ================= STYLES ================= */
const styles = {
  page: {
    height: "100vh",
    background: "#f0f2f5",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "Segoe UI, sans-serif"
  },
  card: {
    width: 360,
    background: "#fff",
    borderRadius: 8,
    padding: 24,
    boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
    textAlign: "center"
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: "50%",
    background: "#00a884",
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 10px",
    cursor: "pointer",
    overflow: "hidden"
  },
  img: {
    width: "100%",
    height: "100%",
    objectFit: "cover"
  },
  change: {
    fontSize: 12,
    color: "#00a884",
    cursor: "pointer",
    marginBottom: 12
  },
  name: {
    margin: "0 0 16px",
    fontSize: 22
  },
  bio: {
    margin: "0 0 16px",
    fontSize: 14,
    color: "#667781",
    textAlign: "center",
    fontStyle: "italic"
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 12,
    fontSize: 14
  },
  label: { color: "#667781" },
  value: { fontWeight: 600 },
  online: { color: "#00a884", fontWeight: 600 },
  editActions: {
    marginTop: 20,
    display: "flex",
    flexDirection: "column",
    gap: 10
  },
  editBtn: {
    padding: 10,
    background: "#00a884",
    color: "#fff",
    border: "none",
    borderRadius: 4,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 500
  },
  passwordBtn: {
    padding: 10,
    background: "#0088cc",
    color: "#fff",
    border: "none",
    borderRadius: 4,
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 500
  },
  actions: {
    marginTop: 20,
    display: "flex",
    gap: 10
  },
  back: {
    flex: 1,
    padding: 8,
    background: "#e9edef",
    border: "none",
    borderRadius: 4,
    cursor: "pointer"
  },
  logout: {
    flex: 1,
    padding: 8,
    background: "#ff4d4f",
    color: "#fff",
    border: "none",
    borderRadius: 4,
    cursor: "pointer"
  }
};
