import { describe, expect, it } from "vitest";
import {
  MAX_DOCUMENT_SIZE_BYTES,
  driverAccountRequestFormSchema,
  findDocumentError,
  formatRequestCode,
  merchantAccountRequestFormSchema,
  requestCodeSchema,
} from "./account-requests.js";

const PDF = "application/pdf";

describe("findDocumentError", () => {
  it("accepts a PDF or a photo up to the size limit", () => {
    expect(findDocumentError({ sizeBytes: MAX_DOCUMENT_SIZE_BYTES, contentType: PDF })).toBeNull();
    expect(findDocumentError({ sizeBytes: 1000, contentType: "image/jpeg" })).toBeNull();
    expect(findDocumentError({ sizeBytes: 1000, contentType: "image/png" })).toBeNull();
  });

  it("asks for the document when it is missing or empty", () => {
    expect(findDocumentError(null)).toBe("Subí este documento.");
    expect(findDocumentError({ sizeBytes: 0, contentType: PDF })).toBe("Subí este documento.");
  });

  it("rejects other file types", () => {
    expect(findDocumentError({ sizeBytes: 1000, contentType: "application/zip" })).toBe(
      "Subí una foto JPG o PNG, o un PDF.",
    );
  });

  it("rejects a file bigger than the limit", () => {
    expect(findDocumentError({ sizeBytes: MAX_DOCUMENT_SIZE_BYTES + 1, contentType: PDF })).toMatch(
      /pesa más de 2 MB/,
    );
  });
});

describe("requestCodeSchema", () => {
  it("accepts the code with dash, spaces or lowercase", () => {
    expect(requestCodeSchema.parse("k7m2-p9qx")).toBe("K7M2P9QX");
    expect(requestCodeSchema.parse(" K7M2 P9QX ")).toBe("K7M2P9QX");
  });

  it("rejects codes with the wrong length or confusing characters", () => {
    expect(requestCodeSchema.safeParse("K7M2P9Q").success).toBe(false);
    expect(requestCodeSchema.safeParse("K7M2P9Q0").success).toBe(false);
    expect(requestCodeSchema.safeParse("K7M2P9QI").success).toBe(false);
  });

  it("formats the code in two groups to read it easily", () => {
    expect(formatRequestCode("K7M2P9QX")).toBe("K7M2-P9QX");
  });
});

function createDriverRequest() {
  return {
    name: "Luis Martínez",
    email: "Luis.Martinez@gmail.com",
    phoneNumber: "+504 9999-8888",
    countryId: "3",
    password: "motorista-veloz",
  };
}

describe("account request forms", () => {
  it("cleans the email, phone and country that come from the form", () => {
    expect(driverAccountRequestFormSchema.parse(createDriverRequest())).toEqual({
      name: "Luis Martínez",
      email: "luis.martinez@gmail.com",
      phoneNumber: "+50499998888",
      countryId: 3,
      password: "motorista-veloz",
    });
  });

  it("asks a merchant for the business name", () => {
    const result = merchantAccountRequestFormSchema.safeParse({ ...createDriverRequest(), businessName: " " });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["businessName"]);
  });

  it("asks for a password of at least 8 characters", () => {
    const result = driverAccountRequestFormSchema.safeParse({ ...createDriverRequest(), password: "corta" });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["password"]);
  });
});
