import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const planner = readFileSync(new URL('../js/planner.js', import.meta.url), 'utf8');

test('demo goal templates save correctly on first and repeat visits', () => {
  const html = readFileSync(new URL('../demo-goal.html', import.meta.url), 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  const anchors = Array.from(main.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g),
    ([, href, label]) => ({ href: href.replaceAll('&amp;', '&'), label }));
  const save = new URL(anchors.find(a => a.label.includes('Додати як власну ціль')).href, 'https://example.test');
  assert.equal(save.pathname, '/goals.html');
  assert.deepEqual(['save', 'id', 'goalAmount', 'savedAmount', 'monthlyContribution', 'annualReturn'].map(k => save.searchParams.get(k)),
    ['1', 'ferrari-f8-tributo', '12000000', '2500000', '150000', '0']);
  const links = anchors.filter(a => a.label.includes('Застосувати шаблон'));
  assert.equal(links.length, 3);
  const expected = [
    ['Перший внесок за квартиру', 1500000, 25000],
    ['MacBook Pro + IT-курси', 120000, 10000],
    ['Резервний фонд (6 місяців)', 200000, 5000]
  ];
  for (const [index, link] of links.entries()) {
    const url = new URL(link.href, save);
    assert.equal(url.pathname, '/goals.html');
    const data = new Map();
    const context = {
      URLSearchParams, location: url,
      document: { querySelector: () => null, querySelectorAll: () => [] },
      localStorage: { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) },
      history: { replaceState() { throw new Error('saved and redirected'); } }
    };
    runInNewContext(planner, context);
    // Exercise persistence independently of card layout.
    for (let visit = 0; visit < 2; visit++) {
      assert.throws(() => runInNewContext('renderGoals()', context), /saved and redirected/);
      const goals = JSON.parse(data.get('potikMonetSavedGoals'));
      assert.equal(goals.length, 1);
      const [goal] = goals;
      assert.deepEqual([goal.title, goal.targetAmount, goal.monthlyContribution], expected[index]);
    }
  }
});
