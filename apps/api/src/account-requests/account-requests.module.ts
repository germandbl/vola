import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module.js';
import { DocumentStorageModule } from '../document-storage/document-storage.module.js';
import { EmailsModule } from '../emails/emails.module.js';
import { UsersModule } from '../users/users.module.js';
import { AccountRequestReviewsService } from './account-request-reviews.service.js';
import { AccountRequestsController } from './account-requests.controller.js';
import { AccountRequestsService } from './account-requests.service.js';

@Module({
  imports: [CountriesModule, DocumentStorageModule, EmailsModule, UsersModule],
  controllers: [AccountRequestsController],
  providers: [AccountRequestsService, AccountRequestReviewsService],
})
export class AccountRequestsModule {}
