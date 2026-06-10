<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import HobbyCard from "@/features/beyond-code/components/HobbyCard.vue";
import galleryData from "@/features/beyond-code/data/hobbiesData.js";
import latestDeviantArt from "@/features/beyond-code/data/latestDeviantArt.js";
import { cardsData, hobbyTitles, demoArtworks, dailyDeviationsData } from "@/features/beyond-code/data/hobbiesData.js";

const digitalArtHobby = computed(() => cardsData.find(hobby => hobby.key === 'digital-art') ?? {});
const cardsDataFiltered = computed(() => cardsData.filter(hobby => hobby.key !== 'digital-art'));

// --- Gallery modal ---
const galleryModalOpen = ref(false);
const galleryModalTitle = ref('');
const galleryImages = ref([]);

// --- Full-image modal ---
const imageModalOpen = ref(false);
const imageModalSrc = ref('');
const imageModalAlt = ref('');

// --- Daily Deviations showcase ---
const dailyDeviationsItems = ref(dailyDeviationsData.map(d => ({ ...d, imageError: false })));

const handleDDImageError = function (index) {
  dailyDeviationsItems.value[index].imageError = true;
};

// --- DeviantArt modal ---
const deviantArtModalOpen = ref(false);
const deviantArtLoading = ref(false);
const deviantArtItems = ref([]);
const deviantArtIsDemo = ref(false);
const deviantArtBtnLoading = ref(false);

const openGallery = function (hobby) {
  const images = galleryData[hobby];
  if (!images) return;
  galleryModalTitle.value = `${hobbyTitles[hobby]} Gallery`;
  galleryImages.value = images;
  galleryModalOpen.value = true;
  document.body.classList.add('no-scroll');
};

const openImageModal = function (src, alt) {
  imageModalSrc.value = src;
  imageModalAlt.value = alt;
  galleryModalOpen.value = false;
  imageModalOpen.value = true;
};

const closeModals = function () {
  galleryModalOpen.value = false;
  imageModalOpen.value = false;
  deviantArtModalOpen.value = false;
  document.body.classList.remove('no-scroll');
};

const buildItemsFromRss = function (xmlDoc) {
  const xmlItems = xmlDoc.querySelectorAll('item');
  const maxItems = Math.min(xmlItems.length, 20);
  const items = [];
  for (let i = 0; i < maxItems; i++) {
    const item = xmlItems[i];
    const title = item.querySelector('title')?.textContent || 'Untitled';
    const link = item.querySelector('link')?.textContent || '#';
    const pubDate = item.querySelector('pubDate')?.textContent || '';
    const description = item.querySelector('description')?.textContent || '';

    let imageUrl = null;
    const imgMatch = description.match(/<img[^>]+src="([^"]+)"/);
    if (imgMatch) imageUrl = imgMatch[1];
    if (!imageUrl) {
      const thumbnail = item.querySelector('media\\:thumbnail, thumbnail');
      if (thumbnail) imageUrl = thumbnail.getAttribute('url');
    }
    if (!imageUrl) {
      const enclosure = item.querySelector('enclosure');
      if (enclosure && enclosure.getAttribute('type')?.startsWith('image/')) {
        imageUrl = enclosure.getAttribute('url');
      }
    }
    // Only allow https/http URLs to prevent XSS via javascript: scheme
    if (imageUrl && !imageUrl.startsWith('https://') && !imageUrl.startsWith('http://')) {
      imageUrl = null;
    }

    const date = pubDate ? new Date(pubDate) : new Date();
    const formattedDate = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    items.push({ image: imageUrl, title, date: formattedDate, link });
  }
  return items;
};

const openDeviantArtGallery = async function (username) {
  deviantArtBtnLoading.value = true;
  deviantArtLoading.value = true;
  deviantArtItems.value = [];
  deviantArtIsDemo.value = false;
  deviantArtModalOpen.value = true;
  document.body.classList.add('no-scroll');

  try {
    const rssUrls = [
      `https://backend.deviantart.com/rss.xml?type=deviation&q=by%3ATh3R3v3nan7+sort%3Atime+meta%3Aall`,
    ];

    let data = null;
    for (const rssUrl of rssUrls) {
      try {
        const response = await fetch(rssUrl);
        if (response.ok) {
          data = { contents: await response.text() };
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!data?.contents) throw new Error('All RSS feed attempts failed');

    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(data.contents, 'text/xml');

    if (xmlDoc.querySelector('parsererror')) {
      deviantArtItems.value = latestDeviantArt.map(a => ({ image: a.image, title: a.title, date: a.date, link: a.link }));
      deviantArtLoading.value = false;
      return;
    }

    if (!xmlDoc.querySelectorAll('item').length) {
      deviantArtItems.value = demoArtworks.map(a => ({
        image: a.image, title: a.title,
        date: new Date(a.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
        link: a.link,
      }));
      deviantArtIsDemo.value = true;
      deviantArtLoading.value = false;
      return;
    }

    deviantArtItems.value = buildItemsFromRss(xmlDoc);
    deviantArtLoading.value = false;
  } catch (error) {
    deviantArtItems.value = demoArtworks.map(a => ({
      image: a.image, title: a.title,
      date: new Date(a.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      link: a.link,
    }));
    deviantArtIsDemo.value = true;
    deviantArtLoading.value = false;
  } finally {
    deviantArtBtnLoading.value = false;
  }
};

let scrollAnimationObserver = null;

const addHoverEffectCards = function () {
  const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };

  scrollAnimationObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, observerOptions);

  document.querySelectorAll('.hobbies-grid > div').forEach(wrapper => {
    scrollAnimationObserver.observe(wrapper);
  });
};

const handleKeydown = function (e) {
  if (e.key === 'Escape') closeModals();
};

const fallbackImageSrc = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFydHdvcms8L3RleHQ+PC9zdmc+';

onMounted(() => {
  addHoverEffectCards();
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown);
  scrollAnimationObserver?.disconnect();
});
</script>

<template>
  <div class="hobbies-grid">
    <!-- inline delay required: stagger delay is index-computed per element, cannot use a static CSS class -->
    <div :style="{ '--stagger-delay': '0s' }">
      <HobbyCard
        title="Digital Art Creation"
        img-src="https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg"
        img-alt="Digital Art Creation"
        skill="Intermediate"
        :started-year="2020"
        :description="digitalArtHobby.description"
        :tags="['Digital Art', 'Creativity', 'DeviantArt', 'Illustration', 'Design']"
        :achievements="[
          { title: '840+ Watchers Milestone', date: '2025' },
        ]"
        :gallery-count="3"
        @open-gallery="openGallery('digital-art')"
      >
        <template #showcase>
          <div class="dd-showcase">
            <div class="dd-showcase-header">
              <i class="fas fa-star dd-star" aria-hidden="true"></i>
              <span class="dd-showcase-title">Daily Deviation Picks</span>
              <span class="dd-badge">×3 Featured by DeviantArt</span>
            </div>
            <div class="dd-grid">
              <a
                v-for="(item, index) in dailyDeviationsItems"
                :key="item.url"
                :href="item.url"
                target="_blank"
                rel="noreferrer"
                class="dd-card"
                :aria-label="`View ${item.title} on DeviantArt`"
              >
                <div class="dd-card-img-wrap">
                  <img
                    v-if="!item.imageError"
                    :src="item.localImage"
                    :alt="item.title"
                    loading="lazy"
                    @error="handleDDImageError(index)"
                  />
                  <div v-else class="dd-card-placeholder">
                    <i class="fas fa-star" aria-hidden="true"></i>
                  </div>
                  <span class="dd-label">DD</span>
                </div>
                <p class="dd-card-title">{{ item.title }}</p>
              </a>
            </div>
          </div>
        </template>
        <template #actions>
          <button class="gallery-btn" @click="openGallery('digital-art')">
            <i class="fas fa-images"></i> Gallery (3)
          </button>
          <button
            class="deviantart-btn"
            :class="{ loading: deviantArtBtnLoading }"
            :disabled="deviantArtBtnLoading"
            @click="openDeviantArtGallery('th3r3v3nan7')"
          >
            <i class="fas fa-sync-alt"></i> Latest DeviantArt
          </button>
          <a href="https://www.deviantart.com/th3r3v3nan7" class="external-link" target="_blank" rel="noreferrer">
            <i class="fas fa-external-link-alt"></i> DeviantArt Profile
          </a>
        </template>
      </HobbyCard>
    </div>

    <div
      v-for="(card, index) in cardsDataFiltered"
      :key="card.key"
      :style="{ '--stagger-delay': (index + 1) * 0.1 + 's' }"
    >
      <HobbyCard
        :title="card.title"
        :img-src="card.img"
        :img-alt="card.title"
        :skill="card.skill"
        :started-year="card.started"
        :description="card.description"
        :tags="card.tags"
        :achievements="card.achievements"
        :gallery-count="card.gallery"
        :external-links="card.links"
        @open-gallery="openGallery(card.key)"
      />
    </div>
  </div>

  <Teleport to="body">
    <!-- Gallery modal -->
    <div
      id="gallery-modal"
      v-if="galleryModalOpen"
      class="modal"
      role="dialog"
      aria-modal="true"
      :aria-label="galleryModalTitle"
      @click.self="closeModals"
    >
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ galleryModalTitle }}</h3>
          <button class="modal-close" @click="closeModals" aria-label="Close gallery">&times;</button>
        </div>
        <div class="modal-body">
          <div class="gallery-grid">
            <div
              v-for="image in galleryImages"
              :key="image.src"
              class="gallery-item"
              role="button"
              tabindex="0"
              @click="openImageModal(image.src, image.alt)"
              @keydown.enter.space.prevent="openImageModal(image.src, image.alt)"
            >
              <img :src="image.src" :alt="image.alt" loading="lazy" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Full-image modal -->
    <div
      id="image-modal"
      v-if="imageModalOpen"
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Full image view"
      @click.self="closeModals"
    >
      <div class="modal-content image-modal-content">
        <button class="modal-close image-modal-close" @click="closeModals" aria-label="Close image">&times;</button>
        <img :src="imageModalSrc" :alt="imageModalAlt" />
      </div>
    </div>

    <!-- DeviantArt modal -->
    <div
      id="deviantart-modal"
      v-if="deviantArtModalOpen"
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-label="Latest DeviantArt artworks"
      @click.self="closeModals"
    >
      <div class="modal-content">
        <div class="modal-header">
          <h3>Latest DeviantArt Artworks</h3>
          <button class="modal-close" @click="closeModals" aria-label="Close DeviantArt gallery">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="deviantArtLoading" class="loading-spinner">
            <div class="spinner"></div>
            <p>Loading latest artworks...</p>
          </div>
          <template v-else>
            <div class="gallery-grid">
              <a
                v-for="item in deviantArtItems"
                :key="item.link"
                :href="item.link"
                target="_blank"
                rel="noreferrer"
                class="deviantart-item"
              >
                <img :src="item.image || fallbackImageSrc" :alt="item.title" loading="lazy" />
                <div class="artwork-info">
                  <div class="artwork-title">{{ item.title }}</div>
                  <div class="artwork-date">{{ item.date }}</div>
                </div>
              </a>
            </div>
            <p v-if="deviantArtIsDemo" class="demo-note">📝 Demo content shown (RSS feed temporarily unavailable)</p>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.hobbies-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
  max-width: 96rem;
  margin: 3rem auto;
}

.hobbies-grid > div {
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.6s ease var(--stagger-delay, 0s), transform 0.6s ease var(--stagger-delay, 0s);
}

.hobbies-grid > div.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.deviantart-btn {
  background-color: #05cc47;
  color: #fff;
  border: 1px solid #05cc47;
  padding: 0.5rem 1rem;
  border-radius: var(--border-radius);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: var(--transition);
  text-decoration: none;
}

.deviantart-btn:hover:not(:disabled) {
  background-color: #04b83f;
  border-color: #04b83f;
  transform: translateY(-1px);
}

.deviantart-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.deviantart-btn i {
  width: 1rem;
  height: 1rem;
}

.deviantart-btn.loading i {
  animation: spin 1s linear infinite;
}

.modal {
  position: fixed;
  z-index: 1000;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-color: #00000080;
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  overflow-y: auto;
}

.modal-content {
  background-color: var(--card-bg);
  margin: 5% auto;
  padding: 0;
  border-radius: var(--border-radius);
  width: 90%;
  max-width: 64rem;
  max-height: 80vh;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid var(--border-color);
}

.modal-header h3 {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-dark);
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--text-light);
  padding: 0.5rem;
  border-radius: 0.25rem;
  transition: var(--transition);
}

.modal-close:hover {
  background-color: var(--border-color);
  color: var(--text-dark);
}

.modal-close:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.modal-body {
  padding: 1.5rem;
  max-height: 60vh;
  overflow-y: auto;
}

.loading-spinner {
  text-align: center;
  padding: 2rem;
}

.spinner {
  border: 3px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  width: 2.5rem;
  height: 2.5rem;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

.image-modal-content {
  max-width: 48rem;
  padding: 1rem;
  position: relative;
}

.image-modal-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background-color: #00000080;
  color: #fff;
  border-radius: 50%;
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-modal-content img {
  width: 100%;
  height: auto;
  border-radius: var(--border-radius);
  display: block;
}

.gallery-item {
  cursor: pointer;
  border-radius: var(--border-radius);
  overflow: hidden;
}

.gallery-item:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.gallery-item img {
  width: 100%;
  height: auto;
  display: block;
  transition: transform 0.2s ease;
}

.gallery-item:hover img {
  transform: scale(1.04);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (min-width: 768px) {
  .hobbies-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.demo-note {
  text-align: center;
  padding: 1rem;
  color: var(--text-light);
  font-size: 0.875rem;
  grid-column: 1 / -1;
}

/* Daily Deviations showcase */
.dd-showcase {
  margin-bottom: 1rem;
  padding: 0.875rem 1rem;
  border-radius: var(--border-radius);
  background: linear-gradient(135deg, rgba(217, 119, 6, 0.07) 0%, rgba(245, 158, 11, 0.04) 100%);
  border: 1px solid rgba(217, 119, 6, 0.25);
}

.dd-showcase-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.dd-star {
  color: #d97706;
  font-size: 0.9rem;
}

.dd-showcase-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--text-dark);
}

.dd-badge {
  margin-left: auto;
  font-size: 0.7rem;
  font-weight: 600;
  color: #92400e;
  background-color: rgba(217, 119, 6, 0.12);
  border: 1px solid rgba(217, 119, 6, 0.25);
  padding: 0.15rem 0.5rem;
  border-radius: 9999px;
  white-space: nowrap;
}

.dd-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.dd-card {
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  border-radius: var(--border-radius);
  overflow: hidden;
  transition: transform 0.2s ease-in-out;
}

.dd-card:hover {
  transform: translateY(-2px);
}

.dd-card:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
  border-radius: var(--border-radius);
}

.dd-card-img-wrap {
  position: relative;
  aspect-ratio: 1;
  background-color: var(--border-color);
  border-radius: var(--border-radius);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dd-card-img-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s ease-in-out;
  display: block;
}

.dd-card:hover .dd-card-img-wrap img {
  transform: scale(1.06);
}

.dd-card-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.dd-card-placeholder i {
  font-size: 1.5rem;
  color: #d97706;
  opacity: 0.5;
}

.dd-label {
  position: absolute;
  top: 0.3rem;
  left: 0.3rem;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #92400e;
  background-color: #fef3c7;
  border: 1px solid #fcd34d;
  padding: 0.1rem 0.35rem;
  border-radius: 0.2rem;
  line-height: 1.4;
}

.dd-card-title {
  font-size: 0.7rem;
  font-weight: 500;
  color: var(--text-light);
  line-height: 1.3;
  text-align: center;
  padding: 0 0.15rem;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>
