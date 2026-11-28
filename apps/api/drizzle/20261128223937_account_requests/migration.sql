CREATE TYPE "account_request_statuses" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "account_request_types" AS ENUM('merchant', 'driver');--> statement-breakpoint
CREATE TYPE "driver_document_kinds" AS ENUM('identity_document', 'driver_license');--> statement-breakpoint
CREATE TABLE "account_request_documents" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "account_request_documents_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"account_request_id" bigint NOT NULL,
	"kind" "driver_document_kinds" NOT NULL,
	"file_name" varchar NOT NULL,
	"content_type" varchar NOT NULL,
	"size_bytes" integer NOT NULL,
	"content" bytea NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "account_request_documents_account_request_id_kind_unique" UNIQUE("account_request_id","kind"),
	CONSTRAINT "account_request_documents_content_type_allowed" CHECK ("content_type" IN ('application/pdf', 'image/jpeg', 'image/png')),
	CONSTRAINT "account_request_documents_size_limit" CHECK ("size_bytes" > 0 AND "size_bytes" <= 2097152)
);
--> statement-breakpoint
CREATE TABLE "account_requests" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "account_requests_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"code" varchar NOT NULL UNIQUE,
	"type" "account_request_types" NOT NULL,
	"status" "account_request_statuses" DEFAULT 'pending'::"account_request_statuses" NOT NULL,
	"name" varchar NOT NULL,
	"email" varchar NOT NULL,
	"phone_number" varchar NOT NULL,
	"password_hash" varchar,
	"country_id" bigint NOT NULL,
	"business_name" varchar,
	"rejection_reason" varchar,
	"reviewed_by_user_id" bigint,
	"reviewed_at" timestamp,
	"created_user_id" bigint,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "account_requests_name_not_blank" CHECK (btrim("name") <> ''),
	CONSTRAINT "account_requests_email_lowercase" CHECK ("email" = lower("email")),
	CONSTRAINT "account_requests_business_name_only_for_merchants" CHECK (("type" = 'merchant') = ("business_name" IS NOT NULL)),
	CONSTRAINT "account_requests_pending_has_password" CHECK ("status" <> 'pending' OR "password_hash" IS NOT NULL),
	CONSTRAINT "account_requests_reviewed_at_when_reviewed" CHECK (("status" = 'pending') = ("reviewed_at" IS NULL)),
	CONSTRAINT "account_requests_rejection_reason_when_rejected" CHECK (("status" = 'rejected') = ("rejection_reason" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "account_requests_pending_email_unique" ON "account_requests" ("email") WHERE "status" = 'pending';--> statement-breakpoint
ALTER TABLE "account_request_documents" ADD CONSTRAINT "account_request_documents_1ACnTeIvj4hJ_fkey" FOREIGN KEY ("account_request_id") REFERENCES "account_requests"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "account_requests" ADD CONSTRAINT "account_requests_country_id_countries_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "account_requests" ADD CONSTRAINT "account_requests_reviewed_by_user_id_users_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "account_requests" ADD CONSTRAINT "account_requests_created_user_id_users_id_fkey" FOREIGN KEY ("created_user_id") REFERENCES "users"("id") ON DELETE SET NULL;