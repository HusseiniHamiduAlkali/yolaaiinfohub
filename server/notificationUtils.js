const crypto = require('crypto');

const DAY_MS = 24 * 60 * 60 * 1000;
const PUSH_SERVICE_HOSTS = new Set([
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com'
]);

function isSupportedPushEndpoint(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && !url.username
      && !url.password
      && (!url.port || url.port === '443')
      && (PUSH_SERVICE_HOSTS.has(url.hostname) || url.hostname.endsWith('.notify.windows.com'));
  } catch {
    return false;
  }
}

function getEcoInfoAlertSourceKey(alert) {
  const title = String(alert?.title || '').trim();
  const body = String(alert?.body || '').trim();
  const contentHash = crypto.createHash('sha256').update(`${title}\n${body}`).digest('hex');
  return `ecoinfo:${contentHash}`;
}

function getLagosDateParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short'
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function getWeeklyDigestWindow(now = new Date()) {
  const local = getLagosDateParts(now);
  const weekdayNumber = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[local.weekday];
  const localMidnightUtc = Date.UTC(Number(local.year), Number(local.month) - 1, Number(local.day));
  const daysSinceMonday = (weekdayNumber + 6) % 7;
  let scheduledAt = localMidnightUtc - daysSinceMonday * DAY_MS + 8 * 60 * 60 * 1000;

  if (now.getTime() < scheduledAt) scheduledAt -= 7 * DAY_MS;

  const issueDate = getLagosDateParts(new Date(scheduledAt));
  return {
    issueKey: `${issueDate.year}-${issueDate.month}-${issueDate.day}`,
    startsAt: new Date(scheduledAt - 7 * DAY_MS),
    endsAt: new Date(scheduledAt),
    scheduledAt: new Date(scheduledAt)
  };
}

function createUnsubscribeToken(userId, expiresAt, secret) {
  if (!secret) throw new Error('Newsletter unsubscribe secret is not configured');
  const payload = `${String(userId)}.${Number(expiresAt)}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

function verifyUnsubscribeToken(token, secret, now = Date.now()) {
  if (!secret || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !/^[a-f\d]{24}$/i.test(parts[0]) || !/^\d+$/.test(parts[1])) return null;

  const expiresAt = Number(parts[1]);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return null;

  const payload = `${parts[0]}.${parts[1]}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest();
  let supplied;
  try {
    supplied = Buffer.from(parts[2], 'hex');
  } catch {
    return null;
  }
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return null;
  return parts[0];
}

module.exports = {
  createUnsubscribeToken,
  getEcoInfoAlertSourceKey,
  getWeeklyDigestWindow,
  isSupportedPushEndpoint,
  verifyUnsubscribeToken
};
