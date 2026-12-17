import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIstIsoString,
  classifyEvent,
  isPastEvent,
  isUpcomingOrOngoing,
  toIstDateAndTime,
} from './eventClassification.ts';

describe('eventClassification (IST Asia/Kolkata)', () => {
  it('1. classifies a future event added before its scheduled date as UPCOMING', () => {
    const startAt = buildIstIsoString('2026-12-10', '10:00');
    const endAt = buildIstIsoString('2026-12-10', '12:00');
    const now = new Date('2026-12-05T10:00:00+05:30');

    const status = classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, now);
    assert.equal(status, 'UPCOMING');
    assert.equal(isUpcomingOrOngoing(status), true);
    assert.equal(isPastEvent(status), false);
  });

  it('2. classifies an event currently in progress as ONGOING (under Upcoming Events)', () => {
    const startAt = buildIstIsoString('2026-12-10', '10:00');
    const endAt = buildIstIsoString('2026-12-10', '12:00');
    const now = new Date('2026-12-10T11:15:00+05:30');

    const status = classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, now);
    assert.equal(status, 'ONGOING');
    assert.equal(isUpcomingOrOngoing(status), true);
    assert.equal(isPastEvent(status), false);
  });

  it('3. keeps an event completed less than 1 hour ago in Upcoming Events (ONGOING)', () => {
    const startAt = buildIstIsoString('2026-12-10', '10:00');
    const endAt = buildIstIsoString('2026-12-10', '12:00');
    const now = new Date('2026-12-10T12:45:00+05:30');

    const status = classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, now);
    assert.equal(status, 'ONGOING');
    assert.equal(isUpcomingOrOngoing(status), true);
    assert.equal(isPastEvent(status), false);
  });

  it('4. automatically moves an event to PAST at and after 1 hour past end time', () => {
    const startAt = buildIstIsoString('2026-12-10', '10:00');
    const endAt = buildIstIsoString('2026-12-10', '12:00');

    const exactlyOneHourAfter = new Date('2026-12-10T13:00:00+05:30');
    const twoHoursAfter = new Date('2026-12-10T14:00:00+05:30');

    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, exactlyOneHourAfter),
      'PAST'
    );
    const pastStatus = classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, twoHoursAfter);
    assert.equal(pastStatus, 'PAST');
    assert.equal(isPastEvent(pastStatus), true);
    assert.equal(isUpcomingOrOngoing(pastStatus), false);
  });

  it('5. classifies a past event added later by admin immediately as PAST', () => {
    const startAt = buildIstIsoString('2026-12-10', '10:00');
    const endAt = buildIstIsoString('2026-12-10', '12:00');
    const addedOnDec15 = new Date('2026-12-15T09:00:00+05:30');

    const status = classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, addedOnDec15);
    assert.equal(status, 'PAST');
  });

  it('6. handles missing end time safely without prematurely marking same-day event as PAST', () => {
    const startAt = buildIstIsoString('2026-12-10', '10:00');

    const duringSameDay = new Date('2026-12-10T18:00:00+05:30');
    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt, endAt: null, allDay: false }, duringSameDay),
      'ONGOING'
    );

    const nextDayAfterGrace = new Date('2026-12-11T01:30:00+05:30');
    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt, endAt: null, allDay: false }, nextDayAfterGrace),
      'PAST'
    );
  });

  it('7. re-classifies an event edited after completion if dates are updated', () => {
    const oldStart = buildIstIsoString('2026-12-10', '10:00');
    const oldEnd = buildIstIsoString('2026-12-10', '12:00');
    const now = new Date('2026-12-12T10:00:00+05:30');

    assert.equal(classifyEvent({ status: 'COMPLETED', startAt: oldStart, endAt: oldEnd, allDay: false }, now), 'PAST');

    const rescheduledStart = buildIstIsoString('2026-12-20', '10:00');
    const rescheduledEnd = buildIstIsoString('2026-12-20', '12:00');
    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt: rescheduledStart, endAt: rescheduledEnd, allDay: false }, now),
      'UPCOMING'
    );
  });

  it('8. handles events across midnight accurately', () => {
    const startAt = buildIstIsoString('2026-12-10', '22:00');
    const endAt = buildIstIsoString('2026-12-11', '02:00');

    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, new Date('2026-12-11T00:30:00+05:30')),
      'ONGOING'
    );
    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, new Date('2026-12-11T02:30:00+05:30')),
      'ONGOING'
    );
    assert.equal(
      classifyEvent({ status: 'UPCOMING', startAt, endAt, allDay: false }, new Date('2026-12-11T03:00:00+05:30')),
      'PAST'
    );
  });

  it('9. classifies multiple events on the same date independently', () => {
    const now = new Date('2026-12-10T11:30:00+05:30');

    const morningEvent = classifyEvent(
      {
        status: 'UPCOMING',
        startAt: buildIstIsoString('2026-12-10', '08:00'),
        endAt: buildIstIsoString('2026-12-10', '10:00'),
        allDay: false,
      },
      now
    );
    const middayEvent = classifyEvent(
      {
        status: 'UPCOMING',
        startAt: buildIstIsoString('2026-12-10', '11:00'),
        endAt: buildIstIsoString('2026-12-10', '13:00'),
        allDay: false,
      },
      now
    );
    const eveningEvent = classifyEvent(
      {
        status: 'UPCOMING',
        startAt: buildIstIsoString('2026-12-10', '17:00'),
        endAt: buildIstIsoString('2026-12-10', '19:00'),
        allDay: false,
      },
      now
    );

    assert.equal(morningEvent, 'PAST');
    assert.equal(middayEvent, 'ONGOING');
    assert.equal(eveningEvent, 'UPCOMING');
  });

  it('10. converts IST dates and times consistently', () => {
    const iso = buildIstIsoString('2026-12-10', '10:00');
    assert.equal(iso, '2026-12-10T04:30:00.000Z');
    const ist = toIstDateAndTime(iso);
    assert.deepEqual(ist, { date: '2026-12-10', time: '10:00' });
  });
});
