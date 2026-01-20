import { useEffect, useRef, useState } from 'react';
import { connectSocket } from '../socket/socket';

const normalizeId = (v) => typeof v === "object" && v !== null ? v._id : v;

/**
 * Custom hook for managing socket connection and related events
 * Handles profile updates, online status, typing indicators, and group events
 */
export function useChatSocket(user, setChats, setActiveUser, setOnlineUsers, setLastSeen, setTypingUser, fetchMessages) {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user?.token) return;

    const socket = connectSocket(user.token);
    socketRef.current = socket;
    if (!socket) return;

    // Re-sync messages when socket connects/reconnects
    const handleConnect = () => {
      console.log('⚡ Socket connected/reconnected', socket.id);
    };

    const handleProfileUpdate = ({ userId, profilePic }) => {
      setChats((prev) =>
        prev.map((u) =>
          u._id === userId ? { ...u, profilePic } : u
        )
      );
    };

    const handleGroupCreated = (group) => {
      try {
        const g = { ...group, isGroup: true };
        setChats((prev) => [g, ...prev]);
      } catch (err) {
        console.error('group created handler error', err);
      }
    };

    const handleGroupUpdated = (group) => {
      try {
        const g = { ...group, isGroup: true };
        setChats((prev) => prev.map((c) => (String(c._id) === String(g._id) ? g : c)));
      } catch (err) {
        console.error('group updated handler error', err);
      }
    };

    const handleGroupDeleted = ({ groupId }) => {
      try {
        setChats((prev) => prev.filter((c) => String(c._id) !== String(groupId)));
        setActiveUser((prev) => (String(prev) === String(groupId) ? null : prev));
      } catch (err) {
        console.error('group deleted handler error', err);
      }
    };

    const handleGroupLeft = ({ groupId, userId }) => {
      try {
        if (String(userId) === String(user.mongoId)) {
          setChats((prev) => prev.filter((c) => String(c._id) !== String(groupId)));
        } else {
          setChats((prev) => prev.map((c) => {
            if (String(c._id) !== String(groupId)) return c;
            if (!c.members) return c;
            return {
              ...c,
              members: c.members.filter((m) => String(m.user?._id || m.user) !== String(userId))
            };
          }));
        }
      } catch (err) {
        console.error('group left handler error', err);
      }
    };

    const handleGroupRemoved = ({ groupId }) => {
      try {
        setChats((prev) => prev.filter((c) => String(c._id) !== String(groupId)));
        setActiveUser((prev) => (String(prev) === String(groupId) ? null : prev));
      } catch (err) {
        console.error('group removed handler error', err);
      }
    };

    const handleStatus = ({ id, online, time }) => {
      setOnlineUsers((prev) => ({ ...prev, [id]: online }));
      if (!online && time) {
        setLastSeen((prev) => ({ ...prev, [id]: time }));
      }
    };

    const handleTyping = ({ from }) => {
      const f = normalizeId(from);
      setTypingUser(f);
      clearTimeout(window.__typingTimer);
      window.__typingTimer = setTimeout(() => setTypingUser(null), 1200);
    };

    socket.on('connect', handleConnect);
    socket.on('profile:update', handleProfileUpdate);
    socket.on('group:created', handleGroupCreated);
    socket.on('group:updated', handleGroupUpdated);
    socket.on('group:deleted', handleGroupDeleted);
    socket.on('group:left', handleGroupLeft);
    socket.on('group:removed', handleGroupRemoved);
    socket.on('status', handleStatus);
    socket.on('typing', handleTyping);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('profile:update', handleProfileUpdate);
      socket.off('group:created', handleGroupCreated);
      socket.off('group:updated', handleGroupUpdated);
      socket.off('group:deleted', handleGroupDeleted);
      socket.off('group:left', handleGroupLeft);
      socket.off('group:removed', handleGroupRemoved);
      socket.off('status', handleStatus);
      socket.off('typing', handleTyping);
    };
  }, [user?.token, user?.mongoId, setChats, setActiveUser, setOnlineUsers, setLastSeen, setTypingUser]);

  return socketRef;
}
