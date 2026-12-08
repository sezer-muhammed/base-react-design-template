import { describe, expect, it } from "vitest";
import { initialsOf, NAME_HUES, nameHash, nameHue } from "./name-hue";

describe("nameHue", () => {
  it("gives the same name the same hue every time, ignoring case and outer spaces", () => {
    expect(nameHue("Acme")).toBe(nameHue("Acme"));
    expect(nameHue(" acme ")).toBe(nameHue("Acme"));
  });

  it("always picks one of the light hues", () => {
    for (const name of ["Acme", "Globex", "Initech", "Hooli", "Bora Sezer", "", "Şirket Ä"]) {
      expect(NAME_HUES).toContain(nameHue(name));
    }
  });

  it("spreads different names over several hues", () => {
    const names = ["Acme", "Globex", "Initech", "Hooli", "Umbrella", "Stark", "Wayne", "Wonka", "Tyrell", "Cyberdyne"];
    expect(new Set(names.map((n) => nameHue(n))).size).toBeGreaterThanOrEqual(4);
  });

  it("gives a different second hue with shift", () => {
    expect(nameHue("Acme", 1)).not.toBe(nameHue("Acme"));
  });

  it("hashes to an unsigned 32-bit integer", () => {
    const h = nameHash("Bora Sezer");
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });
});

describe("initialsOf", () => {
  it("uses one letter for one word and first + last for more", () => {
    expect(initialsOf("Acme")).toBe("A");
    expect(initialsOf("Bora Sezer")).toBe("BS");
    expect(initialsOf("ada byron lovelace")).toBe("AL");
  });

  it("falls back to a question mark for an empty name", () => {
    expect(initialsOf("  ")).toBe("?");
  });
});
