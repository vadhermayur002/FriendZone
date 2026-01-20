import { useEffect, useRef, useState } from 'react';
import { connectSocket } from '../socket/socket';

const rtcConfig = {
  iceServers: [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
      ]
    }
  ],
  iceCandidatePoolSize: 10,
};

/**
 * Custom hook for managing WebRTC calls
 * Handles call initialization, accepting, rejecting, and cleanup
 */
export function useCalls(user, socketRef) {
  const [call, setCall] = useState(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);

  async function initializePeerConnection() {
    const peer = new RTCPeerConnection(rtcConfig);

    peer.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        const target = call && call.to ? call.to : null;
        if (target) {
          socketRef.current.emit("call:ice", {
            to: target,
            candidate: event.candidate
          });
        } else {
          console.warn('ICE candidate generated but call target not set, skipping emit', event.candidate);
        }
      }
    };

    peer.ontrack = (event) => {
      remoteStreamRef.current = event.streams[0];
      if (call) {
        setCall((c) => ({ ...c, remoteStream: event.streams[0] }));
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peer.addTrack(track, localStreamRef.current);
      });
    }

    peerRef.current = peer;
  }

  useEffect(() => {
    const socket = connectSocket(user.token);
    if (!socket) return;

    const handleCallIncoming = async (data) => {
      setCall({
        type: data.type === "video" ? "video" : "voice",
        from: data.from,
        to: user.mongoId,
        state: "incoming"
      });
    };

    const handleCallAccept = async ({ from }) => {
      setCall((c) => ({ ...c, state: "accepted" }));
      if (!peerRef.current) {
        await initializePeerConnection();
      }
      const offer = await peerRef.current.createOffer();
      await peerRef.current.setLocalDescription(offer);
      socket.emit("call:offer", { to: from || call.to, offer });
    };

    const handleCallReject = () => cleanupCall();
    const handleCallEnd = () => cleanupCall();

    const handleCallIce = async ({ candidate }) => {
      try {
        if (peerRef.current && candidate) {
          await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (err) {
        console.error("ICE candidate error:", err);
      }
    };

    const handleCallOffer = async ({ offer, from }) => {
      if (!peerRef.current) {
        await initializePeerConnection();
      }
      await peerRef.current.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerRef.current.createAnswer();
      await peerRef.current.setLocalDescription(answer);
      socket.emit("call:answer", { to: from, answer });
    };

    const handleCallAnswer = async ({ answer }) => {
      if (peerRef.current) {
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    socket.on("call:incoming", handleCallIncoming);
    socket.on("call:accept", handleCallAccept);
    socket.on("call:reject", handleCallReject);
    socket.on("call:end", handleCallEnd);
    socket.on("call:ice", handleCallIce);
    socket.on("call:offer", handleCallOffer);
    socket.on("call:answer", handleCallAnswer);

    return () => {
      socket.off("call:incoming", handleCallIncoming);
      socket.off("call:accept", handleCallAccept);
      socket.off("call:reject", handleCallReject);
      socket.off("call:end", handleCallEnd);
      socket.off("call:ice", handleCallIce);
      socket.off("call:offer", handleCallOffer);
      socket.off("call:answer", handleCallAnswer);
    };
  }, [user.token, user.mongoId, call]);

  async function startCall(type, activeUser) {
    try {
      const constraints = {
        audio: true,
        video: type === "video"
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;

      setCall({
        type,
        from: user.mongoId,
        to: activeUser,
        state: "calling",
        localStream: stream
      });

      socketRef.current.emit("call:start", {
        to: activeUser,
        from: user.mongoId,
        type: type === "video" ? "video" : "voice"
      });

      await initializePeerConnection();
    } catch (err) {
      console.error("Failed to start call:", err);
      alert("Could not access camera/microphone. Please check permissions.");
      cleanupCall();
    }
  }

  async function acceptCall() {
    try {
      const constraints = {
        audio: true,
        video: call.type === "video"
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;

      setCall((c) => ({ ...c, state: "accepted", localStream: stream }));

      socketRef.current.emit("call:accept", {
        to: call.from,
        from: user.mongoId
      });

      await initializePeerConnection();
    } catch (err) {
      console.error("Failed to accept call:", err);
      alert("Could not access camera/microphone. Please check permissions.");
      rejectCall();
    }
  }

  function rejectCall() {
    if (socketRef.current && call) {
      socketRef.current.emit("call:reject", {
        to: call.from || call.to,
        from: user.mongoId
      });
    }
    cleanupCall();
  }

  function endCall() {
    if (socketRef.current && call) {
      socketRef.current.emit("call:end", {
        to: call.from === user.mongoId ? call.to : call.from,
        from: user.mongoId
      });
    }
    cleanupCall();
  }

  function cleanupCall() {
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
    
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((t) => t.stop());
      remoteStreamRef.current = null;
    }
    
    setCall(null);
  }

  return {
    call,
    peerRef,
    localStreamRef,
    startCall,
    acceptCall,
    rejectCall,
    endCall
  };
}
