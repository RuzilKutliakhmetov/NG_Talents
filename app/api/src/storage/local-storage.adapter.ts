import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import * as fs from 'node:fs';
import { promises as fsPromises } from 'node:fs';
import path from 'node:path';
import { StorageObjectBody, StoragePort } from './storage.interface.js';

export interface LocalStorageOptions {
  rootDir: string;
  publicBaseUrl: string;
  presignedUrlExpiresSeconds: number;
}

@Injectable()
export class LocalStorageAdapter implements StoragePort {
  private readonly signingKey = randomBytes(32);
  constructor(private readonly options: LocalStorageOptions) {}

  async putObject(
    key: string,
    body: StorageObjectBody,
    _contentType: string,
    _contentLength?: number,
  ) {
    const filePath = this.resolveFilePath(key);
    await fsPromises.mkdir(path.dirname(filePath), { recursive: true });

    if (body instanceof Uint8Array) {
      await fsPromises.writeFile(filePath, Buffer.from(body));
      return;
    }

    const chunks: Buffer[] = [];
    for await (const chunk of body as AsyncIterable<
      Uint8Array | Buffer | string
    >) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    await fsPromises.writeFile(filePath, Buffer.concat(chunks));
  }

  async getObject(key: string) {
    const filePath = this.resolveFilePath(key);
    const buffer = await fsPromises.readFile(filePath);
    return new Uint8Array(buffer);
  }

  async deleteObject(key: string) {
    await fsPromises.rm(this.resolveFilePath(key), { force: true });
  }

  async exists(key: string) {
    try {
      await fsPromises.access(this.resolveFilePath(key));
      return true;
    } catch {
      return false;
    }
  }

  async createDownloadUrl(
    key: string,
    expiresIn = this.options.presignedUrlExpiresSeconds,
  ) {
    const url = new URL(this.options.publicBaseUrl);
    if (url.pathname.replace(/\/+$/, '') === '/storage')
      url.pathname = '/api/v1/storage';
    const expires = String(Date.now() + expiresIn * 1000);
    url.search = new URLSearchParams({
      key,
      expires,
      signature: this.sign(key, expires).toString('hex'),
    }).toString();
    return url.toString();
  }

  private sign(key: string, expires: string) {
    return createHmac('sha256', this.signingKey)
      .update(JSON.stringify([key, expires]))
      .digest();
  }

  validDownload(key: string, expires: string, signature: string) {
    return (
      typeof key === 'string' &&
      typeof expires === 'string' &&
      typeof signature === 'string' &&
      Number(expires) > Date.now() &&
      /^[a-f0-9]{64}$/.test(signature) &&
      timingSafeEqual(this.sign(key, expires), Buffer.from(signature, 'hex'))
    );
  }

  async checkHealth() {
    await fsPromises.mkdir(this.options.rootDir, { recursive: true });
    await fsPromises.access(this.options.rootDir, fs.constants.W_OK);
  }

  private resolveFilePath(key: string) {
    const rootPath = path.resolve(this.options.rootDir);
    const safeKey = path
      .normalize(key)
      .replace(/^\.+(?=\/|$)/, '')
      .replace(/^\/+/, '');
    const fullPath = path.resolve(rootPath, safeKey);

    if (fullPath !== rootPath && !fullPath.startsWith(rootPath + path.sep)) {
      throw new Error(`Invalid storage path: ${key}`);
    }

    return fullPath;
  }
}
