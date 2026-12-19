export class SessionManager {
  constructor() {
    this.sessionsByUuid = new Map();
    this.sessionUuidByUser = new Map();
  }

  create({ sessionUuid, userOneId, userTwoId, matchedScope, userOneCard, userTwoCard }) {
    const session = {
      sessionUuid,
      userOneId,
      userTwoId,
      matchedScope,
      userOneCard,
      userTwoCard,
      status: 'connecting',
      startedAt: Date.now(),
      connectedAt: null,
      reconnectTimers: new Map(),
    };

    this.sessionsByUuid.set(sessionUuid, session);
    this.sessionUuidByUser.set(userOneId, sessionUuid);
    this.sessionUuidByUser.set(userTwoId, sessionUuid);
    return session;
  }

  getByUuid(sessionUuid) {
    return this.sessionsByUuid.get(sessionUuid) || null;
  }

  getByUserId(userId) {
    const uuid = this.sessionUuidByUser.get(userId);
    return uuid ? this.sessionsByUuid.get(uuid) || null : null;
  }

  getPartnerId(session, userId) {
    if (!session) return null;
    if (session.userOneId === userId) return session.userTwoId;
    if (session.userTwoId === userId) return session.userOneId;
    return null;
  }

  markConnected(sessionUuid) {
    const session = this.sessionsByUuid.get(sessionUuid);
    if (!session) return null;
    if (session.status === 'connecting') {
      session.status = 'active';
      session.connectedAt = Date.now();
    }
    return session;
  }

  clearReconnectTimer(session, userId) {
    const timer = session?.reconnectTimers.get(userId);
    if (timer) {
      clearTimeout(timer);
      session.reconnectTimers.delete(userId);
    }
  }

  remove(sessionUuid) {
    const session = this.sessionsByUuid.get(sessionUuid);
    if (!session) return null;

    for (const timer of session.reconnectTimers.values()) {
      clearTimeout(timer);
    }
    session.reconnectTimers.clear();

    this.sessionsByUuid.delete(sessionUuid);
    if (this.sessionUuidByUser.get(session.userOneId) === sessionUuid) {
      this.sessionUuidByUser.delete(session.userOneId);
    }
    if (this.sessionUuidByUser.get(session.userTwoId) === sessionUuid) {
      this.sessionUuidByUser.delete(session.userTwoId);
    }
    return session;
  }
}
