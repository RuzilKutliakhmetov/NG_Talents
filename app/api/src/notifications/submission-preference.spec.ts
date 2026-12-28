import { ForbiddenException } from '@nestjs/common';
import { expect, it, vi } from 'vitest';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

it.each(['CANDIDATE', 'EMPLOYER', 'ADMIN', 'MODERATOR'])(
  'limits submission preferences to staff for %s',
  async (role) => {
    const user = { role, sub: 'current-user' };
    const updatePreference = vi.fn();
    const preferences = vi.fn().mockResolvedValue([
      { type: 'SYSTEM', enabled: true },
      { type: 'VACANCY_SUBMITTED', enabled: true },
    ]);
    const controller = new NotificationsController({
      preferences,
      updatePreference,
    } as unknown as NotificationsService);
    const items = await controller.preferences(user);
    const change = { type: 'VACANCY_SUBMITTED' as const, enabled: false };
    const save = () => controller.updatePreference(user, change);
    expect(preferences).toHaveBeenCalledWith(user.sub);
    if (role === 'ADMIN' || role === 'MODERATOR') {
      expect(items).toHaveLength(2);
      save();
      expect(updatePreference).toHaveBeenCalledWith(user.sub, change);
    } else {
      expect(items).toEqual([{ type: 'SYSTEM', enabled: true }]);
      expect(save).toThrow(ForbiddenException);
      expect(updatePreference).not.toHaveBeenCalled();
    }
  },
);
