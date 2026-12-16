import {
  Controller,
  Get,
  Inject,
  NotFoundException,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import { STORAGE_PORT } from './storage.tokens.js';
import type { StoragePort } from './storage.interface.js';
import { LocalStorageAdapter } from './local-storage.adapter.js';

@Controller('storage')
export class StorageController {
  constructor(@Inject(STORAGE_PORT) private readonly storage: StoragePort) {}

  @Public()
  @Get()
  async serve(
    @Query('key') key: string,
    @Query('expires') expires: string,
    @Query('signature') signature: string,
  ) {
    if (
      !(this.storage instanceof LocalStorageAdapter) ||
      !this.storage.validDownload(key, expires, signature)
    ) {
      throw new NotFoundException('File not found');
    }
    try {
      return new StreamableFile(await this.storage.getObject(key), {
        disposition: 'attachment',
      });
    } catch {
      throw new NotFoundException('File not found');
    }
  }
}
