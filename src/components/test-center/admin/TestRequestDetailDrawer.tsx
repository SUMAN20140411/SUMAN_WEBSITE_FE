import React, { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, DialogBackdrop, DialogPanel } from "@headlessui/react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  KeyRound,
  Mail,
  Paperclip,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { TestRequestAdminCopy } from "@/content/test-center/admin";
import type { TestRequestStatusKey } from "@/content/test-center/equipment";
import {
  AdminApiError,
  deleteAdminResultFile,
  downloadAdminFile,
  fetchAdminRequestDetail,
  formatFileSizeKb,
  resetRequesterPassword,
  updateAdminRequest,
  uploadAdminResultFiles,
  type AdminRequestDetail,
  type EmailDeliveryResult,
  type FileMeta,
} from "@/lib/test-center/adminApi";

const STATUS_OPTIONS: readonly TestRequestStatusKey[] = [
  "received",
  "sample_received",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;

export const ADMIN_STATUS_BADGE_CLASSES: Record<TestRequestStatusKey, string> =
  {
    received: "bg-slate-100 text-slate-800 border-slate-200",
    sample_received: "bg-sky-50 text-sky-800 border-sky-200",
    in_progress: "bg-blue-50 text-blue-800 border-blue-200",
    on_hold: "bg-amber-50 text-amber-800 border-amber-200",
    completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
    cancelled: "bg-rose-50 text-rose-800 border-rose-200",
  };

const RESULT_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.hwpx,.csv,.zip";

type Feedback = {
  tone: "success" | "warning" | "error";
  text: string;
};

type Props = {
  open: boolean;
  documentId: string | null;
  adminPassword: string;
  locale: "ko" | "en";
  copy: TestRequestAdminCopy;
  onClose: () => void;
  onUnauthorized: () => void;
  onMutated: () => void;
};

function formatDateTime(iso: string, locale: "ko" | "en"): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(locale === "en" ? "en-US" : "ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function deliveryFeedback(
  delivery: EmailDeliveryResult | undefined,
  baseSuccess: string,
  withEmail: string,
  skipped: string,
  failed: string,
): Feedback {
  if (!delivery) return { tone: "success", text: baseSuccess };
  if (delivery.sent) return { tone: "success", text: withEmail };
  if (delivery.skipped) return { tone: "warning", text: skipped };
  return { tone: "warning", text: failed };
}

export default function TestRequestDetailDrawer({
  open,
  documentId,
  adminPassword,
  locale,
  copy,
  onClose,
  onUnauthorized,
  onMutated,
}: Props) {
  const d = copy.drawer;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [detail, setDetail] = useState<AdminRequestDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Status & schedule form state
  const [status, setStatus] = useState<TestRequestStatusKey>("received");
  const [sampleReceivedDate, setSampleReceivedDate] = useState("");
  const [confirmedCompletionDate, setConfirmedCompletionDate] = useState("");
  const [completedDate, setCompletedDate] = useState("");
  const [notifyOnSave, setNotifyOnSave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<Feedback | null>(null);

  // Result upload state
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [notifyOnUpload, setNotifyOnUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState<number | null>(null);
  const [fileFeedback, setFileFeedback] = useState<Feedback | null>(null);

  // File download state
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(
    null,
  );
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Password reset state
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<Feedback | null>(null);

  const syncFormFromDetail = useCallback((next: AdminRequestDetail) => {
    setDetail(next);
    setStatus(next.status);
    setSampleReceivedDate(next.sampleReceivedDate || "");
    setConfirmedCompletionDate(next.confirmedCompletionDate || "");
    setCompletedDate(next.completedDate || "");
  }, []);

  useEffect(() => {
    if (!open || !documentId) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSaveFeedback(null);
    setFileFeedback(null);
    setDownloadError(null);
    setResetFeedback(null);
    setQueuedFiles([]);
    setNotifyOnSave(false);
    setNotifyOnUpload(false);

    fetchAdminRequestDetail({
      password: adminPassword,
      documentId,
      locale,
    })
      .then((data) => {
        if (cancelled) return;
        syncFormFromDetail(data);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof AdminApiError && err.status === 401) {
          onUnauthorized();
          onClose();
          return;
        }
        setLoadError(err instanceof Error ? err.message : d.loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    documentId,
    adminPassword,
    locale,
    d.loadError,
    onClose,
    onUnauthorized,
    syncFormFromDetail,
  ]);

  const handleSaveStatusAndSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await updateAdminRequest({
        password: adminPassword,
        documentId: detail.documentId,
        status,
        sampleReceivedDate: sampleReceivedDate.trim() || null,
        confirmedCompletionDate: confirmedCompletionDate.trim() || null,
        completedDate: completedDate.trim() || null,
        notifyRequester: notifyOnSave,
        locale,
      });
      syncFormFromDetail(res.request);
      setNotifyOnSave(false);
      setSaveFeedback(
        deliveryFeedback(
          res.emailDelivery,
          d.savedSuccess,
          d.savedWithEmail,
          d.savedEmailSkipped,
          d.savedEmailFailed,
        ),
      );
      onMutated();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onUnauthorized();
        onClose();
        return;
      }
      setSaveFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : copy.fetchError,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length > 0) {
      setQueuedFiles((prev) => [...prev, ...selected]);
      setFileFeedback(null);
    }
    e.target.value = "";
  };

  const handleRemoveQueuedFile = (index: number) => {
    setQueuedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUploadResults = async () => {
    if (!detail || queuedFiles.length === 0) return;
    setUploading(true);
    setFileFeedback(null);
    try {
      const res = await uploadAdminResultFiles({
        password: adminPassword,
        documentId: detail.documentId,
        files: queuedFiles,
        notifyRequester: notifyOnUpload,
        locale,
      });
      syncFormFromDetail(res.request);
      setQueuedFiles([]);
      setNotifyOnUpload(false);
      setFileFeedback(
        deliveryFeedback(
          res.emailDelivery,
          d.uploadedSuccess(res.uploadedCount),
          `${d.uploadedSuccess(res.uploadedCount)} ${d.savedWithEmail}`,
          `${d.uploadedSuccess(res.uploadedCount)} ${d.savedEmailSkipped}`,
          `${d.uploadedSuccess(res.uploadedCount)} ${d.savedEmailFailed}`,
        ),
      );
      onMutated();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onUnauthorized();
        onClose();
        return;
      }
      setFileFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : copy.fetchError,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResultFile = async (file: FileMeta) => {
    if (!detail) return;
    if (!window.confirm(d.confirmDeleteFile(file.name))) return;
    setDeletingFileId(file.id);
    setFileFeedback(null);
    try {
      const res = await deleteAdminResultFile({
        password: adminPassword,
        documentId: detail.documentId,
        fileId: file.id,
        locale,
      });
      syncFormFromDetail(res.request);
      setFileFeedback({ tone: "success", text: d.deletedSuccess });
      onMutated();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onUnauthorized();
        onClose();
        return;
      }
      setFileFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : copy.fetchError,
      });
    } finally {
      setDeletingFileId(null);
    }
  };

  const handleDownloadFile = async (file: FileMeta) => {
    if (!detail) return;
    setDownloadingFileId(file.id);
    setDownloadError(null);
    try {
      await downloadAdminFile({
        password: adminPassword,
        documentId: detail.documentId,
        fileId: file.id,
        fallbackName: file.name,
        locale,
      });
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onUnauthorized();
        onClose();
        return;
      }
      setDownloadError(err instanceof Error ? err.message : d.downloadError);
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleResetPassword = async () => {
    if (!detail) return;
    if (!window.confirm(d.resetPasswordConfirm)) return;
    setResettingPassword(true);
    setResetFeedback(null);
    try {
      const res = await resetRequesterPassword({
        password: adminPassword,
        documentId: detail.documentId,
        locale,
      });
      syncFormFromDetail(res.request);
      const email = res.email || detail.client.email;
      if (res.emailDelivery.sent) {
        setResetFeedback({
          tone: "success",
          text: d.resetPasswordSuccess(email),
        });
      } else if (res.emailDelivery.skipped) {
        setResetFeedback({
          tone: "warning",
          text: d.resetPasswordSkipped(email),
        });
      } else {
        setResetFeedback({ tone: "warning", text: d.resetPasswordFailed });
      }
      onMutated();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onUnauthorized();
        onClose();
        return;
      }
      setResetFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : copy.fetchError,
      });
    } finally {
      setResettingPassword(false);
    }
  };

  const reversedHistory = detail ? [...detail.statusHistory].reverse() : [];

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] transition-opacity" />

      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-0 sm:pl-10">
            <DialogPanel className="pointer-events-auto flex h-full w-screen max-w-3xl flex-col bg-slate-50 shadow-2xl">
              {/* Top Header */}
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  {detail ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900">
                        {detail.receiptNo}
                      </h2>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ADMIN_STATUS_BADGE_CLASSES[detail.status]}`}
                      >
                        {copy.statuses[detail.status]}
                      </span>
                    </div>
                  ) : (
                    <h2 className="text-lg font-bold text-slate-900">
                      {copy.manage}
                    </h2>
                  )}
                  {detail ? (
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {detail.client.companyName} · {detail.client.contactName}{" "}
                      · {detail.sample.sampleName}
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={d.close}
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                {loading ? (
                  <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    {d.loading}
                  </div>
                ) : loadError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    {loadError}
                  </div>
                ) : detail ? (
                  <div className="space-y-6">
                    {/* 1. Status & Schedule Management */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div className="mb-4 flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#0f294a]" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {d.statusScheduleTitle}
                        </h3>
                      </div>

                      <form
                        onSubmit={handleSaveStatusAndSchedule}
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                              {d.statusLabel}
                            </label>
                            <select
                              value={status}
                              onChange={(e) =>
                                setStatus(
                                  e.target.value as TestRequestStatusKey,
                                )
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                            >
                              {STATUS_OPTIONS.map((key) => (
                                <option key={key} value={key}>
                                  {copy.statuses[key]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <span className="mb-1.5 block text-xs font-semibold text-slate-500">
                              {d.desiredCompletionDateRef}
                            </span>
                            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                              {detail.report.desiredCompletionDate || d.empty}
                            </div>
                          </div>

                          <DateField
                            label={d.sampleReceivedDate}
                            value={sampleReceivedDate}
                            clearLabel={d.clearDate}
                            onChange={setSampleReceivedDate}
                          />
                          <DateField
                            label={d.confirmedCompletionDate}
                            value={confirmedCompletionDate}
                            clearLabel={d.clearDate}
                            onChange={setConfirmedCompletionDate}
                          />
                          <DateField
                            label={d.completedDate}
                            value={completedDate}
                            clearLabel={d.clearDate}
                            onChange={setCompletedDate}
                          />
                        </div>

                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={notifyOnSave}
                              onChange={(e) =>
                                setNotifyOnSave(e.target.checked)
                              }
                              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                            />
                            <Mail className="h-3.5 w-3.5 text-slate-500" />
                            <span>{d.notifyRequester}</span>
                          </label>

                          <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center justify-center rounded-lg bg-[#0f294a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193d6b] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {saving ? d.saving : d.saveChanges}
                          </button>
                        </div>

                        {saveFeedback ? (
                          <FeedbackBanner feedback={saveFeedback} />
                        ) : null}
                      </form>
                    </section>

                    {/* 2. Test Result Files */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Upload className="h-4 w-4 text-[#0f294a]" />
                          <h3 className="text-sm font-bold text-slate-900">
                            {d.resultsTitle}
                          </h3>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                          {detail.resultFiles.length} / 10
                        </span>
                      </div>
                      <p className="mb-4 text-xs text-slate-500">
                        {d.resultsHint}
                      </p>

                      {downloadError ? (
                        <div className="mb-3">
                          <FeedbackBanner
                            feedback={{ tone: "error", text: downloadError }}
                          />
                        </div>
                      ) : null}

                      {/* Uploaded files list */}
                      {detail.resultFiles.length === 0 ? (
                        <div className="mb-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-center text-xs text-slate-500">
                          {d.noResultsYet}
                        </div>
                      ) : (
                        <ul className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                          {detail.resultFiles.map((file) => (
                            <li
                              key={file.id}
                              className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <FileText className="h-4 w-4 shrink-0 text-blue-700" />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900">
                                    {file.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {formatFileSizeKb(file.sizeKb)}
                                    {file.createdAt
                                      ? ` · ${formatDateTime(file.createdAt, locale)}`
                                      : ""}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                <button
                                  type="button"
                                  disabled={downloadingFileId === file.id}
                                  onClick={() => handleDownloadFile(file)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  {downloadingFileId === file.id
                                    ? d.downloading
                                    : d.download}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingFileId === file.id}
                                  onClick={() => handleDeleteResultFile(file)}
                                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  {d.delete}
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* New upload picker */}
                      <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept={RESULT_ACCEPT}
                          onChange={handleFileSelection}
                          className="hidden"
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading || detail.resultFiles.length >= 10}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            {d.selectFiles}
                          </button>
                          {queuedFiles.length > 0 ? (
                            <span className="text-xs font-medium text-blue-700">
                              {d.selectedFilesCount(queuedFiles.length)}
                            </span>
                          ) : null}
                        </div>

                        {queuedFiles.length > 0 ? (
                          <ul className="space-y-1.5">
                            {queuedFiles.map((file, idx) => (
                              <li
                                key={`${file.name}-${idx}`}
                                className="flex items-center justify-between gap-2 rounded bg-white px-2.5 py-1.5 text-xs text-slate-700 border border-slate-200"
                              >
                                <span className="truncate">
                                  {file.name} (
                                  {formatFileSizeKb(file.size / 1024)})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQueuedFile(idx)}
                                  className="text-slate-400 hover:text-rose-600"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={notifyOnUpload}
                              onChange={(e) =>
                                setNotifyOnUpload(e.target.checked)
                              }
                              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                            />
                            <Mail className="h-3.5 w-3.5 text-slate-500" />
                            <span>{d.notifyRequester}</span>
                          </label>

                          <button
                            type="button"
                            disabled={uploading || queuedFiles.length === 0}
                            onClick={handleUploadResults}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            {uploading ? d.uploading : d.uploadFiles}
                          </button>
                        </div>
                      </div>

                      {fileFeedback ? (
                        <div className="mt-3">
                          <FeedbackBanner feedback={fileFeedback} />
                        </div>
                      ) : null}
                    </section>

                    {/* 3. Request Details & Client Attachments */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
                      <h3 className="text-sm font-bold text-slate-900">
                        {d.requestInfoTitle}
                      </h3>

                      {/* Equipment */}
                      <div>
                        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {d.equipmentsTitle}
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {detail.equipments.length > 0 ? (
                            detail.equipments.map((eq) => (
                              <span
                                key={eq.documentId}
                                className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                              >
                                {eq.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">
                              {d.empty}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Sample */}
                      <div className="border-t border-slate-100 pt-4">
                        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {d.sampleTitle}
                        </h4>
                        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                          <InfoPair
                            label={d.sampleName}
                            value={detail.sample.sampleName || d.empty}
                          />
                          <InfoPair
                            label={d.sampleQuantity}
                            value={String(detail.sample.quantity || 0)}
                          />
                        </dl>
                        {detail.sample.specs.length > 0 ? (
                          <div className="mt-3">
                            <p className="mb-1.5 text-xs font-medium text-slate-500">
                              {d.sampleSpecs}
                            </p>
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {detail.sample.specs.map((spec, idx) => (
                                <div
                                  key={`${spec.label}-${idx}`}
                                  className="flex items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs"
                                >
                                  <span className="font-semibold text-slate-600">
                                    {spec.label}
                                  </span>
                                  <span className="text-slate-900">
                                    {spec.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {/* Report & Delivery */}
                      <div className="border-t border-slate-100 pt-4">
                        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {d.reportTitle}
                        </h4>
                        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                          <InfoPair
                            label={d.purpose}
                            value={
                              d.purposes[detail.report.purpose] ||
                              detail.report.purpose ||
                              d.empty
                            }
                          />
                          {detail.report.purposeDetail ? (
                            <InfoPair
                              label={d.purposeDetail}
                              value={detail.report.purposeDetail}
                            />
                          ) : null}
                          <InfoPair
                            label={d.analysisPurpose}
                            value={detail.report.analysisPurpose || d.empty}
                            full
                          />
                          <InfoPair
                            label={d.copyCount}
                            value={String(detail.report.copyCount)}
                          />
                          <InfoPair
                            label={d.receiveMethod}
                            value={
                              d.receiveMethods[detail.report.receiveMethod] ||
                              detail.report.receiveMethod ||
                              d.empty
                            }
                          />
                          <InfoPair
                            label={d.sampleHandling}
                            value={
                              d.sampleHandlings[detail.report.sampleHandling] ||
                              detail.report.sampleHandling ||
                              d.empty
                            }
                          />
                          <InfoPair
                            label={d.additionalAnalysis}
                            value={
                              detail.report.hasAdditionalAnalysis
                                ? `${d.yes}${detail.report.additionalAnalysisDetail ? ` — ${detail.report.additionalAnalysisDetail}` : ""}`
                                : d.no
                            }
                            full
                          />
                          {detail.report.receiveMethod === "mail" ? (
                            <InfoPair
                              label={d.shippingInfo}
                              value={[
                                detail.report.shippingName,
                                detail.report.recipientName,
                                detail.report.recipientPhone,
                                detail.report.postalCode
                                  ? `[${detail.report.postalCode}]`
                                  : "",
                                detail.report.deliveryAddress,
                                detail.report.addressDetail,
                              ]
                                .filter(Boolean)
                                .join(" ")}
                              full
                            />
                          ) : null}
                        </dl>
                      </div>

                      {/* Client */}
                      <div className="border-t border-slate-100 pt-4">
                        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {d.clientTitle}
                        </h4>
                        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                          <InfoPair
                            label={d.companyName}
                            value={detail.client.companyName || d.empty}
                          />
                          <InfoPair
                            label={d.businessNumber}
                            value={
                              detail.client.businessRegistrationNumber ||
                              d.empty
                            }
                          />
                          <InfoPair
                            label={d.contactName}
                            value={detail.client.contactName || d.empty}
                          />
                          <InfoPair
                            label={d.phone}
                            value={detail.client.phone || d.empty}
                          />
                          <InfoPair
                            label={d.email}
                            value={detail.client.email || d.empty}
                            full
                          />
                          <InfoPair
                            label={d.address}
                            value={
                              [
                                detail.client.companyPostalCode
                                  ? `[${detail.client.companyPostalCode}]`
                                  : "",
                                detail.client.address,
                                detail.client.companyAddressDetail,
                              ]
                                .filter(Boolean)
                                .join(" ") || d.empty
                            }
                            full
                          />
                          {detail.client.remarks ? (
                            <InfoPair
                              label={d.remarks}
                              value={detail.client.remarks}
                              full
                            />
                          ) : null}
                        </dl>
                      </div>

                      {/* Client Attachments */}
                      <div className="border-t border-slate-100 pt-4">
                        <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {d.attachmentsTitle}
                        </h4>
                        <div className="space-y-2.5">
                          <div>
                            <p className="mb-1 text-xs font-medium text-slate-600">
                              {d.businessRegFile}
                            </p>
                            {detail.businessRegistrationFile ? (
                              <AttachmentRow
                                file={detail.businessRegistrationFile}
                                downloading={
                                  downloadingFileId ===
                                  detail.businessRegistrationFile.id
                                }
                                downloadLabel={d.download}
                                downloadingLabel={d.downloading}
                                onDownload={() =>
                                  handleDownloadFile(
                                    detail.businessRegistrationFile!,
                                  )
                                }
                              />
                            ) : (
                              <p className="text-xs text-slate-500">
                                {d.noAttachments}
                              </p>
                            )}
                          </div>

                          <div>
                            <p className="mb-1 text-xs font-medium text-slate-600">
                              {d.applicationFiles}
                            </p>
                            {detail.applicationFiles.length > 0 ? (
                              <div className="space-y-1.5">
                                {detail.applicationFiles.map((file) => (
                                  <AttachmentRow
                                    key={file.id}
                                    file={file}
                                    downloading={downloadingFileId === file.id}
                                    downloadLabel={d.download}
                                    downloadingLabel={d.downloading}
                                    onDownload={() => handleDownloadFile(file)}
                                  />
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">
                                {d.noAttachments}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </section>

                    {/* 4. Requester Lookup Password Re-issue */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div className="mb-2 flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-[#0f294a]" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {d.accessTitle}
                        </h3>
                      </div>
                      <p className="mb-3 text-xs leading-relaxed text-slate-600">
                        {d.accessDescription}
                      </p>
                      <button
                        type="button"
                        disabled={resettingPassword}
                        onClick={handleResetPassword}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        {resettingPassword
                          ? d.resettingPassword
                          : d.resetPasswordBtn}
                      </button>

                      {resetFeedback ? (
                        <div className="mt-3">
                          <FeedbackBanner feedback={resetFeedback} />
                        </div>
                      ) : null}
                    </section>

                    {/* 5. Status & Activity Timeline */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div className="mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#0f294a]" />
                        <h3 className="text-sm font-bold text-slate-900">
                          {d.historyTitle}
                        </h3>
                      </div>

                      {reversedHistory.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          {d.historyEmpty}
                        </p>
                      ) : (
                        <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                          {reversedHistory.map((entry, idx) => {
                            const actionLabel =
                              d.historyActions[entry.action] ?? entry.action;
                            const fromLabel =
                              entry.fromStatus &&
                              entry.fromStatus in copy.statuses
                                ? copy.statuses[
                                    entry.fromStatus as TestRequestStatusKey
                                  ]
                                : entry.fromStatus;
                            const toLabel =
                              entry.toStatus && entry.toStatus in copy.statuses
                                ? copy.statuses[
                                    entry.toStatus as TestRequestStatusKey
                                  ]
                                : entry.toStatus;

                            return (
                              <li
                                key={`${entry.at}-${entry.action}-${idx}`}
                                className="relative"
                              >
                                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0f294a]" />
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="text-xs font-semibold text-slate-900">
                                    {actionLabel}
                                  </span>
                                  {fromLabel && toLabel ? (
                                    <span className="text-xs text-blue-700 font-medium">
                                      {fromLabel} → {toLabel}
                                    </span>
                                  ) : toLabel ? (
                                    <span className="text-xs text-blue-700 font-medium">
                                      {toLabel}
                                    </span>
                                  ) : null}
                                  <span className="text-[11px] text-slate-400">
                                    {formatDateTime(entry.at, locale)}
                                  </span>
                                </div>
                                {entry.detail ? (
                                  <p className="mt-0.5 break-words text-xs text-slate-600">
                                    {entry.detail}
                                  </p>
                                ) : null}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </section>
                  </div>
                ) : null}
              </div>
            </DialogPanel>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function DateField({
  label,
  value,
  clearLabel,
  onChange,
}: {
  label: string;
  value: string;
  clearLabel: string;
  onChange: (next: string) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] font-medium text-slate-400 hover:text-slate-700"
          >
            {clearLabel}
          </button>
        ) : null}
      </div>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
      />
    </div>
  );
}

function InfoPair({
  label,
  value,
  full,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function AttachmentRow({
  file,
  downloading,
  downloadLabel,
  downloadingLabel,
  onDownload,
}: {
  file: FileMeta;
  downloading: boolean;
  downloadLabel: string;
  downloadingLabel: string;
  onDownload: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <FileText className="h-4 w-4 shrink-0 text-slate-500" />
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-900">
            {file.name}
          </p>
          <p className="text-[11px] text-slate-500">
            {formatFileSizeKb(file.sizeKb)}
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={downloading}
        onClick={onDownload}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
      >
        <Download className="h-3.5 w-3.5" />
        {downloading ? downloadingLabel : downloadLabel}
      </button>
    </div>
  );
}

function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  const styles =
    feedback.tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : feedback.tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-rose-200 bg-rose-50 text-rose-900";
  const Icon = feedback.tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${styles}`}
      role={feedback.tone === "error" ? "alert" : "status"}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{feedback.text}</span>
    </div>
  );
}
