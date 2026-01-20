import { useEffect, useState, useCallback, useMemo } from 'react';
import { connectSocket } from '../socket/socket';
import { API_BASE_URL } from '../config/api';

const normalizeId = (v) => typeof v === "object" && v !== null ? v._id : v;
const isWindowFocused = () => document.visibilityState === "visible";

/**
 * Custom hook for managing messages and message-related socket events
 * Handles fetching, sending, receiving, and updating messages
 */
export function useMessages(user, activeUser, activeChatUser, socketRef, chats, setChats) {
  const [messages, setMessages] = useState([]);

  // Memoized function to add incoming messages
  const addIncomingMessage = useCallback((msg) => {
    console.log("📨 [ADD INCOMING]", { id: msg._id, from: msg.from, to: msg.to });
    setMessages((prev) => {
      // Deduplication check
      if (prev.some((m) => String(m._id) === String(msg._id))) {
        console.log("⚠️ [DUPLICATE]", msg._id);
        return prev;
      }
      const updated = [...prev, msg];
      console.log("✅ [MESSAGE ADDED]", msg._id, "Total:", updated.length);
      return updated;
    });
  }, []);

  // Memoize filtered messages for ChatWindow to prevent unnecessary re-renders
  const filteredMessages = useMemo(() => {
    if (!activeUser) return [];
    
    // For group messages
    if (activeChatUser && activeChatUser.isGroup) {
      return messages.filter((m) => String(m.to) === String(activeUser));
    }
    
    // For private messages - show messages between me and activeUser
    return messages.filter((m) => 
      (String(m.from) === String(user.mongoId) && String(m.to) === String(activeUser)) ||
      (String(m.from) === String(activeUser) && String(m.to) === String(user.mongoId))
    );
  }, [messages, activeUser, activeChatUser, user.mongoId]);

  // Fetch messages for active chat
  const fetchMessages = useCallback(async () => {
    if (!activeUser) return;

    try {
      const myId = user.mongoId;

      // GROUP chat messages
      if (activeChatUser && activeChatUser.isGroup) {
        const res = await fetch(`${API_BASE_URL}/groups/${activeUser}/messages`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        if (!res.ok) {
          console.error('Failed to fetch group messages', res.status, await res.text());
          return;
        }
        const data = await res.json();

        const visible = data
          .filter(Boolean)
          .map((m) => ({
            _id: String(m._id),
            text: typeof m.text === "string" ? m.text : "",
            from: normalizeId(m.from),
            to: String(m.to),
            type: 'group',
            deletedForEveryone: !!m.deletedForEveryone,
            createdAt: m.createdAt || null,
            file: m.attachment && m.attachment.url
              ? { name: m.attachment.url.split('/').pop(), type: m.attachment.type || m.attachment.mimetype || '', url: m.attachment.url, size: m.attachment.size || null }
              : null
          }));

        visible.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        setMessages(visible);
        return;
      }

      // PRIVATE chat messages
      const res = await fetch(`${API_BASE_URL}/messages/${user.mongoId}/${activeUser}`);
      if (!res.ok) {
        console.error('Failed to fetch private messages', res.status, await res.text());
        return;
      }
      const data = await res.json();

      const visible = data
        .filter((m) => {
          if (!m) return false;
          if (m.deletedForEveryone) return true;
          if (Array.isArray(m.deletedFor)) {
            return !m.deletedFor.map((id) => String(id)).includes(String(myId));
          }
          return true;
        })
        .map((m) => ({
          _id: String(m._id),
          text: typeof m.text === "string" ? m.text : "",
          from: normalizeId(m.from),
          to: normalizeId(m.to),
          deletedForEveryone: !!m.deletedForEveryone,
          status: m.status || 'sent',
          deliveredAt: m.deliveredAt || null,
          seenAt: m.seenAt || null,
          forwarded: !!m.forwarded,
          createdAt: m.createdAt || null,
          file: m.attachment && m.attachment.url
            ? {
                name: m.attachment.url.split('/').pop(),
                type: m.attachment.type || m.attachment.mimetype || '',
                url: m.attachment.url,
                size: m.attachment.size || null
              }
            : null
        }))
        .filter(Boolean);

      visible.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setMessages(visible);
    } catch (err) {
      console.error(err);
    }
  }, [activeUser, activeChatUser, user.mongoId, user.token]);

  // Message socket listeners
  useEffect(() => {
    const socket = connectSocket(user.token);
    if (!socket) return;

    socket.on("msg", (msg) => {
      console.log("📨 [MSG RECEIVED]", { id: msg._id, cid: msg.cid, from: msg.from, to: msg.to });
      
      const from = normalizeId(msg.from);
      const to = normalizeId(msg.to);

      const incoming = {
        _id: String(msg._id),
        text: msg.text || "",
        from: normalizeId(msg.from),
        to: normalizeId(msg.to),
        file: msg.attachment && msg.attachment.url
          ? { name: msg.attachment.url.split('/').pop(), type: msg.attachment.type || msg.attachment.mimetype || '', url: msg.attachment.url, size: msg.attachment.size || null }
          : null,
        status: msg.status || 'sent',
        cid: msg.cid || null,
        forwarded: !!msg.forwarded,
        createdAt: msg.createdAt || new Date()
      };

      // Better reconciliation - replace temp message with server message if cid matches
      if (incoming.cid) {
        console.log("✏️ [RECONCILING]", incoming.cid);
        setMessages((prev) => {
          const tempIndex = prev.findIndex((m) => m.cid && String(m.cid) === String(incoming.cid));
          if (tempIndex !== -1) {
            const updated = [...prev];
            updated[tempIndex] = incoming;
            console.log("✅ [TEMP REPLACED]", incoming._id);
            return updated;
          }
          console.log("⚠️ [CID NOT FOUND, ADDING]", incoming.cid);
          return [...prev, incoming];
        });
        
        // Update chat list preview
        if (to === user.mongoId && from !== user.mongoId) {
          setChats((prev) =>
            prev.map((c) => {
              if (String(c._id) === String(from)) {
                return {
                  ...c,
                  lastMessage: incoming.text || (incoming.file ? '[Attachment]' : c.lastMessage),
                  lastMessageTime: incoming.createdAt
                };
              }
              return c;
            })
          );
        }
        return;
      }

      addIncomingMessage(incoming);

      if (to === user.mongoId && from !== user.mongoId) {
        setChats((prev) =>
          prev.map((c) => {
            if (String(c._id) === String(from)) {
              return {
                ...c,
                lastMessage: incoming.text || (incoming.file ? '[Attachment]' : c.lastMessage),
                lastMessageTime: incoming.createdAt
              };
            }
            return c;
          })
        );
      }
    });

    // Handle group messages
    socket.on('groupMsg', (msg) => {
      try {
        const incoming = {
          _id: String(msg._id),
          text: msg.text || '',
          from: normalizeId(msg.from),
          to: String(msg.to),
          type: 'group',
          file: msg.attachment && msg.attachment.url
            ? { name: msg.attachment.url.split('/').pop(), type: msg.attachment.type || msg.attachment.mimetype || '', url: msg.attachment.url, size: msg.attachment.size || null }
            : null,
          cid: msg.cid || null,
          createdAt: msg.createdAt || new Date()
        };

        if (incoming.cid) {
          setMessages((prev) => {
            const tempIndex = prev.findIndex((m) => m.cid && String(m.cid) === String(incoming.cid));
            if (tempIndex !== -1) {
              const updated = [...prev];
              updated[tempIndex] = incoming;
              console.log("✅ [GROUP TEMP REPLACED]", incoming._id);
              return updated;
            }
            console.log("⚠️ [GROUP CID NOT FOUND]", incoming.cid);
            return [...prev, incoming];
          });
        } else {
          addIncomingMessage(incoming);
        }

        setChats((prev) =>
          prev.map((c) =>
            String(c._id) === String(incoming.to)
              ? {
                  ...c,
                  lastMessage: incoming.text || (incoming.file ? '[Attachment]' : c.lastMessage),
                  lastMessageTime: incoming.createdAt
                }
              : c
          )
        );
      } catch (err) {
        console.error('groupMsg handler error', err);
      }
    });

    socket.on("delivered", ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(messageId) ? { ...m, status: "delivered", deliveredAt: new Date() } : m
        )
      );
    });

    socket.on("seen", ({ messageIds, by }) => {
      if (!Array.isArray(messageIds)) return;
      
      setMessages((prev) =>
        prev.map((m) =>
          messageIds.map(String).includes(String(m._id))
            ? { ...m, status: "seen", seenAt: new Date() }
            : m
        )
      );
    });

    socket.on('message:deleted', ({ messageId, forEveryone }) => {
      if (forEveryone) {
        setMessages((prev) =>
          prev.map((m) =>
            String(m._id) === String(messageId)
              ? { ...m, deletedForEveryone: true }
              : m
          )
        );
      } else {
        setMessages((prev) => prev.filter((m) => String(m._id) !== String(messageId)));
      }
    });

    return () => {
      socket.off("msg");
      socket.off("groupMsg");
      socket.off("delivered");
      socket.off("seen");
      socket.off("message:deleted");
    };
  }, [addIncomingMessage, user.token, user.mongoId, setChats]);

  // Handle active user change
  useEffect(() => {
    if (!activeUser) return;

    console.log("🔄 [SWITCHING TO CHAT]", activeUser);
    fetchMessages();

    const timer = setTimeout(() => {
      setChats((prev) => {
        let changed = false;
        const next = prev.map((c) => {
          if (String(c._id) === String(activeUser)) {
            if (c.unreadCount && c.unreadCount > 0) {
              changed = true;
              return { ...c, unreadCount: 0 };
            }
            return c;
          }
          return c;
        });
        return changed ? next : prev;
      });

      try {
        if (socketRef.current && activeUser) {
          socketRef.current.emit('seen', { from: activeUser });
        }
      } catch (err) {
        console.error('seen emit error', err);
      }

      try {
        const chat = chats.find((c) => String(c._id) === String(activeUser));
        if (chat && chat.isGroup && socketRef.current) {
          socketRef.current.emit('joinGroup', activeUser);
        }
      } catch (err) {
        console.error('joinGroup emit error', err);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [activeUser, user.mongoId, fetchMessages, socketRef, chats, setChats]);

  // Auto-mark messages as seen when window is focused
  useEffect(() => {
    if (!activeUser || !socketRef.current || !isWindowFocused() || !messages.length) return;

    const lastMsg = messages[messages.length - 1];
    if (lastMsg.from === activeUser && lastMsg.status !== "seen") {
      socketRef.current.emit("seen", {
        from: activeUser,
        lastMessageId: lastMsg._id
      });
    }
  }, [activeUser, messages, user.mongoId, socketRef]);

  // Send message function
  const send = useCallback(async (text, file) => {
    if (!socketRef.current || !activeUser) return;

    let fileData = null;

    if (file) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch(`${API_BASE_URL}/upload/file`, {
          method: "POST",
          body: formData
        });
        
        if (!res.ok) {
          throw new Error(`Upload failed: ${res.statusText}`);
        }
        
        fileData = await res.json();
        console.log("File uploaded:", fileData);
      } catch (err) {
        console.error("File upload failed:", err);
        alert("File upload failed. Please try again.");
        return;
      }
    }

    const attachment = fileData
      ? { type: fileData.type || fileData.mimetype || 'file', url: fileData.url }
      : null;

    const cid = Date.now().toString() + '-' + Math.random().toString(36).slice(2,8);

    console.log("📤 [SENDING]", { cid, from: user.mongoId, to: activeUser, text });

    // Check if sending to group and use appropriate event
    if (activeChatUser && activeChatUser.isGroup) {
      socketRef.current.emit("groupMsg", {
        cid,
        groupId: activeUser,
        text: text || "",
        attachment
      });
    } else {
      socketRef.current.emit("msg", {
        cid,
        from: user.mongoId,
        to: activeUser,
        text: text || "",
        attachment
      });
    }

    // Immediately add to local messages for instant feedback
    const tempMsg = {
      _id: Date.now().toString(),
      cid,
      from: user.mongoId,
      to: activeUser,
      text: text || "",
      type: (activeChatUser && activeChatUser.isGroup) ? 'group' : 'private',
      file: fileData
        ? { name: fileData.url.split('/').pop(), type: fileData.mimetype || fileData.type, url: fileData.url, size: fileData.size }
        : null,
      status: "sent",
      createdAt: new Date()
    };
    console.log("📝 [TEMP MSG]", tempMsg);
    setMessages((prev) => [...prev, tempMsg]);

    // Update chat preview
    setChats((prev) =>
      prev.map((c) =>
        String(c._id) === String(activeUser)
          ? {
              ...c,
              lastMessage: text || (fileData ? '[Attachment]' : c.lastMessage),
              lastMessageTime: new Date()
            }
          : c
      )
    );
  }, [socketRef, activeUser, activeChatUser, user.mongoId, setChats]);

  // Emit typing indicator
  const emitTyping = useCallback(() => {
    if (!activeUser || !socketRef.current) return;
    socketRef.current.emit("typing", {
      from: user.mongoId,
      to: activeUser
    });
  }, [activeUser, socketRef, user.mongoId]);

  return {
    messages: filteredMessages,
    send,
    emitTyping,
    setMessages,
    fetchMessages
  };
}
