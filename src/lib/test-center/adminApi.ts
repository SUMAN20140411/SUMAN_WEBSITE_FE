import type { TestRequestStatusKey } from "@/content/test-center/equipment";

export type AdminSortKey =
  | "newest"
  | "oldest"
  | "desired_asc"
  | "desired_desc"
  | "updated_desc";

export type FileMeta = {
  id: number;
  name: string;
  ext: string;
  mime: string;
  sizeKb: number;
  createdAt: string;
};

export type StatusHistoryEntry = {
  at: string;
  action:
    | "created"
    | "status_changed"
    | "schedule_updated"
    | "results_uploaded"
    | "result_deleted"
    | "password_reset";
  fromStatus?: string;
  toStatus?: string;
  detail?: string;
};

export type EmailDeliveryResult = {
  sent: boolean;
  skipped?: boolean;
  error?: string;
};

export type AdminRequestSummary = {
  documentId: string;
  receiptNo: string;
  status: TestRequestStatusKey;
  receivedDate: string;
  desiredCompletionDate: string;
  sampleReceivedDate: string;
  confirmedCompletionDate: string;
  completedDate: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  sampleName: string;
  sampleQuantity: number;
  equipmentCount: number;
  equipmentNames: string[];
  resultFileCount: number;
  locale: "ko" | "en";
  createdAt: string;
  updatedAt: string;
};

export type AdminRequestListResponse = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  counts: Record<"total" | TestRequestStatusKey, number>;
  items: AdminRequestSummary[];
};

export type AdminRequestDetail = {
  documentId: string;
  receiptNo: string;
  status: TestRequestStatusKey;
  locale: "ko" | "en";
  receivedDate: string;
  sampleReceivedDate: string;
  confirmedCompletionDate: string;
  completedDate: string;
  createdAt: string;
  updatedAt: string;
  equipments: Array<{ documentId: string; name: string }>;
  sample: {
    sampleName: string;
    quantity: number;
    specs: Array<{ label: string; value: string }>;
  };
  report: {
    receptionType: string;
    purpose: string;
    purposeDetail: string;
    analysisPurpose: string;
    desiredCompletionDate: string;
    copyCount: number;
    receiveMethod: string;
    shippingName: string;
    recipientName: string;
    recipientPhone: string;
    postalCode: string;
    deliveryAddress: string;
    addressDetail: string;
    sampleHandling: string;
    hasAdditionalAnalysis: boolean;
    additionalAnalysisDetail: string;
  };
  client: {
    companyName: string;
    businessRegistrationNumber: string;
    contactName: string;
    phone: string;
    email: string;
    companyPostalCode: string;
    address: string;
    companyAddressDetail: string;
    remarks: string;
  };
  businessRegistrationFile: FileMeta | null;
  applicationFiles: FileMeta[];
  resultFiles: FileMeta[];
  statusHistory: StatusHistoryEntry[];
};

export class AdminApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const ADMIN_HEADER = "x-test-request-admin-password";

export function resolveAdminBaseUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_TEST_ADMIN_API_URL?.replace(
    /\/$/,
    "",
  );
  if (explicit) return explicit;
  const strapiBase = process.env.NEXT_PUBLIC_STRAPI_URL?.replace(/\/$/, "");
  if (strapiBase) return `${strapiBase}/test-requests/admin`;
  return "http://localhost:1337/api/test-requests/admin";
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function extractMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "message" in payload) {
    const msg = (payload as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) return msg.trim();
  }
  return fallback;
}

export async function fetchAdminRequests(params: {
  password: string;
  page: number;
  perPage: number;
  status: string;
  search: string;
  sort: AdminSortKey;
  locale: "ko" | "en";
}): Promise<AdminRequestListResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    per_page: String(params.perPage),
    status: params.status,
    sort: params.sort,
    locale: params.locale,
  });
  if (params.search.trim()) {
    query.set("search", params.search.trim());
  }

  const res = await fetch(`${resolveAdminBaseUrl()}?${query.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      [ADMIN_HEADER]: params.password,
    },
  });
  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Request failed."),
    );
  }
  return payload as AdminRequestListResponse;
}

export async function fetchAdminRequestDetail(params: {
  password: string;
  documentId: string;
  locale: "ko" | "en";
}): Promise<AdminRequestDetail> {
  const res = await fetch(
    `${resolveAdminBaseUrl()}/${encodeURIComponent(params.documentId)}?locale=${params.locale}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        [ADMIN_HEADER]: params.password,
      },
    },
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to load detail."),
    );
  }
  return payload as AdminRequestDetail;
}

export async function updateAdminRequest(params: {
  password: string;
  documentId: string;
  status: TestRequestStatusKey;
  sampleReceivedDate: string | null;
  confirmedCompletionDate: string | null;
  completedDate: string | null;
  notifyRequester: boolean;
  locale: "ko" | "en";
}): Promise<{
  request: AdminRequestDetail;
  emailDelivery?: EmailDeliveryResult;
}> {
  const res = await fetch(
    `${resolveAdminBaseUrl()}/${encodeURIComponent(params.documentId)}`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [ADMIN_HEADER]: params.password,
      },
      body: JSON.stringify({
        status: params.status,
        sampleReceivedDate: params.sampleReceivedDate,
        confirmedCompletionDate: params.confirmedCompletionDate,
        completedDate: params.completedDate,
        notifyRequester: params.notifyRequester,
        locale: params.locale,
      }),
    },
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to save changes."),
    );
  }
  return payload as {
    request: AdminRequestDetail;
    emailDelivery?: EmailDeliveryResult;
  };
}

export async function uploadAdminResultFiles(params: {
  password: string;
  documentId: string;
  files: File[];
  notifyRequester: boolean;
  locale: "ko" | "en";
}): Promise<{
  request: AdminRequestDetail;
  uploadedCount: number;
  emailDelivery?: EmailDeliveryResult;
}> {
  const form = new FormData();
  form.append("locale", params.locale);
  form.append("notifyRequester", String(params.notifyRequester));
  for (const file of params.files) {
    form.append("resultFiles", file, file.name);
  }

  const res = await fetch(
    `${resolveAdminBaseUrl()}/${encodeURIComponent(params.documentId)}/results`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        [ADMIN_HEADER]: params.password,
      },
      body: form,
    },
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to upload files."),
    );
  }
  return payload as {
    request: AdminRequestDetail;
    uploadedCount: number;
    emailDelivery?: EmailDeliveryResult;
  };
}

export async function deleteAdminResultFile(params: {
  password: string;
  documentId: string;
  fileId: number;
  locale: "ko" | "en";
}): Promise<{ request: AdminRequestDetail }> {
  const res = await fetch(
    `${resolveAdminBaseUrl()}/${encodeURIComponent(params.documentId)}/results/${params.fileId}?locale=${params.locale}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        [ADMIN_HEADER]: params.password,
      },
    },
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to delete file."),
    );
  }
  return payload as { request: AdminRequestDetail };
}

export async function resetRequesterPassword(params: {
  password: string;
  documentId: string;
  locale: "ko" | "en";
}): Promise<{
  request: AdminRequestDetail;
  email: string;
  emailDelivery: EmailDeliveryResult;
}> {
  const res = await fetch(
    `${resolveAdminBaseUrl()}/${encodeURIComponent(params.documentId)}/reset-password`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [ADMIN_HEADER]: params.password,
      },
      body: JSON.stringify({ locale: params.locale }),
    },
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to reset password."),
    );
  }
  return payload as {
    request: AdminRequestDetail;
    email: string;
    emailDelivery: EmailDeliveryResult;
  };
}

export async function downloadAdminFile(params: {
  password: string;
  documentId: string;
  fileId: number;
  fallbackName: string;
  locale: "ko" | "en";
}): Promise<void> {
  const res = await fetch(
    `${resolveAdminBaseUrl()}/${encodeURIComponent(params.documentId)}/files/${params.fileId}?locale=${params.locale}`,
    {
      method: "GET",
      headers: {
        [ADMIN_HEADER]: params.password,
      },
    },
  );
  if (!res.ok) {
    const payload = await parseJsonSafe(res);
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to download file."),
    );
  }
  const blob = await res.blob();
  const filename =
    parseDispositionFilename(res.headers.get("Content-Disposition")) ||
    params.fallbackName;
  triggerBrowserDownload(blob, filename);
}

export async function downloadCustomerResultFile(params: {
  statusEndpoint: string;
  receiptNo: string;
  password: string;
  fileId: number;
  fallbackName: string;
  locale: "ko" | "en";
}): Promise<void> {
  const url = `${params.statusEndpoint.replace(/\/$/, "")}/files/${params.fileId}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      receiptNo: params.receiptNo,
      password: params.password,
      locale: params.locale,
    }),
  });
  if (!res.ok) {
    const payload = await parseJsonSafe(res);
    throw new AdminApiError(
      res.status,
      extractMessage(payload, "Failed to download file."),
    );
  }
  const blob = await res.blob();
  const filename =
    parseDispositionFilename(res.headers.get("Content-Disposition")) ||
    params.fallbackName;
  triggerBrowserDownload(blob, filename);
}

export function formatFileSizeKb(sizeKb: number): string {
  if (!Number.isFinite(sizeKb) || sizeKb <= 0) return "0 KB";
  if (sizeKb >= 1024) {
    return `${(sizeKb / 1024).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(sizeKb))} KB`;
}

function parseDispositionFilename(header: string | null): string | null {
  if (!header) return null;
  const utf8Match = header.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const asciiMatch = header.match(/filename="([^"]+)"/i);
  return asciiMatch?.[1] ?? null;
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
