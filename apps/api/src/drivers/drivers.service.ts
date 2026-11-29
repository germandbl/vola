import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DRIVER_COUNTRY_REQUIRED_MESSAGE,
  type Paginated,
  PAGE_SIZE,
  DriverAvailability,
  OrganizationType,
  RoleName,
  canAccessDrivers,
  canDriverServeMerchant,
  canManageAllDrivers,
  canManageDriversOf,
  type AuthUser,
  type DriverForm,
  type DriverListQuery,
  type DriverMerchant,
  type DriverAvailabilityForm,
  type DriverLocationForm,
  type DriverMerchantsForm,
  type DriverOwner,
  type MerchantServingDriver,
  type DriverProfile,
  type DriverSummary,
} from '@vola/shared';
import { and, asc, desc, eq, inArray, or, type SQL } from 'drizzle-orm';
import { hashPassword } from '../auth/passwords.js';
import { createFieldValidationException } from '../common/field-validation.js';
import { getPageOffset, toPaginated } from '../common/pagination.js';
import { containsText } from '../common/text-search.js';
import { CountriesService } from '../countries/countries.service.js';
import { DATABASE, type Database } from '../database/database.module.js';
import { merchants } from '../merchants/merchants.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';
import { UsersService } from '../users/users.service.js';
import { driverMerchantAssignments, drivers } from './drivers.schema.js';

const driverColumns = {
  id: drivers.id,
  name: users.name,
  email: users.email,
  phoneNumber: users.phoneNumber,
  ownerId: organizations.id,
  ownerName: organizations.name,
  ownerType: organizations.type,
  countryId: drivers.countryId,
  isAvailable: drivers.isAvailable,
  createdAt: drivers.createdAt,
};

// El enum organization_types se declaró merchant, platform: ordenar DESC deja a Volá! primero.
const PLATFORM_FIRST = desc(organizations.type);

const merchantOptionColumns = {
  id: merchants.id,
  name: merchants.name,
  organizationId: organizations.id,
  organizationName: organizations.name,
  countryId: organizations.countryId,
};

interface DriverRow {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  ownerId: number;
  ownerName: string;
  ownerType: OrganizationType;
  countryId: number;
  isAvailable: boolean;
  createdAt: Date;
}

function toOwner(
  id: number,
  name: string,
  type: OrganizationType,
): DriverOwner {
  return { id, name, isPlatform: type === OrganizationType.Platform };
}

function matchesDriverSearch(search: string): SQL | undefined {
  return or(
    containsText(users.name, search),
    containsText(users.email, search),
    containsText(users.phoneNumber, search),
  );
}

function assertIsDriver(user: AuthUser): void {
  if (user.role !== RoleName.Driver) {
    throw new ForbiddenException('Only drivers have a driver profile');
  }
}

function assertCanAccessDrivers(user: AuthUser): void {
  if (!canAccessDrivers(user)) {
    throw new ForbiddenException('You cannot manage drivers');
  }
}

@Injectable()
export class DriversService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly usersService: UsersService,
    private readonly countriesService: CountriesService,
  ) {}

  // Volá! ve todos los motoristas; un cliente solo los suyos.
  async findPage(
    user: AuthUser,
    query: DriverListQuery,
  ): Promise<Paginated<DriverSummary>> {
    assertCanAccessDrivers(user);
    const { page } = query;
    const visibleDrivers = and(
      this.findVisibleDriverUsers(user, query),
      query.availability
        ? eq(
            drivers.isAvailable,
            query.availability === DriverAvailability.Available,
          )
        : undefined,
    );
    const rows = await this.selectDrivers()
      .where(visibleDrivers)
      .orderBy(PLATFORM_FIRST, asc(users.name), asc(drivers.id))
      .limit(PAGE_SIZE)
      .offset(getPageOffset(page));
    const totalItems = await this.database.$count(drivers, visibleDrivers);
    return toPaginated(await this.withMerchants(rows), page, totalItems);
  }

  async findById(user: AuthUser, driverId: number): Promise<DriverSummary> {
    assertCanAccessDrivers(user);
    const [row] = await this.selectDrivers().where(eq(drivers.id, driverId));
    if (!row || !canManageDriversOf(user, row.ownerId)) {
      throw new NotFoundException(`Driver ${driverId} not found`);
    }
    const [driver] = await this.withMerchants([row]);
    return driver;
  }

  async findOwnProfile(user: AuthUser): Promise<DriverProfile> {
    assertIsDriver(user);
    const [profile] = await this.database
      .select({
        id: drivers.id,
        name: users.name,
        email: users.email,
        phoneNumber: users.phoneNumber,
        isAvailable: drivers.isAvailable,
      })
      .from(drivers)
      .innerJoin(users, eq(drivers.userId, users.id))
      .where(eq(drivers.userId, user.id));
    if (!profile) {
      throw new NotFoundException(`User ${user.id} has no driver profile`);
    }
    return profile;
  }

  // Marcarse no disponible no toca las órdenes ya asignadas ni borra la última ubicación:
  // solo evita que le asignen nuevas, y el seguimiento de sus órdenes muestra dónde se le vio por última vez.
  async updateOwnAvailability(
    user: AuthUser,
    form: DriverAvailabilityForm,
  ): Promise<DriverProfile> {
    assertIsDriver(user);
    await this.database
      .update(drivers)
      .set({ isAvailable: form.isAvailable })
      .where(eq(drivers.userId, user.id));
    return this.findOwnProfile(user);
  }

  async updateOwnLocation(
    user: AuthUser,
    form: DriverLocationForm,
  ): Promise<void> {
    assertIsDriver(user);
    // La condición va en el mismo UPDATE: una ubicación que llega tarde no revive a quien ya se marcó no disponible.
    const updated = await this.database
      .update(drivers)
      .set({
        latitude: form.latitude,
        longitude: form.longitude,
        locationAccuracyMeters: form.accuracyMeters,
        locationRecordedAt: new Date(form.recordedAt),
      })
      .where(and(eq(drivers.userId, user.id), eq(drivers.isAvailable, true)))
      .returning({ id: drivers.id });
    if (updated.length === 0) {
      throw new ConflictException(
        `Driver for user ${user.id} is not available; location is not shared`,
      );
    }
  }

  async findOwnerOptions(user: AuthUser): Promise<DriverOwner[]> {
    assertCanAccessDrivers(user);
    const rows = await this.database
      .select({
        id: organizations.id,
        name: organizations.name,
        type: organizations.type,
      })
      .from(organizations)
      .where(this.findManageableOrganizations(user, organizations.id))
      .orderBy(PLATFORM_FIRST, asc(organizations.name));
    return rows.map((row) => toOwner(row.id, row.name, row.type));
  }

  async findMerchantOptions(user: AuthUser): Promise<DriverMerchant[]> {
    assertCanAccessDrivers(user);
    return this.selectMerchantOptions()
      .where(this.findManageableOrganizations(user, merchants.organizationId))
      .orderBy(asc(organizations.name), asc(merchants.name));
  }

  async create(user: AuthUser, form: DriverForm): Promise<DriverSummary> {
    if (!canManageDriversOf(user, form.organizationId)) {
      throw new ForbiddenException(
        `You cannot create drivers for organization ${form.organizationId}`,
      );
    }
    const existingUser = await this.usersService.findByEmail(form.email);
    if (existingUser) {
      throw new ConflictException(
        `A user with email ${form.email} already exists`,
      );
    }
    const { owner, organizationCountryId } = await this.findOwner(
      form.organizationId,
    );
    const countryId = await this.findDriverCountryId(
      owner,
      organizationCountryId,
      form.countryId,
    );
    const merchantIds = await this.findServableMerchantIds(
      { owner, countryId },
      form.merchantIds,
    );
    const passwordHash = await hashPassword(form.password);
    const roleId = await this.usersService.findRoleIdByName(RoleName.Driver);

    const driverId = await this.database.transaction(async (transaction) => {
      const [driverUser] = await transaction
        .insert(users)
        .values({
          name: form.name,
          email: form.email,
          phoneNumber: form.phoneNumber,
          passwordHash,
          roleId,
          organizationId: owner.id,
        })
        .returning({ id: users.id });
      const [driver] = await transaction
        .insert(drivers)
        .values({ userId: driverUser.id, countryId })
        .returning({ id: drivers.id });
      await transaction.insert(driverMerchantAssignments).values(
        merchantIds.map((merchantId) => ({
          driverId: driver.id,
          merchantId,
        })),
      );
      return driver.id;
    });
    return this.findById(user, driverId);
  }

  async updateMerchants(
    user: AuthUser,
    driverId: number,
    form: DriverMerchantsForm,
  ): Promise<DriverSummary> {
    const driver = await this.findById(user, driverId);
    const merchantIds = await this.findServableMerchantIds(
      driver,
      form.merchantIds,
    );

    await this.database.transaction(async (transaction) => {
      await transaction
        .delete(driverMerchantAssignments)
        .where(eq(driverMerchantAssignments.driverId, driverId));
      await transaction
        .insert(driverMerchantAssignments)
        .values(merchantIds.map((merchantId) => ({ driverId, merchantId })));
    });
    return this.findById(user, driverId);
  }

  // Subconsulta en vez de join: así el mismo filtro sirve para contar el total de la paginación.
  private findVisibleDriverUsers(
    user: AuthUser,
    query: DriverListQuery,
  ): SQL | undefined {
    const userConditions = and(
      this.findManageableOrganizations(user, users.organizationId),
      query.search ? matchesDriverSearch(query.search) : undefined,
      query.ownerId ? eq(users.organizationId, query.ownerId) : undefined,
    );
    if (!userConditions) return undefined;
    const matchingUsers = this.database
      .select({ id: users.id })
      .from(users)
      .where(userConditions);
    return inArray(drivers.userId, matchingUsers);
  }

  // undefined: todas las organizaciones (Volá!); si no, solo la del cliente.
  private findManageableOrganizations(
    user: AuthUser,
    organizationColumn:
      | typeof organizations.id
      | typeof merchants.organizationId
      | typeof users.organizationId,
  ): SQL | undefined {
    if (canManageAllDrivers(user)) return undefined;
    return eq(organizationColumn, user.organizationId);
  }

  private async findOwner(
    organizationId: number,
  ): Promise<{ owner: DriverOwner; organizationCountryId: number | null }> {
    const [organization] = await this.database
      .select({
        name: organizations.name,
        type: organizations.type,
        countryId: organizations.countryId,
      })
      .from(organizations)
      .where(eq(organizations.id, organizationId));
    if (!organization) {
      throw createFieldValidationException(
        'organizationId',
        'Elegí a quién pertenece el motorista.',
      );
    }
    return {
      owner: toOwner(organizationId, organization.name, organization.type),
      organizationCountryId: organization.countryId,
    };
  }

  // Volá! no tiene país: su motorista trae el suyo. El de un cliente trabaja en el país del cliente.
  private async findDriverCountryId(
    owner: DriverOwner,
    organizationCountryId: number | null,
    requestedCountryId: number | undefined,
  ): Promise<number> {
    if (!owner.isPlatform) {
      if (!organizationCountryId) {
        throw new BadRequestException(
          `Organization ${owner.id} has no country; set it before creating drivers`,
        );
      }
      return organizationCountryId;
    }
    const countryExists =
      requestedCountryId !== undefined &&
      (await this.countriesService.existsById(requestedCountryId));
    if (!countryExists) {
      throw createFieldValidationException(
        'countryId',
        DRIVER_COUNTRY_REQUIRED_MESSAGE,
      );
    }
    return requestedCountryId;
  }

  private async findServableMerchantIds(
    driver: MerchantServingDriver,
    requestedMerchantIds: number[],
  ): Promise<number[]> {
    const merchantIds = [...new Set(requestedMerchantIds)];
    const requestedMerchants = await this.selectMerchantOptions().where(
      inArray(merchants.id, merchantIds),
    );
    const isEveryMerchantServable =
      requestedMerchants.length === merchantIds.length &&
      requestedMerchants.every((merchant) =>
        canDriverServeMerchant(driver, merchant),
      );
    if (!isEveryMerchantServable) {
      throw createFieldValidationException(
        'merchantIds',
        driver.owner.isPlatform
          ? 'Un motorista de Volá! solo atiende comercios de su país.'
          : 'Un motorista de un cliente solo atiende comercios de ese cliente.',
      );
    }
    return merchantIds;
  }

  private async withMerchants(rows: DriverRow[]): Promise<DriverSummary[]> {
    if (rows.length === 0) return [];
    const assignments = await this.database
      .select({
        driverId: driverMerchantAssignments.driverId,
        ...merchantOptionColumns,
      })
      .from(driverMerchantAssignments)
      .innerJoin(
        merchants,
        eq(driverMerchantAssignments.merchantId, merchants.id),
      )
      .innerJoin(organizations, eq(merchants.organizationId, organizations.id))
      .where(
        inArray(
          driverMerchantAssignments.driverId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(organizations.name), asc(merchants.name));

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phoneNumber: row.phoneNumber,
      owner: toOwner(row.ownerId, row.ownerName, row.ownerType),
      countryId: row.countryId,
      isAvailable: row.isAvailable,
      merchants: assignments
        .filter((assignment) => assignment.driverId === row.id)
        .map(({ driverId: _driverId, ...merchant }) => merchant),
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private selectMerchantOptions() {
    return this.database
      .select(merchantOptionColumns)
      .from(merchants)
      .innerJoin(organizations, eq(merchants.organizationId, organizations.id))
      .$dynamic();
  }

  private selectDrivers() {
    return this.database
      .select(driverColumns)
      .from(drivers)
      .innerJoin(users, eq(drivers.userId, users.id))
      .innerJoin(organizations, eq(users.organizationId, organizations.id))
      .$dynamic();
  }
}
