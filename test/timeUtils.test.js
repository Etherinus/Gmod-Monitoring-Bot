const assert = require('node:assert/strict');
const test = require('node:test');

const { formatDateTime, formatDuration } = require('../src/utils/timeUtils');

test('formatDateTime returns Invalid date for malformed input', () => {
    assert.equal(formatDateTime('not-a-date'), 'Invalid date');
});

test('formatDateTime returns DD.MM.YYYY HH:mm string', () => {
    const result = formatDateTime('2026-01-02T03:04:00.000Z');
    assert.match(result, /^\d{2}:\d{2} \d{2}\.\d{2}\.\d{4}$/);
});

test('formatDuration returns h:mm based on provided now value', () => {
    const start = '2026-01-01T10:30:00.000Z';
    const now = new Date('2026-01-01T12:00:00.000Z');

    assert.equal(formatDuration(start, now), '1:30');
});

test('formatDuration handles invalid values', () => {
    assert.equal(formatDuration('invalid', new Date()), '??:??');
});
