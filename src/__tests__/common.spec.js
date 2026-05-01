import { describe, it, expect } from "vitest";
import { stripPreCodeTagsKeepContent } from "@/shared/utils/common";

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
});
