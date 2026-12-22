import { describe, expect, it } from "vitest";
import type { User, UserRole } from "../types/models";
import { canCreateProject, isPrivilegedRole } from "./permissions";

const makeUser = (role: UserRole): User => ({
  _id: "user-1",
  firstName: "Test",
  lastName: "User",
  email: "test@example.com",
  organizationId: "org-1",
  role,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
});

describe("isPrivilegedRole", () => {
  it.each(["owner", "admin"] as const)("allows %s", (role) => {
    expect(isPrivilegedRole(role)).toBe(true);
  });

  it.each(["member", null, undefined] as const)("rejects %s", (role) => {
    expect(isPrivilegedRole(role)).toBe(false);
  });
});

describe("canCreateProject", () => {
  it.each(["owner", "admin"] as const)(
    "allows %s to create projects",
    (role) => {
      expect(canCreateProject(makeUser(role))).toBe(true);
    },
  );

  it("rejects members", () => {
    expect(canCreateProject(makeUser("member"))).toBe(false);
  });

  it("rejects unauthenticated users", () => {
    expect(canCreateProject(null)).toBe(false);
  });
});
