import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/db/schema";

const ROOT = path.resolve(__dirname, "..");

function makeAdminProfile(): Profile {
  const now = new Date("2026-12-04T12:00:00Z");
  return {
    id: "admin-1",
    authUserId: "auth-admin-1",
    email: "admin@example.com",
    role: "admin",
    status: "active",
    username: "owner",
    fullName: "Site Owner",
    phoneCode: "+86",
    phoneNumber: "13800138000",
    phoneE164: "+8613800138000",
    whatsappSameAsPhone: true,
    whatsappCode: "+86",
    whatsappNumber: "13800138000",
    whatsappE164: "+8613800138000",
    wechatId: "owner_wx",
    createdAt: now,
    updatedAt: now,
  };
}

describe("Brand assets integrity and App Router favicon installation", () => {
  it("installs trimmed web logo.png (2125x405), icon.svg, and favicon.ico without conflicting icon files", () => {
    const dstLogo = fs.readFileSync(
      path.join(ROOT, "public", "images", "logo.png")
    );
    expect(dstLogo.readUInt32BE(16)).toBe(2125);
    expect(dstLogo.readUInt32BE(20)).toBe(405);

    const srcIconSvg = fs.readFileSync(
      path.join(ROOT, "IMAGES-ME", "icon.svg"),
      "utf8"
    );
    const dstIconSvg = fs.readFileSync(
      path.join(ROOT, "public", "images", "icon.svg"),
      "utf8"
    );
    expect(dstIconSvg).toBe(srcIconSvg);
    expect(dstIconSvg).toContain("#AC402A");

    const srcFavicon = fs.readFileSync(
      path.join(ROOT, "IMAGES-ME", "favicon.ico")
    );
    const dstFavicon = fs.readFileSync(path.join(ROOT, "app", "favicon.ico"));
    expect(dstFavicon.equals(srcFavicon)).toBe(true);
    expect(dstFavicon.length).toBe(32038);

    // Ensure no conflicting duplicate icon files exist in app/ or public/favicon.ico
    expect(fs.existsSync(path.join(ROOT, "public", "favicon.ico"))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, "app", "icon.svg"))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, "app", "icon.png"))).toBe(false);
  });
});

describe("Shared BrandLogo rendering across public, workspace, and admin shells", () => {
  it("renders wordmark Logo.png proportionally and compact icon.svg without duplicate CNPassengers text", async () => {
    vi.resetModules();
    const testAdminBase = "/cn0123456789abcdef0123456789abcdef";
    vi.doMock("next/navigation", () => ({
      usePathname: () => testAdminBase,
      useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
      useSearchParams: () => new URLSearchParams(),
    }));
    vi.doMock("@/lib/auth/client", () => ({
      authClient: { signOut: vi.fn() },
    }));

    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { BrandLogo } = await import("@/components/BrandLogo");
    const { PublicHeader } = await import("@/components/PublicHeader");
    const { WorkspaceHeader } = await import("@/components/WorkspaceHeader");
    const { AdminShell } = await import("@/components/AdminShell");

    // 1. Wordmark & icon variants preserve intrinsic dimensions (2125x405 trimmed logo, 64x64 icon)
    const linkedWordmarkHtml = renderToStaticMarkup(
      React.createElement(BrandLogo, { href: "/", size: "lg" })
    );
    expect(linkedWordmarkHtml).toContain('width="2125"');
    expect(linkedWordmarkHtml).toContain('height="405"');
    expect(linkedWordmarkHtml).toContain("w-[144px]");
    expect(linkedWordmarkHtml).toContain("md:w-[188px]");
    expect(linkedWordmarkHtml).toContain('alt="CNPassengers"');
    expect(linkedWordmarkHtml).toContain("logo.png");
    expect(linkedWordmarkHtml).not.toContain(">CNPassengers<");

    const iconHtml = renderToStaticMarkup(
      React.createElement(BrandLogo, { variant: "icon", size: "md" })
    );
    expect(iconHtml).toContain('src="/images/icon.svg"');
    expect(iconHtml).toContain('width="64"');
    expect(iconHtml).toContain('height="64"');

    // 2. PublicHeader renders larger wordmark (~144px mobile, ~188px desktop) once with public nav
    const publicHtml = renderToStaticMarkup(
      React.createElement(PublicHeader, {})
    );
    expect(publicHtml).toContain("logo.png");
    expect(publicHtml).toContain("w-[144px]");
    expect(publicHtml).toContain("md:w-[188px]");
    expect(publicHtml).toContain('alt="CNPassengers"');
    expect(publicHtml).toContain("Send an item");
    expect(publicHtml).toContain("For travelers");
    expect(publicHtml).toContain("Exchange RMB");
    expect(publicHtml).toContain("Sign in");
    expect(publicHtml).not.toContain(">CNPassengers<");

    // 3. WorkspaceHeader (Traveler / Customer) renders wordmark image once
    const travelerProfile = { ...makeAdminProfile(), role: "traveler" as const };
    const workspaceHtml = renderToStaticMarkup(
      React.createElement(WorkspaceHeader, { profile: travelerProfile })
    );
    expect(workspaceHtml).toContain("logo.png");
    expect(workspaceHtml).toContain('alt="CNPassengers"');
    expect(workspaceHtml).not.toContain(">CNPassengers<");

    // 4. AdminShell renders wordmark in top bar/drawer and exposes collapse toggle for compact icon.svg mode
    const ShellComp = AdminShell as React.ComponentType<{
      profile: Profile;
      adminBasePath: string;
      children?: React.ReactNode;
    }>;
    const adminHtml = renderToStaticMarkup(
      React.createElement(
        ShellComp,
        { profile: makeAdminProfile(), adminBasePath: testAdminBase },
        React.createElement("div", null, "content")
      )
    );
    expect(adminHtml).toContain("logo.png");
    expect(adminHtml).toContain("Collapse sidebar");
    expect(adminHtml).not.toContain(">CNPassengers<");

    vi.doUnmock("next/navigation");
    vi.doUnmock("@/lib/auth/client");
  });
});
