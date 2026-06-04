import { Model, Connection } from 'mongoose';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getModelToken, getConnectionToken } from '@nestjs/mongoose';

import { AppModule } from '../../app.module';
import { SeedService } from './seed.service';
import { Role } from '../../models/role.schema';
import { User } from '../../models/user.schema';
import { HashService } from '../../shared/services/hash.service';

/**
 * DANGER: wipes ALL data and leaves a single Owner account.
 * Run with: `npm run reset:owner`.
 *
 * Steps: clear every collection → re-seed permissions/roles/owner → replace the
 * owner with the production account below.
 */
const NEW_OWNER = { username: 'khaled', name: 'khaled', password: 'khaled2026' };

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  try {
    const conn = app.get<Connection>(getConnectionToken());
    const db = conn.db;
    if (!db) throw new Error('No database connection');

    // 1) Clear every (non-system) collection.
    const collections = await db.listCollections().toArray();
    for (const c of collections) {
      if (c.name.startsWith('system.')) continue;
      await db.collection(c.name).deleteMany({});
    }
    Logger.log(`Cleared ${collections.length} collections`, 'Reset');

    // 2) Recreate permissions, roles and the bootstrap owner.
    await app.get(SeedService).run();

    // 3) Replace the owner with the requested production account.
    const roleModel = app.get<Model<Role>>(getModelToken(Role.name));
    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const hashService = app.get(HashService);

    const ownerRole = await roleModel.findOne({ isSuperAdmin: true }).lean();
    if (!ownerRole) throw new Error('Owner role missing after seed');

    const password = await hashService.hash(NEW_OWNER.password);
    await userModel.updateMany(
      { roleId: ownerRole._id },
      {
        $set: {
          username: NEW_OWNER.username,
          name: NEW_OWNER.name,
          password,
          status: 'ACTIVE',
          isActive: true,
        },
        $unset: { email: '', phone: '', nationalId: '', pendingChange: '' },
        $inc: { tokenVersion: 1 },
      },
    );

    Logger.log(`✅ Reset complete — single owner "${NEW_OWNER.username}"`, 'Reset');
  } catch (err) {
    Logger.error('❌ Reset failed', (err as Error).stack, 'Reset');
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
