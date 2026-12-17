import { describe, expect, it } from "vitest";
import { canViewContent } from "./visibility";

describe("canViewContent visibility matrix", () => {
  it("allows visitors to view published public content", () => {
    expect(
      canViewContent({
        status: "published",
        visibility: "public",
        isAdmin: false,
      }),
    ).toBe(true);
  });

  it("blocks visitors from drafts, archived, and private content", () => {
    expect(
      canViewContent({
        status: "draft",
        visibility: "public",
        isAdmin: false,
        isDirectLink: true,
      }),
    ).toBe(false);

    expect(
      canViewContent({
        status: "published",
        visibility: "private",
        isAdmin: false,
        isDirectLink: true,
      }),
    ).toBe(false);

    expect(
      canViewContent({
        status: "archived",
        visibility: "public",
        isAdmin: false,
        isDirectLink: true,
      }),
    ).toBe(false);
  });

  it("allows unlisted published content only via direct link for visitors", () => {
    expect(
      canViewContent({
        status: "published",
        visibility: "unlisted",
        isAdmin: false,
        isDirectLink: false,
      }),
    ).toBe(false);

    expect(
      canViewContent({
        status: "published",
        visibility: "unlisted",
        isAdmin: false,
        isDirectLink: true,
      }),
    ).toBe(true);
  });

  it("allows admins to access any status or visibility", () => {
    expect(
      canViewContent({
        status: "draft",
        visibility: "private",
        isAdmin: true,
      }),
    ).toBe(true);
  });
});
