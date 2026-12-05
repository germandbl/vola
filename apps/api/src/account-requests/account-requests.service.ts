import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  AccountRequestStatus,
  AccountRequestType,
  REQUEST_CODE_ALPHABET,
  REQUEST_CODE_LENGTH,
  REQUIRED_DRIVER_DOCUMENTS,
  findDocumentError,
  type DriverAccountRequestForm,
  type DriverDocumentKind,
  type MerchantAccountRequestForm,
  type PublicAccountRequestStatus,
  type SubmittedAccountRequest,
} from '@vola/shared';
import { and, eq } from 'drizzle-orm';
import { randomInt, randomUUID } from 'node:crypto';
import { hashPassword } from '../auth/passwords.js';
import {
  createFieldErrorsException,
  createFieldValidationException,
} from '../common/field-validation.js';
import { CountriesService } from '../countries/countries.service.js';
import { DATABASE, type Database } from '../database/database.module.js';
import {
  DocumentStorageService,
  type StoredDocument,
} from '../document-storage/document-storage.service.js';
import { UsersService } from '../users/users.service.js';
import { hasMatchingSignature } from './document-signature.js';
import {
  accountRequestDocuments,
  accountRequests,
} from './account-requests.schema.js';

export type UploadedDocuments = Partial<
  Record<DriverDocumentKind, Express.Multer.File[]>
>;

type ApplicantForm = DriverAccountRequestForm & { businessName?: string };

const DOCUMENT_CONTENT_MISMATCH_MESSAGE =
  'El archivo no es una foto JPG o PNG ni un PDF. Subí otro archivo.';

function generateRequestCode(): string {
  let code = '';
  for (let index = 0; index < REQUEST_CODE_LENGTH; index++) {
    code += REQUEST_CODE_ALPHABET[randomInt(REQUEST_CODE_ALPHABET.length)];
  }
  return code;
}

function findFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0];
}

function findUploadedDocument(
  documents: UploadedDocuments,
  kind: DriverDocumentKind,
): Express.Multer.File | null {
  return documents[kind]?.[0] ?? null;
}

function findValidatedDocument(
  documents: UploadedDocuments,
  kind: DriverDocumentKind,
): Express.Multer.File {
  const file = findUploadedDocument(documents, kind);
  if (!file) throw new Error(`Document ${kind} was validated but is missing`);
  return file;
}

function assertDocumentsAreValid(documents: UploadedDocuments): void {
  const fieldErrors: Record<string, string> = {};
  for (const kind of REQUIRED_DRIVER_DOCUMENTS) {
    const file = findUploadedDocument(documents, kind);
    const error = findDocumentError(
      file && { sizeBytes: file.size, contentType: file.mimetype },
    );
    if (error) {
      fieldErrors[kind] = error;
      continue;
    }
    if (file && !hasMatchingSignature(file.buffer, file.mimetype)) {
      fieldErrors[kind] = DOCUMENT_CONTENT_MISMATCH_MESSAGE;
    }
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw createFieldErrorsException(fieldErrors);
  }
}

function toStoredDocument(
  requestCode: string,
  kind: DriverDocumentKind,
  file: Express.Multer.File,
): StoredDocument {
  return {
    key: `account-requests/${requestCode}/${kind}-${randomUUID()}`,
    content: file.buffer,
    contentType: file.mimetype,
  };
}

@Injectable()
export class AccountRequestsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly countriesService: CountriesService,
    private readonly usersService: UsersService,
    private readonly documentStorageService: DocumentStorageService,
  ) {}

  async submitMerchantRequest(
    form: MerchantAccountRequestForm,
  ): Promise<SubmittedAccountRequest> {
    await this.assertApplicantCanApply(form);
    const [created] = await this.database
      .insert(accountRequests)
      .values(await this.toRequestValues(AccountRequestType.Merchant, form))
      .returning({ code: accountRequests.code });
    return created;
  }

  async submitDriverRequest(
    form: DriverAccountRequestForm,
    documents: UploadedDocuments,
  ): Promise<SubmittedAccountRequest> {
    assertDocumentsAreValid(documents);
    await this.assertApplicantCanApply(form);
    const values = await this.toRequestValues(AccountRequestType.Driver, form);
    const storedDocuments = REQUIRED_DRIVER_DOCUMENTS.map((kind) =>
      toStoredDocument(values.code, kind, findValidatedDocument(documents, kind)),
    );
    await this.uploadDocuments(storedDocuments);

    try {
      return await this.database.transaction(async (transaction) => {
        const [created] = await transaction
          .insert(accountRequests)
          .values(values)
          .returning({ id: accountRequests.id, code: accountRequests.code });
        await transaction.insert(accountRequestDocuments).values(
          REQUIRED_DRIVER_DOCUMENTS.map((kind, index) => {
            const file = findValidatedDocument(documents, kind);
            return {
              accountRequestId: created.id,
              kind,
              fileName: file.originalname,
              contentType: file.mimetype,
              sizeBytes: file.size,
              storageKey: storedDocuments[index].key,
            };
          }),
        );
        return { code: created.code };
      });
    } catch (error) {
      // Sin la solicitud guardada nadie va a abrir esos archivos: se borran para no dejarlos sueltos en el bucket.
      await this.documentStorageService.delete(storedDocuments.map((document) => document.key));
      throw error;
    }
  }

  async findPublicStatus(code: string): Promise<PublicAccountRequestStatus> {
    const [request] = await this.database
      .select({
        code: accountRequests.code,
        type: accountRequests.type,
        status: accountRequests.status,
        name: accountRequests.name,
        createdAt: accountRequests.createdAt,
        reviewedAt: accountRequests.reviewedAt,
        rejectionReason: accountRequests.rejectionReason,
      })
      .from(accountRequests)
      .where(eq(accountRequests.code, code));
    if (!request) {
      throw new NotFoundException('Account request not found');
    }
    return {
      code: request.code,
      type: request.type,
      status: request.status,
      firstName: findFirstName(request.name),
      submittedAt: request.createdAt.toISOString(),
      reviewedAt: request.reviewedAt?.toISOString() ?? null,
      rejectionReason: request.rejectionReason,
    };
  }

  private async assertApplicantCanApply(form: ApplicantForm): Promise<void> {
    const countryExists = await this.countriesService.existsById(form.countryId);
    if (!countryExists) {
      throw createFieldValidationException('countryId', 'Elegí tu país.');
    }
    const existingUser = await this.usersService.findByEmail(form.email);
    if (existingUser) {
      throw createFieldValidationException(
        'email',
        'Ya hay una cuenta con ese email. Iniciá sesión o usá otro.',
      );
    }
    const [pendingRequest] = await this.database
      .select({ id: accountRequests.id })
      .from(accountRequests)
      .where(
        and(
          eq(accountRequests.email, form.email),
          eq(accountRequests.status, AccountRequestStatus.Pending),
        ),
      );
    if (pendingRequest) {
      throw createFieldValidationException(
        'email',
        'Ya enviaste una solicitud con ese email. Revisá su estado con tu código.',
      );
    }
  }

  // Si falla una subida, se borran las que ya habían entrado antes de responder el error.
  private async uploadDocuments(storedDocuments: StoredDocument[]): Promise<void> {
    const uploadedKeys: string[] = [];
    try {
      for (const document of storedDocuments) {
        await this.documentStorageService.upload(document);
        uploadedKeys.push(document.key);
      }
    } catch (error) {
      await this.documentStorageService.delete(uploadedKeys);
      throw error;
    }
  }

  private async toRequestValues(type: AccountRequestType, form: ApplicantForm) {
    return {
      code: generateRequestCode(),
      type,
      name: form.name,
      email: form.email,
      phoneNumber: form.phoneNumber,
      passwordHash: await hashPassword(form.password),
      countryId: form.countryId,
      businessName: form.businessName ?? null,
    };
  }
}
