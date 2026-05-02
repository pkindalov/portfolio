import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import HobbyCard from "@/features/beyond-code/components/HobbyCard.vue";

const base = {
  title: "Photography",
  imgSrc: "photo.jpg",
  imgAlt: "Photo hobby",
  skill: "Intermediate",
  startedYear: 2018,
  description: "I love taking photos.",
  tags: ["Nature", "Travel"],
  achievements: [{ title: "100 photos", date: "2023" }],
  galleryCount: 5,
  externalLinks: [],
};

const mountCard = (props = base) => mount(HobbyCard, { props });

describe("HobbyCard — rendering", () => {
  it("renders the title", () => {
    const wrapper = mountCard();
    expect(wrapper.find("h3.card-title").text()).toBe("Photography");
  });

  it("renders the image with correct src and alt", () => {
    const wrapper = mountCard();
    const img = wrapper.find("img");
    expect(img.attributes("src")).toBe("photo.jpg");
    expect(img.attributes("alt")).toBe("Photo hobby");
  });

  it("renders the skill badge when skill prop is set", () => {
    const wrapper = mountCard();
    expect(wrapper.find(".skill-badge").text()).toBe("Intermediate");
  });

  it("does not render skill badge when skill prop is empty", () => {
    const wrapper = mountCard({ ...base, skill: "" });
    expect(wrapper.find(".skill-badge").exists()).toBe(false);
  });

  it("renders started year in card meta", () => {
    const wrapper = mountCard();
    expect(wrapper.find(".card-meta span").text()).toBe("Started in 2018");
  });

  it("does not render card-meta when startedYear is empty", () => {
    const wrapper = mountCard({ ...base, startedYear: "" });
    expect(wrapper.find(".card-meta").exists()).toBe(false);
  });

  it("renders the description", () => {
    const wrapper = mountCard();
    expect(wrapper.find(".card-description").text()).toBe("I love taking photos.");
  });

  it("does not render description when it is empty", () => {
    const wrapper = mountCard({ ...base, description: "" });
    expect(wrapper.find(".card-description").exists()).toBe(false);
  });

  it("renders each tag", () => {
    const wrapper = mountCard();
    const tags = wrapper.findAll(".tag");
    expect(tags.length).toBe(2);
    expect(tags[0].text()).toBe("Nature");
    expect(tags[1].text()).toBe("Travel");
  });

  it("renders no tags when tags array is empty", () => {
    const wrapper = mountCard({ ...base, tags: [] });
    expect(wrapper.findAll(".tag").length).toBe(0);
  });
});

describe("HobbyCard — achievements", () => {
  it("renders achievement title and date", () => {
    const wrapper = mountCard();
    expect(wrapper.find(".achievement-title").text()).toBe("100 photos");
    expect(wrapper.find(".achievement-date").text()).toBe("(2023)");
  });

  it("renders no achievements block when achievements array is empty", () => {
    const wrapper = mountCard({ ...base, achievements: [] });
    expect(wrapper.find(".achievement-item").exists()).toBe(false);
  });

  it("does not render achievement-date when date is absent", () => {
    const wrapper = mountCard({
      ...base,
      achievements: [{ title: "No date achievement" }],
    });
    expect(wrapper.find(".achievement-date").exists()).toBe(false);
  });

  it("renders all achievement items when multiple achievements are given", () => {
    const wrapper = mountCard({
      ...base,
      achievements: [
        { title: "First", date: "2022" },
        { title: "Second", date: "2023" },
        { title: "Third" },
      ],
    });
    expect(wrapper.findAll(".achievement-item").length).toBe(3);
  });

  it("renders custom achievements slot in place of the default list", () => {
    const wrapper = mount(HobbyCard, {
      props: base,
      slots: { achievements: "<div class='custom-achievements'>Custom</div>" },
    });
    expect(wrapper.find(".custom-achievements").exists()).toBe(true);
    expect(wrapper.find(".achievement-item").exists()).toBe(false);
  });
});

describe("HobbyCard — actions slot (default)", () => {
  it("renders gallery button with count when galleryCount > 0", () => {
    const wrapper = mountCard();
    expect(wrapper.find("button.gallery-btn").text()).toContain("Gallery (5)");
  });

  it("does not render gallery button when galleryCount is 0", () => {
    const wrapper = mountCard({ ...base, galleryCount: 0 });
    expect(wrapper.find("button.gallery-btn").exists()).toBe(false);
  });

  it("renders external links with correct href and target", () => {
    const wrapper = mountCard({
      ...base,
      galleryCount: 0,
      externalLinks: [{ label: "My Profile", href: "https://example.com", external: true }],
    });
    const link = wrapper.find("a.external-link");
    expect(link.exists()).toBe(true);
    expect(link.attributes("href")).toBe("https://example.com");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.text()).toContain("My Profile");
  });

  it("does not set target=_blank for non-external links", () => {
    const wrapper = mountCard({
      ...base,
      galleryCount: 0,
      externalLinks: [{ label: "Internal", href: "/page", external: false }],
    });
    expect(wrapper.find("a.external-link").attributes("target")).toBeUndefined();
  });

  it("sets rel='noreferrer' on all external links", () => {
    const wrapper = mountCard({
      ...base,
      galleryCount: 0,
      externalLinks: [{ label: "Profile", href: "https://example.com", external: true }],
    });
    expect(wrapper.find("a.external-link").attributes("rel")).toBe("noreferrer");
  });

  it("renders all external links when multiple are provided", () => {
    const wrapper = mountCard({
      ...base,
      galleryCount: 0,
      externalLinks: [
        { label: "Link A", href: "https://a.com", external: true },
        { label: "Link B", href: "https://b.com", external: false },
      ],
    });
    expect(wrapper.findAll("a.external-link").length).toBe(2);
  });
});

describe("HobbyCard — events", () => {
  it("emits open-gallery when gallery button is clicked", async () => {
    const wrapper = mountCard();
    await wrapper.find("button.gallery-btn").trigger("click");
    expect(wrapper.emitted("open-gallery")).toBeTruthy();
    expect(wrapper.emitted("open-gallery").length).toBe(1);
  });
});

describe("HobbyCard — actions slot (custom)", () => {
  it("renders custom slot content in place of default actions", () => {
    const wrapper = mount(HobbyCard, {
      props: base,
      slots: { actions: "<button class='custom-btn'>Custom</button>" },
    });
    expect(wrapper.find("button.custom-btn").exists()).toBe(true);
    expect(wrapper.find("button.gallery-btn").exists()).toBe(false);
  });
});
