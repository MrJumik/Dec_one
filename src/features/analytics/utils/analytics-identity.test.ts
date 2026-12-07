import { describe, expect, it } from "vitest";

import { buildUserAliasMap, resolveCanonicalUserId } from "@/features/analytics/utils/analytics-identity";

describe("analytics identity aliases", () => {
  const aliases = buildUserAliasMap([
    { id: "user-1", fullName: "Олена Кравченко" },
    { id: "user-2", fullName: "Ірина Шевченко" },
  ]);

  it("maps ids and display names to canonical user ids", () => {
    expect(resolveCanonicalUserId("user-1", aliases)).toBe("user-1");
    expect(resolveCanonicalUserId("  олена   КРАВЧЕНКО ", aliases)).toBe("user-1");
    expect(resolveCanonicalUserId("Невідомий", aliases)).toBe("Невідомий");
    expect(resolveCanonicalUserId(null, aliases)).toBeNull();
  });

  it("never lets a display name override a canonical id", () => {
    const conflicting = buildUserAliasMap([
      { id: "user-2", fullName: "Олена Кравченко" },
      { id: "user-1", fullName: "Олена Кравченко" },
    ]);

    expect(resolveCanonicalUserId("user-1", conflicting)).toBe("user-1");
  });
});
