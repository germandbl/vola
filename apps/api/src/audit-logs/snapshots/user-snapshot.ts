import {
  PERMISSION_LABEL,
  ROLE_LABEL,
  permissionSchema,
  roleNameSchema,
  type AuditSnapshot,
} from '@vola/shared';
import { eq } from 'drizzle-orm';
import type { Database } from '../../database/database.module.js';
import { roles } from '../../roles/roles.schema.js';
import { userPermissions, users } from '../../users/users.schema.js';
import { joinList } from './snapshot-format.js';

export async function loadUserSnapshot(
  database: Database,
  userId: number,
): Promise<AuditSnapshot | null> {
  const [user] = await database
    .select({
      name: users.name,
      email: users.email,
      phoneNumber: users.phoneNumber,
      role: roles.name,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, userId));
  if (!user) return null;
  const permissionRows = await database
    .select({ key: userPermissions.permissionKey })
    .from(userPermissions)
    .where(eq(userPermissions.userId, userId))
    .orderBy(userPermissions.permissionKey);
  const permissionLabels = permissionRows.map(
    (row) => PERMISSION_LABEL[permissionSchema.parse(row.key)],
  );
  return {
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: ROLE_LABEL[roleNameSchema.parse(user.role)],
    permissions: joinList(permissionLabels),
  };
}
