import { Test } from '@nestjs/testing';
import helmet from 'helmet';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { LocalStorageAdapter } from './local-storage.adapter.js';
import { StorageController } from './storage.controller.js';
import { STORAGE_PORT } from './storage.tokens.js';

it('serves signed chat images across origins and keeps downloads separate', async () => {
  const storage = new LocalStorageAdapter({
    rootDir: './storage',
    publicBaseUrl: 'http://localhost:3000/storage',
    presignedUrlExpiresSeconds: 300,
  });
  const read = vi.spyOn(storage, 'getObject');
  const module = await Test.createTestingModule({
    controllers: [StorageController],
    providers: [{ provide: STORAGE_PORT, useValue: storage }],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  await app.init();
  try {
    const get = (url: string) =>
      request(app.getHttpServer()).get(
        new URL(url).pathname + new URL(url).search,
      );
    for (const [extension, type, hex] of [
      ['jpg', 'image/jpeg', 'ffd8ffe000104a464946'],
      ['png', 'image/png', '89504e470d0a1a0a'],
      ['webp', 'image/webp', '524946460000000057454250'],
    ]) {
      const key = 'candidates/chat/message/picture.' + extension;
      const bytes = Buffer.from(hex, 'hex');
      read.mockResolvedValue(bytes);
      const preview = await storage.createDownloadUrl(key);
      const result = await get(preview)
        .expect(200)
        .expect('Content-Type', type)
        .expect('Content-Disposition', /^inline/)
        .expect('Cross-Origin-Resource-Policy', 'cross-origin');
      expect(result.body).toEqual(bytes);
      await get(preview.replace('picture', 'other')).expect(404);
      const name = 'Фото.' + extension;
      await get(await storage.createDownloadUrl(key, 300, name)).expect(
        'Content-Disposition',
        `attachment; filename="download.${extension}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      );
    }
  } finally {
    await app.close();
  }
});
