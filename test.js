'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the actual standalone page offline, with a controllable clock and only the DOM it uses.
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
function loadPage() {
  let now = Date.UTC(2026, 11, 26);
  class Clock extends Date { static now() { return now; } }
  const ids = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => [id, {}]));
  const header = {};
  const children = [header];
  const archive = [];
  const units = Array.from({ length: 4 }, () => ({}));
  const clocks = [{}, {}];
  const events = {};
  const location = { hash: '' };
  const document = {
    title: 'Deadlines',
    getElementById: id => ids[id],
    querySelectorAll: selector => ({ '.n': units, '.now': clocks })[selector],
    querySelector: () => ({ focus() {} }),
    addEventListener(type, fn) { events[type] = fn; },
    createElement(tag) {
      if (tag === 'a') return {};
      const left = { focus() { document.activeElement = left; } };
      const row = {
        dataset: {}, className: '',
        classList: { contains: name => row.className.split(' ').includes(name) },
        querySelector: selector => selector === '.left' ? left : null,
        get nextElementSibling() { return children[children.indexOf(row) + 1] ?? null; }
      };
      return row;
    }
  };
  ids.archive.appendChild = link => archive.push(link);
  ids.list.insertBefore = (row, next) => {
    if (document.activeElement === row.querySelector('.left')) document.activeElement = null;
    if (row.parentNode) children.splice(children.indexOf(row), 1);
    row.parentNode = ids.list;
    children.splice(next ? children.indexOf(next) : children.length, 0, row);
  };
  const window = { scrollY: 0, scrollTo() {}, addEventListener: document.addEventListener };
  const setInterval = (fn, delay) => { assert.equal(delay, 1000); events.tick = fn; };
  const model = vm.runInNewContext(script + '\n({ DEADLINES, ARCHIVE, rows, aoe, pst5pm, est559pm, kst, ' +
    'classify, fmtLeft, sorted, findEntry, fragmentOf, DAY })', { Date: Clock, document, window, location, setInterval });
  return { ...model, ids, archive, children, header, units, clocks, document,
    advance(ms) { now = ms; events.tick(); },
    open(hash) { location.hash = hash; events.hashchange(); }
  };
}

test('CFP dates preserve their stated zones, milliseconds and KST calendar rollovers', () => {
  const { aoe, est559pm, pst5pm, kst } = loadPage();
  const leap = aoe('2024-02-29');
  assert.equal(leap.when, Date.UTC(2024, 2, 1, 11, 59, 59, 999));
  assert.equal(leap.dateStr, 'Feb 29, 2024 AoE');
  assert.deepEqual({ ...kst(leap.when) }, { day: '2024-03-01', time: '20:59:59', hm: '20:59', weekday: 'Fri' });
  assert.equal(est559pm('2027-12-07').when, Date.UTC(2027, 11, 7, 22, 59));
  assert.equal(pst5pm('2027-12-31').when, Date.UTC(2028, 0, 1, 1));
  assert.equal(kst(pst5pm('2027-12-31').when).day, '2028-01-01');
  for (const day of ['2027-02-29', '2027-04-31', '2027-13-01', '2027-1-1', '']) {
    assert.throws(() => aoe(day), /Invalid deadline/);
  }
});

test('countdown classifications and labels use the same cutoffs', () => {
  const { DAY, classify, fmtLeft } = loadPage();
  assert.equal(classify(30 * DAY), '');
  assert.equal(classify(30 * DAY - 1), 'soon');
  assert.equal(classify(7 * DAY), 'soon');
  assert.equal(classify(7 * DAY - 1), 'urgent');
  assert.equal(classify(1), 'urgent');
  assert.equal(classify(0), 'passed');
  assert.equal(fmtLeft(2 * DAY + 3723000), '2d 01:02:03');
  assert.equal(fmtLeft(999), '00:00:00');
  assert.equal(fmtLeft(0), 'passed');
  assert.equal(fmtLeft(-1), 'passed');
});

test('all venue links resolve and the archive preserves the original ICCAD instant', () => {
  const p = loadPage();
  const entries = [...p.DEADLINES, ...p.ARCHIVE];
  assert.equal(new Set(entries.map(p.fragmentOf)).size, entries.length);
  for (const d of entries) {
    assert.ok(Number.isFinite(d.when));
    assert.equal(p.findEntry(p.fragmentOf(d).toUpperCase()), d);
    if (d.confUrl) assert.equal(new URL(d.confUrl).protocol, 'https:');
  }
  const archived = p.findEntry('#iccad-2026');
  assert.equal(archived.when, Date.UTC(2026, 3, 15, 11, 59));
  assert.equal(p.findEntry('#iccad'), archived);
  assert.ok(p.archive.some(link => link.href === '#iccad-2026'));
  p.open('#iccad');
  assert.equal(p.ids['b-date'].textContent, '2026-04-15 (Wed) 20:59 KST');
  assert.equal(p.ids['b-details'].hidden, true);
  assert.equal(p.ids['b-closed'].hidden, false);
  p.open('#unknown');
  assert.equal(p.ids.wrap.hidden, false);
  assert.equal(p.ids.big.hidden, true);
});

test('a live list reorders at the exact deadline without losing focus or duplicating rows', () => {
  const p = loadPage();
  const [first, second] = p.sorted();
  const { row, left } = p.rows.get(first);
  assert.equal(p.children[1], row);
  p.advance(first.when - 1000);
  assert.equal(left.textContent, '00:00:01');
  left.focus();
  p.advance(first.when);
  assert.equal(left.textContent, 'passed');
  assert.equal(p.document.activeElement, left);
  assert.equal(p.children[0], p.header);
  assert.equal(p.children[1], p.rows.get(second).row);
  assert.equal(p.children.at(-1), row);
  assert.equal(p.children.length, p.DEADLINES.length + 1);
  p.advance(first.when - 1000);
  assert.equal(p.children[1], row);
  assert.equal(left.textContent, '00:00:01');
});

test('the list stays chronological across shared deadlines, skipped ticks and clock corrections', () => {
  const p = loadPage();
  const chronological = [...p.DEADLINES].sort((a, b) => a.when - b.when);
  const times = [...new Set(chronological.map(d => d.when))];
  for (const now of [times.at(-1), times[0] - 1, ...times]) {
    p.advance(now);
    const expected = [...chronological.filter(d => d.when > now), ...chronological.filter(d => d.when <= now)];
    assert.equal(p.children.length, expected.length + 1);
    for (const [i, entry] of expected.entries()) {
      const row = p.children[i + 1];
      assert.equal(row, p.rows.get(entry).row);
      assert.equal(row.classList.contains('passed'), entry.when <= now);
    }
  }
});

test('bare links advance to the next cycle while edition links retain the closed countdown', () => {
  const p = loadPage();
  const [winter, summer] = p.sorted().filter(d => d.conf === 'MobiCom');
  p.advance(winter.when - 1000);
  assert.equal(p.findEntry('#mobicom'), winter);
  p.open(p.fragmentOf(winter));
  assert.equal(p.ids['b-site'].href, winter.confUrl);
  assert.equal(p.ids['b-est'].hidden, !winter.estimated);
  assert.equal(p.units.map(x => x.textContent).join(':'), '00:00:00:01');
  p.advance(winter.when + 1000);
  assert.equal(p.findEntry('#mobicom'), summer);
  assert.equal(p.findEntry(p.fragmentOf(winter)), winter);
  assert.equal(p.ids['b-units'].hidden, true);
  assert.equal(p.ids['b-closed'].hidden, false);
  assert.ok(p.units.every(x => x.textContent === '00'));
  assert.equal(p.clocks[0].textContent, p.clocks[1].textContent);
});
