import { z } from 'zod';

export const RoleName = {
  Superadmin: 'superadmin',
  Administrator: 'administrator',
  Agent: 'agent',
  Driver: 'driver',
} as const;

export type RoleName = (typeof RoleName)[keyof typeof RoleName];

export const roleNameSchema = z.enum(RoleName);

export const ROLE_LABEL: Record<RoleName, string> = {
  [RoleName.Superadmin]: 'Superadmin',
  [RoleName.Administrator]: 'Administrador',
  [RoleName.Agent]: 'Agente',
  [RoleName.Driver]: 'Motorista',
};
