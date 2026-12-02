import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const planner = readFileSync(new URL('../js/planner.js', import.meta.url), 'utf8');

test('demo goal templates open results with their own parameters', () => {
  const links = Array.from({ length: 4 }, () => ({ href: 'result.html' }));
  const location = { search: '', href: 'https://example.test/demo-goal.html' };
  const document = {
    querySelector: () => null,
    querySelectorAll: selector => selector === '.demo-main a[href="result.html"]' ? links : []
  };

  runInNewContext(planner, { URLSearchParams, document, location });

  const expected = [
    ['Ferrari', '12000000', '2500000', '150000'],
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
