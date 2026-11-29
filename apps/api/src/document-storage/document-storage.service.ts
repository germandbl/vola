import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';

// Lo justo para que el superadmin abra el documento; después hay que volver a abrirlo desde el panel.
const DOWNLOAD_URL_LIFETIME_SECONDS = 5 * 60;

export interface StoredDocument {
  key: string;
  content: Buffer;
  contentType: string;
}

function readRequiredVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not defined. Add it to apps/api/.env`);
  }
  return value;
}

// El bucket es privado: los documentos solo se abren con una URL firmada que vence.
@Injectable()
export class DocumentStorageService {
  private client: S3Client | null = null;

  async upload(document: StoredDocument): Promise<void> {
    await this.getClient().send(
      new PutObjectCommand({
        Bucket: this.getBucket(),
        Key: document.key,
        Body: document.content,
        ContentType: document.contentType,
      }),
    );
  }

  async delete(keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    await this.getClient().send(
      new DeleteObjectsCommand({
        Bucket: this.getBucket(),
        Delete: { Objects: keys.map((key) => ({ Key: key })) },
      }),
    );
  }

  createDownloadUrl(key: string, fileName: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.getBucket(),
      Key: key,
      ResponseContentDisposition: `inline; filename="${encodeURIComponent(fileName)}"`,
    });
    return getSignedUrl(this.getClient(), command, {
      expiresIn: DOWNLOAD_URL_LIFETIME_SECONDS,
    });
  }

  private getBucket(): string {
    return readRequiredVariable('S3_BUCKET');
  }

  // Se crea al primer uso para que la API arranque aunque falten las variables de S3, por ejemplo en CI.
  private getClient(): S3Client {
    if (!this.client) {
      this.client = new S3Client({ region: readRequiredVariable('S3_REGION') });
    }
    return this.client;
  }
}
