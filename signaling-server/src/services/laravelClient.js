import { config } from '../config/env.js';

async function internalRequest(method, path, body = null, timeoutMs = 15000) {
  const response = await fetch(`${config.laravelApiUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Internal-Secret': config.internalApiSecret,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || `Laravel internal API error (${response.status})`);
    err.status = response.status;
    err.payload = data;
    throw err;
  }

  return data;
}

export const laravelClient = {
  verifySocketToken(token) {
    return internalRequest('POST', '/internal/socket-auth', { token });
  },

  updateUserStatus(userId, payload) {
    return internalRequest('PATCH', `/internal/users/${userId}/status`, payload).catch(() => null);
  },

  createSession({ userOneId, userTwoId, matchedScope }) {
    return internalRequest('POST', '/internal/sessions', {
      user_one_id: userOneId,
      user_two_id: userTwoId,
      matched_scope: matchedScope,
    });
  },

  markSessionConnected(sessionUuid) {
    return internalRequest('PATCH', `/internal/sessions/${sessionUuid}/connected`).catch(() => null);
  },

  endSession(sessionUuid, { endedByUserId = null, endReason, failed = false }) {
    return internalRequest('PATCH', `/internal/sessions/${sessionUuid}/end`, {
      ended_by_user_id: endedByUserId,
      end_reason: endReason,
      failed,
    }).catch(() => null);
  },

  storeChatMessage(sessionUuid, { senderId, message }) {
    return internalRequest('POST', `/internal/sessions/${sessionUuid}/messages`, {
      sender_id: senderId,
      message,
    });
  },
};
