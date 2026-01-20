import React, { useEffect, useRef } from "react";

export default function CallModal({
  call,
  socket,
  peerRef,
  localStreamRef,
  remoteStream,
  onAccept,
  onReject,
  onEnd
}) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  useEffect(() => {
    if (localVideoRef.current && call?.localStream) {
      localVideoRef.current.srcObject = call.localStream;
    }
  }, [call?.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  if (!call) return null;

  const isIncoming = call.state === "incoming";
  const isActive = call.state === "accepted";
  const isCalling = call.state === "calling";

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>
            {call.type === "video" ? "📹 Video Call" : "📞 Voice Call"}
          </h3>
        </div>

        <div style={styles.content}>
          {isIncoming && (
            <div style={styles.incoming}>
              <div style={styles.avatar}>👤</div>
              <p style={styles.callerName}>Incoming Call...</p>
              <div style={styles.btnRow}>
                <button style={styles.acceptBtn} onClick={onAccept}>
                  ✓ Accept
                </button>
                <button style={styles.rejectBtn} onClick={onReject}>
                  ✕ Reject
                </button>
              </div>
            </div>
          )}

          {isCalling && (
            <div style={styles.calling}>
              <div style={styles.avatar}>👤</div>
              <p style={styles.callerName}>Calling...</p>
              <button style={styles.endBtn} onClick={onEnd}>
                End Call
              </button>
            </div>
          )}

          {isActive && (
            <div style={styles.active}>
              {call.type === "video" && (
                <div style={styles.videoContainer}>
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    style={styles.remoteVideo}
                  />
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    style={styles.localVideo}
                  />
                </div>
              )}

              {call.type === "voice" && (
                <div style={styles.voiceActive}>
                  <div style={styles.avatar}>👤</div>
                  <p style={styles.callerName}>Call in progress...</p>
                  <audio ref={remoteVideoRef} autoPlay />
                  <audio ref={localVideoRef} autoPlay muted />
                </div>
              )}

              <button style={styles.endBtn} onClick={onEnd}>
                End Call
              </button>
            </div>
          )}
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
    background: "rgba(0, 0, 0, 0.8)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999
  },

  modal: {
    background: "#fff",
    borderRadius: 12,
    width: "90%",
    maxWidth: 600,
    maxHeight: "90vh",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column"
  },

  header: {
    padding: 20,
    borderBottom: "1px solid #e0e0e0",
    background: "#f5f5f5"
  },

  title: {
    margin: 0,
    fontSize: 18,
    fontWeight: 600,
    color: "#111"
  },

  content: {
    padding: 30,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 300
  },

  incoming: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 20
  },

  calling: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 20
  },

  active: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 20,
    width: "100%"
  },

  avatar: {
    width: 80,
    height: 80,
    borderRadius: "50%",
    background: "#00a884",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 40
  },

  callerName: {
    fontSize: 18,
    fontWeight: 500,
    color: "#111",
    margin: 0
  },

  btnRow: {
    display: "flex",
    gap: 15,
    marginTop: 10
  },

  acceptBtn: {
    padding: "12px 30px",
    background: "#00a884",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer"
  },

  rejectBtn: {
    padding: "12px 30px",
    background: "#ef4444",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer"
  },

  endBtn: {
    padding: "12px 30px",
    background: "#ef4444",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    fontSize: 16,
    fontWeight: 600,
    cursor: "pointer",
    marginTop: 10
  },

  videoContainer: {
    position: "relative",
    width: "100%",
    height: 400,
    background: "#000",
    borderRadius: 8,
    overflow: "hidden"
  },

  remoteVideo: {
    width: "100%",
    height: "100%",
    objectFit: "cover"
  },

  localVideo: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 150,
    height: 100,
    objectFit: "cover",
    borderRadius: 8,
    border: "2px solid #fff"
  },

  voiceActive: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 20
  }
};