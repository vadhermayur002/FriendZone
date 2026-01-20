import { useState } from "react";

export default function GroupList({ groups, onGroupClick, activeGroupId, onlineUsers }) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredGroups = groups.filter(group => 
    group.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>My Groups</h3>
        <input
          style={styles.search}
          type="text"
          placeholder="Search groups..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div style={styles.list}>
        {filteredGroups.length === 0 ? (
          <div style={styles.empty}>
            {searchTerm ? "No groups found" : "No groups yet"}
          </div>
        ) : (
          filteredGroups.map((group) => (
            <GroupListItem
              key={group._id}
              group={group}
              isActive={group._id === activeGroupId}
              onClick={() => onGroupClick(group)}
              onlineCount={getOnlineMembersCount(group, onlineUsers)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function GroupListItem({ group, isActive, onClick, onlineCount }) {
  const memberCount = group.members?.length || 0;

  return (
    <div
      style={{
        ...styles.groupItem,
        ...(isActive ? styles.activeItem : {})
      }}
      onClick={onClick}
    >
      <div style={styles.avatar}>
        {group.profilePic ? (
          <img
            src={group.profilePic}
            alt={group.name}
            style={styles.avatarImg}
          />
        ) : (
          <div style={styles.avatarPlaceholder}>
            {getInitials(group.name)}
          </div>
        )}
      </div>

      <div style={styles.info}>
        <div style={styles.groupName}>{group.name}</div>
        <div style={styles.groupMeta}>
          {memberCount} member{memberCount !== 1 ? 's' : ''}
          {onlineCount > 0 && (
            <span style={styles.onlineDot}>
              {' • '}
              <span style={styles.onlineText}>{onlineCount} online</span>
            </span>
          )}
        </div>
        {group.description && (
          <div style={styles.description}>{group.description}</div>
        )}
      </div>
    </div>
  );
}

function getOnlineMembersCount(group, onlineUsers) {
  if (!group.members || !onlineUsers) return 0;
  return group.members.filter((m) => {
    const uid = m.user?._id || m.user;
    return onlineUsers[uid];
  }).length;
}

function getInitials(name) {
  if (!name) return "G";
  const words = name.split(" ");
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    background: "#fff",
    borderRadius: 8,
    overflow: "hidden"
  },
  header: {
    padding: 16,
    borderBottom: "1px solid #e5e5e5"
  },
  title: {
    margin: 0,
    marginBottom: 12,
    fontSize: 18,
    fontWeight: 600
  },
  search: {
    width: "100%",
    padding: 8,
    fontSize: 14,
    border: "1px solid #ddd",
    borderRadius: 6,
    outline: "none"
  },
  list: {
    flex: 1,
    overflowY: "auto"
  },
  empty: {
    padding: 24,
    textAlign: "center",
    color: "#999",
    fontSize: 14
  },
  groupItem: {
    display: "flex",
    alignItems: "center",
    padding: 12,
    borderBottom: "1px solid #f0f0f0",
    cursor: "pointer",
    transition: "background 0.2s"
  },
  activeItem: {
    background: "#f0f8ff"
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: "50%",
    marginRight: 12,
    flexShrink: 0
  },
  avatarImg: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    objectFit: "cover"
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    fontWeight: 600,
    fontSize: 16
  },
  info: {
    flex: 1,
    minWidth: 0
  },
  groupName: {
    fontWeight: 600,
    fontSize: 15,
    marginBottom: 4,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  groupMeta: {
    fontSize: 12,
    color: "#666",
    marginBottom: 2
  },
  onlineDot: {
    fontSize: 12
  },
  onlineText: {
    color: "#00a884",
    fontWeight: 500
  },
  description: {
    fontSize: 12,
    color: "#888",
    marginTop: 4,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  }
};
