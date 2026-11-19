const USER_ACCOUNT_DATA_KEYS = new Set([
  'eco_my_reports',
  'eco_report_queue',
  'eco_classify_history',
  'eco_waste_log',
  'eco_joined_events',
  'eco_pledges',
  'eco_carbon_last',
  'eco_carbon_history',
  'eco_quiz_history',
  'eco_zone',
  'eco_reminder_zone',
  'ai_chat_threads',
  'ai_active_thread',
  'ai_legacy_history',
  'app_language',
  'app_theme',
  'app_email_notifications',
  'app_push_notifications',
]);

const MAX_ACCOUNT_DATA_VALUE_BYTES = 6 * 1024 * 1024;

function validateAccountDataValue(key, value) {
  if (!USER_ACCOUNT_DATA_KEYS.has(key)) {
    return 'Unsupported account data key.';
  }
  if (value === undefined) {
    return 'Account data value is required.';
  }
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return 'Account data must be valid JSON.';
  }
  if (serialized === undefined || Buffer.byteLength(serialized, 'utf8') > MAX_ACCOUNT_DATA_VALUE_BYTES) {
    return 'Account data value exceeds the 6 MB limit.';
  }
  return null;
}

module.exports = {
  USER_ACCOUNT_DATA_KEYS: [...USER_ACCOUNT_DATA_KEYS],
  validateAccountDataValue,
};
