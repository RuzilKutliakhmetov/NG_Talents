import { expect, it } from 'vitest';
import { analyzeSnapshot } from './moderation-hints.js';
it('does not flag ordinary work conditions', () => {
  expect(
    analyzeSnapshot(
      { description: 'Полный день, выплаты аванса, получение материалов' },
      false,
    ),
  ).toEqual([]);
});
it('reports distinct warnings and exact text ranges', () => {
  const description = 'Нужна предоплата. Пишите test@example.org';
  const result = analyzeSnapshot(
    { description, salaryMin: 50000, salaryMax: 20000 },
    true,
  );
  expect(result.map((h) => h.type).sort()).toEqual([
    'CONTACT',
    'DUPLICATE',
    'FRAUD',
    'SALARY',
  ]);
  for (const h of result.filter((h) => h.field === 'description'))
    expect(description.slice(h.startOffset, h.endOffset)).toEqual(h.quote);
});
