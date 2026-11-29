import { describe, expect, it } from "vitest";
import {
  canDriverServeMerchant,
  findDriverCountryError,
  type DriverMerchant,
  type DriverOwner,
} from "./drivers.js";

const PLATFORM: DriverOwner = { id: 1, name: "Volá!", isPlatform: true };
const CLIENT: DriverOwner = { id: 2, name: "Baleadas Doña Mary", isPlatform: false };
const HONDURAS_ID = 1;
const GUATEMALA_ID = 3;
const OTHER_CLIENT_ID = 4;

function createMerchant(organizationId: number, countryId: number): DriverMerchant {
  return { id: 10, name: "Sucursal", organizationId, organizationName: "Cliente", countryId };
}

describe("findDriverCountryError", () => {
  it("asks for the country of a Volá! driver", () => {
    expect(findDriverCountryError(PLATFORM, undefined)).toBe("Elegí el país donde trabaja el motorista.");
    expect(findDriverCountryError(PLATFORM, GUATEMALA_ID)).toBeNull();
  });

  it("does not ask for the country of a client driver, who works in the country of the client", () => {
    expect(findDriverCountryError(CLIENT, undefined)).toBeNull();
  });
});

describe("canDriverServeMerchant", () => {
  it("lets a Volá! driver serve merchants of any client, but only in the country of the driver", () => {
    const driver = { owner: PLATFORM, countryId: GUATEMALA_ID };
    expect(canDriverServeMerchant(driver, createMerchant(CLIENT.id, GUATEMALA_ID))).toBe(true);
    expect(canDriverServeMerchant(driver, createMerchant(OTHER_CLIENT_ID, GUATEMALA_ID))).toBe(true);
    expect(canDriverServeMerchant(driver, createMerchant(CLIENT.id, HONDURAS_ID))).toBe(false);
  });

  it("offers no merchants to a Volá! driver until the country is chosen", () => {
    const driver = { owner: PLATFORM, countryId: undefined };
    expect(canDriverServeMerchant(driver, createMerchant(CLIENT.id, HONDURAS_ID))).toBe(false);
  });

  it("lets a client driver serve only merchants of that client", () => {
    const driver = { owner: CLIENT, countryId: HONDURAS_ID };
    expect(canDriverServeMerchant(driver, createMerchant(CLIENT.id, HONDURAS_ID))).toBe(true);
    expect(canDriverServeMerchant(driver, createMerchant(OTHER_CLIENT_ID, HONDURAS_ID))).toBe(false);
  });
});
