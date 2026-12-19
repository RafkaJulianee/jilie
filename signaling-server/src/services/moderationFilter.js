const SPAM_PATTERNS = [
  /\b(porn|bokep|xxx|sex\s*cam|open\s*bo|vcs\s*berbayar)\b/i,
  /\b(judi\s*online|slot\s*gacor|maxwin|zeus\s*slot)\b/i,
  /\b(kys|kill\s+yourself|bunuh\s+diri)\b/i,
  /(https?:\/\/\S+|wa\.me\/\S+|t\.me\/\S+|bit\.ly\/\S+)/i,
];

export class ChatRateAndModerationGuard {
  constructor({ maxMessages = 5, windowMs = 5000 } = {}) {
    this.maxMessages = maxMessages;
    this.windowMs = windowMs;
    this.timestampsByUser = new Map();
  }

  check(userId, rawMessage, now = Date.now()) {
    const cleaned = String(rawMessage ?? '').replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      return { allowed: false, error: 'Pesan tidak boleh kosong.' };
    }
    if (cleaned.length > 500) {
      return { allowed: false, error: 'Panjang pesan maksimal 500 karakter.' };
    }

    const bucket = (this.timestampsByUser.get(userId) || []).filter((ts) => now - ts < this.windowMs);
    if (bucket.length >= this.maxMessages) {
      this.timestampsByUser.set(userId, bucket);
      return { allowed: false, error: 'Terlalu banyak pesan dalam waktu singkat. Tunggu beberapa detik.' };
    }

    bucket.push(now);
    this.timestampsByUser.set(userId, bucket);

    const flagged = SPAM_PATTERNS.some((pattern) => pattern.test(cleaned)) || /(.)\1{9,}/u.test(cleaned);
    return {
      allowed: true,
      message: cleaned,
      flagged,
    };
  }

  clearUser(userId) {
    this.timestampsByUser.delete(userId);
  }
}
