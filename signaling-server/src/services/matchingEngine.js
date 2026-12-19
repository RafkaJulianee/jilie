export const VALID_SCOPES = new Set(['city', 'province', 'country', 'global']);

export class RegionalMatchingEngine {
  constructor({
    matchTimeoutMs = 45000,
    skipCooldownMs = 15000,
    repeatFallbackWaitMs = 5000,
    recentPartnerWindowMs = 600000,
    maxRecentPartners = 5,
  } = {}) {
    this.matchTimeoutMs = matchTimeoutMs;
    this.skipCooldownMs = skipCooldownMs;
    this.repeatFallbackWaitMs = repeatFallbackWaitMs;
    this.recentPartnerWindowMs = recentPartnerWindowMs;
    this.maxRecentPartners = maxRecentPartners;

    this.queue = new Map();
    this.activeUserIds = new Set();
    this.recentPartners = new Map();
    this.skipCooldowns = new Map();
  }

  validateRegionForScope(region, scope) {
    if (!VALID_SCOPES.has(scope)) {
      return { valid: false, reason: 'Cakupan wilayah tidak valid.' };
    }
    if (scope === 'city' && (!region?.country_id || !region?.province_id || !region?.city_id)) {
      return { valid: false, reason: 'Profil wajib memiliki negara, provinsi, dan kabupaten/kota untuk cakupan Kabupaten/Kota.' };
    }
    if (scope === 'province' && (!region?.country_id || !region?.province_id)) {
      return { valid: false, reason: 'Profil wajib memiliki negara dan provinsi untuk cakupan Provinsi.' };
    }
    if (scope === 'country' && !region?.country_id) {
      return { valid: false, reason: 'Profil wajib memiliki negara untuk cakupan Negara.' };
    }
    return { valid: true };
  }

  markInSession(userOneId, userTwoId) {
    this.queue.delete(userOneId);
    this.queue.delete(userTwoId);
    this.activeUserIds.add(userOneId);
    this.activeUserIds.add(userTwoId);
  }

  releaseFromSession(userId) {
    this.activeUserIds.delete(userId);
  }

  isUserBusy(userId) {
    return this.activeUserIds.has(userId);
  }

  enqueue(entry, now = Date.now()) {
    if (this.activeUserIds.has(entry.userId)) {
      return { queued: false, reason: 'Pengguna sedang berada dalam sesi video chat lain.' };
    }

    const validation = this.validateRegionForScope(entry.region, entry.scope);
    if (!validation.valid) {
      return { queued: false, reason: validation.reason };
    }

    this.queue.set(entry.userId, {
      userId: entry.userId,
      socketId: entry.socketId,
      scope: entry.scope,
      region: {
        country_id: entry.region?.country_id ?? null,
        province_id: entry.region?.province_id ?? null,
        city_id: entry.region?.city_id ?? null,
      },
      blockedIds: entry.blockedIds instanceof Set ? new Set(entry.blockedIds) : new Set(entry.blockedIds || []),
      joinedAt: entry.joinedAt ?? now,
      timeoutNotified: false,
    });

    return { queued: true };
  }

  updateScope(userId, newScope) {
    const existing = this.queue.get(userId);
    if (!existing) return { updated: false, reason: 'Pengguna tidak berada dalam antrean.' };

    const validation = this.validateRegionForScope(existing.region, newScope);
    if (!validation.valid) {
      return { updated: false, reason: validation.reason };
    }

    existing.scope = newScope;
    existing.timeoutNotified = false;
    return { updated: true };
  }

  dequeue(userId) {
    return this.queue.delete(userId);
  }

  syncBlock(blockerId, blockedId, action) {
    const blockerEntry = this.queue.get(blockerId);
    const blockedEntry = this.queue.get(blockedId);

    if (action === 'block') {
      blockerEntry?.blockedIds.add(blockedId);
      blockedEntry?.blockedIds.add(blockerId);
    } else if (action === 'unblock') {
      blockerEntry?.blockedIds.delete(blockedId);
      blockedEntry?.blockedIds.delete(blockerId);
    }
  }

  recordEncounter(userAId, userBId, { skipped = false } = {}, now = Date.now()) {
    this._pushRecent(userAId, userBId, now);
    this._pushRecent(userBId, userAId, now);

    if (skipped) {
      const pairKey = this._pairKey(userAId, userBId);
      this.skipCooldowns.set(pairKey, now + this.skipCooldownMs);
    }
  }

  matchesOneWay(seeker, candidate) {
    if (seeker.scope === 'global') return true;
    if (seeker.scope === 'country') {
      return seeker.region.country_id !== null && seeker.region.country_id === candidate.region.country_id;
    }
    if (seeker.scope === 'province') {
      return (
        seeker.region.country_id !== null &&
        seeker.region.province_id !== null &&
        seeker.region.country_id === candidate.region.country_id &&
        seeker.region.province_id === candidate.region.province_id
      );
    }
    if (seeker.scope === 'city') {
      return (
        seeker.region.country_id !== null &&
        seeker.region.province_id !== null &&
        seeker.region.city_id !== null &&
        seeker.region.country_id === candidate.region.country_id &&
        seeker.region.province_id === candidate.region.province_id &&
        seeker.region.city_id === candidate.region.city_id
      );
    }
    return false;
  }

  canPair(userA, userB) {
    if (!userA || !userB) return false;
    if (userA.userId === userB.userId) return false;
    if (this.activeUserIds.has(userA.userId) || this.activeUserIds.has(userB.userId)) return false;
    if (userA.blockedIds.has(userB.userId) || userB.blockedIds.has(userA.userId)) return false;

    return this.matchesOneWay(userA, userB) && this.matchesOneWay(userB, userA);
  }

  computeMatchedScope(userA, userB) {
    const sameCountry = userA.region.country_id !== null && userA.region.country_id === userB.region.country_id;
    const sameProvince = sameCountry && userA.region.province_id !== null && userA.region.province_id === userB.region.province_id;
    const sameCity = sameProvince && userA.region.city_id !== null && userA.region.city_id === userB.region.city_id;

    if (sameCity && (userA.scope === 'city' || userB.scope === 'city')) return 'city';
    if (sameProvince && (userA.scope === 'province' || userB.scope === 'province' || sameCity)) return 'province';
    if (sameCountry && (userA.scope === 'country' || userB.scope === 'country' || sameProvince)) return 'country';
    return 'global';
  }

  findMatchFor(userId, now = Date.now()) {
    const seeker = this.queue.get(userId);
    if (!seeker) return null;

    const freshCandidates = [];
    const repeatCandidates = [];

    for (const candidate of this.queue.values()) {
      if (!this.canPair(seeker, candidate)) continue;

      const pairKey = this._pairKey(seeker.userId, candidate.userId);
      const cooldownUntil = this.skipCooldowns.get(pairKey) || 0;
      if (cooldownUntil > now) {
        continue;
      }

      const isRecent = this._isRecentPartner(seeker.userId, candidate.userId, now);
      const score = this._scorePair(seeker, candidate, now);

      if (!isRecent) {
        freshCandidates.push({ candidate, score });
      } else {
        const seekerWaited = now - seeker.joinedAt;
        const candidateWaited = now - candidate.joinedAt;
        if (seekerWaited >= this.repeatFallbackWaitMs && candidateWaited >= this.repeatFallbackWaitMs) {
          repeatCandidates.push({ candidate, score });
        }
      }
    }

    const pool = freshCandidates.length > 0 ? freshCandidates : repeatCandidates;
    if (pool.length === 0) return null;

    pool.sort((a, b) => b.score - a.score);
    const chosen = pool[0].candidate;

    // Atomically remove both from queue and mark busy before any async I/O.
    const matchedScope = this.computeMatchedScope(seeker, chosen);
    this.markInSession(seeker.userId, chosen.userId);

    return {
      userOne: seeker,
      userTwo: chosen,
      matchedScope,
    };
  }

  sweepMatches(now = Date.now()) {
    const pairs = [];
    const queuedIds = Array.from(this.queue.keys());

    for (const userId of queuedIds) {
      if (!this.queue.has(userId)) continue;
      const match = this.findMatchFor(userId, now);
      if (match) {
        pairs.push(match);
      }
    }

    return pairs;
  }

  collectTimedOutEntries(now = Date.now()) {
    const timedOut = [];
    for (const entry of this.queue.values()) {
      if (!entry.timeoutNotified && now - entry.joinedAt >= this.matchTimeoutMs) {
        entry.timeoutNotified = true;
        timedOut.push(entry);
      }
    }
    return timedOut;
  }

  _scorePair(seeker, candidate, now) {
    let specificity = 10;
    const sameCountry = seeker.region.country_id !== null && seeker.region.country_id === candidate.region.country_id;
    const sameProvince = sameCountry && seeker.region.province_id !== null && seeker.region.province_id === candidate.region.province_id;
    const sameCity = sameProvince && seeker.region.city_id !== null && seeker.region.city_id === candidate.region.city_id;

    if (sameCity) specificity = 300;
    else if (sameProvince) specificity = 200;
    else if (sameCountry) specificity = 100;

    // Reward longer waiting candidates so FIFO fairness is preserved within the same region tier.
    const waitSeconds = Math.min(60, Math.floor((now - candidate.joinedAt) / 1000));
    return specificity + waitSeconds;
  }

  _pairKey(idA, idB) {
    return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
  }

  _pushRecent(userId, partnerId, now) {
    const list = (this.recentPartners.get(userId) || []).filter(
      (item) => now - item.at < this.recentPartnerWindowMs && item.partnerId !== partnerId
    );
    list.unshift({ partnerId, at: now });
    if (list.length > this.maxRecentPartners) {
      list.length = this.maxRecentPartners;
    }
    this.recentPartners.set(userId, list);
  }

  _isRecentPartner(userAId, userBId, now) {
    const check = (ownerId, targetId) => {
      const list = this.recentPartners.get(ownerId) || [];
      return list.some((item) => item.partnerId === targetId && now - item.at < this.recentPartnerWindowMs);
    };
    return check(userAId, userBId) || check(userBId, userAId);
  }
}
