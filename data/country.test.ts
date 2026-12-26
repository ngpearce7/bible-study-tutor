import { expect, test } from "vitest";
import { countryName } from "./country";

test("the directory formats region codes and has a safe unknown state", () => {
  expect(countryName("AU")).toBe("Australia");
  expect(countryName("GB")).toBe("United Kingdom");
  for (const code of [undefined, "XX", "T1", "ZZ", "123"]) expect(countryName(code)).toBe("Unknown");
});
