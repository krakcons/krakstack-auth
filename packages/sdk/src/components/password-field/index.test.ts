import { describe, expect, it } from "@effect/vitest";
import { canRequestPasswordRecovery, passwordRecovery } from "./index.js";

describe("password recovery", () => {
  it("only offers recovery for the current password", () => {
    const recovery = { label: "Recover password" };
    expect(passwordRecovery("current-password", recovery)).toBe(recovery);
    expect(passwordRecovery("new-password", recovery)).toBeUndefined();
    expect(passwordRecovery("current-password", undefined)).toBeUndefined();
    expect(canRequestPasswordRecovery("current-password", recovery)).toBe(true);
    expect(
      canRequestPasswordRecovery("current-password", {
        ...recovery,
        disabled: true,
      }),
    ).toBe(false);
    expect(canRequestPasswordRecovery("current-password", recovery, true)).toBe(
      false,
    );
  });
});
