import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import {
  AccountRequestStatus,
  AccountRequestType,
  OrganizationType,
  PAGE_SIZE,
  RoleName,
  canReviewAccountRequests,
  normalizeRequestCode,
  type AccountRequestDetail,
  type AccountRequestListQuery,
  type AccountRequestRejectionForm,
  type AccountRequestSummary,
  type AuthUser,
  type DocumentDownload,
  type Paginated,
} from '@vola/shared';
import { and, asc, desc, eq, or, type SQL } from 'drizzle-orm';
import { getPageOffset, toPaginated } from '../common/pagination.js';
import { containsText } from '../common/text-search.js';
import { countries } from '../countries/countries.schema.js';
import {
  DATABASE,
  type Database,
  type Transaction,
} from '../database/database.module.js';
import { drivers } from '../drivers/drivers.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';
import { DocumentStorageService } from '../document-storage/document-storage.service.js';
import { EmailService, type Email } from '../emails/email.service.js';
import { UsersService } from '../users/users.service.js';
import {
  createApprovalEmail,
  createRejectionEmail,
} from './account-request-emails.js';
import {
  accountRequestDocuments,
  accountRequests,
} from './account-requests.schema.js';

const summaryColumns = {
  id: accountRequests.id,
  type: accountRequests.type,
  status: accountRequests.status,
  name: accountRequests.name,
  email: accountRequests.email,
  businessName: accountRequests.businessName,
  countryName: countries.name,
  createdAt: accountRequests.createdAt,
  reviewedAt: accountRequests.reviewedAt,
};

type PendingRequest = typeof accountRequests.$inferSelect & {
  passwordHash: string;
};

function assertCanReview(user: AuthUser): void {
  if (!canReviewAccountRequests(user)) {
    throw new ForbiddenException('Only a superadmin can review account requests');
  }
}

function matchesRequestSearch(search: string): SQL | undefined {
  return or(
    containsText(accountRequests.name, search),
    containsText(accountRequests.email, search),
    containsText(accountRequests.businessName, search),
    eq(accountRequests.code, normalizeRequestCode(search)),
  );
}

function toSummary<T extends { createdAt: Date; reviewedAt: Date | null }>(row: T) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
  };
}

@Injectable()
export class AccountRequestReviewsService {
  private readonly logger = new Logger(AccountRequestReviewsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly usersService: UsersService,
    private readonly documentStorageService: DocumentStorageService,
    private readonly emailService: EmailService,
  ) {}

  async findPage(
    user: AuthUser,
    query: AccountRequestListQuery,
  ): Promise<Paginated<AccountRequestSummary>> {
    assertCanReview(user);
    const { status, page } = query;
    const filters = and(
      eq(accountRequests.status, status),
      query.type ? eq(accountRequests.type, query.type) : undefined,
      query.search ? matchesRequestSearch(query.search) : undefined,
    );
    // Las pendientes, de la más vieja a la más nueva: se atienden por orden de llegada.
    const order =
      status === AccountRequestStatus.Pending
        ? asc(accountRequests.createdAt)
        : desc(accountRequests.reviewedAt);
    const rows = await this.database
      .select(summaryColumns)
      .from(accountRequests)
      .innerJoin(countries, eq(accountRequests.countryId, countries.id))
      .where(filters)
      .orderBy(order, asc(accountRequests.id))
      .limit(PAGE_SIZE)
      .offset(getPageOffset(page));
    const totalItems = await this.database.$count(accountRequests, filters);
    return toPaginated(rows.map(toSummary), page, totalItems);
  }

  async findDetail(user: AuthUser, requestId: number): Promise<AccountRequestDetail> {
    assertCanReview(user);
    const [row] = await this.database
      .select({
        ...summaryColumns,
        code: accountRequests.code,
        phoneNumber: accountRequests.phoneNumber,
        rejectionReason: accountRequests.rejectionReason,
        reviewedByName: users.name,
      })
      .from(accountRequests)
      .innerJoin(countries, eq(accountRequests.countryId, countries.id))
      .leftJoin(users, eq(accountRequests.reviewedByUserId, users.id))
      .where(eq(accountRequests.id, requestId));
    if (!row) {
      throw new NotFoundException(`Account request ${requestId} not found`);
    }
    const documents = await this.database
      .select({
        id: accountRequestDocuments.id,
        kind: accountRequestDocuments.kind,
        fileName: accountRequestDocuments.fileName,
        contentType: accountRequestDocuments.contentType,
        sizeBytes: accountRequestDocuments.sizeBytes,
      })
      .from(accountRequestDocuments)
      .where(eq(accountRequestDocuments.accountRequestId, requestId))
      .orderBy(asc(accountRequestDocuments.id));
    return { ...toSummary(row), documents };
  }

  async createDocumentDownload(
    user: AuthUser,
    requestId: number,
    documentId: number,
  ): Promise<DocumentDownload> {
    assertCanReview(user);
    const [document] = await this.database
      .select({
        fileName: accountRequestDocuments.fileName,
        storageKey: accountRequestDocuments.storageKey,
      })
      .from(accountRequestDocuments)
      .where(
        and(
          eq(accountRequestDocuments.id, documentId),
          eq(accountRequestDocuments.accountRequestId, requestId),
        ),
      );
    if (!document) {
      throw new NotFoundException(
        `Document ${documentId} of account request ${requestId} not found`,
      );
    }
    const url = await this.documentStorageService.createDownloadUrl(
      document.storageKey,
      document.fileName,
    );
    return { url };
  }

  async approve(user: AuthUser, requestId: number): Promise<void> {
    assertCanReview(user);
    const reviewedRequest = await this.database.transaction(async (transaction) => {
      const request = await this.lockPendingRequest(transaction, requestId);
      const existingUser = await this.usersService.findByEmail(request.email);
      if (existingUser) {
        throw new ConflictException(
          `A user with email ${request.email} already exists`,
        );
      }
      const createdUserId =
        request.type === AccountRequestType.Merchant
          ? await this.createMerchantAccount(transaction, request)
          : await this.createDriverAccount(transaction, request);
      await transaction
        .update(accountRequests)
        .set({
          status: AccountRequestStatus.Approved,
          passwordHash: null,
          reviewedByUserId: user.id,
          reviewedAt: new Date(),
          createdUserId,
        })
        .where(eq(accountRequests.id, requestId));
      return request;
    });
    await this.sendReviewEmail(() => createApprovalEmail(reviewedRequest));
  }

  async reject(
    user: AuthUser,
    requestId: number,
    form: AccountRequestRejectionForm,
  ): Promise<void> {
    assertCanReview(user);
    const reviewedRequest = await this.database.transaction(async (transaction) => {
      const request = await this.lockPendingRequest(transaction, requestId);
      await transaction
        .update(accountRequests)
        .set({
          status: AccountRequestStatus.Rejected,
          rejectionReason: form.reason,
          passwordHash: null,
          reviewedByUserId: user.id,
          reviewedAt: new Date(),
        })
        .where(eq(accountRequests.id, requestId));
      return request;
    });
    await this.sendReviewEmail(() =>
      createRejectionEmail(reviewedRequest, form.reason),
    );
  }

  // Se manda después de guardar la revisión: si Resend falla, la revisión ya quedó hecha y repetirla daría conflicto.
  // La persona igual ve el resultado con su código en "Estado de solicitud"; el error queda en Sentry para reenviarlo.
  // Recibe una función para que un error al armar el correo (por ejemplo, falta WEB_URL) tampoco tumbe la revisión.
  private async sendReviewEmail(createEmail: () => Email): Promise<void> {
    try {
      await this.emailService.send(createEmail());
    } catch (error) {
      this.logger.error('Could not send the account review email', error);
      Sentry.captureException(error);
    }
  }

  // FOR UPDATE: si dos personas revisan a la vez, la segunda ve la solicitud ya revisada.
  private async lockPendingRequest(
    transaction: Transaction,
    requestId: number,
  ): Promise<PendingRequest> {
    const [request] = await transaction
      .select()
      .from(accountRequests)
      .where(eq(accountRequests.id, requestId))
      .for('update');
    if (!request) {
      throw new NotFoundException(`Account request ${requestId} not found`);
    }
    if (request.status !== AccountRequestStatus.Pending || !request.passwordHash) {
      throw new ConflictException(
        `Account request ${requestId} was already reviewed`,
      );
    }
    return { ...request, passwordHash: request.passwordHash };
  }

  private async createMerchantAccount(
    transaction: Transaction,
    request: PendingRequest,
  ): Promise<number> {
    const [organization] = await transaction
      .insert(organizations)
      .values({
        name: request.businessName ?? request.name,
        countryId: request.countryId,
        type: OrganizationType.Merchant,
      })
      .returning({ id: organizations.id });
    return this.insertUser(transaction, {
      request,
      role: RoleName.Administrator,
      organizationId: organization.id,
    });
  }

  // Quien pide cuenta de motorista trabaja para Volá!; la flota propia de un comercio la crea el comercio.
  private async createDriverAccount(
    transaction: Transaction,
    request: PendingRequest,
  ): Promise<number> {
    const [platform] = await transaction
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.type, OrganizationType.Platform));
    if (!platform) {
      throw new Error('The Volá! platform organization is missing');
    }
    const userId = await this.insertUser(transaction, {
      request,
      role: RoleName.Driver,
      organizationId: platform.id,
    });
    await transaction
      .insert(drivers)
      .values({ userId, countryId: request.countryId });
    return userId;
  }

  private async insertUser(
    transaction: Transaction,
    { request, role, organizationId }: { request: PendingRequest; role: RoleName; organizationId: number },
  ): Promise<number> {
    const [created] = await transaction
      .insert(users)
      .values({
        name: request.name,
        email: request.email,
        phoneNumber: request.phoneNumber,
        passwordHash: request.passwordHash,
        roleId: await this.usersService.findRoleIdByName(role),
        organizationId,
      })
      .returning({ id: users.id });
    return created.id;
  }
}
