import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractSummary, formatClock, formatTimestamp, normalizeQuestions, parseTimestamp,
} from '../src/lib/content.js';
import { checkPassword } from '../src/lib/password.js';
import { pickQuestion, shuffledAnswers } from '../src/lib/questions.js';
import {
  binSessions, favoriteSubject, isFinished, isInProgress, mostActiveWeekday, watchedFraction,
} from '../src/lib/stats.js';
import { playlistSummaryText } from '../src/lib/summaryText.js';
import { extractVideoId } from '../src/lib/youtube.js';

const question = (overrides = {}) => ({ q_id: 'q1', question_origin: '00:00:10', ...overrides });
const q = (id, start, end) => ({ q_id: id, question_origin: start, question_explanation_end: end });

test('only questions whose answer was already explained are asked, newest first', () => {
  const list = [q('a', '00:00:10', '00:00:20'), q('b', '00:00:30', '00:00:40'), q('c', '00:01:00', '00:01:10')];
  assert.equal(pickQuestion(list, 15, []), null);
  assert.equal(pickQuestion(list, 50, []).q_id, 'b');
  assert.equal(pickQuestion(list, 50, ['b']).q_id, 'a');
  assert.equal(pickQuestion(list, 50, [], 'b').q_id, 'a');
  assert.equal(pickQuestion(list, 50, ['a'], 'b').q_id, 'b'); // nothing else left
  assert.equal(pickQuestion([q('d', '00:00:10', undefined)], 24, []), null); // no end: allow 15 s
  assert.equal(pickQuestion([q('d', '00:00:10', undefined)], 25, []).q_id, 'd');
});

test('shuffled answers keep track of the right one', () => {
  const answers = shuffledAnswers({ answer1: 'yes', answer2: 'no', answer3: 'maybe', answer4: 'never' }, () => 0);
  assert.equal(answers.length, 4);
  assert.notEqual(answers[0].text, 'yes');
  assert.deepEqual(answers.filter((a) => a.isCorrect).map((a) => a.text), ['yes']);
});

test('YouTube links', () => {
  const id = 'wfYbgdo8e-8';
  for (const link of [
    id, ` ${id} `, `https://www.youtube.com/watch?v=${id}&t=5s`, `youtu.be/${id}?si=x`, `https://m.youtube.com/shorts/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`, `https://youtube.com/live/${id}`, `https://music.youtube.com/watch?list=x&v=${id}`,
  ]) assert.equal(extractVideoId(link), id, link);
  for (const link of ['', 'hello', `https://evil.example/watch?v=${id}`, 'https://youtube.com/watch?v=short', 'https://youtube.com/@channel']) {
    assert.equal(extractVideoId(link), '', link);
  }
});

test('chart slices average their samples and stay empty where nobody watched', () => {
  const { labels, series } = binSessions([{ points: [[0, 0.5], [1, 1], [100, 0.2]] }], 120, 12);
  assert.equal(labels.length, series[0].length);
  assert.equal(series[0][0], 75);
  assert.equal(series[0][1], null);
  assert.equal(series[0][Math.floor(100 / 10)], 20);
});

test('copied summary text', () => {
  const summary = {
    summary: {
      Subject: [{
        subject_title: 'Start', subject_overall_summary: 'It begins.', subject_start_time: '00:00:00', subject_end_time: '00:01:00',
        sub_summaries: [{ properties: [{ summary_text: 'A point', source_start_time: '00:00:05', source_end_time: '00:00:09' }] }],
      }],
    },
  };
  const text = playlistSummaryText({ playlist_name: 'Fun' }, 'English', [{ video: { video_name: 'One', subject: 'Art', length: '1:00' }, summary }]);
  assert.match(text, /Fun[\s\S]*One[\s\S]*It begins\.[\s\S]*A point/);
  assert.doesNotMatch(text, /undefined/);
});

test('timestamps', () => {
  assert.equal(parseTimestamp('01:02:03'), 3723);
  assert.equal(parseTimestamp('2:03'), 123);
  assert.equal(parseTimestamp(7), 7);
  for (const bad of ['', 'soon', null, undefined, '1:2:3:4']) assert.ok(Number.isNaN(parseTimestamp(bad)));
  assert.equal(formatTimestamp(3723.9), '01:02:03');
  assert.equal(formatClock(3723), '1:02:03');
  assert.equal(formatClock(245), '4:05');
});

test('questions are sorted and never share an id', () => {
  const list = [
    question({ question_origin: '00:20:00' }), question(), question(), question({ q_id: 'q2', question_origin: '00:00:05' }),
  ];
  const english = normalizeQuestions(list, 'English');
  assert.deepEqual(english.map((q) => q.question_origin), ['00:00:05', '00:00:10', '00:00:10', '00:20:00']);
  const ids = [...english, ...normalizeQuestions(list, 'Hebrew')].map((q) => q.q_id);
  assert.equal(new Set(ids).size, ids.length);
});

test('a summary without subjects is rejected', () => {
  assert.equal(extractSummary({ video_summary: {} }), null);
  assert.equal(extractSummary(null), null);
});

test('progress in a video', () => {
  const at = (time, duration = 100) => ({ current_time: time, duration });
  assert.equal(watchedFraction(at(50)), 0.5);
  assert.equal(watchedFraction(at(50, 0)), 0); // the length is not known
  assert.equal(isInProgress(at(50)), true);
  assert.equal(isInProgress(at(2)), false);
  assert.equal(isInProgress(at(98)), false);
  assert.equal(isInProgress(null), false);
  assert.equal(isFinished(at(98)), true);
});

test('habits come from the videos somebody watched', () => {
  const watched = (subject, date) => ({ subject, watch_item: { last_updated: date } });
  const videos = [
    watched('Math', '2026-12-21T10:00:00'), watched('Math', '2026-12-22T10:00:00'), watched('Art', '2026-12-28T10:00:00'),
  ];
  assert.equal(favoriteSubject(videos), 'Math');
  assert.equal(mostActiveWeekday(videos), 'Monday');
  assert.equal(favoriteSubject([]), null);
  assert.equal(mostActiveWeekday([]), null);
});

test('password strength', () => {
  assert.equal(checkPassword('').score, 0);
  assert.deepEqual(checkPassword('abcdefgh').missing, ['a capital letter', 'a number', 'a symbol']);
  assert.equal(checkPassword('Abcdefg1!').score, 5);
});
