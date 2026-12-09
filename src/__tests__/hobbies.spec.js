import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { nextTick } from "vue";
import { mount } from "@vue/test-utils";
import Hobbies from "@/features/beyond-code/components/BeyondCodeHobbies.vue";

vi.mock("@/features/beyond-code/data/hobbiesData.js", () => ({
  default: { "digital-art": [{ src: "art1.jpg", alt: "Art 1" }], gaming: [{ src: "game1.jpg", alt: "Game 1" }] },
  cardsData: [
    {
      key: "digital-art",
      title: "Digital Art",
      description: "I create digital art.",
      img: "art.jpg",
      skill: "Intermediate",
      started: 2020,
      tags: ["Design"],
      achievements: [],
      gallery: 3,
      links: [],
    },
    {
      key: "gaming",
      title: "Gaming",
      description: "I play games.",
      img: "game.jpg",
      skill: "Advanced",
      started: 2015,
      tags: ["Fun"],
      achievements: [],
      gallery: 1,
      links: [],
    },
  ],
  hobbyTitles: { "digital-art": "Digital Art", gaming: "Gaming" },
  demoArtworks: [],
  dailyDeviationsData: [
    { title: "Test DD", url: "https://www.deviantart.com/test", localImage: "/test.jpg" },
  ],
}));

vi.mock("@/features/beyond-code/data/latestDeviantArt.js", () => ({
  default: [],
}));

const mockObserve = vi.fn();
class MockIntersectionObserver {
  constructor() {
    this.observe = mockObserve;
    this.unobserve = vi.fn();
    this.disconnect = vi.fn();
  }
}
global.IntersectionObserver = MockIntersectionObserver;

beforeEach(() => {
  mockObserve.mockClear();
});

afterEach(() => {
  document.body.classList.remove("no-scroll");
});

describe("Hobbies — rendering", () => {
  it("renders the hobbies grid container", () => {
    const wrapper = mount(Hobbies);
    expect(wrapper.find(".hobbies-grid").exists()).toBe(true);
  });

  it("renders the hardcoded Digital Art Creation card", () => {
    const wrapper = mount(Hobbies);
    expect(wrapper.text()).toContain("Digital Art Creation");
  });

  it("renders non-digital-art cards from cardsDataFiltered", () => {
    const wrapper = mount(Hobbies);
    expect(wrapper.text()).toContain("Gaming");
  });

  it("renders the gallery modal element", async () => {
    const wrapper = mount(Hobbies, { attachTo: document.body });
    await wrapper.find(".gallery-btn").trigger("click");
    await nextTick();
    expect(document.querySelector("#gallery-modal")).not.toBeNull();
    wrapper.unmount();
  });

  it("renders the image modal element", async () => {
    const wrapper = mount(Hobbies, { attachTo: document.body });
    await wrapper.find(".gallery-btn").trigger("click");
    await nextTick();
    const galleryItem = document.querySelector(".gallery-item");
    galleryItem.click();
    await nextTick();
    expect(document.querySelector("#image-modal")).not.toBeNull();
    wrapper.unmount();
  });

  it("renders the deviantart modal element", async () => {
    const wrapper = mount(Hobbies, { attachTo: document.body });
    await wrapper.find(".deviantart-btn").trigger("click");
    await nextTick();
    expect(document.querySelector("#deviantart-modal")).not.toBeNull();
    wrapper.unmount();
  });
});

describe("Hobbies — computed", () => {
  it("digitalArtHobby description is passed to the Digital Art HobbyCard", () => {
    const wrapper = mount(Hobbies);
    expect(wrapper.text()).toContain("I create digital art.");
  });

  it("cardsDataFiltered excludes the digital-art card from the v-for list", () => {
    const wrapper = mount(Hobbies);
    // digital-art appears only once (hardcoded), Gaming appears once (from filtered)
    const allText = wrapper.text();
    const digitalArtMatches = (allText.match(/Digital Art Creation/g) || []).length;
    expect(digitalArtMatches).toBe(1);
  });
});

describe("Hobbies — IntersectionObserver", () => {
  it("observes page images via IntersectionObserver on mount", () => {
    const attachTo = document.createElement("div");
    document.body.appendChild(attachTo);
    const wrapper = mount(Hobbies, { attachTo });
    expect(mockObserve).toHaveBeenCalled();
    wrapper.unmount();
    attachTo.remove();
  });
});
