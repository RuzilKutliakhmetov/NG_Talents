import { Inject, Injectable } from '@nestjs/common';
import { STORAGE_PORT } from './storage.tokens.js';
import type { StorageObjectBody, StoragePort } from './storage.interface.js';

@Injectable()
export class StorageService implements StoragePort {
  constructor(@Inject(STORAGE_PORT) private readonly storage: StoragePort) {}

  get target() {
    return this.storage.target;
  }
  listCandidateKeys() {
    return this.storage.listCandidateKeys();
  }

  putObject(
    key: string,
    body: StorageObjectBody,
    contentType: string,
    contentLength?: number,
  ) {
    return this.storage.putObject(key, body, contentType, contentLength);
  }

  getObject(key: string) {
    return this.storage.getObject(key);
  }

  deleteObject(key: string) {
    return this.storage.deleteObject(key);
  }

  exists(key: string) {
    return this.storage.exists(key);
  }

  createDownloadUrl(key: string, expiresIn?: number, downloadName?: string) {
    return downloadName === undefined
      ? this.storage.createDownloadUrl(key, expiresIn)
      : this.storage.createDownloadUrl(key, expiresIn, downloadName);
  }

  checkHealth() {
    return this.storage.checkHealth();
  }
}
