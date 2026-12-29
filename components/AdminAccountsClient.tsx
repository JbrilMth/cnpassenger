"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminContactMenu } from "@/components/AdminContactMenu";
import { AdminRowMenu } from "@/components/AdminRowMenu";
import { PhoneFieldGroup } from "@/components/PhoneFieldGroup";
import type { AccountStatus, Profile, UserRole } from "@/db/schema";

interface DeleteImpact {
  canDelete: boolean;
  blockReason: string | null;
  tripsCount: number;
  requestsCount: number;
  shipmentsCount: number;
  isLastActiveAdmin: boolean;
}

export function AdminAccountsClient({
  initialAccounts,
  currentAdminProfileId,
  filterControls,
  paginationFooter,
}: {
  initialAccounts: Profile[];
  currentAdminProfileId: string;
  filterControls?: React.ReactNode;
  paginationFooter?: React.ReactNode;
}) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts);
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("customer");
  const [newUsername, setNewUsername] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newPhoneCode, setNewPhoneCode] = useState("+86");
  const [newPhoneNumber, setNewPhoneNumber] = useState("");
  const [newWaSame, setNewWaSame] = useState(true);
  const [newWaCode, setNewWaCode] = useState("+86");
  const [newWaNumber, setNewWaNumber] = useState("");
  const [newWechat, setNewWechat] = useState("");

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editFullName, setEditFullName] = useState("");
  const [editPhoneCode, setEditPhoneCode] = useState("+86");
  const [editPhoneNumber, setEditPhoneNumber] = useState("");
  const [editWaSame, setEditWaSame] = useState(true);
  const [editWaCode, setEditWaCode] = useState("+86");
  const [editWaNumber, setEditWaNumber] = useState("");
  const [editWechat, setEditWechat] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("customer");

  // Delete & deactivate confirmation state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteImpact, setDeleteImpact] = useState<DeleteImpact | null>(null);
  const [confirmDeactivateAccount, setConfirmDeactivateAccount] =
    useState<Profile | null>(null);

  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function refreshAccounts() {
    const res = await fetch("/api/admin/accounts", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAccounts(data.accounts);
    }
    router.refresh();
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail,
          role: newRole,
          username: newUsername,
          fullName: newFullName,
          phoneCode: newPhoneCode,
          phoneNumber: newPhoneNumber,
          whatsappSameAsPhone: newWaSame,
          whatsappCode: newWaSame ? newPhoneCode : newWaCode,
          whatsappNumber: newWaSame ? newPhoneNumber : newWaNumber,
          wechatId: newWechat,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not create account.",
        });
        return;
      }
      setShowCreate(false);
      setNewEmail("");
      setNewUsername("");
      setNewFullName("");
      setNewPhoneNumber("");
      setNewWaNumber("");
      setNewWechat("");
      setConfirmDeactivateAccount(null);
      await refreshAccounts();
      setBanner({
        type: "success",
        text: body.otpDispatched
          ? `Account @${body.account.username} created and sign-in code email sent.`
          : `Account @${body.account.username} created. User can sign in with their email verification code.`,
      });
    } catch {
      setBanner({
        type: "error",
        text: "Network error while creating account.",
      });
    } finally {
      setBusy(false);
    }
  }

  function startEditing(account: Profile) {
    setEditingId(account.id);
    setEditUsername(account.username);
    setEditFullName(account.fullName);
    setEditPhoneCode(account.phoneCode);
    setEditPhoneNumber(account.phoneNumber);
    setEditWaSame(account.whatsappSameAsPhone);
    setEditWaCode(account.whatsappCode);
    setEditWaNumber(account.whatsappNumber);
    setEditWechat(account.wechatId);
    setEditRole(account.role);
    setBanner(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/accounts/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: editUsername,
          fullName: editFullName,
          phoneCode: editPhoneCode,
          phoneNumber: editPhoneNumber,
          whatsappSameAsPhone: editWaSame,
          whatsappCode: editWaSame ? editPhoneCode : editWaCode,
          whatsappNumber: editWaSame ? editPhoneNumber : editWaNumber,
          wechatId: editWechat,
          role: editRole,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not update account.",
        });
        return;
      }
      setEditingId(null);
      setConfirmDeactivateAccount(null);
      await refreshAccounts();
      setBanner({ type: "success", text: "Account updated." });
    } catch {
      setBanner({ type: "error", text: "Network error while updating." });
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(account: Profile) {
    const nextStatus: AccountStatus =
      account.status === "active" ? "deactivated" : "active";
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/accounts/${account.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not change account status.",
        });
        return;
      }
      setConfirmDeactivateAccount(null);
      await refreshAccounts();
      setBanner({
        type: "success",
        text:
          nextStatus === "deactivated"
            ? `Account @${account.username} deactivated and private access revoked.`
            : `Account @${account.username} reactivated.`,
      });
    } catch {
      setBanner({ type: "error", text: "Network error." });
    } finally {
      setBusy(false);
    }
  }

  async function loadDeletePreview(accountId: string) {
    setDeleteTargetId(accountId);
    setDeleteImpact(null);
    const res = await fetch(`/api/admin/accounts/${accountId}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setDeleteImpact(data.deleteImpact);
    }
  }

  async function handleConfirmDelete(accountId: string) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/accounts/${accountId}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: body?.error || "Could not delete account.",
        });
        return;
      }
      setDeleteTargetId(null);
      setDeleteImpact(null);
      setConfirmDeactivateAccount(null);
      await refreshAccounts();
      setBanner({ type: "success", text: "Account deleted." });
    } catch {
      setBanner({ type: "error", text: "Network error while deleting." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#142D3B]">
            Accounts
          </h1>
          <p className="mt-1 text-sm text-[#4B616E]">
            Manage Traveler, Customer, and Admin identities and contact details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="rounded-md bg-[#AC402A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#913421]"
        >
          {showCreate ? "Close form" : "Create / invite account"}
        </button>
      </div>

      {filterControls}

      {banner ? (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={`rounded-md border px-4 py-3 text-sm ${
            banner.type === "error"
              ? "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
              : "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
          }`}
        >
          {banner.text}
        </div>
      ) : null}

      {confirmDeactivateAccount ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <p className="font-medium">
            Deactivate{" "}
            <strong>
              {confirmDeactivateAccount.fullName} (@
              {confirmDeactivateAccount.username})
            </strong>
            ? Their private workspace access will be revoked immediately.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleToggleStatus(confirmDeactivateAccount)}
              className="cursor-pointer rounded-md bg-danger-text px-3 py-1.5 font-semibold text-white hover:bg-[#7F1616] disabled:opacity-60"
            >
              {busy
                ? "Deactivating…"
                : `Confirm deactivate @${confirmDeactivateAccount.username}`}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeactivateAccount(null)}
              className="cursor-pointer rounded-md border border-danger-border bg-surface px-3 py-1.5 font-medium text-danger-text"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {showCreate ? (
        <form
          onSubmit={handleCreateAccount}
          className="space-y-4 rounded-lg border border-[#E2DDD2] bg-white p-6 shadow-xs"
        >
          <h2 className="text-base font-semibold text-[#142D3B]">
            Create or invite user account
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#142D3B]">
                Email address
              </label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#142D3B]">
                Role
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="mt-1 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-2 text-sm"
              >
                <option value="customer">Customer</option>
                <option value="traveler">Traveler</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#142D3B]">
                Username
              </label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#142D3B]">
                Full name
              </label>
              <input
                type="text"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <PhoneFieldGroup
            phoneCode={newPhoneCode}
            phoneNumber={newPhoneNumber}
            whatsappSameAsPhone={newWaSame}
            whatsappCode={newWaCode}
            whatsappNumber={newWaNumber}
            onPhoneCodeChange={setNewPhoneCode}
            onPhoneNumberChange={setNewPhoneNumber}
            onWhatsappSameChange={setNewWaSame}
            onWhatsappCodeChange={setNewWaCode}
            onWhatsappNumberChange={setNewWaNumber}
          />

          <div className="max-w-xs">
            <label className="block text-sm font-medium text-[#142D3B]">
              WeChat ID
            </label>
            <input
              type="text"
              value={newWechat}
              onChange={(e) => setNewWechat(e.target.value)}
              required
              className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-md border border-[#D4CEC2] px-4 py-2 text-sm font-medium text-[#142D3B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-[#AC402A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#913421] disabled:opacity-60"
            >
              {busy ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {accounts.length === 0 ? (
          <div className="rounded-lg border border-border bg-white p-8 text-center text-sm text-[#4B616E]">
            No accounts match the current filters.
          </div>
        ) : null}
        {accounts.map((acc) => {
          const isEditing = editingId === acc.id;
          const isSelf = acc.id === currentAdminProfileId;
          const showDelete = deleteTargetId === acc.id;

          return (
            <div
              key={acc.id}
              className="rounded-lg border border-border bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#142D3B]">
                      {acc.fullName}
                    </span>
                    <span className="text-xs text-[#4B616E]">
                      @{acc.username}
                    </span>
                    <span className="rounded border border-border bg-surface-subtle px-2 py-0.5 text-xs font-semibold capitalize text-[#142D3B]">
                      {acc.role}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-xs font-semibold capitalize ${
                        acc.status === "active"
                          ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
                          : "border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
                      }`}
                    >
                      {acc.status}
                    </span>
                    {isSelf ? (
                      <span className="text-xs text-[#4B616E]">(You)</span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-[#4B616E]">
                    {acc.email} · {acc.phoneE164} · WeChat: {acc.wechatId}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <AdminContactMenu
                    person={acc}
                    buttonLabel="Contact"
                    roleLabel={acc.role}
                    align="right"
                    compact
                  />
                  <AdminRowMenu
                    label={`Actions for @${acc.username}`}
                    items={[
                      {
                        id: "edit",
                        label: isEditing ? "Cancel edit" : "Edit account",
                        onSelect: () =>
                          isEditing ? setEditingId(null) : startEditing(acc),
                      },
                      {
                        id: "toggle-status",
                        label:
                          acc.status === "active" ? "Deactivate" : "Reactivate",
                        destructive: acc.status === "active",
                        disabled: busy,
                        onSelect: () => {
                          if (acc.status === "active") {
                            setConfirmDeactivateAccount(acc);
                          } else {
                            handleToggleStatus(acc);
                          }
                        },
                      },
                      {
                        id: "delete",
                        label: showDelete
                          ? "Hide delete preview"
                          : "Delete account",
                        destructive: true,
                        onSelect: () =>
                          showDelete
                            ? setDeleteTargetId(null)
                            : loadDeletePreview(acc.id),
                      },
                    ]}
                  />
                </div>
              </div>

              {isEditing ? (
                <form
                  onSubmit={handleSaveEdit}
                  className="mt-4 space-y-4 border-t border-[#E2DDD2] pt-4"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[#142D3B]">
                        Username
                      </label>
                      <input
                        type="text"
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value)}
                        required
                        className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#142D3B]">
                        Full name
                      </label>
                      <input
                        type="text"
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        required
                        className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#142D3B]">
                        Role
                      </label>
                      <select
                        value={editRole}
                        onChange={(e) =>
                          setEditRole(e.target.value as UserRole)
                        }
                        className="mt-1 block w-full rounded-md border border-[#D4CEC2] bg-white px-3 py-1.5 text-sm"
                      >
                        <option value="customer">Customer</option>
                        <option value="traveler">Traveler</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>

                  <PhoneFieldGroup
                    phoneCode={editPhoneCode}
                    phoneNumber={editPhoneNumber}
                    whatsappSameAsPhone={editWaSame}
                    whatsappCode={editWaCode}
                    whatsappNumber={editWaNumber}
                    onPhoneCodeChange={setEditPhoneCode}
                    onPhoneNumberChange={setEditPhoneNumber}
                    onWhatsappSameChange={setEditWaSame}
                    onWhatsappCodeChange={setEditWaCode}
                    onWhatsappNumberChange={setEditWaNumber}
                  />

                  <div className="max-w-xs">
                    <label className="block text-xs font-medium text-[#142D3B]">
                      WeChat ID
                    </label>
                    <input
                      type="text"
                      value={editWechat}
                      onChange={(e) => setEditWechat(e.target.value)}
                      required
                      className="mt-1 block w-full rounded-md border border-[#D4CEC2] px-3 py-1.5 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-[#142D3B] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Save account changes
                    </button>
                  </div>
                </form>
              ) : null}

              {showDelete ? (
                <div className="mt-4 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
                  {deleteImpact ? (
                    <div className="space-y-2">
                      <p>
                        Account impact: {deleteImpact.tripsCount} trip(s),{" "}
                        {deleteImpact.requestsCount} request(s),{" "}
                        {deleteImpact.shipmentsCount} linked shipment(s).
                        Shipment history snapshots are preserved.
                      </p>
                      {deleteImpact.blockReason ? (
                        <p className="font-semibold">
                          {deleteImpact.blockReason}
                        </p>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleConfirmDelete(acc.id)}
                            className="rounded-md bg-[#991B1B] px-3 py-1.5 font-semibold text-white"
                          >
                            Confirm delete @{acc.username}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(null)}
                            className="rounded-md border border-[#FCA5A5] bg-white px-3 py-1.5 font-medium text-[#991B1B]"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <span>Checking account dependencies…</span>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {paginationFooter}
    </div>
  );
}
