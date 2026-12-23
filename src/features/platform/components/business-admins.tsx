"use client";

import { useState } from "react";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Blueprint } from "@/components/ui/blueprint";
import { Button } from "@/components/ui/button";
import { DateText } from "@/components/ui/date-text";
import { Field } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from "@/components/ui/table";
import { Tag } from "@/components/ui/tag";
import { toast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/api-error";
import { EM_DASH } from "@/lib/format/text";

import { useBusinessAdmins, useResetBusinessAdminPassword } from "../hooks/use-platform";
import {
  resetAdminPasswordSchema,
  type BusinessAdmin,
  type PlatformBusiness,
} from "../schemas/platform.schema";

/**
 * The business's admin accounts, with a password reset for each (platform.md). It exists for the
 * one case a business can't solve itself: its admins are locked out, so nobody there can reset
 * anyone. Cashiers are reset by their own admin and are not listed.
 *
 * The platform mails nothing in v1, so the super admin reads the temporary password back out and
 * passes it on. The admin is signed out at once and chooses their own at the next sign-in.
 */
export function BusinessAdmins({ business }: { business: PlatformBusiness }) {
  const query = useBusinessAdmins(business.id);
  const reset = useResetBusinessAdminPassword(business.id);
  const [target, setTarget] = useState<BusinessAdmin | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  function open(admin: BusinessAdmin) {
    setTemporaryPassword("");
    setPasswordError(undefined);
    setError(null);
    setTarget(admin);
  }

  function confirm() {
    if (!target) return;
    setError(null);
    const parsed = resetAdminPasswordSchema.safeParse({ temporaryPassword });
    if (!parsed.success) {
      setPasswordError(parsed.error.issues[0]?.message);
      return;
    }
    setPasswordError(undefined);
    reset.mutate(
      { userId: target.id, temporaryPassword: parsed.data.temporaryPassword },
      {
        onSuccess: ({ message }) => {
          toast(message);
          setTarget(null);
        },
        onError: (cause: unknown) => setError(errorMessage(cause)),
      },
    );
  }

  return (
    <>
      <Blueprint as="section" aria-label="Admin accounts" className="flex flex-col gap-3.5 p-5">
        <div className="flex flex-col gap-0.5">
          <h3>Admin accounts</h3>
          <p className="text-[13px] text-neutral-700">
            Reset an admin who is locked out. Tell them the temporary password yourself: we send
            them nothing. They are signed out at once and choose their own next time they sign in.
          </p>
        </div>

        {query.isPending ? (
          <TableSkeleton columns={4} label="Loading admin accounts" rows={2} />
        ) : query.isError ? (
          <ErrorState
            error={query.error}
            onRetry={() => void query.refetch()}
            title="Admin accounts didn't load."
          />
        ) : query.data.length === 0 ? (
          <EmptyState title="This business has no admin account." />
        ) : (
          <TableContainer label="Admin accounts">
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Last sign-in</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {query.data.map((admin) => (
                  <TableRow
                    className={admin.isActive ? undefined : "text-neutral-700"}
                    key={admin.id}
                  >
                    <TableCell className="font-medium whitespace-nowrap">
                      {admin.name}
                      {admin.mustChangePassword ? (
                        <span className="block text-[12px] font-normal text-neutral-700">
                          Temporary password
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-neutral-700">{admin.email}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {admin.lastLoginAt ? (
                        <DateText format="short" value={admin.lastLoginAt} />
                      ) : (
                        EM_DASH
                      )}
                    </TableCell>
                    <TableCell>
                      {admin.isActive ? (
                        <Tag tone="accent">Active</Tag>
                      ) : (
                        <Tag tone="neutral">Deactivated</Tag>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button onClick={() => open(admin)} size="sm" variant="ghost">
                        Reset password
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Blueprint>

      {target ? (
        <ConfirmDialog
          cancelLabel="Keep as is"
          confirmLabel="Set temporary password"
          description={`${target.name} is signed out at once and signs in with this password, then chooses their own. Nothing else about ${business.name} changes.`}
          error={error}
          onConfirm={confirm}
          onOpenChange={(next) => (next ? undefined : setTarget(null))}
          open={target !== null}
          pending={reset.isPending}
          title={`Reset ${target.name}'s password`}
        >
          <Field
            error={passwordError}
            hint="At least 8 characters. Write it down before you confirm."
            label="Temporary password"
          >
            {(props) => (
              <PasswordInput
                {...props}
                autoComplete="new-password"
                onChange={(event) => setTemporaryPassword(event.target.value)}
                value={temporaryPassword}
              />
            )}
          </Field>
        </ConfirmDialog>
      ) : null}
    </>
  );
}
