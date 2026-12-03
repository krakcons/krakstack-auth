import { describe, expect, it } from "@effect/vitest";
import { Schema } from "effect";
import { VerificationCode } from "./schema.js";

describe("verification codes", () => {
  it("accepts exactly six digits and preserves leading zeroes", () => {
    const decode = Schema.decodeUnknownSync(VerificationCode);
    expect(decode("012345")).toBe("012345");
    for (const value of ["", "12345", "1234567", "12345a", "123 456", 123456]) {
      expect(() => decode(value)).toThrow();
    }
  });
});
