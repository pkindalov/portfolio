import { describe, it, expect } from "vitest";
import {
  stripPreCodeTagsKeepContent,
  isPresent,
  hasMinLength,
  transliterateCyrillic,
  sanitizeFileName,
  extractStoragePath,
} from "@/shared/utils/common";

describe("stripPreCodeTagsKeepContent", () => {
  it("strips <pre> tags and keeps content", () => {
    expect(stripPreCodeTagsKeepContent("<pre>hello</pre>")).toBe("hello");
  });

  it("strips <code> tags and keeps content", () => {
    expect(stripPreCodeTagsKeepContent("<code>world</code>")).toBe("world");
  });

  it("strips nested <pre><code> and keeps inner text", () => {
    expect(stripPreCodeTagsKeepContent("<pre><code>snippet</code></pre>")).toBe("snippet");
  });

  it("strips tags with attributes", () => {
    expect(stripPreCodeTagsKeepContent('<pre class="language-js">code</pre>')).toBe("code");
  });

  it("leaves unrelated HTML intact", () => {
    expect(stripPreCodeTagsKeepContent("<p>paragraph</p>")).toBe("<p>paragraph</p>");
  });

  it("returns empty string unchanged", () => {
    expect(stripPreCodeTagsKeepContent("")).toBe("");
  });

  it("handles plain text with no tags", () => {
    expect(stripPreCodeTagsKeepContent("just text")).toBe("just text");
  });

  it("strips multiple <pre> blocks in one string", () => {
    expect(stripPreCodeTagsKeepContent("<pre>first</pre> and <pre>second</pre>")).toBe("first and second");
  });

  it("is case-insensitive — strips <PRE> and <Code>", () => {
    expect(stripPreCodeTagsKeepContent("<PRE>upper</PRE>")).toBe("upper");
    expect(stripPreCodeTagsKeepContent("<Code>mixed</Code>")).toBe("mixed");
  });

  it("does NOT strip tags that merely start with 'pre' (e.g. <preview>)", () => {
    expect(stripPreCodeTagsKeepContent("<preview>keep</preview>")).toBe("<preview>keep</preview>");
  });

  it("strips inline <code> inside other HTML and leaves surrounding tags", () => {
    expect(stripPreCodeTagsKeepContent("<p>text <code>snippet</code> end</p>")).toBe(
      "<p>text snippet end</p>"
    );
  });
});

describe("isPresent", () => {
  it("returns true for a non-empty string", () => {
    expect(isPresent("hello")).toBe(true);
  });

  it("returns false for an empty string", () => {
    expect(isPresent("")).toBe(false);
  });

  it("returns false for a whitespace-only string", () => {
    expect(isPresent("   ")).toBe(false);
  });

  it("returns false for null", () => {
    expect(isPresent(null)).toBe(false);
  });

  it("returns false for undefined", () => {
    expect(isPresent(undefined)).toBe(false);
  });

  it("returns false for a number", () => {
    expect(isPresent(42)).toBe(false);
  });
});

describe("hasMinLength", () => {
  it("returns true when string meets the minimum length", () => {
    expect(hasMinLength("ab", 2)).toBe(true);
  });

  it("returns true when string exceeds the minimum length", () => {
    expect(hasMinLength("hello", 2)).toBe(true);
  });

  it("returns false when string is shorter than minimum", () => {
    expect(hasMinLength("a", 2)).toBe(false);
  });

  it("returns false for empty string regardless of min", () => {
    expect(hasMinLength("", 1)).toBe(false);
  });

  it("trims before checking length", () => {
    expect(hasMinLength("  a  ", 2)).toBe(false);
    expect(hasMinLength("  ab  ", 2)).toBe(true);
  });

  it("returns false for null", () => {
    expect(hasMinLength(null, 1)).toBe(false);
  });
});

describe("transliterateCyrillic", () => {
  it("converts lowercase Cyrillic to Latin", () => {
    expect(transliterateCyrillic("привет")).toBe("privet");
  });

  it("converts uppercase Cyrillic to lowercase Latin", () => {
    expect(transliterateCyrillic("ПРИВЕТ")).toBe("privet");
  });

  it("leaves Latin characters unchanged", () => {
    expect(transliterateCyrillic("hello")).toBe("hello");
  });

  it("handles mixed Latin and Cyrillic", () => {
    expect(transliterateCyrillic("test тест")).toBe("test test");
  });

  it("returns empty string for empty input", () => {
    expect(transliterateCyrillic("")).toBe("");
  });

  it("returns empty string for falsy input", () => {
    expect(transliterateCyrillic(null)).toBe("");
  });

  it("converts multi-character mappings correctly (щ → sht, ш → sh, ж → zh)", () => {
    expect(transliterateCyrillic("щ")).toBe("sht");
    expect(transliterateCyrillic("ш")).toBe("sh");
    expect(transliterateCyrillic("ж")).toBe("zh");
  });

  it("drops ь (soft sign) from output", () => {
    expect(transliterateCyrillic("мать")).toBe("mat");
  });
});

describe("sanitizeFileName", () => {
  it("returns a timestamp-based name when input is empty", () => {
    const result = sanitizeFileName("");
    expect(result).toMatch(/^\d+_[a-z0-9]+$/);
  });

  it("returns a timestamp-based name when input is null", () => {
    const result = sanitizeFileName(null);
    expect(result).toMatch(/^\d+_[a-z0-9]+$/);
  });

  it("preserves the file extension in lowercase", () => {
    const result = sanitizeFileName("Photo.JPG");
    expect(result).toMatch(/\.jpg$/);
  });

  it("replaces spaces with dashes", () => {
    const result = sanitizeFileName("my file name.png");
    expect(result).toMatch(/my-file-name/);
  });

  it("collapses multiple special characters into a single dash", () => {
    const result = sanitizeFileName("file   name!!.pdf");
    expect(result).toMatch(/file-name/);
  });

  it("transliterates Cyrillic characters", () => {
    const result = sanitizeFileName("привет.png");
    expect(result).toMatch(/privet/);
    expect(result).toMatch(/\.png$/);
  });

  it("produces lowercase output", () => {
    const result = sanitizeFileName("MyFile.PNG");
    expect(result).toBe(result.toLowerCase());
  });

  it("includes a random component so two calls differ", () => {
    const a = sanitizeFileName("file.txt");
    const b = sanitizeFileName("file.txt");
    expect(a).not.toBe(b);
  });
});

describe("extractStoragePath", () => {
  const BUCKET = "project-images";

  it("extracts the path from a /public/<bucket>/ URL", () => {
    const url = `https://abc.supabase.co/storage/v1/object/public/${BUCKET}/folder/image.png`;
    expect(extractStoragePath(url, BUCKET)).toBe("folder/image.png");
  });

  it("extracts the path when bucket name appears without /public/ prefix", () => {
    const url = `https://abc.supabase.co/storage/v1/${BUCKET}/folder/image.png`;
    expect(extractStoragePath(url, BUCKET)).toBe("folder/image.png");
  });

  it("returns null for a URL that does not contain the bucket name", () => {
    const url = "https://abc.supabase.co/storage/v1/object/public/other-bucket/image.png";
    expect(extractStoragePath(url, BUCKET)).toBeNull();
  });

  it("returns null for null input", () => {
    expect(extractStoragePath(null, BUCKET)).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(extractStoragePath("", BUCKET)).toBeNull();
  });

  it("returns null for a completely invalid URL", () => {
    expect(extractStoragePath("not-a-url", BUCKET)).toBeNull();
  });

  it("decodes percent-encoded characters in the path", () => {
    const url = `https://abc.supabase.co/storage/v1/object/public/${BUCKET}/my%20file.png`;
    expect(extractStoragePath(url, BUCKET)).toBe("my file.png");
  });
});
