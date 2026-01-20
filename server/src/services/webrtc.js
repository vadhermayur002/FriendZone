// src/services/webrtc.js

const rtcConfig = {
  iceServers: [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
        'stun:stun3.l.google.com:19302',
        'stun:stun4.l.google.com:19302',
      ]
    }
  ],
  iceCandidatePoolSize: 10,
};

class WebRTCService {
  constructor() {
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.socket = null;
    this.onRemoteStreamCallback = null;
    this.onConnectionStateChangeCallback = null;
  }

  setSocket(socket) {
    this.socket = socket;
  }

  setOnRemoteStream(callback) {
    this.onRemoteStreamCallback = callback;
  }

  setOnConnectionStateChange(callback) {
    this.onConnectionStateChangeCallback = callback;
  }

  async initializePeerConnection(targetUserId) {
    console.log("🔗 Initializing WebRTC peer connection");

    if (this.peerConnection) {
      console.log("⚠️ Closing existing peer connection");
      this.closePeerConnection();
    }

    this.peerConnection = new RTCPeerConnection(rtcConfig);

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        console.log("🧊 Sending ICE candidate");
        this.socket.emit("call:ice", {
          to: targetUserId,
          candidate: event.candidate
        });
      }
    };

    this.peerConnection.ontrack = (event) => {
      console.log("🎥 Received remote track");
      this.remoteStream = event.streams[0];
      if (this.onRemoteStreamCallback) {
        this.onRemoteStreamCallback(event.streams[0]);
      }
    };

    this.peerConnection.oniceconnectionstatechange = () => {
      const state = this.peerConnection.iceConnectionState;
      console.log("🔌 ICE connection state:", state);
      
      if (this.onConnectionStateChangeCallback) {
        this.onConnectionStateChangeCallback(state);
      }

      if (state === "failed" || state === "disconnected" || state === "closed") {
        console.log("❌ Connection failed/disconnected");
      }
    };

    if (this.localStream) {
      console.log("➕ Adding local tracks to peer connection");
      this.localStream.getTracks().forEach((track) => {
        this.peerConnection.addTrack(track, this.localStream);
      });
    }

    return this.peerConnection;
  }

  async getUserMedia(constraints = { audio: true, video: false }) {
    console.log("🎤 Requesting user media:", constraints);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.localStream = stream;
      console.log("✅ Got local stream");
      return stream;
    } catch (err) {
      console.error("❌ Failed to get user media:", err);
      throw err;
    }
  }

  async createOffer() {
    if (!this.peerConnection) {
      throw new Error("Peer connection not initialized");
    }

    console.log("📤 Creating offer");
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    console.log("✅ Offer created and set as local description");
    return offer;
  }

  async createAnswer() {
    if (!this.peerConnection) {
      throw new Error("Peer connection not initialized");
    }

    console.log("📤 Creating answer");
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    console.log("✅ Answer created and set as local description");
    return answer;
  }

  async handleOffer(offer) {
    if (!this.peerConnection) {
      throw new Error("Peer connection not initialized");
    }

    console.log("📨 Setting remote description (offer)");
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    console.log("✅ Remote description set");
  }

  async handleAnswer(answer) {
    if (!this.peerConnection) {
      throw new Error("Peer connection not initialized");
    }

    console.log("📬 Setting remote description (answer)");
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    console.log("✅ Remote description set");
  }

  async handleIceCandidate(candidate) {
    if (!this.peerConnection) {
      console.warn("⚠️ Peer connection not ready for ICE candidate");
      return;
    }

    try {
      console.log("🧊 Adding ICE candidate");
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      console.log("✅ ICE candidate added");
    } catch (err) {
      console.error("❌ Error adding ICE candidate:", err);
    }
  }

  closePeerConnection() {
    console.log("🔌 Closing peer connection");
    
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
  }

  stopLocalStream() {
    console.log("🛑 Stopping local stream");
    
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        track.stop();
        console.log(`🛑 Stopped track: ${track.kind}`);
      });
      this.localStream = null;
    }
  }

  stopRemoteStream() {
    console.log("🛑 Stopping remote stream");
    
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach((track) => {
        track.stop();
      });
      this.remoteStream = null;
    }
  }

  cleanup() {
    console.log("🧹 Cleaning up WebRTC service");
    this.closePeerConnection();
    this.stopLocalStream();
    this.stopRemoteStream();
  }

  getLocalStream() {
    return this.localStream;
  }

  getRemoteStream() {
    return this.remoteStream;
  }

  getPeerConnection() {
    return this.peerConnection;
  }

  getConnectionState() {
    return this.peerConnection?.iceConnectionState || 'new';
  }
}

module.exports = new WebRTCService();
