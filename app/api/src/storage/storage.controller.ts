import {
  Controller,
  Get,
  Header,
  Inject,
  NotFoundException,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../common/decorators/public.decorator.js';
import { STORAGE_PORT } from './storage.tokens.js';
import type { StoragePort } from './storage.interface.js';
import { LocalStorageAdapter } from './local-storage.adapter.js';

function imageType(bytes: Uint8Array) {
  const head = Buffer.from(bytes.subarray(0, 12));
  if (head.subarray(0, 8).toString('hex') === '89504e470d0a1a0a')
    return 'image/png';
  if (head.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg';
  if (
    head.toString('ascii', 0, 4) === 'RIFF' &&
    head.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp';
}

function contentDisposition(kind: 'inline' | 'attachment', name: string) {
  const safeName = name.replace(/[\r\n"]/g, '_').trim() || 'download';
  const extension = safeName.includes('.')
    ? safeName.slice(safeName.lastIndexOf('.'))
    : '';
  const asciiName = `download${extension.replace(/[^\x20-\x7e]/g, '')}`;
  const encodedName = encodeURIComponent(safeName).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${kind}; filename="${asciiName}"; filename*=UTF-8''${encodedName}`;
}

@Controller('storage')
export class StorageController {
  constructor(@Inject(STORAGE_PORT) private readonly storage: StoragePort) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'private, no-store')
  async serve(
    @Query('key') key: string,
    @Query('expires') expires: string,
    @Query('signature') signature: string,
    @Res({ passthrough: true }) response: Response,
    @Query('name') name?: string,
  ) {
    if (
      !(this.storage instanceof LocalStorageAdapter) ||
      !this.storage.validDownload(key, expires, signature)
    ) {
      throw new NotFoundException('File not found');
    }
    try {
      const bytes = await this.storage.getObject(key);
      const type = imageType(bytes);
      // Only signed image previews may be embedded from the separate web origin.
      if (type && !name)
        response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      const filename = name || key.split('/').pop() || 'download';
      return new StreamableFile(bytes, {
        type: type ?? 'application/octet-stream',
        disposition: contentDisposition(
          type && !name ? 'inline' : 'attachment',
          filename,
        ),
      });
    } catch {
      throw new NotFoundException('File not found');
    }
  }
}
