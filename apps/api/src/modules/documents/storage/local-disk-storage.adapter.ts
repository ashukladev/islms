import { createReadStream } from "node:fs";
import { access, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Readable } from "node:stream";
import { Inject, Injectable, Optional } from "@nestjs/common";
import type { StoragePort } from "./storage.port.js";

export const UPLOADS_ROOT_DIR = Symbol("UPLOADS_ROOT_DIR");

@Injectable()
export class LocalDiskStorageAdapter implements StoragePort {
  private readonly rootDir: string;

  constructor(@Optional() @Inject(UPLOADS_ROOT_DIR) rootDir?: string) {
    this.rootDir = path.resolve(
      rootDir ?? process.env.UPLOADS_DIR ?? "./uploads",
    );
  }

  private resolveSafePath(key: string): string {
    const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!normalized || normalized.includes("..")) {
      throw new Error(`Invalid storage key: ${key}`);
    }
    const target = path.resolve(this.rootDir, normalized);
    if (!target.startsWith(`${this.rootDir}${path.sep}`)) {
      throw new Error(`Storage key escapes root directory: ${key}`);
    }
    return target;
  }

  async putObject(key: string, data: Buffer): Promise<void> {
    const filePath = this.resolveSafePath(key);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, data);
  }

  async openReadStream(key: string): Promise<Readable> {
    const filePath = this.resolveSafePath(key);
    await access(filePath);
    return createReadStream(filePath);
  }

  async deleteObject(key: string): Promise<void> {
    const filePath = this.resolveSafePath(key);
    await rm(filePath, { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      const filePath = this.resolveSafePath(key);
      await access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
