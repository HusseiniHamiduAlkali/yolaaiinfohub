(function (root, factory) {
  var availability = factory();
  if (typeof module === 'object' && module.exports) module.exports = availability;
  if (root) root.serviAvailability = availability;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var DAY_NAMES = {
    mon: 0, monday: 0, tue: 1, tues: 1, tuesday: 1, wed: 2, wednesday: 2,
    thu: 3, thur: 3, thurs: 3, thursday: 3, fri: 4, friday: 4,
    sat: 5, saturday: 5, sun: 6, sunday: 6
  };
  var DAY_TOKEN = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|wed|thurs|thur|thu|fri|sat|sun)\b/gi;
  var TIME_RANGE = /(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\s*(?:-|–|—|\bto\b)\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i;
  var LAGOS_CLOCK = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Lagos',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  function parseDays(value) {
    var tokens = [];
    var positions = [];
    var lengths = [];
    var remainder = value.replace(DAY_TOKEN, function (match, offset) {
      tokens.push(DAY_NAMES[match.toLowerCase()]);
      positions.push(offset);
      lengths.push(match.length);
      return ' ';
    });
    if (!tokens.length || !/^[\s,;&/–—-]*(?:(?:and|to)[\s,;&/–—-]*)*$/i.test(remainder)) return null;

    var days = [];
    for (var index = 0; index < tokens.length; index += 1) {
      var between = index + 1 < tokens.length
        ? value.slice(positions[index] + lengths[index], positions[index + 1])
        : '';
      if (index + 1 < tokens.length && /(?:-|–|—|\bto\b)/i.test(between)) {
        var day = tokens[index];
        days.push(day);
        while (day !== tokens[index + 1]) {
          day = (day + 1) % 7;
          days.push(day);
          if (days.length > 7) return null;
        }
        index += 1;
        continue;
      }
      days.push(tokens[index]);
    }
    return Array.from(new Set(days));
  }

  function toMinutes(hour, minute, meridiem) {
    if (minute > 59) return null;
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      var normalized = meridiem.toLowerCase().charAt(0);
      return ((hour % 12) + (normalized === 'p' ? 12 : 0)) * 60 + minute;
    }
    if (hour > 23) return null;
    return hour * 60 + minute;
  }

  function parseTimeRange(match) {
    var startHour = Number(match[1]);
    var startMinute = Number(match[2] || 0);
    var startPeriod = match[3] || '';
    var endHour = Number(match[4]);
    var endMinute = Number(match[5] || 0);
    var endPeriod = match[6] || '';

    if (startPeriod && !endPeriod) endPeriod = startPeriod;
    if (endPeriod && !startPeriod) {
      startPeriod = endPeriod;
      if (startHour > endHour) startPeriod = endPeriod.toLowerCase().charAt(0) === 'p' ? 'am' : 'pm';
    }
    var start = toMinutes(startHour, startMinute, startPeriod);
    var end = toMinutes(endHour, endMinute, endPeriod);
    if (start === null || end === null || start === end) return null;
    return { start: start, end: end };
  }

  function parseSchedule(hours) {
    var schedule = Array.from({ length: 7 }, function () { return []; });
    var hasSchedule = false;
    String(hours || '').split(/[;\n]+/).forEach(function (clause) {
      var match = TIME_RANGE.exec(clause);
      var dayText = match ? clause.slice(0, match.index) : clause;
      if (!match) {
        if (/\b(closed|off)\b/i.test(clause)) {
          var closedDays = parseDays(clause.replace(/\b(closed|off)\b/gi, ''));
          if (closedDays) hasSchedule = true;
        }
        return;
      }
      var days = dayText.trim() ? parseDays(dayText) : [];
      if (!days) return;
      var interval = parseTimeRange(match);
      if (!interval) return;
      (days.length ? days : [0, 1, 2, 3, 4, 5, 6]).forEach(function (day) {
        schedule[day].push(interval);
      });
      hasSchedule = true;
    });
    return hasSchedule ? schedule : null;
  }

  function currentTime(date) {
    var parts = LAGOS_CLOCK.formatToParts(date);
    var values = {};
    parts.forEach(function (part) { values[part.type] = part.value; });
    var day = DAY_NAMES[values.weekday.toLowerCase()];
    return { day: day, minutes: Number(values.hour) * 60 + Number(values.minute) };
  }

  function isAvailable(item, date) {
    item = item || {};
    if (item.availability && item.availability !== 'available') return false;
    if (!item.hours) return true;

    var schedule = parseSchedule(item.hours);
    if (!schedule) return true;
    var now = currentTime(date || new Date());
    var todaysHours = schedule[now.day];
    if (todaysHours.some(function (interval) {
      return interval.end > interval.start
        ? now.minutes >= interval.start && now.minutes < interval.end
        : now.minutes >= interval.start;
    })) return true;

    var previousDay = (now.day + 6) % 7;
    return schedule[previousDay].some(function (interval) {
      return interval.end < interval.start && now.minutes < interval.end;
    });
  }

  return { isAvailable: isAvailable };
}));
