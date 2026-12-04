import React, { useCallback, useEffect, useState } from "react";
import {
  FileCheck2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { testRequestAdminCopy } from "@/content/test-center/admin";
import type { TestRequestStatusKey } from "@/content/test-center/equipment";
import {
  AdminApiError,
  fetchAdminRequests,
  type AdminRequestListResponse,
  type AdminSortKey,
} from "@/lib/test-center/adminApi";
import { useLangStore } from "@/stores/langStore";
import TestRequestDetailDrawer, {
  ADMIN_STATUS_BADGE_CLASSES,
} from "./TestRequestDetailDrawer";

const ADMIN_PASSWORD_KEY = "suman_test_requests_admin_password";
const PER_PAGE = 10;

const KPI_STATUSES: readonly TestRequestStatusKey[] = [
  "received",
  "sample_received",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;

export default function TestRequestAdminConsole() {
  const { lang } = useLangStore();
  const locale = lang === "ENG" ? "en" : "ko";
  const copy =
    lang === "ENG" ? testRequestAdminCopy.en : testRequestAdminCopy.ko;

  // Auth gate state (mirrors InquiryTable + contact.tsx)
  const [passwordInput, setPasswordInput] = useState("");
  const [localUnlockError, setLocalUnlockError] = useState<string | null>(null);
  const [adminPassword, setAdminPassword] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [authAttempt, setAuthAttempt] = useState(0);

  // List & filter state
  const [data, setData] = useState<AdminRequestListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<
    "all" | TestRequestStatusKey
  >("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<AdminSortKey>("newest");
  const [reloadNonce, setReloadNonce] = useState(0);

  // Detail drawer state
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Restore saved session password on mount
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(ADMIN_PASSWORD_KEY);
      if (saved) {
        setAdminPassword(saved);
      }
    } catch {
      // ignore storage failures
    }
  }, []);

  const handleLock = useCallback(() => {
    setAdminPassword(null);
    setUnlocked(false);
    setUnlockError(null);
    setLocalUnlockError(null);
    setData(null);
    setListError(null);
    setSelectedDocId(null);
    setPasswordInput("");
    try {
      window.sessionStorage.removeItem(ADMIN_PASSWORD_KEY);
    } catch {
      // ignore storage failures
    }
  }, []);

  const handleUnauthorized = useCallback(() => {
    setAdminPassword(null);
    setUnlocked(false);
    setData(null);
    setSelectedDocId(null);
    setUnlockError(copy.incorrectPassword);
    try {
      window.sessionStorage.removeItem(ADMIN_PASSWORD_KEY);
    } catch {
      // ignore storage failures
    }
  }, [copy.incorrectPassword]);

  // Fetch requests whenever authenticated + query changes
  useEffect(() => {
    if (!adminPassword) return;
    let cancelled = false;
    setLoading(true);
    setListError(null);

    fetchAdminRequests({
      password: adminPassword,
      page,
      perPage: PER_PAGE,
      status: statusFilter,
      search: debouncedSearch,
      sort,
      locale,
    })
      .then((response) => {
        if (cancelled) return;
        setData(response);
        setUnlocked(true);
        setUnlockError(null);
        try {
          window.sessionStorage.setItem(ADMIN_PASSWORD_KEY, adminPassword);
        } catch {
          // ignore storage failures
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof AdminApiError) {
          if (err.status === 401) {
            handleUnauthorized();
            return;
          }
          if (err.status === 429) {
            setUnlockError(err.message || copy.rateLimited);
            if (!unlocked) {
              setAdminPassword(null);
            } else {
              setListError(err.message || copy.rateLimited);
            }
            return;
          }
        }
        setListError(err instanceof Error ? err.message : copy.fetchError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    adminPassword,
    page,
    statusFilter,
    debouncedSearch,
    sort,
    locale,
    authAttempt,
    reloadNonce,
    unlocked,
    copy.fetchError,
    copy.rateLimited,
    handleUnauthorized,
  ]);

  const requestUnlock = useCallback(() => {
    const candidate = passwordInput.trim();
    if (!candidate) {
      setLocalUnlockError(copy.passwordRequired);
      return;
    }
    setLocalUnlockError(null);
    setUnlockError(null);
    setListError(null);
    setPage(1);
    setAdminPassword(candidate);
    setAuthAttempt((n) => n + 1);
  }, [passwordInput, copy.passwordRequired]);

  const triggerReload = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  if (!unlocked) {
    const unlocking = loading && Boolean(adminPassword);
    const gateError = localUnlockError || unlockError || listError;

    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-slate-50 p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0f294a] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {copy.adminOnlyTitle}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {copy.adminOnlyDescription}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-2.5 sm:flex-row">
          <input
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") requestUnlock();
            }}
            type="password"
            placeholder={copy.adminPasswordPlaceholder}
            className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            autoComplete="current-password"
            disabled={unlocking}
          />
          <button
            type="button"
            onClick={requestUnlock}
            disabled={unlocking}
            className="rounded-lg bg-[#0f294a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#193d6b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {unlocking ? copy.unlocking : copy.unlock}
          </button>
        </div>

        {gateError ? (
          <p className="mt-3 text-sm font-medium text-red-700" role="alert">
            {gateError}
          </p>
        ) : null}
      </div>
    );
  }

  const counts = data?.counts;
  const totalPages = data?.total_pages ?? 1;
  const currentPage = data?.page ?? page;
  const canGoPrev = currentPage > 1;
  const canGoNext = currentPage < totalPages;
  const items = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {copy.consoleTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{copy.consoleSubtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={triggerReload}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {copy.refresh}
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Lock className="h-4 w-4" />
            {copy.lock}
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <KpiCard
          label={copy.kpiTotal}
          count={counts?.total ?? 0}
          active={statusFilter === "all"}
          onClick={() => {
            setStatusFilter("all");
            setPage(1);
          }}
        />
        {KPI_STATUSES.map((statusKey) => (
          <KpiCard
            key={statusKey}
            label={copy.statuses[statusKey]}
            count={counts?.[statusKey] ?? 0}
            active={statusFilter === statusKey}
            onClick={() => {
              setStatusFilter(statusKey);
              setPage(1);
            }}
          />
        ))}
      </div>

      {/* Search & Sort Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{copy.sortLabel}</span>
          </div>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as AdminSortKey);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="newest">{copy.sortOptions.newest}</option>
            <option value="oldest">{copy.sortOptions.oldest}</option>
            <option value="desired_asc">{copy.sortOptions.desired_asc}</option>
            <option value="desired_desc">
              {copy.sortOptions.desired_desc}
            </option>
            <option value="updated_desc">
              {copy.sortOptions.updated_desc}
            </option>
          </select>
        </div>
      </div>

      {listError ? (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {listError}
        </div>
      ) : null}

      {/* Requests Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.receiptNo}
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.status}
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.company}
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.sample}
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.receivedDate}
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.completionDate}
                </th>
                <th className="whitespace-nowrap px-4 py-3">
                  {copy.columns.results}
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-right">
                  {copy.columns.action}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && items.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    {copy.loading}
                  </td>
                </tr>
              ) : null}

              {!loading && items.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    {copy.emptyList}
                  </td>
                </tr>
              ) : null}

              {items.map((item) => (
                <tr
                  key={item.documentId}
                  onClick={() => setSelectedDocId(item.documentId)}
                  className="cursor-pointer transition-colors hover:bg-blue-50/40"
                >
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-blue-800">
                    {item.receiptNo}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ADMIN_STATUS_BADGE_CLASSES[item.status] ?? "bg-slate-100 text-slate-800 border-slate-200"}`}
                    >
                      {copy.statuses[item.status] ?? item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900">
                      {item.companyName || "-"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.contactName}
                      {item.phone ? ` · ${item.phone}` : ""}
                    </p>
                  </td>
                  <td className="max-w-[220px] px-4 py-3.5">
                    <p className="truncate font-medium text-slate-900">
                      {item.sampleName || "-"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {copy.equipmentCount(item.equipmentCount)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                    {item.receivedDate || "-"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                    {item.completedDate ? (
                      <p className="font-semibold text-emerald-700">
                        {copy.completedPrefix}: {item.completedDate}
                      </p>
                    ) : item.confirmedCompletionDate ? (
                      <p className="font-semibold text-blue-800">
                        {copy.confirmedPrefix}: {item.confirmedCompletionDate}
                      </p>
                    ) : null}
                    <p className="text-slate-500">
                      {copy.desiredPrefix}: {item.desiredCompletionDate || "-"}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    {item.resultFileCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <FileCheck2 className="h-3.5 w-3.5" />
                        {copy.resultCount(item.resultFileCount)}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">-</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDocId(item.documentId);
                      }}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      {copy.manage}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          disabled={loading || !canGoPrev}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copy.prev}
        </button>

        <div className="text-sm text-slate-600">
          {copy.page}{" "}
          <span className="font-semibold text-slate-900">{currentPage}</span> /{" "}
          <span className="font-semibold text-slate-900">{totalPages}</span>
          <span className="ml-2 text-xs text-slate-500">
            ({copy.totalResults(data?.total ?? 0)})
          </span>
        </div>

        <button
          type="button"
          disabled={loading || !canGoNext}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copy.next}
        </button>
      </div>

      {/* Detail Slide-Over Drawer */}
      {adminPassword ? (
        <TestRequestDetailDrawer
          open={Boolean(selectedDocId)}
          documentId={selectedDocId}
          adminPassword={adminPassword}
          locale={locale}
          copy={copy}
          onClose={() => setSelectedDocId(null)}
          onUnauthorized={handleUnauthorized}
          onMutated={triggerReload}
        />
      ) : null}
    </div>
  );
}

function KpiCard({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border p-3.5 text-left transition-all ${
        active
          ? "border-[#0f294a] bg-[#0f294a] text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      <p
        className={`truncate text-xs font-medium ${active ? "text-blue-100" : "text-slate-500"}`}
      >
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold">{count}</p>
    </button>
  );
}
