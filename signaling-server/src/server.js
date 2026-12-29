import http from 'node:http';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { config } from './config/env.js';
import { laravelClient } from './services/laravelClient.js';
import { RegionalMatchingEngine } from './services/matchingEngine.js';
import { SessionManager } from './services/sessionManager.js';
import { ChatRateAndModerationGuard } from './services/moderationFilter.js';

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
});
app.use(express.json({ limit: '32kb' }));
app.use(cors({ origin: config.corsOrigins, credentials: true }));

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: config.corsOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  maxHttpBufferSize: 1e6,
  allowRequest: (req, callback) => {
    const origin = req.headers.origin;
    if (!origin || config.corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback('Origin not allowed', false);
  },
  pingTimeout: 20000,
  pingInterval: 10000,
});

const matchingEngine = new RegionalMatchingEngine({
  matchTimeoutMs: config.matchTimeoutMs,
  skipCooldownMs: config.skipCooldownMs,
  repeatFallbackWaitMs: config.repeatFallbackWaitMs,
  recentPartnerWindowMs: config.recentPartnerWindowMs,
});

const sessionManager = new SessionManager();
const chatGuard = new ChatRateAndModerationGuard({ maxMessages: 5, windowMs: 5000 });

const userSockets = new Map();
const userContexts = new Map();
const nextActionTimestamps = new Map();

function verifyInternalSecret(req, res, next) {
  const expected = config.internalApiSecret;
  const provided = String(req.headers['x-internal-secret'] || '');
  if (!expected || !provided) {
    return res.status(401).json({ message: 'Unauthorized internal request.' });
  }
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  const providedHash = crypto.createHash('sha256').update(provided).digest();
  if (!crypto.timingSafeEqual(expectedHash, providedHash)) {
    return res.status(401).json({ message: 'Unauthorized internal request.' });
  }
  return next();
}

function getSocketForUser(userId) {
  const socketId = userSockets.get(userId);
  return socketId ? io.sockets.sockets.get(socketId) || null : null;
}

function broadcastPresenceStats() {
  io.emit('presence:stats', {
    online_users: userSockets.size,
    searching_users: matchingEngine.queue.size,
    in_call_users: sessionManager.sessionsByUuid.size * 2,
  });
}

async function finalizeMatchPair(pair) {
  const { userOne, userTwo, matchedScope } = pair;
  const socketOne = getSocketForUser(userOne.userId);
  const socketTwo = getSocketForUser(userTwo.userId);

  if (!socketOne || !socketTwo) {
    matchingEngine.releaseFromSession(userOne.userId);
    matchingEngine.releaseFromSession(userTwo.userId);
    if (socketOne) matchingEngine.enqueue(userOne);
    if (socketTwo) matchingEngine.enqueue(userTwo);
    return;
  }

  try {
    let created;
    try {
      created = await laravelClient.createSession({
        userOneId: userOne.userId,
        userTwoId: userTwo.userId,
        matchedScope,
      });
    } catch (firstErr) {
      // Retry once if the single-threaded local PHP server was briefly busy.
      if (firstErr?.name === 'TimeoutError' || /timeout|aborted/i.test(String(firstErr?.message || ''))) {
        created = await laravelClient.createSession({
          userOneId: userOne.userId,
          userTwoId: userTwo.userId,
          matchedScope,
        });
      } else {
        throw firstErr;
      }
    }

    const session = sessionManager.create({
      sessionUuid: created.session_uuid,
      userOneId: userOne.userId,
      userTwoId: userTwo.userId,
      matchedScope,
      userOneCard: created.user_one_card,
      userTwoCard: created.user_two_card,
    });

    socketOne.join(session.sessionUuid);
    socketTwo.join(session.sessionUuid);

    socketOne.emit('match:found', {
      session_uuid: session.sessionUuid,
      matched_scope: matchedScope,
      initiator: true,
      partner: created.user_two_card,
    });

    socketTwo.emit('match:found', {
      session_uuid: session.sessionUuid,
      matched_scope: matchedScope,
      initiator: false,
      partner: created.user_one_card,
    });
    broadcastPresenceStats();
  } catch (err) {
    matchingEngine.releaseFromSession(userOne.userId);
    matchingEngine.releaseFromSession(userTwo.userId);
    socketOne.emit('queue:error', { message: 'Gagal memulai sesi video. Silakan coba lagi.' });
    socketTwo.emit('queue:error', { message: 'Gagal memulai sesi video. Silakan coba lagi.' });
    console.error('[signaling] Failed to persist matched session:', err.message);
  }
}

async function terminateActiveSession(sessionUuid, { endedByUserId = null, reason = 'stop', failed = false, notifyBoth = true } = {}) {
  const session = sessionManager.remove(sessionUuid);
  if (!session) return null;

  matchingEngine.releaseFromSession(session.userOneId);
  matchingEngine.releaseFromSession(session.userTwoId);
  matchingEngine.recordEncounter(session.userOneId, session.userTwoId, { skipped: reason === 'next' });

  const socketOne = getSocketForUser(session.userOneId);
  const socketTwo = getSocketForUser(session.userTwoId);

  socketOne?.leave(sessionUuid);
  socketTwo?.leave(sessionUuid);

  if (notifyBoth) {
    socketOne?.emit('session:ended', {
      session_uuid: sessionUuid,
      reason,
      ended_by_self: endedByUserId === session.userOneId,
    });
    socketTwo?.emit('session:ended', {
      session_uuid: sessionUuid,
      reason,
      ended_by_self: endedByUserId === session.userTwoId,
    });
  }

  broadcastPresenceStats();

  // Persist session termination asynchronously without flooding Laravel with duplicate status PATCHes.
  void laravelClient.endSession(sessionUuid, {
    endedByUserId,
    endReason: reason,
    failed,
  }).catch(() => {});

  return session;
}

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'jilie-signaling',
    online_users: userSockets.size,
    queued_users: matchingEngine.queue.size,
    active_sessions: sessionManager.sessionsByUuid.size,
  });
});

app.post('/internal/kick-user', verifyInternalSecret, async (req, res) => {
  const userId = Number(req.body?.user_id);
  const reason = String(req.body?.reason || 'account_restricted');
  if (!userId) return res.status(400).json({ message: 'user_id required.' });

  matchingEngine.dequeue(userId);
  const activeSession = sessionManager.getByUserId(userId);
  if (activeSession) {
    await terminateActiveSession(activeSession.sessionUuid, { reason: 'admin_terminated' });
  }

  const sock = getSocketForUser(userId);
  if (sock) {
    sock.emit('account:restricted', { reason, message: 'Sesi Anda dihentikan oleh sistem moderasi.' });
    sock.disconnect(true);
  }

  userSockets.delete(userId);
  userContexts.delete(userId);
  broadcastPresenceStats();
  return res.json({ ok: true });
});

app.post('/internal/sync-block', verifyInternalSecret, (req, res) => {
  const blockerId = Number(req.body?.blocker_id);
  const blockedId = Number(req.body?.blocked_id);
  const action = String(req.body?.action || 'block');

  if (!blockerId || !blockedId) {
    return res.status(400).json({ message: 'blocker_id and blocked_id required.' });
  }

  const ctxA = userContexts.get(blockerId);
  const ctxB = userContexts.get(blockedId);
  if (action === 'block') {
    ctxA?.blockedIds.add(blockedId);
    ctxB?.blockedIds.add(blockerId);
  } else if (action === 'unblock') {
    ctxA?.blockedIds.delete(blockedId);
    ctxB?.blockedIds.delete(blockerId);
  }

  matchingEngine.syncBlock(blockerId, blockedId, action);
  return res.json({ ok: true });
});

app.post('/internal/terminate-session', verifyInternalSecret, async (req, res) => {
  const sessionUuid = String(req.body?.session_uuid || '');
  const reason = String(req.body?.reason || 'reported');
  const triggeredByUserId = req.body?.triggered_by_user_id ? Number(req.body.triggered_by_user_id) : null;

  if (!sessionUuid) return res.status(400).json({ message: 'session_uuid required.' });

  await terminateActiveSession(sessionUuid, { endedByUserId: triggeredByUserId, reason });
  return res.json({ ok: true });
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Token autentikasi tidak ditemukan.'));
    }

    const authContext = await laravelClient.verifySocketToken(token);
    socket.data.user = {
      userId: Number(authContext.user_id),
      role: authContext.role,
      region: authContext.region,
      allowTextChat: Boolean(authContext.allow_text_chat),
      blockedIds: new Set((authContext.blocked_user_ids || []).map(Number)),
      partnerCard: authContext.partner_card,
    };

    return next();
  } catch (err) {
    return next(new Error(err.message || 'Autentikasi signaling gagal.'));
  }
});

io.on('connection', (socket) => {
  const ctx = socket.data.user;
  const { userId } = ctx;

  // Enforce one active signaling socket per user to prevent self-matching across tabs.
  const previousSocketId = userSockets.get(userId);
  if (previousSocketId && previousSocketId !== socket.id) {
    const prevSocket = io.sockets.sockets.get(previousSocketId);
    if (prevSocket) {
      prevSocket.emit('session:superseded', { message: 'Akun Anda membuka sesi video chat di tab atau perangkat lain.' });
      prevSocket.disconnect(true);
    }
  }

  userSockets.set(userId, socket.id);
  userContexts.set(userId, ctx);
  broadcastPresenceStats();

  // Resume an active call if the user reconnected within the grace period.
  const pendingSession = sessionManager.getByUserId(userId);
  if (pendingSession && pendingSession.reconnectTimers.has(userId)) {
    sessionManager.clearReconnectTimer(pendingSession, userId);
    socket.join(pendingSession.sessionUuid);

    const partnerId = sessionManager.getPartnerId(pendingSession, userId);
    const partnerSocket = getSocketForUser(partnerId);
    const isInitiator = pendingSession.userOneId === userId;

    socket.emit('match:reconnected', {
      session_uuid: pendingSession.sessionUuid,
      matched_scope: pendingSession.matchedScope,
      initiator: isInitiator,
      partner: isInitiator ? pendingSession.userTwoCard : pendingSession.userOneCard,
    });
    partnerSocket?.emit('match:partner_reconnected', {
      session_uuid: pendingSession.sessionUuid,
    });

    void laravelClient.updateUserStatus(userId, {
      status: 'in_call',
      socket_id: socket.id,
      current_session_uuid: pendingSession.sessionUuid,
    });
  } else {
    void laravelClient.updateUserStatus(userId, {
      status: 'online',
      socket_id: socket.id,
    });
  }

  socket.on('queue:join', async (payload = {}) => {
    const scope = String(payload.scope || ctx.region?.preferred_scope || 'country');

    if (payload.region) {
      ctx.region = {
        country_id: payload.region.country_id ?? ctx.region?.country_id ?? null,
        province_id: payload.region.province_id ?? ctx.region?.province_id ?? null,
        city_id: payload.region.city_id ?? ctx.region?.city_id ?? null,
        preferred_scope: scope,
      };
    }

    const active = sessionManager.getByUserId(userId);
    if (active) {
      socket.emit('queue:error', { message: 'Anda masih berada dalam sesi video aktif.' });
      return;
    }

    const result = matchingEngine.enqueue({
      userId,
      socketId: socket.id,
      scope,
      region: ctx.region,
      blockedIds: ctx.blockedIds,
    });

    if (!result.queued) {
      socket.emit('queue:error', { message: result.reason });
      return;
    }

    socket.emit('queue:joined', { scope });
    broadcastPresenceStats();

    const pair = matchingEngine.findMatchFor(userId);
    if (pair) {
      await finalizeMatchPair(pair);
    }
  });

  socket.on('queue:update_scope', async (payload = {}) => {
    const scope = String(payload.scope || 'country');
    const result = matchingEngine.updateScope(userId, scope);
    if (!result.updated) {
      socket.emit('queue:error', { message: result.reason });
      return;
    }
    socket.emit('queue:scope_updated', { scope });

    const pair = matchingEngine.findMatchFor(userId);
    if (pair) {
      await finalizeMatchPair(pair);
    }
  });

  socket.on('queue:leave', () => {
    matchingEngine.dequeue(userId);
    socket.emit('queue:left');
    broadcastPresenceStats();
    void laravelClient.updateUserStatus(userId, {
      status: 'online',
      socket_id: socket.id,
    }).catch(() => {});
  });

  socket.on('webrtc:offer', ({ session_uuid, sdp } = {}) => {
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;
    const partnerSocket = getSocketForUser(sessionManager.getPartnerId(session, userId));
    partnerSocket?.emit('webrtc:offer', { session_uuid, sdp });
  });

  socket.on('webrtc:answer', ({ session_uuid, sdp } = {}) => {
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;
    const partnerSocket = getSocketForUser(sessionManager.getPartnerId(session, userId));
    partnerSocket?.emit('webrtc:answer', { session_uuid, sdp });
  });

  socket.on('webrtc:ice-candidate', ({ session_uuid, candidate } = {}) => {
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;
    const partnerSocket = getSocketForUser(sessionManager.getPartnerId(session, userId));
    partnerSocket?.emit('webrtc:ice-candidate', { session_uuid, candidate });
  });

  socket.on('session:connected', async ({ session_uuid } = {}) => {
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;
    if (session.status !== 'active') {
      sessionManager.markConnected(session_uuid);
      await laravelClient.markSessionConnected(session_uuid);
    }
  });

  socket.on('session:connection_failed', async ({ session_uuid } = {}) => {
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;
    await terminateActiveSession(session_uuid, {
      endedByUserId: userId,
      reason: 'connection_failed',
      failed: true,
    });
  });

  socket.on('session:next', async (payload = {}) => {
    const now = Date.now();
    const lastNext = nextActionTimestamps.get(userId) || 0;
    if (now - lastNext < 500) {
      socket.emit('queue:error', { message: 'Tunggu sebentar sebelum beralih ke partner berikutnya.' });
      return;
    }
    nextActionTimestamps.set(userId, now);

    const activeSession = sessionManager.getByUserId(userId);
    if (activeSession) {
      await terminateActiveSession(activeSession.sessionUuid, {
        endedByUserId: userId,
        reason: 'next',
      });
    } else {
      matchingEngine.dequeue(userId);
    }

    const scope = String(payload.scope || ctx.region?.preferred_scope || 'country');
    const result = matchingEngine.enqueue({
      userId,
      socketId: socket.id,
      scope,
      region: ctx.region,
      blockedIds: ctx.blockedIds,
    });

    if (!result.queued) {
      socket.emit('queue:error', { message: result.reason });
      return;
    }

    socket.emit('queue:joined', { scope });
    broadcastPresenceStats();

    const pair = matchingEngine.findMatchFor(userId);
    if (pair) {
      await finalizeMatchPair(pair);
    }
  });

  socket.on('session:stop', async () => {
    matchingEngine.dequeue(userId);
    const activeSession = sessionManager.getByUserId(userId);
    if (activeSession) {
      await terminateActiveSession(activeSession.sessionUuid, {
        endedByUserId: userId,
        reason: 'stop',
      });
    } else {
      socket.emit('queue:left');
      broadcastPresenceStats();
      void laravelClient.updateUserStatus(userId, {
        status: 'online',
        socket_id: socket.id,
      }).catch(() => {});
    }
  });

  socket.on('chat:toggle', ({ session_uuid, enabled } = {}) => {
    ctx.allowTextChat = Boolean(enabled);
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;
    const partnerSocket = getSocketForUser(sessionManager.getPartnerId(session, userId));
    partnerSocket?.emit('chat:partner_toggled', { enabled: ctx.allowTextChat });
  });

  socket.on('chat:send', async ({ session_uuid, message } = {}) => {
    const session = sessionManager.getByUuid(session_uuid);
    if (!session || (session.userOneId !== userId && session.userTwoId !== userId)) return;

    if (!ctx.allowTextChat) {
      socket.emit('chat:error', { message: 'Text chat Anda sedang dinonaktifkan.' });
      return;
    }

    const partnerId = sessionManager.getPartnerId(session, userId);
    const partnerCtx = userContexts.get(partnerId);
    if (partnerCtx && !partnerCtx.allowTextChat) {
      socket.emit('chat:error', { message: 'Partner menonaktifkan text chat pada sesi ini.' });
      return;
    }

    const verdict = chatGuard.check(userId, message);
    if (!verdict.allowed) {
      socket.emit('chat:error', { message: verdict.error });
      return;
    }

    let persisted = null;
    try {
      persisted = await laravelClient.storeChatMessage(session_uuid, {
        senderId: userId,
        message: verdict.message,
      });
    } catch {
      // Relay even if persistence briefly times out; message id falls back to local uuid.
    }

    if (verdict.flagged || persisted?.is_flagged) {
      socket.emit('chat:error', {
        message: 'Pesan ditahan oleh filter moderasi otomatis karena terindikasi tautan spam atau kata terlarang.',
      });
      return;
    }

    const chatPayload = {
      id: persisted?.id || crypto.randomUUID(),
      session_uuid,
      sender_id: userId,
      message: verdict.message,
      created_at: persisted?.created_at || new Date().toISOString(),
    };

    io.to(session_uuid).emit('chat:message', chatPayload);
  });

  socket.on('disconnect', async () => {
    // Ignore stale disconnects if a newer socket already superseded this user.
    if (userSockets.get(userId) !== socket.id) return;

    userSockets.delete(userId);
    nextActionTimestamps.delete(userId);
    matchingEngine.dequeue(userId);
    chatGuard.clearUser(userId);
    broadcastPresenceStats();

    const activeSession = sessionManager.getByUserId(userId);
    if (activeSession) {
      const partnerId = sessionManager.getPartnerId(activeSession, userId);
      const partnerSocket = getSocketForUser(partnerId);

      partnerSocket?.emit('match:partner_reconnecting', {
        session_uuid: activeSession.sessionUuid,
        grace_ms: config.reconnectGraceMs,
      });

      const timer = setTimeout(async () => {
        if (!userSockets.has(userId)) {
          await terminateActiveSession(activeSession.sessionUuid, {
            endedByUserId: userId,
            reason: 'disconnect',
          });
          userContexts.delete(userId);
          await laravelClient.updateUserStatus(userId, { status: 'offline', socket_id: null });
        }
      }, config.reconnectGraceMs);

      activeSession.reconnectTimers.set(userId, timer);
    } else {
      userContexts.delete(userId);
      await laravelClient.updateUserStatus(userId, { status: 'offline', socket_id: null });
    }
  });
});

// Periodic sweep handles delayed repeat-fallback matches and queue timeout notifications.
setInterval(async () => {
  const pairs = matchingEngine.sweepMatches();
  for (const pair of pairs) {
    await finalizeMatchPair(pair);
  }

  const timedOut = matchingEngine.collectTimedOutEntries();
  for (const entry of timedOut) {
    const sock = getSocketForUser(entry.userId);
    sock?.emit('match:timeout', {
      scope: entry.scope,
      message: 'Belum ditemukan partner pada cakupan ini. Anda dapat memperluas cakupan wilayah atau tetap menunggu.',
    });
  }
}, 2000);

httpServer.listen(config.port, () => {
  console.log(`[jilie-signaling] listening on http://127.0.0.1:${config.port}`);
});
