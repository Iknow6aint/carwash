import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast";
import { activePlatformBusiness, adminUser, superAdminSessionUser } from "@/testing/fixtures";
import { renderWithDesk } from "@/testing/render";

import type { BusinessAdmin } from "../schemas/platform.schema";
import { listBusinessAdmins, resetBusinessAdminPassword } from "../services/platform.service";

import { BusinessAdmins } from "./business-admins";

vi.mock("../services/platform.service", () => ({
  listBusinessAdmins: vi.fn(),
  resetBusinessAdminPassword: vi.fn(),
}));
vi.mock("@/components/ui/toast", () => ({ toast: vi.fn(), Toaster: () => null }));

const OWNER: BusinessAdmin = adminUser;
const SECOND: BusinessAdmin = {
  ...adminUser,
  id: "64b7f0c2a1b2c3d4e5f60004",
  name: "Bisi Ayodele",
  email: "bisi@cartorywash.ng",
  isActive: false,
  lastLoginAt: null,
};

function renderAdmins() {
  return renderWithDesk(<BusinessAdmins business={activePlatformBusiness} />, {
    user: superAdminSessionUser,
  });
}

describe("BusinessAdmins", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listBusinessAdmins).mockResolvedValue({
      ok: true,
      data: [OWNER, SECOND],
      message: "Business admins",
    });
  });

  it("lists every admin of the business with its status", async () => {
    renderAdmins();
    expect(await screen.findByText("Adaeze Okafor")).toBeInTheDocument();
    expect(screen.getByText("Bisi Ayodele")).toBeInTheDocument();
    expect(screen.getByText("Deactivated")).toBeInTheDocument();
    expect(listBusinessAdmins).toHaveBeenCalledWith(activePlatformBusiness.id);
  });

  it("asks first, then sets the temporary password and confirms with the API's message", async () => {
    vi.mocked(resetBusinessAdminPassword).mockResolvedValue({
      ok: true,
      data: { ...OWNER, mustChangePassword: true },
      message: "Temporary password set for Adaeze Okafor",
    });
    renderAdmins();
    const rows = await screen.findAllByRole("button", { name: "Reset password" });
    await userEvent.click(rows[0]);

    const dialog = await screen.findByRole("dialog", { name: "Reset Adaeze Okafor's password" });
    await userEvent.type(within(dialog).getByLabelText("Temporary password"), "temporary-pass-2");
    await userEvent.click(within(dialog).getByRole("button", { name: "Set temporary password" }));

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith("Temporary password set for Adaeze Okafor"),
    );
    expect(resetBusinessAdminPassword).toHaveBeenCalledWith(
      activePlatformBusiness.id,
      OWNER.id,
      "temporary-pass-2",
    );
  });

  it("refuses a password under 8 characters without calling the API", async () => {
    renderAdmins();
    const rows = await screen.findAllByRole("button", { name: "Reset password" });
    await userEvent.click(rows[0]);
    const dialog = await screen.findByRole("dialog");

    await userEvent.type(within(dialog).getByLabelText("Temporary password"), "short");
    await userEvent.click(within(dialog).getByRole("button", { name: "Set temporary password" }));

    expect(await within(dialog).findAllByText("Use at least 8 characters.")).not.toHaveLength(0);
    expect(resetBusinessAdminPassword).not.toHaveBeenCalled();
  });

  it("shows a refusal inside the dialog", async () => {
    vi.mocked(resetBusinessAdminPassword).mockResolvedValue({
      ok: false,
      error: {
        kind: "not-found",
        status: 404,
        code: "NOT_FOUND",
        message: "That business doesn't have an admin with that id.",
      },
    });
    renderAdmins();
    const rows = await screen.findAllByRole("button", { name: "Reset password" });
    await userEvent.click(rows[1]);
    const dialog = await screen.findByRole("dialog");

    await userEvent.type(within(dialog).getByLabelText("Temporary password"), "temporary-pass-2");
    await userEvent.click(within(dialog).getByRole("button", { name: "Set temporary password" }));

    expect(
      await within(dialog).findByText("That business doesn't have an admin with that id."),
    ).toBeInTheDocument();
    expect(toast).not.toHaveBeenCalled();
  });
});
