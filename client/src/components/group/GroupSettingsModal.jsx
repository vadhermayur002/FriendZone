import { useState, useContext, useEffect, useRef } from "react";
import { AuthContext } from "../../context/AuthContext";
import { API_BASE_URL } from "../../config/api";

export default function GroupSettingsModal({ group, onClose, onUpdated, onLeave, onDelete }) {
  const { user } = useContext(AuthContext);
  const token = user?.token;

  const [name, setName] = useState(group.name || "");
  const [description, setDescription] = useState(group.description || "");
  const [profilePic, setProfilePic] = useState(group.profilePic || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("info");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  // For adding members
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedNewMembers, setSelectedNewMembers] = useState([]);

  const isAdmin = String(group.admin?._id || group.admin) === String(user.mongoId);

  useEffect(() => {
    if (showAddMembers) {
      fetchAvailableUsers();
    }
  }, [showAddMembers]);

  async function fetchAvailableUsers() {
    try {
      const res = await fetch(`${API_BASE_URL}/users/${user.mongoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const users = await res.json();
      
      // Filter out users who are already members
      const existingMemberIds = group.members?.map(m => String(m.user?._id || m.user)) || [];
      const available = users.filter(u => !existingMemberIds.includes(String(u._id)));
      
      setAvailableUsers(available);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB");
      return;
    }

    // Check file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    setError("");
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE_URL}/upload/file`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to upload image");
        setUploadingImage(false);
        return;
      }

      // Update profile pic with the uploaded file URL
      console.log("Image uploaded successfully:", data.url);
      setProfilePic(data.url);
      setError("");
      
      // Automatically save the new profile picture
      try {
        const updatePayload = {
          groupId: group._id,
          name: name || group.name,
          description: description || group.description || "",
          profilePic: data.url
        };
        
        console.log("Sending update request:", updatePayload);
        
        const updateRes = await fetch(`${API_BASE_URL}/groups/update`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(updatePayload)
        });

        const updateData = await updateRes.json();
        
        console.log("Update response:", updateRes.ok, updateData);

        if (updateRes.ok) {
          console.log("Group updated with new image:", updateData);
          onUpdated(updateData);
        } else {
          console.error("Failed to update group:", updateData);
          setError(updateData.error || "Failed to update group");
        }
      } catch (err) {
        console.error("Failed to update group with new image:", err);
        setError("Failed to update group");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to upload image");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleUpdate() {
    if (!name.trim()) {
      setError("Group name required");
      return;
    }

    if (!token) {
      setError("Authentication error");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3000/groups/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          groupId: group._id,
          name,
          description,
          profilePic
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update group");
        setLoading(false);
        return;
      }

      onUpdated(data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Server error");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddMembers() {
    if (selectedNewMembers.length === 0) {
      setError("Select at least one member");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3000/groups/add-members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          groupId: group._id,
          memberIds: selectedNewMembers
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to add members");
        setLoading(false);
        return;
      }

      onUpdated(data);
      setShowAddMembers(false);
      setSelectedNewMembers([]);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Server error");
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveMember(memberId) {
    if (!confirm("Remove this member from the group?")) return;

    setLoading(true);
    try {
      const res = await fetch("http://localhost:3000/groups/remove-member", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          groupId: group._id,
          memberId
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to remove member");
        setLoading(false);
        return;
      }

      onUpdated(data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Server error");
    } finally {
      setLoading(false);
    }
  }

  async function handleLeave() {
    if (!confirm("Are you sure you want to leave this group?")) return;

    setLoading(true);
    try {
      const res = await fetch("http://localhost:3000/groups/leave", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ groupId: group._id })
      });

      if (res.ok) {
        onLeave();
        onClose();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to leave group");
      }
    } catch (err) {
      console.error(err);
      setError("Server error");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this group? This action cannot be undone.")) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/upload/file`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ groupId: group._id })
      });

      if (res.ok) {
        onDelete();
        onClose();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete group");
      }
    } catch (err) {
      console.error(err);
      setError("Server error");
    } finally {
      setLoading(false);
    }
  }

  function toggleMemberSelection(memberId) {
    setSelectedNewMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>Group Settings</h3>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={styles.tabs}>
          <button
            style={{
              ...styles.tab,
              ...(activeTab === "info" ? styles.activeTab : {})
            }}
            onClick={() => setActiveTab("info")}
          >
            Info
          </button>
          <button
            style={{
              ...styles.tab,
              ...(activeTab === "members" ? styles.activeTab : {})
            }}
            onClick={() => setActiveTab("members")}
          >
            Members
          </button>
        </div>

        <div style={styles.content}>
          {activeTab === "info" && (
            <div>
              <div style={styles.avatarSection}>
                <div style={styles.avatarContainer}>
                  {profilePic ? (
                    <img src={`${API_BASE_URL}${profilePic}`} alt={name} style={styles.avatar} />
                  ) : (
                    <div style={styles.avatarPlaceholder}>
                      {name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  {isAdmin && (
                    <button
                      style={styles.uploadBtn}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={loading || uploadingImage}
                    >
                      {uploadingImage ? "Uploading..." : "Change Photo"}
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleImageUpload}
                  />
                </div>
              </div>

              <label style={styles.label}>Group Name</label>
              <input
                style={styles.input}
                placeholder="Group name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!isAdmin || loading}
              />

              <label style={styles.label}>Description</label>
              <textarea
                style={styles.textarea}
                placeholder="Group description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                disabled={!isAdmin || loading}
              />

              {error && <div style={styles.error}>{error}</div>}

              {isAdmin && (
                <button
                  style={styles.updateBtn}
                  onClick={handleUpdate}
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update Group"}
                </button>
              )}
            </div>
          )}

          {activeTab === "members" && (
            <div>
              {isAdmin && (
                <button
                  style={styles.addMemberBtn}
                  onClick={() => setShowAddMembers(true)}
                  disabled={loading}
                >
                  + Add Members
                </button>
              )}

              <div style={styles.membersList}>
                {group.members?.map((member) => {
                  const memberUser = member.user || member;
                  const memberId = memberUser._id || memberUser;
                  const memberName = memberUser.fullName || memberUser.username || "Unknown";
                  const memberPic = memberUser.profilePic || "";
                  const role = member.role || "member";

                  return (
                    <div key={memberId} style={styles.memberItem}>
                      <div style={styles.memberAvatar}>
                        {memberPic ? (
                          <img src={`${API_BASE_URL}${memberPic}`} alt={memberName} style={styles.memberAvatarImg} />
                        ) : (
                          <div style={styles.memberAvatarPlaceholder}>
                            {memberName.substring(0, 1).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div style={styles.memberInfo}>
                        <div style={styles.memberName}>{memberName}</div>
                        {role === "admin" && (
                          <span style={styles.adminBadge}>Admin</span>
                        )}
                      </div>
                      {isAdmin && role !== "admin" && (
                        <button
                          style={styles.removeMemberBtn}
                          onClick={() => handleRemoveMember(memberId)}
                          disabled={loading}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div style={styles.footer}>
          <button
            style={styles.leaveBtn}
            onClick={handleLeave}
            disabled={loading}
          >
            Leave Group
          </button>
          {isAdmin && (
            <button
              style={styles.deleteBtn}
              onClick={handleDelete}
              disabled={loading}
            >
              Delete Group
            </button>
          )}
        </div>
      </div>

      {/* Add Members Modal */}
      {showAddMembers && (
        <div style={styles.addMembersOverlay}>
          <div style={styles.addMembersModal}>
            <h4 style={styles.addMembersTitle}>Add Members</h4>
            
            <div style={styles.usersList}>
              {availableUsers.length === 0 ? (
                <div style={styles.noUsers}>No users available to add</div>
              ) : (
                availableUsers.map((u) => (
                  <label key={u._id} style={styles.userItem}>
                    <input
                      type="checkbox"
                      checked={selectedNewMembers.includes(u._id)}
                      onChange={() => toggleMemberSelection(u._id)}
                    />
                    <span style={{ marginLeft: 8 }}>
                      {u.fullName || u.username}
                    </span>
                  </label>
                ))
              )}
            </div>

            {error && <div style={styles.error}>{error}</div>}

            <div style={styles.addMembersActions}>
              <button
                style={styles.cancelAddBtn}
                onClick={() => {
                  setShowAddMembers(false);
                  setSelectedNewMembers([]);
                  setError("");
                }}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                style={styles.confirmAddBtn}
                onClick={handleAddMembers}
                disabled={loading || selectedNewMembers.length === 0}
              >
                {loading ? "Adding..." : `Add (${selectedNewMembers.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000
  },
  modal: {
    width: 480,
    maxWidth: "90%",
    maxHeight: "90vh",
    background: "#fff",
    borderRadius: 12,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "16px 20px",
    borderBottom: "1px solid #e5e5e5"
  },
  title: {
    margin: 0,
    fontSize: 18,
    fontWeight: 600
  },
  closeBtn: {
    background: "none",
    border: "none",
    fontSize: 24,
    cursor: "pointer",
    color: "#666",
    padding: 0,
    width: 32,
    height: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },
  tabs: {
    display: "flex",
    borderBottom: "1px solid #e5e5e5"
  },
  tab: {
    flex: 1,
    padding: "12px 16px",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 500,
    color: "#666",
    borderBottom: "2px solid transparent",
    transition: "all 0.2s"
  },
  activeTab: {
    color: "#00a884",
    borderBottomColor: "#00a884"
  },
  content: {
    flex: 1,
    overflowY: "auto",
    padding: 20
  },
  avatarSection: {
    display: "flex",
    justifyContent: "center",
    marginBottom: 20
  },
  avatarContainer: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 12
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: "50%",
    objectFit: "cover"
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    fontSize: 32,
    fontWeight: 600
  },
  label: {
    display: "block",
    fontSize: 13,
  uploadBtn: {
    background: "#00a884",
    color: "#fff",
    border: "none",
    padding: "8px 16px",
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer"
  },
    fontWeight: 500,
    marginBottom: 6,
    color: "#333"
  },
  input: {
    width: "100%",
    padding: 10,
    fontSize: 14,
    border: "1px solid #ddd",
    borderRadius: 6,
    marginBottom: 16,
    boxSizing: "border-box"
  },
  textarea: {
    width: "100%",
    padding: 10,
    fontSize: 14,
    border: "1px solid #ddd",
    borderRadius: 6,
    marginBottom: 16,
    minHeight: 80,
    resize: "vertical",
    fontFamily: "inherit",
    boxSizing: "border-box"
  },
  updateBtn: {
    width: "100%",
    padding: "10px 16px",
    background: "#00a884",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    transition: "background 0.2s"
  },
  addMemberBtn: {
    width: "100%",
    padding: "10px 16px",
    background: "#00a884",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    marginBottom: 16
  },
  membersList: {
    display: "flex",
    flexDirection: "column",
    gap: 8
  },
  memberItem: {
    display: "flex",
    alignItems: "center",
    padding: 12,
    background: "#f8f8f8",
    borderRadius: 8
  },
  memberAvatar: {
    width: 40,
    height: 40,
    marginRight: 12,
    flexShrink: 0
  },
  memberAvatarImg: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    objectFit: "cover"
  },
  memberAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    background: "#667eea",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    fontWeight: 600
  },
  memberInfo: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    gap: 8
  },
  memberName: {
    fontSize: 14,
    fontWeight: 500
  },
  adminBadge: {
    background: "#ffeaa7",
    color: "#d63031",
    padding: "2px 8px",
    borderRadius: 12,
    fontSize: 11,
    fontWeight: 600
  },
  removeMemberBtn: {
    background: "#e74c3c",
    color: "#fff",
    border: "none",
    padding: "6px 12px",
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer"
  },
  footer: {
    padding: 16,
    borderTop: "1px solid #e5e5e5",
    display: "flex",
    gap: 12
  },
  leaveBtn: {
    flex: 1,
    padding: "10px 16px",
    background: "#ff9800",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer"
  },
  deleteBtn: {
    flex: 1,
    padding: "10px 16px",
    background: "#e74c3c",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer"
  },
  addMembersOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1001
  },
  addMembersModal: {
    width: 400,
    maxWidth: "90%",
    background: "#fff",
    borderRadius: 12,
    padding: 20,
    maxHeight: "80vh",
    display: "flex",
    flexDirection: "column"
  },
  addMembersTitle: {
    margin: "0 0 16px 0",
    fontSize: 18,
    fontWeight: 600
  },
  usersList: {
    flex: 1,
    overflowY: "auto",
    border: "1px solid #e5e5e5",
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
    maxHeight: 300
  },
  userItem: {
    display: "flex",
    alignItems: "center",
    padding: "8px 0",
    cursor: "pointer"
  },
  noUsers: {
    textAlign: "center",
    color: "#999",
    padding: 20
  },
  addMembersActions: {
    display: "flex",
    gap: 12
  },
  cancelAddBtn: {
    flex: 1,
    padding: "10px 16px",
    background: "#e5e5e5",
    color: "#333",
    border: "none",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer"
  },
  confirmAddBtn: {
    flex: 1,
    padding: "10px 16px",
    background: "#00a884",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer"
  },
  error: {
    color: "#e74c3c",
    fontSize: 13,
    marginBottom: 12,
    padding: 8,
    background: "#ffe5e5",
    borderRadius: 4
  }
};
