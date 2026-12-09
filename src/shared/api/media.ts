import { API_URL } from "@/shared/config/env";
const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="100%" height="100%" fill="#E7E0D2"/>' +
      '<text x="50%" y="50%" fill="#5B5850" font-family="sans-serif" font-size="28" text-anchor="middle">Нет фото</text></svg>',
  );
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return PLACEHOLDER;
  return url.startsWith("/uploads/") ? `${API_URL}${url}` : url;
}
