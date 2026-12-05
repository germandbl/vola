import { hasMatchingSignature } from './document-signature.js';

const PDF_START = Buffer.from('%PDF-1.7\n');
const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const HTML_PAGE = Buffer.from('<html><script>alert(1)</script></html>');

describe('hasMatchingSignature', () => {
  it('accepts files whose content matches their type', () => {
    expect(hasMatchingSignature(PDF_START, 'application/pdf')).toBe(true);
    expect(hasMatchingSignature(PNG_START, 'image/png')).toBe(true);
    expect(hasMatchingSignature(JPEG_START, 'image/jpeg')).toBe(true);
  });

  it('rejects a file that claims a type it does not have', () => {
    expect(hasMatchingSignature(HTML_PAGE, 'application/pdf')).toBe(false);
    expect(hasMatchingSignature(PNG_START, 'image/jpeg')).toBe(false);
  });

  it('rejects types that are not allowed', () => {
    expect(hasMatchingSignature(HTML_PAGE, 'text/html')).toBe(false);
  });

  it('rejects files shorter than the signature', () => {
    expect(hasMatchingSignature(Buffer.from([0xff]), 'image/jpeg')).toBe(false);
  });
});
