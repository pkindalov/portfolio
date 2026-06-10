import { describe, it, expect, vi, afterEach } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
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

describe("HobbyCard — achievement detail modal", () => {
  const achievementWithDetail = {
    title: "Yambol Tournament",
    date: "28.12.2025",
    detail: {
      images: [{ src: "tournament.jpg", alt: "Tournament photo" }],
      videoUrl: "/videos/tournament.mp4",
      links: [{ label: "Full Article", href: "https://example.com", external: true }],
    },
  };

  afterEach(() => {
    document.body.style.overflow = "";
    document.body.classList.remove("no-scroll");
  });

  const mountWithDetail = (achievements = [achievementWithDetail]) =>
    mount(HobbyCard, { props: { ...base, achievements }, attachTo: document.body });

  it("achievement with detail gets clickable class", () => {
    const wrapper = mountWithDetail();
    expect(wrapper.find(".achievement-item").classes()).toContain("achievement-item--clickable");
    wrapper.unmount();
  });

  it("achievement without detail does not get clickable class", () => {
    const wrapper = mountCard();
    expect(wrapper.find(".achievement-item").classes()).not.toContain("achievement-item--clickable");
  });

  it("achievement with detail shows chevron arrow", () => {
    const wrapper = mountWithDetail();
    expect(wrapper.find(".achievement-arrow").exists()).toBe(true);
    wrapper.unmount();
  });

  it("achievement without detail does not show chevron arrow", () => {
    const wrapper = mountCard();
    expect(wrapper.find(".achievement-arrow").exists()).toBe(false);
  });

  it("clicking achievement with detail opens the modal", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    expect(document.querySelector(".achievement-overlay")).not.toBeNull();
    wrapper.unmount();
  });

  it("clicking achievement without detail does not open the modal", async () => {
    const wrapper = mountCard();
    await wrapper.find(".achievement-item").trigger("click");
    await nextTick();
    expect(document.querySelector(".achievement-overlay")).toBeNull();
  });

  it("opening modal locks body scroll", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    expect(document.body.classList.contains("no-scroll")).toBe(true);
    wrapper.unmount();
  });

  it("modal shows the achievement title and date", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    const modal = document.querySelector(".achievement-modal");
    expect(modal.querySelector("h3").textContent).toBe("Yambol Tournament");
    expect(modal.querySelector(".achievement-modal-date").textContent).toBe("28.12.2025");
    wrapper.unmount();
  });

  it("modal shows images with correct src and alt", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    const img = document.querySelector(".achievement-modal-img");
    expect(img).not.toBeNull();
    expect(img.getAttribute("src")).toBe("tournament.jpg");
    expect(img.getAttribute("alt")).toBe("Tournament photo");
    wrapper.unmount();
  });

  it("modal shows video with correct src and preload=metadata", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    const video = document.querySelector(".achievement-modal-video");
    expect(video).not.toBeNull();
    expect(video.getAttribute("src")).toBe("/videos/tournament.mp4");
    expect(video.getAttribute("preload")).toBe("metadata");
    wrapper.unmount();
  });

  it("modal shows link with correct href, target and label", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    const link = document.querySelector(".achievement-modal-link");
    expect(link).not.toBeNull();
    expect(link.getAttribute("href")).toBe("https://example.com");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.textContent.trim()).toContain("Full Article");
    wrapper.unmount();
  });

  it("modal non-external link does not set target=_blank", async () => {
    const internalLink = {
      ...achievementWithDetail,
      detail: { ...achievementWithDetail.detail, links: [{ label: "Page", href: "/page", external: false }] },
    };
    const wrapper = mountWithDetail([internalLink]);
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    const link = document.querySelector(".achievement-modal-link");
    expect(link.getAttribute("target")).toBeNull();
    wrapper.unmount();
  });

  it("close button dismisses the modal and restores body scroll", async () => {
    const wrapper = mountWithDetail();
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    document.querySelector(".achievement-modal-close").click();
    await nextTick();
    expect(document.querySelector(".achievement-overlay")).toBeNull();
    expect(document.body.classList.contains("no-scroll")).toBe(false);
    wrapper.unmount();
  });

  it("modal does not show images section when images array is empty", async () => {
    const noImages = { ...achievementWithDetail, detail: { ...achievementWithDetail.detail, images: [] } };
    const wrapper = mountWithDetail([noImages]);
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    expect(document.querySelector(".achievement-modal-images")).toBeNull();
    wrapper.unmount();
  });

  it("modal does not show video when videoUrl is absent", async () => {
    const noVideo = { ...achievementWithDetail, detail: { ...achievementWithDetail.detail, videoUrl: "" } };
    const wrapper = mountWithDetail([noVideo]);
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    expect(document.querySelector(".achievement-modal-video")).toBeNull();
    wrapper.unmount();
  });

  it("modal does not show links section when links array is empty", async () => {
    const noLinks = { ...achievementWithDetail, detail: { ...achievementWithDetail.detail, links: [] } };
    const wrapper = mountWithDetail([noLinks]);
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    expect(document.querySelector(".achievement-modal-links")).toBeNull();
    wrapper.unmount();
  });

  it("modal with empty detail object opens but renders no image, video, or links sections", async () => {
    const emptyDetail = { title: "Empty detail", date: "2025", detail: {} };
    const wrapper = mountWithDetail([emptyDetail]);
    await wrapper.find(".achievement-item--clickable").trigger("click");
    await nextTick();
    expect(document.querySelector(".achievement-overlay")).not.toBeNull();
    expect(document.querySelector(".achievement-modal-images")).toBeNull();
    expect(document.querySelector(".achievement-modal-video")).toBeNull();
    expect(document.querySelector(".achievement-modal-links")).toBeNull();
    wrapper.unmount();
  });
});
