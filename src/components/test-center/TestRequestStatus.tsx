import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/router";
import { Check, Download, FileText, PauseCircle, XCircle } from "lucide-react";
import {
  formatReceivedDate,
  testRequestStatusCopy,
  type TestRequestStatusCopy,
  type TestRequestStatusKey,
} from "@/content/test-center/equipment";
import {
  downloadCustomerResultFile,
  formatFileSizeKb,
  type FileMeta,
} from "@/lib/test-center/adminApi";
import { useLangStore } from "@/stores/langStore";

const STATUS_KEYS: readonly TestRequestStatusKey[] = [
  "received",
  "sample_received",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;

const LINEAR_STEPS: readonly TestRequestStatusKey[] = [
  "received",
  "sample_received",
  "in_progress",
  "completed",
] as const;

type StatusResult = {
  receiptNo: string;
  status: string;
  receivedDate: string;
  sampleReceivedDate: string;
  confirmedCompletionDate: string;
  completedDate: string;
  sampleName: string;
  companyName: string;
  resultFiles: FileMeta[];
};

const STATUS_BADGE_CLASSES: Record<TestRequestStatusKey, string> = {
  received: "bg-slate-100 text-slate-800 border-slate-200",
  sample_received: "bg-sky-50 text-sky-800 border-sky-200",
  in_progress: "bg-blue-50 text-blue-800 border-blue-200",
  on_hold: "bg-amber-50 text-amber-800 border-amber-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
};

function fieldClass(invalid: boolean) {
  return `w-full rounded px-3 py-2 bg-white text-gray-900 border ${
    invalid ? "border-red-500" : "border-gray-200"
  }`;
}

function serverMessage(value: unknown) {
  if (typeof value !== "object" || value === null) return null;
  if (
    "message" in value &&
    typeof value.message === "string" &&
    value.message.trim()
  ) {
    return value.message.trim();
  }
  return null;
}

async function readJson(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function textOf(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function parseFiles(value: unknown): FileMeta[] {
  if (!Array.isArray(value)) return [];
  const items: FileMeta[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === "number" ? rec.id : Number(rec.id);
    if (!Number.isFinite(id) || id <= 0) continue;
    items.push({
      id,
      name: textOf(rec.name) || `result_${id}`,
      ext: textOf(rec.ext),
      mime: textOf(rec.mime) || "application/octet-stream",
      sizeKb: typeof rec.sizeKb === "number" ? rec.sizeKb : 0,
      createdAt: textOf(rec.createdAt),
    });
  }
  return items;
}

function isStatusResult(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    textOf(record.receiptNo).length > 0 && typeof record.status === "string"
  );
}

function statusLabel(copy: TestRequestStatusCopy, status: string) {
  if ((STATUS_KEYS as readonly string[]).includes(status)) {
    return copy.statuses[status as TestRequestStatusKey];
  }
  return copy.empty;
}

function statusBadgeClass(status: string) {
  if ((STATUS_KEYS as readonly string[]).includes(status)) {
    return STATUS_BADGE_CLASSES[status as TestRequestStatusKey];
  }
  return "bg-gray-100 text-gray-800 border-gray-200";
}

function localDate(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function formatDateField(value: string, lang: "ko" | "en", empty: string) {
  const parsed = localDate(value);
  if (parsed) return formatReceivedDate(parsed, lang);
  return value.trim() ? value.trim() : empty;
}

function displayValue(value: string, empty: string) {
  return value.trim() ? value.trim() : empty;
}

export default function TestRequestStatus() {
  const router = useRouter();
  const { lang } = useLangStore();
  const copy =
    lang === "ENG" ? testRequestStatusCopy.en : testRequestStatusCopy.ko;
  const dateLang = lang === "ENG" ? "en" : "ko";
  const receiptId = useId();
  const passwordId = useId();
  const errorId = useId();
  const prefilled = useRef(false);
  const [receiptNo, setReceiptNo] = useState("");
  const [password, setPassword] = useState("");
  const [verifiedCreds, setVerifiedCreds] = useState<{
    receiptNo: string;
    password: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<StatusResult | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady || prefilled.current) return;
    const value = router.query.receiptNo;
    if (typeof value === "string" && value.trim()) {
      setReceiptNo(value);
    }
    prefilled.current = true;
  }, [router.isReady, router.query.receiptNo]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setDownloadError(null);
    setResult(null);

    const endpoint = process.env.NEXT_PUBLIC_TEST_STATUS_API_URL;
    if (!endpoint) {
      setSubmitError(copy.missingApi);
      return;
    }

    const trimmedReceipt = receiptNo.trim();
    setIsSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receiptNo: trimmedReceipt,
          password,
          locale: dateLang,
        }),
      });
      const payload = await readJson(response);
      if (response.status === 200 && isStatusResult(payload)) {
        setVerifiedCreds({ receiptNo: trimmedReceipt, password });
        setResult({
          receiptNo: textOf(payload.receiptNo),
          status: textOf(payload.status),
          receivedDate: textOf(payload.receivedDate),
          sampleReceivedDate: textOf(payload.sampleReceivedDate),
          confirmedCompletionDate: textOf(payload.confirmedCompletionDate),
          completedDate: textOf(payload.completedDate),
          sampleName: textOf(payload.sampleName),
          companyName: textOf(payload.companyName),
          resultFiles: parseFiles(payload.resultFiles),
        });
        return;
      }
      setSubmitError(serverMessage(payload) ?? copy.retry);
    } catch {
      setSubmitError(copy.retry);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = async (file: FileMeta) => {
    const endpoint = process.env.NEXT_PUBLIC_TEST_STATUS_API_URL;
    if (!endpoint || !verifiedCreds) return;
    setDownloadError(null);
    setDownloadingId(file.id);
    try {
      await downloadCustomerResultFile({
        statusEndpoint: endpoint,
        receiptNo: verifiedCreds.receiptNo,
        password: verifiedCreds.password,
        fileId: file.id,
        fallbackName: file.name,
        locale: dateLang,
      });
    } catch (error) {
      setDownloadError(
        error instanceof Error && error.message
          ? error.message
          : copy.downloadError,
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const linearIndex = result
    ? LINEAR_STEPS.indexOf(result.status as TestRequestStatusKey)
    : -1;

  return (
    <div className="mx-auto max-w-2xl rounded-lg border border-gray-100 bg-white p-4 shadow-lg sm:p-6 md:p-8">
      <h2 className="text-xl font-bold text-gray-900 md:text-2xl">
        {copy.title}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-gray-600">{copy.intro}</p>

      <form className="mt-8 space-y-5" noValidate onSubmit={onSubmit}>
        <div>
          <label
            htmlFor={receiptId}
            className="mb-2 block text-sm font-semibold text-gray-800"
          >
            {copy.receiptLabel}
          </label>
          <input
            id={receiptId}
            name="receiptNo"
            type="text"
            autoComplete="off"
            value={receiptNo}
            aria-invalid={Boolean(submitError)}
            aria-describedby={submitError ? errorId : undefined}
            className={fieldClass(Boolean(submitError))}
            onChange={(event) => setReceiptNo(event.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor={passwordId}
            className="mb-2 block text-sm font-semibold text-gray-800"
          >
            {copy.passwordLabel}
          </label>
          <input
            id={passwordId}
            name="password"
            type="password"
            autoComplete="off"
            value={password}
            aria-invalid={Boolean(submitError)}
            aria-describedby={submitError ? errorId : undefined}
            className={fieldClass(Boolean(submitError))}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {submitError ? (
          <p id={errorId} className="text-sm text-red-600" role="alert">
            {submitError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? copy.submitting : copy.submit}
        </button>
      </form>

      {result ? (
        <div className="mt-8 space-y-6 border-t border-gray-100 pt-6" role="status">
          {/* Progress stepper */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-700">
                {copy.progressTitle}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClass(result.status)}`}
              >
                {result.status === "on_hold" ? (
                  <PauseCircle className="h-3.5 w-3.5" />
                ) : result.status === "cancelled" ? (
                  <XCircle className="h-3.5 w-3.5" />
                ) : null}
                {statusLabel(copy, result.status)}
              </span>
            </div>

            <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LINEAR_STEPS.map((step, index) => {
                const isCancelled = result.status === "cancelled";
                const isOnHold = result.status === "on_hold";
                const isDone =
                  !isCancelled &&
                  ((linearIndex >= 0 && index <= linearIndex) ||
                    (isOnHold && index === 0));
                const isCurrent =
                  !isCancelled && !isOnHold && linearIndex === index;

                return (
                  <li
                    key={step}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                      isCurrent
                        ? "border-blue-600 bg-blue-50 text-blue-900"
                        : isDone
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                          : "border-gray-200 bg-gray-50 text-gray-500"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                        isCurrent
                          ? "bg-blue-700 text-white"
                          : isDone
                            ? "bg-emerald-600 text-white"
                            : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {isDone && !isCurrent ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span className="truncate">{copy.statuses[step]}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Key metadata & milestone dates */}
          <dl className="grid gap-4 rounded-lg border border-gray-100 bg-gray-50/60 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold text-gray-500">
                {copy.receiptLabel}
              </dt>
              <dd className="mt-1 break-all text-base font-bold text-blue-700">
                {result.receiptNo}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-gray-500">
                {copy.statusLabel}
              </dt>
              <dd className="mt-1 text-base font-bold text-gray-900">
                {statusLabel(copy, result.status)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-gray-500">
                {copy.companyName}
              </dt>
              <dd className="mt-1 text-sm text-gray-900">
                {displayValue(result.companyName, copy.empty)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-gray-500">
                {copy.sampleName}
              </dt>
              <dd className="mt-1 text-sm text-gray-900">
                {displayValue(result.sampleName, copy.empty)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-gray-500">
                {copy.receivedDate}
              </dt>
              <dd className="mt-1 text-sm text-gray-900">
                {formatDateField(result.receivedDate, dateLang, copy.empty)}
              </dd>
            </div>
            {result.sampleReceivedDate ? (
              <div>
                <dt className="text-xs font-semibold text-gray-500">
                  {copy.sampleReceivedDate}
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {formatDateField(
                    result.sampleReceivedDate,
                    dateLang,
                    copy.empty,
                  )}
                </dd>
              </div>
            ) : null}
            {result.confirmedCompletionDate ? (
              <div>
                <dt className="text-xs font-semibold text-gray-500">
                  {copy.confirmedCompletionDate}
                </dt>
                <dd className="mt-1 text-sm font-medium text-blue-900">
                  {formatDateField(
                    result.confirmedCompletionDate,
                    dateLang,
                    copy.empty,
                  )}
                </dd>
              </div>
            ) : null}
            {result.completedDate ? (
              <div>
                <dt className="text-xs font-semibold text-gray-500">
                  {copy.completedDate}
                </dt>
                <dd className="mt-1 text-sm font-medium text-emerald-800">
                  {formatDateField(result.completedDate, dateLang, copy.empty)}
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Uploaded test result files */}
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h3 className="text-sm font-bold text-gray-900">
              {copy.resultFilesTitle}
            </h3>

            {downloadError ? (
              <p className="mt-2 text-xs text-red-600" role="alert">
                {downloadError}
              </p>
            ) : null}

            {result.resultFiles.length === 0 ? (
              <p className="mt-2 text-sm text-gray-500">
                {copy.resultFilesEmpty}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {result.resultFiles.map((file) => (
                  <li
                    key={file.id}
                    className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-blue-700" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSizeKb(file.sizeKb)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingId === file.id}
                      onClick={() => handleDownload(file)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {downloadingId === file.id
                        ? copy.downloading
                        : copy.downloadResult}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
