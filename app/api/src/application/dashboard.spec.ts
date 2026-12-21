import { it, expect, vi } from 'vitest';
import { DashboardController, summarize } from './dashboard.controller.js';
import { UserRole } from '../generated/prisma/client.js';

it('does not count missing responses as zero time', () => {
  expect(summarize([])).toEqual({ count: 0, interviews: 0, hours: null });
  expect(
    summarize([
      {
        date: '2026-01-01',
        count: 5,
        interviews: 2,
        responses: 2,
        seconds: 7200,
      },
      {
        date: '2026-01-02',
        count: 2,
        interviews: 1,
        responses: 1,
        seconds: 14400,
      },
    ]),
  ).toEqual({ count: 7, interviews: 3, hours: 2 });
});
it('checks membership before querying aggregates', async () => {
  const assertEmployerAccess = vi.fn().mockRejectedValue(new Error('denied'));
  const controller = new DashboardController(
    { assertEmployerAccess } as never,
    {} as never,
  );
  await expect(
    controller.overview({ sub: 'u', role: UserRole.EMPLOYER }, 'org', {
      days: '7',
      timeZone: 'UTC',
    }),
  ).rejects.toThrow('denied');
  expect(assertEmployerAccess).toHaveBeenCalledWith('u', 'EMPLOYER', 'org');
});
