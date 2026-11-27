const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createUnsubscribeToken,
  getEcoInfoAlertSourceKey,
  getWeeklyDigestWindow,
  isSupportedPushEndpoint,
  verifyUnsubscribeToken
} = require('../server/notificationUtils');
const {
  NotificationAnnouncement,
  UserNotification,
  PushSubscription,
  NewsletterDelivery
} = require('../server/notificationModel');

test('weekly digest window is Monday 9 AM Africa/Lagos and covers the previous seven days', () => {
  const window = getWeeklyDigestWindow(new Date('2026-11-23T09:30:00+01:00'));

  assert.equal(window.issueKey, '2026-11-23');
  assert.equal(window.scheduledAt.toISOString(), '2026-11-23T08:00:00.000Z');
  assert.equal(window.startsAt.toISOString(), '2026-11-16T08:00:00.000Z');
  assert.equal(window.endsAt.toISOString(), '2026-11-23T08:00:00.000Z');
});

test('digest remains on the previous issue before Monday 9 AM Lagos time', () => {
  const window = getWeeklyDigestWindow(new Date('2026-11-23T08:59:00+01:00'));

  assert.equal(window.issueKey, '2026-11-16');
  assert.equal(window.scheduledAt.toISOString(), '2026-11-16T08:00:00.000Z');
});

test('digest issue stays stable through the week', () => {
  const window = getWeeklyDigestWindow(new Date('2026-11-26T14:00:00+01:00'));

  assert.equal(window.issueKey, '2026-11-23');
});

test('unsubscribe tokens verify only for the matching user and before expiration', () => {
  const userId = '507f1f77bcf86cd799439011';
  const secret = 'test-secret';
  const expiresAt = 2_000_000_000_000;
  const token = createUnsubscribeToken(userId, expiresAt, secret);

  assert.equal(verifyUnsubscribeToken(token, secret, expiresAt - 1), userId);
  assert.equal(verifyUnsubscribeToken(token, 'wrong-secret', expiresAt - 1), null);
  assert.equal(verifyUnsubscribeToken(token, secret, expiresAt), null);
  assert.equal(verifyUnsubscribeToken(`${token.slice(0, -1)}0`, secret, expiresAt - 1), null);
});

test('push endpoints are limited to known public browser push services', () => {
  assert.equal(isSupportedPushEndpoint('https://fcm.googleapis.com/fcm/send/example'), true);
  assert.equal(isSupportedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/example'), true);
  assert.equal(isSupportedPushEndpoint('https://web.push.apple.com/example'), true);
  assert.equal(isSupportedPushEndpoint('https://127.0.0.1/admin'), false);
  assert.equal(isSupportedPushEndpoint('https://attacker.example/push'), false);
  assert.equal(isSupportedPushEndpoint('http://fcm.googleapis.com/push'), false);
});

test('EcoInfo alert notification source keys stay stable across loads', () => {
  const alert = { title: 'Harmattan dust advisory', body: 'Limit outdoor exercise.' };
  const firstKey = getEcoInfoAlertSourceKey(alert);

  assert.match(firstKey, /^ecoinfo:[a-f0-9]{64}$/);
  assert.equal(getEcoInfoAlertSourceKey(alert), firstKey);
  assert.equal(getEcoInfoAlertSourceKey({ ...alert, id: 12 }), firstKey);
  assert.notEqual(getEcoInfoAlertSourceKey(alert), getEcoInfoAlertSourceKey({ ...alert, body: 'Stay indoors.' }));
});

test('notification models enforce per-user uniqueness and delivery defaults', () => {
  const notificationIndexes = UserNotification.schema.indexes();
  const deliveryIndexes = NewsletterDelivery.schema.indexes();
  const announcementIndexes = NotificationAnnouncement.schema.indexes();

  assert.ok(notificationIndexes.some(([keys, options]) =>
    keys.userId === 1 && keys.announcementId === 1 && options.unique
  ));
  assert.ok(deliveryIndexes.some(([keys, options]) =>
    keys.userId === 1 && keys.issueKey === 1 && options.unique
  ));
  assert.ok(announcementIndexes.some(([keys, options]) =>
    keys.sourceKey === 1 && options.unique && options.sparse
  ));
  assert.equal(new UserNotification().readAt, null);
  assert.equal(new NewsletterDelivery().status, 'pending');
  assert.equal(NotificationAnnouncement.schema.path('title').options.maxlength, 140);
  assert.deepEqual(NotificationAnnouncement.schema.path('category').enumValues, ['General', 'EcoInfo']);
  assert.deepEqual(UserNotification.schema.path('category').enumValues, ['General', 'EcoInfo']);
  assert.equal(PushSubscription.schema.path('endpoint').options.unique, true);
});
