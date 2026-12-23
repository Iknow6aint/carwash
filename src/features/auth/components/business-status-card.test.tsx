import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BusinessStatusCard } from "./business-status-card";

vi.mock("@/features/auth/services/auth.service", () => ({ signOut: vi.fn() }));

describe("BusinessStatusCard", () => {
  it("tells a waiting owner what happens next and lets them check again", () => {
    render(<BusinessStatusCard business={{ id: "b1", name: "Splash Point", status: "pending" }} />);
    expect(screen.getByRole("heading", { name: "Waiting for approval" })).toBeInTheDocument();
    expect(screen.getByText(/We've received Splash Point\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Check again" })).toHaveAttribute(
      "href",
      "/business-status",
    );
  });

  it("names the suspended business and offers no way back in", () => {
    render(<BusinessStatusCard business={{ id: "b1", name: "Shine Hub", status: "suspended" }} />);
    expect(screen.getByRole("heading", { name: "Shine Hub is suspended" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Check again" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  /**
   * The case that used to hang the browser: the page sent this account to itself over and over.
   * It must render something a person can act on instead.
   */
  it("explains an account that belongs to no car wash, instead of a blank page", () => {
    render(<BusinessStatusCard business={null} />);
    expect(
      screen.getByRole("heading", { name: "This account has no car wash" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Contact support/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Check again" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });
});
