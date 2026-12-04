import axios from "axios";

type ApiValidationDetail = {
  loc?: unknown[];
  msg?: string;
};

export function getApiErrorMessage(
  error: unknown,
  fallback = "The request could not be completed. Please try again.",
): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback;
  }

  const detail: unknown = error.response?.data?.detail;
  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    const firstDetail = detail[0] as ApiValidationDetail | undefined;
    if (firstDetail?.msg) {
      const field = firstDetail.loc?.at(-1);
      return typeof field === "string"
        ? `${field}: ${firstDetail.msg}`
        : firstDetail.msg;
    }
  }

  return error.message || fallback;
}
