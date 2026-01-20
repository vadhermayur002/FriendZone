const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const Group = require("../models/Group");
const Message = require("../models/Message");
const User = require("../models/User");
const crypto = require("crypto");

// Encryption setup - MUST match server.js
const ENC_KEY = crypto
  .createHash("sha256")
  .update(String(process.env.JWT_SECRET))
  .digest("base64")
  .substr(0, 32);

const IV = Buffer.alloc(16, 0);

function decrypt(text) {
  try {
    const decipher = crypto.createDecipheriv("aes-256-cbc", ENC_KEY, IV);
    return decipher.update(text, "hex", "utf8") + decipher.final("utf8");
  } catch {
    return text;
  }
}

/* ================= AUTH ================= */
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

/* ================= CREATE GROUP ================= */
router.post("/create", auth, async (req, res) => {
  try {
    const { name, members, description, profilePic } = req.body;
    if (!name || !members || members.length < 1)
      return res.status(400).json({ error: "Invalid data" });

    // Ensure unique member ids and include creator as admin
    const uniqueIds = [req.user.id, ...members.filter((m) => m !== req.user.id)];

    const memberDocs = uniqueIds.map((id) => ({ user: id, role: id === req.user.id ? 'admin' : 'member' }));

    const group = await Group.create({
      name,
      description: description || "",
      profilePic: profilePic || "",
      admin: req.user.id,
      members: memberDocs,
      isGroup: true
    });

    const populated = await Group.findById(group._id)
      .populate("members.user", "fullName profilePic")
      .populate("admin", "fullName profilePic");

    try {
      const serverMod = require("../server");
      const io = serverMod?.io;
      const userSocketMap = serverMod?.userSocketMap;

      if (!io || !userSocketMap) {
        console.warn("Group create: io or userSocketMap not available yet");
      } else {
        populated.members.forEach((m) => {
          try {
            const uid = m.user?._id?.toString ? m.user._id.toString() : String(m.user);
            const sid = userSocketMap.get(uid);
            if (sid) io.to(sid).emit("group:created", populated);
          } catch (err) {
            console.error("Failed to notify user on group create:", m, err);
          }
        });
      }
    } catch (err) {
      console.error("Error while notifying group members:", err);
    }

    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Group create failed" });
  }
});

/* ================= MY GROUPS ================= */
router.get("/my", auth, async (req, res) => {
  const groups = await Group.find({ 'members.user': req.user.id })
    .populate("members.user", "fullName profilePic")
    .populate("admin", "fullName profilePic");
  res.json(groups);
});

/* ================= GROUP MESSAGES ================= */
router.get('/:groupId/messages', auth, async (req, res) => {
  try {
    const { groupId } = req.params;
    
    console.log('Fetching messages for group:', groupId);
    
    const msgs = await Message.find({ type: 'group', to: groupId })
      .populate('from', 'fullName profilePic')
      .sort({ createdAt: 1 });

    console.log('Found messages:', msgs.length);

    // Decrypt messages
    const decrypted = msgs.map(m => ({
      ...m.toObject(),
      text: m.text ? decrypt(m.text) : ""
    }));

    res.json(decrypted);
  } catch (err) {
    console.error('GROUP MESSAGES ERROR:', err);
    console.error('Error stack:', err.stack);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

/* ================= DELETE GROUP (ADMIN ONLY) ================= */
router.post('/delete', auth, async (req, res) => {
  try {
    const { groupId } = req.body;
    if (!groupId) return res.status(400).json({ error: 'Group id required' });

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    if (String(group.admin) !== req.user.id) return res.status(403).json({ error: 'Only admin can delete group' });

    await Group.deleteOne({ _id: groupId });

    try {
      const serverMod = require('../server');
      const io = serverMod?.io;
      const userSocketMap = serverMod?.userSocketMap;

      if (io && userSocketMap) {
        group.members.forEach((m) => {
          try {
            const uid = m.user?._id?.toString ? m.user._id.toString() : String(m.user);
            const sid = userSocketMap.get(uid);
            if (sid) io.to(sid).emit('group:deleted', { groupId });
          } catch (err) {
            console.error('Failed to notify user about group deletion:', m, err);
          }
        });
      }
    } catch (err) {
      console.error('Group delete notify error:', err);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE GROUP ERROR:', err);
    res.status(500).json({ error: 'Delete group failed' });
  }
});

/* ================= UPDATE GROUP (NAME / DP) ================= */
router.post("/update", auth, async (req, res) => {
  try {
    const { groupId, name, profilePic, description } = req.body;
    
    console.log("📝 Update Group Request:", { groupId, name, profilePic, description });

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (group.admin.toString() !== req.user.id)
      return res.status(403).json({ error: "Only admin allowed" });

    if (name) group.name = name;
    if (profilePic !== undefined) group.profilePic = profilePic;
    if (description !== undefined) group.description = description;

    await group.save();
    
    console.log("💾 Group saved:", { name: group.name, profilePic: group.profilePic });

    const updated = await Group.findById(groupId)
      .populate("members.user", "fullName profilePic")
      .populate("admin", "fullName profilePic");
    
    console.log("📤 Sending updated group:", { 
      id: updated._id, 
      name: updated.name, 
      profilePic: updated.profilePic 
    });

    try {
    const serverMod = require("../server");
    const io = serverMod?.io;
    const userSocketMap = serverMod?.userSocketMap;

    updated.members.forEach((m) => {
      try {
        const uid = m.user?._id?.toString ? m.user._id.toString() : String(m.user);
        const sid = userSocketMap.get(uid);
        if (sid) io.to(sid).emit("group:updated", updated);
      } catch (err) {
        console.error("Failed to notify user on group update:", m, err);
      }
    });
  } catch (err) {
    console.error("Notify group update error:", err);
  }

  res.json(updated);
  } catch (err) {
    console.error("UPDATE GROUP ERROR:", err);
    res.status(500).json({ error: "Update failed" });
  }
});

/* ================= LEAVE GROUP ================= */
router.post("/leave", auth, async (req, res) => {
  const { groupId } = req.body;

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: "Group not found" });

  // Remove member subdocs where member.user matches
  group.members = group.members.filter(
    (m) => String(m.user) !== req.user.id
  );

  // admin leaves → assign new admin (first remaining member)
  if (String(group.admin) === req.user.id) {
    group.admin = group.members[0] ? group.members[0].user : null;
  }

  await group.save();

  try {
    const serverMod = require("../server");
    const io = serverMod?.io;
    const userSocketMap = serverMod?.userSocketMap;

    group.members.forEach((m) => {
      try {
        const uid = m.user?._id?.toString ? m.user._id.toString() : String(m.user);
        const sid = userSocketMap.get(uid);
        if (sid) io.to(sid).emit("group:left", {
          groupId,
          userId: req.user.id
        });
      } catch (err) {
        console.error("Failed to notify user on group leave:", m, err);
      }
    });
  } catch (err) {
    console.error("Notify group leave error:", err);
  }

  res.json({ success: true });
});

/* ================= ADD MEMBERS (ADMIN ONLY) ================= */
router.post("/add-members", auth, async (req, res) => {
  try {
    const { groupId, memberIds } = req.body;
    if (!groupId || !memberIds || memberIds.length < 1) {
      return res.status(400).json({ error: "Group ID and member IDs required" });
    }

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (String(group.admin) !== req.user.id) {
      return res.status(403).json({ error: "Only admin can add members" });
    }

    // Get existing member IDs
    const existingIds = group.members.map(m => String(m.user));
    
    // Filter out already existing members
    const newMemberIds = memberIds.filter(id => !existingIds.includes(String(id)));

    // Add new members
    newMemberIds.forEach(id => {
      group.members.push({ user: id, role: "member" });
    });

    await group.save();

    const updated = await Group.findById(groupId)
      .populate("members.user", "fullName profilePic")
      .populate("admin", "fullName profilePic");

    try {
      const serverMod = require("../server");
      const io = serverMod?.io;
      const userSocketMap = serverMod?.userSocketMap;

      if (io && userSocketMap) {
        // Notify all members including new ones
        updated.members.forEach((m) => {
          try {
            const uid = m.user?._id?.toString ? m.user._id.toString() : String(m.user);
            const sid = userSocketMap.get(uid);
            if (sid) io.to(sid).emit("group:updated", updated);
          } catch (err) {
            console.error("Failed to notify user on member add:", m, err);
          }
        });
      }
    } catch (err) {
      console.error("Notify member add error:", err);
    }

    res.json(updated);
  } catch (err) {
    console.error("ADD MEMBERS ERROR:", err);
    res.status(500).json({ error: "Failed to add members" });
  }
});

/* ================= REMOVE MEMBER (ADMIN ONLY) ================= */
router.post("/remove-member", auth, async (req, res) => {
  try {
    const { groupId, memberId } = req.body;
    if (!groupId || !memberId) {
      return res.status(400).json({ error: "Group ID and member ID required" });
    }

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });

    if (String(group.admin) !== req.user.id) {
      return res.status(403).json({ error: "Only admin can remove members" });
    }

    // Can't remove the admin
    if (String(memberId) === String(group.admin)) {
      return res.status(400).json({ error: "Cannot remove group admin" });
    }

    // Remove the member
    group.members = group.members.filter(
      (m) => String(m.user) !== String(memberId)
    );

    await group.save();

    const updated = await Group.findById(groupId)
      .populate("members.user", "fullName profilePic")
      .populate("admin", "fullName profilePic");

    try {
      const serverMod = require("../server");
      const io = serverMod?.io;
      const userSocketMap = serverMod?.userSocketMap;

      if (io && userSocketMap) {
        // Notify removed member
        const removedSid = userSocketMap.get(String(memberId));
        if (removedSid) {
          io.to(removedSid).emit("group:removed", { groupId });
        }

        // Notify remaining members
        updated.members.forEach((m) => {
          try {
            const uid = m.user?._id?.toString ? m.user._id.toString() : String(m.user);
            const sid = userSocketMap.get(uid);
            if (sid) io.to(sid).emit("group:updated", updated);
          } catch (err) {
            console.error("Failed to notify user on member remove:", m, err);
          }
        });
      }
    } catch (err) {
      console.error("Notify member remove error:", err);
    }

    res.json(updated);
  } catch (err) {
    console.error("REMOVE MEMBER ERROR:", err);
    res.status(500).json({ error: "Failed to remove member" });
  }
});

module.exports = router;
