import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { safetyApi } from '../api/services';
import { extractApiError } from '../api/client';

const SIGNALING_URL = import.meta.env.VITE_SIGNALING_URL || 'http://127.0.0.1:3001';

export function useVideoChatEngine({ token, user, enabled }) {
  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const sessionUuidRef = useRef(null);
  const initiatorRef = useRef(false);
  const iceConfigRef = useRef(null);
  const pendingIceRef = useRef([]);
  const handshakeTimerRef = useRef(null);
  const iceRecoveryTimerRef = useRef(null);
  const skipTransitionTimerRef = useRef(null);
  const autoRequeueTimerRef = useRef(null);
  const isStoppedRef = useRef(true);
  const activeScopeRef = useRef(user?.profile?.preferred_scope || 'country');
  const userRegionRef = useRef({
    country_id: user?.profile?.country_id ?? null,
    province_id: user?.profile?.province_id ?? null,
    city_id: user?.profile?.city_id ?? null,
  });

  useEffect(() => {
    userRegionRef.current = {
      country_id: user?.profile?.country_id ?? null,
      province_id: user?.profile?.province_id ?? null,
      city_id: user?.profile?.city_id ?? null,
    };
  }, [user?.profile?.country_id, user?.profile?.province_id, user?.profile?.city_id]);

  const [socketConnected, setSocketConnected] = useState(false);
  const [status, setStatus] = useState('idle');
  const [transitionMode, setTransitionMode] = useState(null);
  const [partner, setPartner] = useState(null);
  const [sessionUuid, setSessionUuid] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchTimedOut, setSearchTimedOut] = useState(false);
  const [partnerChatDisabled, setPartnerChatDisabled] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [callSeconds, setCallSeconds] = useState(0);
  const [onlineStats, setOnlineStats] = useState({
    online_users: 0,
    searching_users: 0,
    in_call_users: 0,
  });

  const clearTransitionTimers = useCallback(() => {
    if (skipTransitionTimerRef.current) {
      clearTimeout(skipTransitionTimerRef.current);
      skipTransitionTimerRef.current = null;
    }
    if (autoRequeueTimerRef.current) {
      clearTimeout(autoRequeueTimerRef.current);
      autoRequeueTimerRef.current = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (handshakeTimerRef.current) {
      clearTimeout(handshakeTimerRef.current);
      handshakeTimerRef.current = null;
    }
    if (iceRecoveryTimerRef.current) {
      clearTimeout(iceRecoveryTimerRef.current);
      iceRecoveryTimerRef.current = null;
    }
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    clearTimers();
    pendingIceRef.current = [];

    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }

    setRemoteStream(null);
  }, [clearTimers]);

  const resetSessionState = useCallback(
    (nextStatus = 'idle') => {
      cleanupPeerConnection();
      sessionUuidRef.current = null;
      initiatorRef.current = false;
      setSessionUuid(null);
      setPartner(null);
      setMessages([]);
      setUnreadCount(0);
      setPartnerChatDisabled(false);
      setCallSeconds(0);
      if (nextStatus === 'idle') {
        setTransitionMode(null);
      }
      setStatus(nextStatus);
    },
    [cleanupPeerConnection]
  );

  useEffect(() => {
    if (status !== 'in_call') return undefined;
    const interval = setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [status]);

  const loadIceConfig = useCallback(async () => {
    if (iceConfigRef.current) return iceConfigRef.current;
    try {
      const data = await safetyApi.iceServers();
      iceConfigRef.current = data;
      return data;
    } catch {
      return {
        iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }],
        iceCandidatePoolSize: 4,
      };
    }
  }, []);

  const flushPendingCandidates = useCallback(async (pc) => {
    if (!pc || !pc.remoteDescription) return;
    while (pendingIceRef.current.length > 0) {
      const candidate = pendingIceRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidates after renegotiation.
      }
    }
  }, []);

  const createPeerAndNegotiate = useCallback(
    async ({ session_uuid, initiator, partner: matchedPartner, isReconnect = false }) => {
      clearTransitionTimers();
      cleanupPeerConnection();

      sessionUuidRef.current = session_uuid;
      initiatorRef.current = Boolean(initiator);
      setSessionUuid(session_uuid);
      setPartner(matchedPartner);
      setPartnerChatDisabled(matchedPartner?.allow_text_chat === false);
      setTransitionMode(null);
      if (!isReconnect) {
        setMessages([]);
        setUnreadCount(0);
        setCallSeconds(0);
      }
      setSearchTimedOut(false);
      setError('');
      setNotice(isReconnect ? 'Menyambungkan ulang koneksi video...' : '');
      setStatus('connecting');

      const rtcConfig = await loadIceConfig();
      if (sessionUuidRef.current !== session_uuid || isStoppedRef.current) {
        return;
      }
      const pc = new RTCPeerConnection(rtcConfig);
      pcRef.current = pc;

      const stream = localStreamRef.current;
      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      }

      const incomingStream = new MediaStream();
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
        } else {
          incomingStream.addTrack(event.track);
          setRemoteStream(new MediaStream(incomingStream.getTracks()));
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socketRef.current && sessionUuidRef.current === session_uuid) {
          socketRef.current.emit('webrtc:ice-candidate', {
            session_uuid,
            candidate: event.candidate,
          });
        }
      };

      pc.oniceconnectionstatechange = () => {
        const iceState = pc.iceConnectionState;

        if (iceState === 'connected' || iceState === 'completed') {
          clearTimers();
          setStatus('in_call');
          setNotice('');
          socketRef.current?.emit('session:connected', { session_uuid });
        } else if (iceState === 'disconnected') {
          setNotice('Koneksi jaringan melambat, mencoba memulihkan video...');
          if (!iceRecoveryTimerRef.current) {
            iceRecoveryTimerRef.current = setTimeout(async () => {
              if (pcRef.current && pcRef.current.iceConnectionState === 'disconnected' && initiatorRef.current) {
                try {
                  const restartOffer = await pcRef.current.createOffer({ iceRestart: true });
                  await pcRef.current.setLocalDescription(restartOffer);
                  socketRef.current?.emit('webrtc:offer', {
                    session_uuid,
                    sdp: pcRef.current.localDescription,
                  });
                } catch {
                  // Wait for full failure transition.
                }
              }
            }, 4000);
          }
        } else if (iceState === 'failed') {
          socketRef.current?.emit('session:connection_failed', { session_uuid });
          resetSessionState('idle');
          setError('Koneksi WebRTC gagal menembus jaringan. Pastikan STUN/TURN aktif lalu tekan Start kembali.');
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          clearTimers();
          setStatus('in_call');
          setNotice('');
          socketRef.current?.emit('session:connected', { session_uuid });
        } else if (pc.connectionState === 'failed') {
          socketRef.current?.emit('session:connection_failed', { session_uuid });
          resetSessionState('idle');
          setError('Koneksi peer-to-peer terputus. Silakan mulai pencarian ulang.');
        }
      };

      handshakeTimerRef.current = setTimeout(() => {
        if (pcRef.current && pcRef.current.connectionState !== 'connected' && sessionUuidRef.current === session_uuid) {
          socketRef.current?.emit('session:connection_failed', { session_uuid });
          resetSessionState('idle');
          setError('Waktu tunggu koneksi WebRTC habis (timeout). Silakan coba lagi.');
        }
      }, 20000);

      if (initiator) {
        try {
          const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
          await pc.setLocalDescription(offer);
          socketRef.current?.emit('webrtc:offer', {
            session_uuid,
            sdp: pc.localDescription,
          });
        } catch (err) {
          setError(extractApiError(err, 'Gagal membuat penawaran WebRTC.'));
          resetSessionState('idle');
        }
      }
    },
    [cleanupPeerConnection, clearTimers, clearTransitionTimers, loadIceConfig, resetSessionState]
  );

  useEffect(() => {
    if (!enabled || !token) return undefined;

    const socket = io(SIGNALING_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      setError('');
      void loadIceConfig();
    });

    socket.on('presence:stats', (payload) => {
      if (!payload) return;
      setOnlineStats({
        online_users: Number(payload.online_users || 0),
        searching_users: Number(payload.searching_users || 0),
        in_call_users: Number(payload.in_call_users || 0),
      });
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('connect_error', (err) => {
      setSocketConnected(false);
      setError(err?.message || 'Tidak dapat terhubung ke server signaling real-time.');
    });

    socket.on('queue:joined', () => {
      setStatus('searching');
      setSearchTimedOut(false);
      setError('');
    });

    socket.on('queue:scope_updated', () => {
      setSearchTimedOut(false);
    });

    socket.on('queue:left', () => {
      clearTransitionTimers();
      setTransitionMode(null);
      setStatus('idle');
      setSearchTimedOut(false);
    });

    socket.on('queue:error', (payload) => {
      setError(payload?.message || 'Gagal masuk antrean pencarian.');
    });

    socket.on('match:timeout', (payload) => {
      setSearchTimedOut(true);
      if (payload?.message) setNotice(payload.message);
    });

    socket.on('match:found', (payload) => {
      createPeerAndNegotiate({ ...payload, isReconnect: false });
    });

    socket.on('match:reconnected', (payload) => {
      createPeerAndNegotiate({ ...payload, isReconnect: true });
    });

    socket.on('match:partner_reconnecting', () => {
      setNotice('Koneksi partner sempat terputus, menunggu sambung ulang...');
    });

    socket.on('match:partner_reconnected', async () => {
      setNotice('Partner kembali terhubung, memulihkan aliran video...');
      if (pcRef.current && initiatorRef.current && sessionUuidRef.current) {
        try {
          const offer = await pcRef.current.createOffer({ iceRestart: true });
          await pcRef.current.setLocalDescription(offer);
          socket.emit('webrtc:offer', {
            session_uuid: sessionUuidRef.current,
            sdp: pcRef.current.localDescription,
          });
        } catch {
          // Ignore transient restart error.
        }
      }
    });

    socket.on('webrtc:offer', async ({ session_uuid, sdp }) => {
      const pc = pcRef.current;
      if (!pc || sessionUuidRef.current !== session_uuid) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingCandidates(pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          session_uuid,
          sdp: pc.localDescription,
        });
      } catch {
        setError('Gagal memproses SDP offer dari partner.');
      }
    });

    socket.on('webrtc:answer', async ({ session_uuid, sdp }) => {
      const pc = pcRef.current;
      if (!pc || sessionUuidRef.current !== session_uuid) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingCandidates(pc);
      } catch {
        setError('Gagal memproses SDP answer dari partner.');
      }
    });

    socket.on('webrtc:ice-candidate', async ({ session_uuid, candidate }) => {
      const pc = pcRef.current;
      if (!pc || sessionUuidRef.current !== session_uuid || !candidate) return;
      if (!pc.remoteDescription) {
        pendingIceRef.current.push(candidate);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore outdated ICE candidates.
      }
    });

    socket.on('chat:message', (payload) => {
      setMessages((prev) => [...prev, payload]);
      if (payload.sender_id !== user?.id) {
        setUnreadCount((count) => count + 1);
      }
    });

    socket.on('chat:partner_toggled', ({ enabled: partnerEnabled }) => {
      setPartnerChatDisabled(!partnerEnabled);
    });

    socket.on('chat:error', ({ message }) => {
      setError(message || 'Pesan tidak dapat dikirim.');
    });

    socket.on('session:ended', ({ reason, ended_by_self }) => {
      // Ignore our own Next end event because nextPartner already owns the transition.
      if (ended_by_self && reason === 'next') {
        return;
      }

      if (!ended_by_self && reason === 'next' && !isStoppedRef.current && localStreamRef.current) {
        clearTransitionTimers();
        resetSessionState('searching');
        setTransitionMode('skipped_by_partner');
        setNotice('');

        autoRequeueTimerRef.current = setTimeout(() => {
          if (!isStoppedRef.current && socketRef.current?.connected && localStreamRef.current) {
            socketRef.current.emit('queue:join', {
              scope: activeScopeRef.current,
              region: userRegionRef.current,
            });
          }
        }, 150);

        skipTransitionTimerRef.current = setTimeout(() => {
          setTransitionMode((current) => (current === 'skipped_by_partner' ? null : current));
        }, 650);
        return;
      }

      clearTransitionTimers();
      resetSessionState('idle');
      if (!ended_by_self) {
        const reasonLabels = {
          next: 'Partner beralih ke pengguna berikutnya. Tekan Start untuk mencari partner baru.',
          stop: 'Partner mengakhiri sesi video chat.',
          disconnect: 'Koneksi partner terputus.',
          reported: 'Sesi diakhiri karena tindakan keamanan.',
          blocked: 'Sesi diakhiri.',
          connection_failed: 'Koneksi WebRTC gagal dipertahankan.',
          admin_terminated: 'Sesi dihentikan oleh sistem moderasi.',
        };
        setNotice(reasonLabels[reason] || 'Sesi video chat berakhir.');
      }
    });

    socket.on('session:superseded', ({ message }) => {
      clearTransitionTimers();
      resetSessionState('idle');
      setError(message || 'Sesi dipindahkan ke tab lain.');
    });

    socket.on('account:restricted', ({ message }) => {
      clearTransitionTimers();
      resetSessionState('idle');
      setError(message || 'Akun Anda sedang dibatasi oleh tim moderasi.');
    });

    return () => {
      clearTransitionTimers();
      cleanupPeerConnection();
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [
    enabled,
    token,
    user?.id,
    createPeerAndNegotiate,
    flushPendingCandidates,
    resetSessionState,
    cleanupPeerConnection,
    clearTransitionTimers,
    loadIceConfig,
  ]);

  const startMatching = useCallback(
    async ({ scope, localStream }) => {
      setError('');
      setNotice('');
      clearTransitionTimers();
      setTransitionMode(null);
      isStoppedRef.current = false;
      activeScopeRef.current = scope;
      localStreamRef.current = localStream;

      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        setError('Server signaling belum terhubung. Pastikan Node.js signaling server berjalan di port 3001.');
        return;
      }

      void loadIceConfig();
      socket.emit('queue:join', {
        scope,
        region: userRegionRef.current,
      });
    },
    [loadIceConfig, clearTransitionTimers]
  );

  const nextPartner = useCallback(
    ({ scope, localStream }) => {
      setError('');
      setNotice('');
      clearTransitionTimers();
      isStoppedRef.current = false;
      activeScopeRef.current = scope;
      localStreamRef.current = localStream;
      cleanupPeerConnection();
      sessionUuidRef.current = null;
      setSessionUuid(null);
      setPartner(null);
      setMessages([]);
      setUnreadCount(0);
      setCallSeconds(0);
      setTransitionMode('skipping_self');
      setStatus('searching');

      socketRef.current?.emit('session:next', { scope });

      skipTransitionTimerRef.current = setTimeout(() => {
        setTransitionMode((current) => (current === 'skipping_self' ? null : current));
      }, 500);
    },
    [cleanupPeerConnection, clearTransitionTimers]
  );

  const updateQueueScope = useCallback((scope) => {
    activeScopeRef.current = scope;
    socketRef.current?.emit('queue:update_scope', { scope });
  }, []);

  const stopAll = useCallback(() => {
    isStoppedRef.current = true;
    clearTransitionTimers();
    socketRef.current?.emit('session:stop');
    resetSessionState('idle');
  }, [resetSessionState, clearTransitionTimers]);

  const sendMessage = useCallback((message) => {
    if (!sessionUuidRef.current) return;
    socketRef.current?.emit('chat:send', {
      session_uuid: sessionUuidRef.current,
      message,
    });
  }, []);

  const toggleChatEnabled = useCallback((nextEnabled) => {
    socketRef.current?.emit('chat:toggle', {
      session_uuid: sessionUuidRef.current,
      enabled: nextEnabled,
    });
  }, []);

  const handleSafetyTerminated = useCallback(() => {
    clearTransitionTimers();
    resetSessionState('idle');
  }, [resetSessionState, clearTransitionTimers]);

  const replaceLocalTrack = useCallback(async (kind, newTrack, nextStream) => {
    if (nextStream) {
      localStreamRef.current = nextStream;
    }
    const pc = pcRef.current;
    if (!pc || !newTrack) return;

    const sender = pc.getSenders().find((item) => item.track?.kind === kind);
    if (sender) {
      await sender.replaceTrack(newTrack);
    }
  }, []);

  const clearUnread = useCallback(() => {
    setUnreadCount(0);
  }, []);

  return {
    socketConnected,
    status,
    transitionMode,
    partner,
    sessionUuid,
    remoteStream,
    messages,
    unreadCount,
    searchTimedOut,
    partnerChatDisabled,
    notice,
    error,
    callSeconds,
    onlineStats,
    startMatching,
    nextPartner,
    updateQueueScope,
    stopAll,
    sendMessage,
    toggleChatEnabled,
    handleSafetyTerminated,
    replaceLocalTrack,
    clearUnread,
  };
}
