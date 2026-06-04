import { EJSON } from 'bson';
import { Connection } from 'mongoose';
import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';

import { BadRequestException } from '../../core/errors/app.exception';

/**
 * Full-database backup as a single EJSON document. EJSON (extended JSON) is used
 * — instead of plain JSON — so ObjectIds and Dates survive the round-trip
 * exactly, which means a restored backup is byte-for-byte the same data.
 *
 * Owner-only (enforced in the controller). Restore is destructive: it REPLACES
 * every collection contained in the backup.
 */
@Injectable()
export class BackupService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  /** Dump every (non-system) collection to an EJSON string. */
  async createBackup(): Promise<string> {
    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database connection is not ready');

    const collections = await db.listCollections().toArray();
    const dump: Record<string, unknown[]> = {};

    for (const info of collections) {
      if (info.type && info.type !== 'collection') continue;
      if (info.name.startsWith('system.')) continue;
      dump[info.name] = await db.collection(info.name).find({}).toArray();
    }

    const payload = {
      meta: { app: 'quran-system', version: 1, createdAt: new Date() },
      collections: dump,
    };
    // relaxed:false keeps ObjectId/Date as typed BSON so parse restores them exactly.
    return EJSON.stringify(payload, { relaxed: false });
  }

  /**
   * Restore from a backup string produced by {@link createBackup}. For every
   * collection in the file: wipe it, then re-insert the backed-up documents.
   * Collections not present in the file are left untouched.
   */
  async restoreBackup(content: string): Promise<{ restored: Record<string, number> }> {
    let parsed: any;
    try {
      parsed = EJSON.parse(content);
    } catch {
      throw new BadRequestException('Invalid backup file: not valid backup data.');
    }

    const collections = parsed?.collections;
    if (!collections || typeof collections !== 'object' || Array.isArray(collections)) {
      throw new BadRequestException('Invalid backup file: missing collections.');
    }

    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database connection is not ready');

    const restored: Record<string, number> = {};
    for (const [name, docs] of Object.entries(collections)) {
      if (!Array.isArray(docs) || name.startsWith('system.')) continue;
      await db.collection(name).deleteMany({});
      if (docs.length) {
        await db.collection(name).insertMany(docs as any[], { ordered: false });
      }
      restored[name] = docs.length;
    }

    return { restored };
  }
}
