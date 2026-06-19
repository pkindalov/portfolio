export const stripPreCodeTagsKeepContent = s => s.replace(/<\/?(?:pre|code)\b[^>]*>/gi, '');

export const isPresent = (v) => typeof v === "string" && v.trim().length > 0;
export const hasMinLength = (v, n) => isPresent(v) && v.trim().length >= n;

export const sanitizeFileName = function(originalName) {
  if (!originalName) return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const extMatch = originalName.match(/(\.[^.]*)$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : "";
  const base = originalName.replace(/(\.[^.]*)$/, "");
  const cleaned = base
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/(^-|-$)/g, "")
    .toLowerCase() || "file";
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${rand}_${cleaned}${ext}`;
};

export const extractStoragePath = function(publicUrl, bucket) {
  if (!publicUrl) return null;
  try {
    const u = new URL(publicUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const pubIdx = parts.indexOf("public");
    if (pubIdx !== -1 && parts[pubIdx + 1] === bucket) {
      return decodeURIComponent(parts.slice(pubIdx + 2).join("/"));
    }
    const bucketIdx = parts.indexOf(bucket);
    if (bucketIdx !== -1) {
      return decodeURIComponent(parts.slice(bucketIdx + 1).join("/"));
    }
    return null;
  } catch {
    return null;
  }
};