export const stripPreCodeTagsKeepContent = function (s) { return s.replace(/<\/?(?:pre|code)\b[^>]*>/gi, ''); };

export const isPresent = function (v) { return typeof v === "string" && v.trim().length > 0; };
export const hasMinLength = function (v, n) { return isPresent(v) && v.trim().length >= n; };

// prettier-ignore
export const transliterateCyrillic = function(str) {
  const cyrillicMap = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht",
    ъ: "a", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  if (!str) return "";
  return str.replace(/[А-Яа-яЁё]/g, (ch) => cyrillicMap[ch.toLowerCase()] ?? "");
};

export const sanitizeFileName = function(originalName) {
  if (!originalName) return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const extMatch = originalName.match(/(\.[^.]*)$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : "";
  const base = originalName.replace(/(\.[^.]*)$/, "");
  const cleaned = transliterateCyrillic(base)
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