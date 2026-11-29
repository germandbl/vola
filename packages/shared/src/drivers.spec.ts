import { describe, expect, it } from "vitest";
import { findDriverCountryError, type DriverOwner } from "./drivers.js";

const PLATFORM: DriverOwner = { id: 1, name: "Volá!", isPlatform: true };
const CLIENT: DriverOwner = { id: 2, name: "Baleadas Doña Mary", isPlatform: false };
const GUATEMALA_ID = 3;

describe("findDriverCountryError", () => {
  it("asks for the country of a Volá! driver", () => {
    expect(findDriverCountryError(PLATFORM, undefined)).toBe("Elegí el país donde trabaja el motorista.");
    expect(findDriverCountryError(PLATFORM, GUATEMALA_ID)).toBeNull();
  });

  it("does not ask for the country of a client driver, who works in the country of the client", () => {
    expect(findDriverCountryError(CLIENT, undefined)).toBeNull();
  });
});
