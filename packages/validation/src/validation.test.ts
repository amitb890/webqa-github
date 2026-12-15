import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestRequest, toolRunRequest, listTestsQuery, parseUrlList, MESSAGES, testId, signupForm, firstError } from './index.ts';

test('start test: url required, at least one test', () => {
  const empty = startTestRequest.safeParse({ url: '  ', tests: ['title'] });
  assert.equal(empty.success, false);
  assert.equal(firstError(empty.error!), MESSAGES.urlRequired);
  const none = startTestRequest.safeParse({ url: 'example.com', tests: [] });
  assert.equal(firstError(none.error!), MESSAGES.noTestChosen);
  const ok = startTestRequest.parse({ url: ' example.com ', tests: ['title'], settings: { title: { max_title_length_val: 50 } } });
  assert.equal(ok.url, 'example.com');
  assert.equal(ok.settings.title.max_title_length_val, '50');
  assert.equal(ok.source, 'other');
});

test('tool run: at most 100 urls', () => {
  const urls = Array.from({ length: 101 }, (_, i) => `a${i}.com`);
  assert.equal(firstError(toolRunRequest.safeParse({ urls }).error!), MESSAGES.tooManyUrls);
});

test('url list from the textarea', () => {
  assert.deepEqual(parseUrlList('a.com\n\n b.com \r\n'), { urls: ['a.com', 'b.com'] });
  assert.equal(parseUrlList('').error, MESSAGES.urlRequired);
});

test('list query defaults and limits', () => {
  assert.deepEqual(listTestsQuery.parse({}), { q: '', type: '', sort: 'date', dir: 'desc', page: 1, size: 30 });
  assert.equal(listTestsQuery.safeParse({ size: '25' }).success, false);
  // The test filter: 'analysis' or a tool slug; anything else shows all tests.
  assert.equal(listTestsQuery.parse({ type: 'meta-title' }).type, 'meta-title');
  assert.equal(listTestsQuery.parse({ type: "x'; drop table tests" }).type, '');
});

test('test ids are six digits', () => {
  assert.equal(testId.safeParse('102281').success, true);
  assert.equal(testId.safeParse('99999').success, false);
  assert.equal(testId.safeParse('abc').success, false);
});

test('sign-up passwords must match', () => {
  const r = signupForm.safeParse({ name: 'A', email: 'a@b.co', password: 'x', password_confirmation: 'y' });
  assert.equal(firstError(r.error!), 'Passwords do not match');
});
