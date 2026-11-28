import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  MAX_DOCUMENT_SIZE_BYTES,
  REQUIRED_DRIVER_DOCUMENTS,
  accountRequestListQuerySchema,
  accountRequestRejectionFormSchema,
  driverAccountRequestFormSchema,
  merchantAccountRequestFormSchema,
  requestCodeSchema,
  type AccountRequestDetail,
  type AccountRequestListQuery,
  type AccountRequestRejectionForm,
  type AccountRequestSummary,
  type AuthUser,
  type DriverAccountRequestForm,
  type MerchantAccountRequestForm,
  type Paginated,
  type PublicAccountRequestStatus,
  type SubmittedAccountRequest,
} from '@vola/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AccountRequestReviewsService } from './account-request-reviews.service.js';
import {
  AccountRequestsService,
  type UploadedDocuments,
} from './account-requests.service.js';

const documentsInterceptor = FileFieldsInterceptor(
  REQUIRED_DRIVER_DOCUMENTS.map((kind) => ({ name: kind, maxCount: 1 })),
  {
    limits: {
      fileSize: MAX_DOCUMENT_SIZE_BYTES,
      files: REQUIRED_DRIVER_DOCUMENTS.length,
    },
  },
);

@Controller('account-requests')
export class AccountRequestsController {
  constructor(
    private readonly accountRequestsService: AccountRequestsService,
    private readonly accountRequestReviewsService: AccountRequestReviewsService,
  ) {}

  // Públicos: quien pide una cuenta todavía no tiene usuario para iniciar sesión.
  @Public()
  @Post('merchant')
  submitMerchantRequest(
    @Body(new ZodValidationPipe(merchantAccountRequestFormSchema))
    form: MerchantAccountRequestForm,
  ): Promise<SubmittedAccountRequest> {
    return this.accountRequestsService.submitMerchantRequest(form);
  }

  @Public()
  @Post('driver')
  @UseInterceptors(documentsInterceptor)
  submitDriverRequest(
    @Body(new ZodValidationPipe(driverAccountRequestFormSchema))
    form: DriverAccountRequestForm,
    @UploadedFiles() documents: UploadedDocuments = {},
  ): Promise<SubmittedAccountRequest> {
    return this.accountRequestsService.submitDriverRequest(form, documents);
  }

  @Public()
  @Get('status/:code')
  findPublicStatus(
    @Param('code', new ZodValidationPipe(requestCodeSchema)) code: string,
  ): Promise<PublicAccountRequestStatus> {
    return this.accountRequestsService.findPublicStatus(code);
  }

  @Get()
  findPage(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(accountRequestListQuerySchema))
    query: AccountRequestListQuery,
  ): Promise<Paginated<AccountRequestSummary>> {
    return this.accountRequestReviewsService.findPage(user, query.status, query.page);
  }

  @Get(':requestId')
  findDetail(
    @CurrentUser() user: AuthUser,
    @Param('requestId', ParseIntPipe) requestId: number,
  ): Promise<AccountRequestDetail> {
    return this.accountRequestReviewsService.findDetail(user, requestId);
  }

  @Get(':requestId/documents/:documentId')
  async findDocument(
    @CurrentUser() user: AuthUser,
    @Param('requestId', ParseIntPipe) requestId: number,
    @Param('documentId', ParseIntPipe) documentId: number,
  ): Promise<StreamableFile> {
    const document = await this.accountRequestReviewsService.findDocument(
      user,
      requestId,
      documentId,
    );
    return new StreamableFile(document.content, {
      type: document.contentType,
      disposition: `inline; filename="${encodeURIComponent(document.fileName)}"`,
    });
  }

  @Post(':requestId/approval')
  @HttpCode(HttpStatus.NO_CONTENT)
  approve(
    @CurrentUser() user: AuthUser,
    @Param('requestId', ParseIntPipe) requestId: number,
  ): Promise<void> {
    return this.accountRequestReviewsService.approve(user, requestId);
  }

  @Post(':requestId/rejection')
  @HttpCode(HttpStatus.NO_CONTENT)
  reject(
    @CurrentUser() user: AuthUser,
    @Param('requestId', ParseIntPipe) requestId: number,
    @Body(new ZodValidationPipe(accountRequestRejectionFormSchema))
    form: AccountRequestRejectionForm,
  ): Promise<void> {
    return this.accountRequestReviewsService.reject(user, requestId, form);
  }
}
