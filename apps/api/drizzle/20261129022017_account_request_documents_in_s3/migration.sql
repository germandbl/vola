ALTER TABLE "account_request_documents" ADD COLUMN "storage_key" varchar NOT NULL;--> statement-breakpoint
ALTER TABLE "account_request_documents" DROP COLUMN "content";--> statement-breakpoint
ALTER TABLE "account_request_documents" ADD CONSTRAINT "account_request_documents_storage_key_key" UNIQUE("storage_key");