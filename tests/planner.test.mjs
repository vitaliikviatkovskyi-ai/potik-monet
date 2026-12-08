import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const planner = readFileSync(new URL('../js/planner.js', import.meta.url), 'utf8');

test('demo goal templates open results with their own parameters', () => {
  const html = readFileSync(new URL('../demo-goal.html', import.meta.url), 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  const anchors = Array.from(main.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g),
    ([, href, label]) => ({ href: href.replaceAll('&amp;', '&'), label }));
  const save = new URL(anchors.find(a => a.label.includes('Додати як власну ціль')).href, 'https://example.test');
  assert.equal(save.pathname, '/goals.html');
  assert.deepEqual(['save', 'id', 'goalAmount', 'savedAmount', 'monthlyContribution', 'annualReturn'].map(k => save.searchParams.get(k)),
    ['1', 'ferrari-f8-tributo', '12000000', '2500000', '150000', '0']);
  const links = anchors.filter(a => a.href === 'result.html');
  assert.equal(links.length, 3);
  const location = { search: '', href: 'https://example.test/demo-goal.html' };
  const document = {
    querySelector: () => null,
    querySelectorAll: selector => selector === '.demo-main a[href="result.html"]' ? links : []
  };

  runInNewContext(planner, { URLSearchParams, document, location });

  const expected = [
    ['Квартира', '1500000', '0', '25000'],
    ['Ноутбук і курси', '120000', '0', '10000'],
    ['Резервний фонд', '200000', '0', '5000']
  ];

  for (const [index, link] of links.entries()) {
    const result = new URL(link.href, location.href);
    assert.equal(result.pathname, '/result.html');
    assert.equal(result.hash, '');
    assert.deepEqual(
      ['title', 'goalAmount', 'savedAmount', 'monthlyContribution'].map(key => result.searchParams.get(key)),
      expected[index]
    );
    assert.equal(result.searchParams.get('annualReturn'), '0');
  }
});
