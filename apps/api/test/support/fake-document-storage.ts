import type { StoredDocument } from '../../src/document-storage/document-storage.service.js';

export const FAKE_STORAGE_URL = 'https://storage.test/';

// Reemplaza a S3 en las pruebas: ni el CI ni las pruebas locales tocan el bucket real.
export class FakeDocumentStorage {
  readonly documents = new Map<string, StoredDocument>();
  private uploadsBeforeFailure: number | null = null;

  failAfterUploads(count: number): void {
    this.uploadsBeforeFailure = count;
  }

  upload(document: StoredDocument): Promise<void> {
    if (this.uploadsBeforeFailure === 0) {
      this.uploadsBeforeFailure = null;
      return Promise.reject(new Error('Fake S3 is down'));
    }
    if (this.uploadsBeforeFailure !== null) this.uploadsBeforeFailure--;
    this.documents.set(document.key, document);
    return Promise.resolve();
  }

  delete(keys: string[]): Promise<void> {
    for (const key of keys) this.documents.delete(key);
    return Promise.resolve();
  }

  createDownloadUrl(key: string): Promise<string> {
    return Promise.resolve(`${FAKE_STORAGE_URL}${key}`);
  }
}
