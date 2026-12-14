import type { Readable } from "node:stream";

export const STORAGE_PORT = Symbol("STORAGE_PORT");

export interface StoragePort {
  putObject(key: string, data: Buffer): Promise<void>;
  openReadStream(key: string): Promise<Readable>;
  deleteObject(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
