import type { TestRequestStatusKey } from "./equipment";

export type TestRequestAdminCopy = {
  pageTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  breadcrumb: string;
  adminOnlyTitle: string;
  adminOnlyDescription: string;
  adminPasswordPlaceholder: string;
  unlock: string;
  unlocking: string;
  lock: string;
  passwordRequired: string;
  incorrectPassword: string;
  rateLimited: string;
  fetchError: string;
  consoleTitle: string;
  consoleSubtitle: string;
  refresh: string;
  kpiTotal: string;
  allStatuses: string;
  searchPlaceholder: string;
  sortLabel: string;
  sortOptions: {
    newest: string;
    oldest: string;
    desired_asc: string;
    desired_desc: string;
    updated_desc: string;
  };
  columns: {
    receiptNo: string;
    status: string;
    company: string;
    sample: string;
    receivedDate: string;
    completionDate: string;
    results: string;
    action: string;
  };
  desiredPrefix: string;
  confirmedPrefix: string;
  completedPrefix: string;
  equipmentCount: (count: number) => string;
  resultCount: (count: number) => string;
  manage: string;
  loading: string;
  emptyList: string;
  page: string;
  prev: string;
  next: string;
  totalResults: (count: number) => string;
  statuses: Record<TestRequestStatusKey, string>;
  drawer: {
    close: string;
    loading: string;
    loadError: string;
    statusScheduleTitle: string;
    statusLabel: string;
    sampleReceivedDate: string;
    desiredCompletionDateRef: string;
    confirmedCompletionDate: string;
    completedDate: string;
    clearDate: string;
    notifyRequester: string;
    saveChanges: string;
    saving: string;
    savedSuccess: string;
    savedWithEmail: string;
    savedEmailSkipped: string;
    savedEmailFailed: string;
    resultsTitle: string;
    resultsHint: string;
    selectFiles: string;
    uploadFiles: string;
    uploading: string;
    selectedFilesCount: (count: number) => string;
    uploadedSuccess: (count: number) => string;
    noResultsYet: string;
    download: string;
    downloading: string;
    delete: string;
    confirmDeleteFile: (name: string) => string;
    deletedSuccess: string;
    downloadError: string;
    requestInfoTitle: string;
    equipmentsTitle: string;
    sampleTitle: string;
    sampleName: string;
    sampleQuantity: string;
    sampleSpecs: string;
    reportTitle: string;
    receptionType: string;
    purpose: string;
    purposeDetail: string;
    analysisPurpose: string;
    copyCount: string;
    receiveMethod: string;
    shippingInfo: string;
    sampleHandling: string;
    additionalAnalysis: string;
    clientTitle: string;
    companyName: string;
    businessNumber: string;
    contactName: string;
    phone: string;
    email: string;
    address: string;
    remarks: string;
    attachmentsTitle: string;
    businessRegFile: string;
    applicationFiles: string;
    noAttachments: string;
    accessTitle: string;
    accessDescription: string;
    resetPasswordBtn: string;
    resetPasswordConfirm: string;
    resettingPassword: string;
    resetPasswordSuccess: (email: string) => string;
    resetPasswordSkipped: (email: string) => string;
    resetPasswordFailed: string;
    historyTitle: string;
    historyEmpty: string;
    historyActions: {
      created: string;
      status_changed: string;
      schedule_updated: string;
      results_uploaded: string;
      result_deleted: string;
      password_reset: string;
    };
    yes: string;
    no: string;
    empty: string;
    purposes: Record<string, string>;
    receiveMethods: Record<string, string>;
    sampleHandlings: Record<string, string>;
  };
};

const ko: TestRequestAdminCopy = {
  pageTitle: "시험 접수 관리 | SUMAN",
  heroTitle: "시험센터",
  heroSubtitle: "시험 접수 관리",
  breadcrumb: "시험센터 > 시험 접수 관리",
  adminOnlyTitle: "시험센터 관리자 전용",
  adminOnlyDescription:
    "관리자 비밀번호를 입력하면 시험 접수 목록 조회, 상태 변경 및 결과 파일 업로드 기능을 사용할 수 있습니다.",
  adminPasswordPlaceholder: "관리자 비밀번호",
  unlock: "잠금 해제",
  unlocking: "확인 중...",
  lock: "잠금",
  passwordRequired: "비밀번호를 입력해 주세요.",
  incorrectPassword: "비밀번호가 올바르지 않습니다.",
  rateLimited: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
  fetchError: "시험 접수 목록을 불러오지 못했습니다.",
  consoleTitle: "시험 접수 관리 대시보드",
  consoleSubtitle:
    "접수된 시험 의뢰를 조회하고 진행 상태, 일정, 시험 결과 파일 및 조회 비밀번호를 관리합니다.",
  refresh: "새로고침",
  kpiTotal: "전체 접수",
  allStatuses: "전체",
  searchPlaceholder: "접수번호, 업체명, 담당자, 시료명 검색...",
  sortLabel: "정렬",
  sortOptions: {
    newest: "최신 접수순",
    oldest: "오래된 접수순",
    desired_asc: "희망 완료일 빠른순",
    desired_desc: "희망 완료일 늦은순",
    updated_desc: "최근 수정순",
  },
  columns: {
    receiptNo: "접수번호",
    status: "상태",
    company: "의뢰업체 / 담당자",
    sample: "시료 / 시험 항목",
    receivedDate: "접수일",
    completionDate: "완료 일정",
    results: "결과 파일",
    action: "관리",
  },
  desiredPrefix: "희망",
  confirmedPrefix: "확정",
  completedPrefix: "완료",
  equipmentCount: (count: number) => `항목 ${count}건`,
  resultCount: (count: number) => `${count}개`,
  manage: "상세 관리",
  loading: "불러오는 중...",
  emptyList: "조건에 해당하는 시험 접수 내역이 없습니다.",
  page: "페이지",
  prev: "이전",
  next: "다음",
  totalResults: (count: number) => `총 ${count}건`,
  statuses: {
    received: "접수",
    sample_received: "시료 수령",
    in_progress: "시험 중",
    on_hold: "보류",
    completed: "완료",
    cancelled: "취소",
  },
  drawer: {
    close: "닫기",
    loading: "상세 정보를 불러오는 중...",
    loadError: "상세 정보를 불러오지 못했습니다.",
    statusScheduleTitle: "진행 상태 및 일정 관리",
    statusLabel: "진행 상태",
    sampleReceivedDate: "시료 수령일",
    desiredCompletionDateRef: "고객 희망 완료일",
    confirmedCompletionDate: "확정 완료 예정일",
    completedDate: "시험 완료일",
    clearDate: "초기화",
    notifyRequester: "변경 내용을 의뢰인 이메일로 알림 발송",
    saveChanges: "상태 및 일정 저장",
    saving: "저장 중...",
    savedSuccess: "상태 및 일정이 저장되었습니다.",
    savedWithEmail: "저장되었으며 의뢰인에게 안내 메일이 발송되었습니다.",
    savedEmailSkipped:
      "저장되었습니다. (SMTP 미설정으로 메일은 서버 로그에 기록되었습니다.)",
    savedEmailFailed: "저장되었으나 안내 메일 발송에 실패했습니다.",
    resultsTitle: "시험 결과 파일 관리",
    resultsHint:
      "PDF, 오피스 문서, HWP/HWPX, CSV, 이미지, ZIP · 최대 10개 · 개당 20MB 이하 (업로드 시 고객 진행 조회 페이지에서 다운로드 가능)",
    selectFiles: "결과 파일 선택",
    uploadFiles: "결과 파일 업로드",
    uploading: "업로드 중...",
    selectedFilesCount: (count: number) => `${count}개 파일 선택됨`,
    uploadedSuccess: (count: number) => `${count}개의 결과 파일이 업로드되었습니다.`,
    noResultsYet: "아직 업로드된 시험 결과 파일이 없습니다.",
    download: "다운로드",
    downloading: "다운로드 중...",
    delete: "삭제",
    confirmDeleteFile: (name: string) =>
      `결과 파일 "${name}"을(를) 영구적으로 삭제하시겠습니까?`,
    deletedSuccess: "결과 파일이 삭제되었습니다.",
    downloadError: "파일을 다운로드하지 못했습니다.",
    requestInfoTitle: "접수 상세 정보",
    equipmentsTitle: "선택 시험 항목",
    sampleTitle: "시료 정보",
    sampleName: "시료명",
    sampleQuantity: "시료수",
    sampleSpecs: "시료 사양",
    reportTitle: "성적서 및 처리 정보",
    receptionType: "접수 구분",
    purpose: "성적서 용도",
    purposeDetail: "제출처",
    analysisPurpose: "분석 용도",
    copyCount: "발급매수",
    receiveMethod: "수령방법",
    shippingInfo: "우편 수령 정보",
    sampleHandling: "시험 후 시료 처리",
    additionalAnalysis: "추가 분석 요구사항",
    clientTitle: "의뢰업체 정보",
    companyName: "업체명",
    businessNumber: "사업자등록번호",
    contactName: "담당자명",
    phone: "연락처",
    email: "이메일",
    address: "주소",
    remarks: "비고",
    attachmentsTitle: "의뢰인 첨부파일",
    businessRegFile: "사업자등록증",
    applicationFiles: "신청서 첨부파일",
    noAttachments: "첨부된 파일이 없습니다.",
    accessTitle: "조회 비밀번호 재발급",
    accessDescription:
      "의뢰인이 접수 확인 메일의 비밀번호를 분실한 경우 새 8자리 비밀번호를 생성하여 의뢰인 이메일로 재발송합니다. 기존 비밀번호는 즉시 무효화됩니다.",
    resetPasswordBtn: "조회 비밀번호 재발급 및 메일 발송",
    resetPasswordConfirm:
      "새 비밀번호를 생성하고 의뢰인 이메일로 발송하시겠습니까? 기존 비밀번호는 더 이상 사용할 수 없습니다.",
    resettingPassword: "재발급 중...",
    resetPasswordSuccess: (email: string) =>
      `새 비밀번호가 발급되어 ${email}(으)로 발송되었습니다.`,
    resetPasswordSkipped: (email: string) =>
      `새 비밀번호가 발급되었습니다. (SMTP 미설정으로 ${email} 대상 메일이 서버 로그에 기록되었습니다.)`,
    resetPasswordFailed:
      "비밀번호는 변경되었으나 메일 발송에 실패했습니다. SMTP 설정을 확인해 주세요.",
    historyTitle: "상태 변경 및 작업 이력",
    historyEmpty: "기록된 이력이 없습니다.",
    historyActions: {
      created: "시험 접수 생성",
      status_changed: "진행 상태 변경",
      schedule_updated: "일정 업데이트",
      results_uploaded: "결과 파일 업로드",
      result_deleted: "결과 파일 삭제",
      password_reset: "조회 비밀번호 재발급",
    },
    yes: "있음",
    no: "없음",
    empty: "-",
    purposes: {
      reference: "참고용",
      quality: "품질관리",
      customer: "거래처제출",
      other: "기타",
    },
    receiveMethods: {
      visit: "방문",
      mail: "우편",
      email: "이메일",
    },
    sampleHandlings: {
      dispose: "폐기",
      return: "반환",
    },
  },
};

const en: TestRequestAdminCopy = {
  pageTitle: "Test Request Admin | SUMAN",
  heroTitle: "Test Center",
  heroSubtitle: "Test Request Management",
  breadcrumb: "Test Center > Test Request Management",
  adminOnlyTitle: "Test Center Admin Only",
  adminOnlyDescription:
    "Enter the admin password to view test requests, update statuses and schedules, and upload result files.",
  adminPasswordPlaceholder: "Admin password",
  unlock: "Unlock",
  unlocking: "Verifying...",
  lock: "Lock",
  passwordRequired: "Password required.",
  incorrectPassword: "Incorrect password.",
  rateLimited: "Too many requests. Please try again shortly.",
  fetchError: "Failed to load test requests.",
  consoleTitle: "Test Request Management",
  consoleSubtitle:
    "Review incoming test requests, manage workflow stages and schedules, upload test results, and re-issue lookup passwords.",
  refresh: "Refresh",
  kpiTotal: "Total",
  allStatuses: "All",
  searchPlaceholder: "Search receipt no., company, contact, sample...",
  sortLabel: "Sort",
  sortOptions: {
    newest: "Newest first",
    oldest: "Oldest first",
    desired_asc: "Desired date (earliest)",
    desired_desc: "Desired date (latest)",
    updated_desc: "Recently updated",
  },
  columns: {
    receiptNo: "Receipt No.",
    status: "Status",
    company: "Company / Contact",
    sample: "Sample / Tests",
    receivedDate: "Received",
    completionDate: "Schedule",
    results: "Results",
    action: "Action",
  },
  desiredPrefix: "Desired",
  confirmedPrefix: "Confirmed",
  completedPrefix: "Done",
  equipmentCount: (count: number) => `${count} test(s)`,
  resultCount: (count: number) => `${count} file(s)`,
  manage: "Manage",
  loading: "Loading...",
  emptyList: "No test requests match the current filter.",
  page: "Page",
  prev: "Previous",
  next: "Next",
  totalResults: (count: number) => `${count} total`,
  statuses: {
    received: "Received",
    sample_received: "Sample received",
    in_progress: "In progress",
    on_hold: "On hold",
    completed: "Completed",
    cancelled: "Cancelled",
  },
  drawer: {
    close: "Close",
    loading: "Loading request details...",
    loadError: "Failed to load request details.",
    statusScheduleTitle: "Status & Schedule",
    statusLabel: "Workflow status",
    sampleReceivedDate: "Sample received date",
    desiredCompletionDateRef: "Client desired date",
    confirmedCompletionDate: "Confirmed completion date",
    completedDate: "Actual completed date",
    clearDate: "Clear",
    notifyRequester: "Notify requester by email",
    saveChanges: "Save status & schedule",
    saving: "Saving...",
    savedSuccess: "Status and schedule saved.",
    savedWithEmail: "Saved and notification email sent to requester.",
    savedEmailSkipped:
      "Saved. (SMTP is not configured, so the email was logged on the server.)",
    savedEmailFailed: "Saved, but sending the notification email failed.",
    resultsTitle: "Test Result Files",
    resultsHint:
      "PDF, Office, HWP/HWPX, CSV, images, ZIP · Up to 10 files · Max 20MB each (visible for download on /test-center/status)",
    selectFiles: "Select files",
    uploadFiles: "Upload results",
    uploading: "Uploading...",
    selectedFilesCount: (count: number) => `${count} file(s) selected`,
    uploadedSuccess: (count: number) => `${count} result file(s) uploaded.`,
    noResultsYet: "No result files uploaded yet.",
    download: "Download",
    downloading: "Downloading...",
    delete: "Delete",
    confirmDeleteFile: (name: string) =>
      `Permanently delete result file "${name}"?`,
    deletedSuccess: "Result file deleted.",
    downloadError: "Failed to download the file.",
    requestInfoTitle: "Request Details",
    equipmentsTitle: "Selected Test Items",
    sampleTitle: "Sample Information",
    sampleName: "Sample name",
    sampleQuantity: "Quantity",
    sampleSpecs: "Specifications",
    reportTitle: "Report & Delivery",
    receptionType: "Reception type",
    purpose: "Report purpose",
    purposeDetail: "Submission recipient",
    analysisPurpose: "Analysis purpose",
    copyCount: "Copies",
    receiveMethod: "Delivery method",
    shippingInfo: "Mail shipping details",
    sampleHandling: "Sample handling",
    additionalAnalysis: "Additional analysis",
    clientTitle: "Client Information",
    companyName: "Company name",
    businessNumber: "Business registration no.",
    contactName: "Contact name",
    phone: "Phone",
    email: "Email",
    address: "Address",
    remarks: "Remarks",
    attachmentsTitle: "Client Attachments",
    businessRegFile: "Business registration certificate",
    applicationFiles: "Application attachments",
    noAttachments: "No files attached.",
    accessTitle: "Re-issue Lookup Password",
    accessDescription:
      "Generate a new 8-character lookup password and email it to the client if they lost the original confirmation email. The previous password stops working immediately.",
    resetPasswordBtn: "Re-issue password & email client",
    resetPasswordConfirm:
      "Generate a new password and send it to the client's email? The previous password will immediately become invalid.",
    resettingPassword: "Re-issuing...",
    resetPasswordSuccess: (email: string) =>
      `A new password was generated and emailed to ${email}.`,
    resetPasswordSkipped: (email: string) =>
      `A new password was generated. (SMTP is not configured; email for ${email} was logged on the server.)`,
    resetPasswordFailed:
      "The password was rotated, but email delivery failed. Please check SMTP settings.",
    historyTitle: "Status & Activity Timeline",
    historyEmpty: "No activity recorded yet.",
    historyActions: {
      created: "Request received",
      status_changed: "Status changed",
      schedule_updated: "Schedule updated",
      results_uploaded: "Result files uploaded",
      result_deleted: "Result file deleted",
      password_reset: "Lookup password re-issued",
    },
    yes: "Yes",
    no: "No",
    empty: "-",
    purposes: {
      reference: "Reference",
      quality: "Quality control",
      customer: "Customer submission",
      other: "Other",
    },
    receiveMethods: {
      visit: "Visit",
      mail: "Mail",
      email: "Email",
    },
    sampleHandlings: {
      dispose: "Dispose",
      return: "Return",
    },
  },
};

export const testRequestAdminCopy = { ko, en };
