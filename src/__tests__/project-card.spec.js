import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import ProjectCard from "@/features/projects/components/ProjectCard.vue";

vi.mock("@/assets/images/projects_default.webp", () => ({ default: "default.webp" }));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", component: { template: "<div />" } },
    { path: "/projects", component: { template: "<div />" } },
    { path: "/projects/:id", component: { template: "<div />" } },
  ],
});

const base = {
  id: 42,
  title: "Awesome Project",
  alt: "Project screenshot",
  img: "project.jpg",
  tags: ["Vue", "Tailwind"],
  description: "Short description.",
};

const mountCard = (props = base) =>
  mount(ProjectCard, { props, global: { plugins: [router] } });

// ─── Rendering ───────────────────────────────────────────────────────────────

describe("ProjectCard — rendering", () => {
  it("renders the project title", () => {
    const wrapper = mountCard();
    expect(wrapper.find("h3.project-title").text()).toBe("Awesome Project");
  });

  it("renders the project image with the given src", () => {
    const wrapper = mountCard();
    expect(wrapper.find("img").attributes("src")).toBe("project.jpg");
  });

  it("uses the alt prop for the image alt text", () => {
    const wrapper = mountCard();
    expect(wrapper.find("img").attributes("alt")).toBe("Project screenshot");
  });

  it("falls back to title for alt when alt prop is omitted", () => {
    const wrapper = mountCard({ ...base, alt: undefined });
    expect(wrapper.find("img").attributes("alt")).toBe("Awesome Project");
  });

  it("renders a Tag for each entry in tags", () => {
    const wrapper = mountCard();
    const tags = wrapper.findAll(".tag");
    expect(tags.length).toBe(2);
    expect(tags[0].text()).toBe("Vue");
    expect(tags[1].text()).toBe("Tailwind");
  });

  it("renders no tags when the tags array is empty", () => {
    const wrapper = mountCard({ ...base, tags: [] });
    expect(wrapper.findAll(".tag").length).toBe(0);
  });

  it("each tag links to /projects with the correct tag query param", () => {
    const wrapper = mountCard();
    const tagLinks = wrapper.findAll("a.tag");
    expect(tagLinks[0].attributes("href")).toBe("/projects?page=1&tag=Vue");
    expect(tagLinks[1].attributes("href")).toBe("/projects?page=1&tag=Tailwind");
  });

  it("renders the Read More link pointing to /projects/:id", () => {
    const wrapper = mountCard();
    const link = wrapper.find("a.view-btn");
    expect(link.exists()).toBe(true);
    expect(link.attributes("href")).toBe("/projects/42");
  });

  it("Read More link has accessible aria-label", () => {
    const wrapper = mountCard();
    expect(wrapper.find("a.view-btn").attributes("aria-label")).toBe(
      "Read more about Awesome Project"
    );
  });
});

// ─── Description truncation ──────────────────────────────────────────────────

describe("ProjectCard — description truncation", () => {
  const longDesc = "word ".repeat(60); // ~300 chars, exceeds 220 limit

  it("shows truncated preview with '...' for long descriptions", () => {
    const wrapper = mountCard({ ...base, description: longDesc });
    expect(wrapper.find(".preview-text").text()).toContain("...");
  });

  it("truncated text does not exceed 220 visible chars (before the ellipsis)", () => {
    const wrapper = mountCard({ ...base, description: longDesc });
    const text = wrapper.find(".preview-text").text();
    const withoutEllipsis = text.replace("...", "").trim();
    expect(withoutEllipsis.length).toBeLessThanOrEqual(220);
  });

  it("shows full text when description is short enough", () => {
    const wrapper = mountCard({ ...base, description: "Short." });
    expect(wrapper.find(".preview-text").text()).toBe("Short.");
  });

  it("strips HTML tags from description for the preview", () => {
    const wrapper = mountCard({ ...base, description: "<p>Plain text</p>" });
    expect(wrapper.find(".preview-text").text()).toBe("Plain text");
  });
});

// ─── Fallback image ───────────────────────────────────────────────────────────

describe("ProjectCard — fallback image", () => {
  it("uses the default image when img prop is not provided", () => {
    const wrapper = mountCard({ ...base, img: undefined });
    expect(wrapper.find("img").attributes("src")).toBe("default.webp");
  });
});
