<script setup>
import {ref, onMounted, onUnmounted, computed} from 'vue'
import HobbyCard from "@/features/beyond-code/components/HobbyCard.vue";
import galleryData from "@/features/beyond-code/data/hobbiesData.js";
import latestDeviantArt from "@/features/beyond-code/data/latestDeviantArt.js";
import { cardsData, hobbyTitles, demoArtworks} from "@/features/beyond-code/data/hobbiesData.js";

const modalTitle = ref(null);
const galleryGrid = ref(null);
const galleryModal = ref(null);
const modalImage = ref(null);
const imageModal = ref(null);
const deviantartModal = ref(null);
const deviantartLoading = ref(null);
const deviantartError = ref(null);
const deviantartGrid = ref(null);

//digital hobby card is different than the rest, because of the green button for fetching last images
//from deviantArt. For that reason, get him separately and then filter rest without it.
const digitalArtHobby = computed(() => {
  return cardsData.filter(hobby => hobby.key === 'digital-art')[0] ?? [];
})
const cardsDataFiltered = computed(() => {
  return cardsData.filter(hobby => hobby.key !== 'digital-art');
})



const openGallery = function (hobby) {
  const images = galleryData[hobby];
  if (!images) return;

  modalTitle.value && (modalTitle.value.textContent = `${hobbyTitles[hobby]} Gallery`);
  galleryGrid.value && (galleryGrid.value.innerHTML = '');


  images.forEach((image, index) => {
    const galleryItem = document.createElement('div');
    galleryItem.className = 'gallery-item';
    galleryItem.innerHTML = `
                <img src="${image.src}" alt="${image.alt}">
            `;

    // Add click event to open image in full view
    galleryItem.addEventListener('click', function () {
      openImageModal(image.src, image.alt);
    });

    galleryGrid.value && galleryGrid.value.appendChild(galleryItem);
    
    // Observe the newly added image for lazy loading
    const imgElement = galleryItem.querySelector('img');
    if (imgElement) {
      observeImage(imgElement);
    }
  });

  galleryModal.value.style.display = 'block';
  document.body.style.overflow = 'hidden';
}

// Function to open image modal
const openImageModal = function (src, alt) {
  console.log('open image modal ' + src + ' ' + alt);
  modalImage.value.src = src;
  modalImage.value.alt = alt;
  galleryModal.value.style.display = 'none';
  imageModal.value.style.display = 'block';
}

// Function to close all modals
const closeModals = function () {
  galleryModal.value.style.display = 'none';
  imageModal.value.style.display = 'none';
  deviantartModal.value.style.display = 'none';
  document.body.style.overflow = 'auto';
}

const showLatestDeviantArtContent = function () {
  console.log('Showing latest DeviantArt content from local data');
  
  // Clear loading
  deviantartLoading.value.style.display = 'none';
  
  // Process artworks from imported data
  latestDeviantArt.forEach(artwork => {
    const artworkItem = document.createElement('div');
    artworkItem.className = 'deviantart-item';
    
    artworkItem.innerHTML = `
      <img src="${artwork.image}" alt="${artwork.title}" loading="lazy">
      <div class="artwork-info">
        <div class="artwork-title">${artwork.title}</div>
        <div class="artwork-date">${artwork.date}</div>
      </div>
    `;
    
    artworkItem.addEventListener('click', function () {
      window.open(artwork.link, '_blank');
    });
    
    deviantartGrid.value.appendChild(artworkItem);
    
    // Observe the newly added image for lazy loading
    const imgElement = artworkItem.querySelector('img');
    if (imgElement) {
      observeImage(imgElement);
    }
  });
}

const createDemoDeviantArtContent = function () {
  deviantartLoading.value.style.display = 'none';
  deviantartError.value.style.display = 'none';

  demoArtworks.forEach(artwork => {
    const artworkItem = document.createElement('div');
    artworkItem.className = 'deviantart-item';

    artworkItem.innerHTML = `
                <img src="${artwork.image}" alt="${artwork.title}" loading="lazy">
                <div class="artwork-info">
                    <div class="artwork-title">${artwork.title}</div>
                    <div class="artwork-date">${new Date(artwork.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                </div>
            `;

    artworkItem.addEventListener('click', function () {
      window.open(artwork.link, '_blank');
    });

    deviantartGrid.value.appendChild(artworkItem);
    
    // Observe the newly added image for lazy loading
    const imgElement = artworkItem.querySelector('img');
    if (imgElement) {
      observeImage(imgElement);
    }
  });

  // Add a note about demo content
  const demoNote = document.createElement('div');
  demoNote.className = 'demo-note';
  demoNote.innerHTML = '📝 Demo content shown (RSS feed temporarily unavailable)';
  deviantartGrid.value.appendChild(demoNote);
}

const openDeviantArtGallery = async function (username, button) {

  // Show loading state
  button.classList.add('loading');
  deviantartLoading.value.style.display = 'block';
  deviantartError.value.style.display = 'none';
  deviantartGrid.value.innerHTML = '';
  deviantartModal.value.style.display = 'block';
  document.body.style.overflow = 'hidden';

  try {
    // Try multiple RSS feed URLs for DeviantArt (updated 2024 format)
    const rssUrls = [
      `https://backend.deviantart.com/rss.xml?type=deviation&q=by%3ATh3R3v3nan7+sort%3Atime+meta%3Aall`,
      // `https://backend.deviantart.com/rss.xml?type=deviation&q=by%3A${username}+sort%3Atime+meta%3Aall`,
      // `https://backend.deviantart.com/rss.xml?type=deviation&q=by%3A${username}`,
      // `https://backend.deviantart.com/rss.xml?q=gallery%3A${username}&type=deviation`,
      // `https://www.deviantart.com/${username}/rss.xml`
    ];

    let data = null;
    let response = null;

      for (const rssUrl of rssUrls) {
        try {
          response = await fetch(rssUrl);
          if (response.ok) {
            const text = await response.text();
            data = { contents: text };
          }
        } catch (e) {
          console.log('Failed with:', e.message);
          continue;
        }
      }

    if (!data || !data.contents) {
      throw new Error('All RSS feed attempts failed');
    }

    // Parse the RSS XML
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(data.contents, 'text/xml');

    // Check for parsing errors
    const parserError = xmlDoc.querySelector('parsererror');
    if (parserError) {
      console.log('XML parsing failed, showing latest artworks from local data');
      // Show latest artworks from local data
      showLatestDeviantArtContent();
      return;
    }

    const items = xmlDoc.querySelectorAll('item');
    if (items.length === 0) {
      // If no RSS items, try to create mock data for demonstration
      createDemoDeviantArtContent();
      return;
    }

    deviantartLoading.value.style.display = 'none';

    // Process up to 12 latest artworks
    const maxItems = Math.min(items.length, 20);

    for (let i = 0; i < maxItems; i++) {
      const item = items[i];
      const title = item.querySelector('title')?.textContent || 'Untitled';
      const link = item.querySelector('link')?.textContent || '#';
      const pubDate = item.querySelector('pubDate')?.textContent || '';
      const description = item.querySelector('description')?.textContent || '';

      // Extract image URL from description or try different methods
      let imageUrl = null;

      // Method 1: Extract from description
      const imgMatch = description.match(/<img[^>]+src="([^"]+)"/);
      if (imgMatch) {
        imageUrl = imgMatch[1];
      }

      // Method 2: Try media:thumbnail or enclosure
      if (!imageUrl) {
        const thumbnail = item.querySelector('media\\:thumbnail, thumbnail');
        if (thumbnail) {
          imageUrl = thumbnail.getAttribute('url');
        }
      }

      // Method 3: Try enclosure
      if (!imageUrl) {
        const enclosure = item.querySelector('enclosure');
        if (enclosure && enclosure.getAttribute('type')?.startsWith('image/')) {
          imageUrl = enclosure.getAttribute('url');
        }
      }

      // Use a placeholder if no image found
      if (!imageUrl) {
        imageUrl = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFydHdvcms8L3RleHQ+PC9zdmc+';
      }

      const artworkItem = document.createElement('div');
      artworkItem.className = 'deviantart-item';

      // Format date
      const date = pubDate ? new Date(pubDate) : new Date();
      const formattedDate = date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      artworkItem.innerHTML = `
                    <img src="${imageUrl}" alt="${title}" loading="lazy" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFydHdvcms8L3RleHQ+PC9zdmc+'">
                    <div class="artwork-info">
                        <div class="artwork-title">${title}</div>
                        <div class="artwork-date">${formattedDate}</div>
                    </div>
                `;

      // Add click event to open DeviantArt page
      artworkItem.addEventListener('click', function () {
        window.open(link, '_blank');
      });

      deviantartGrid.value.appendChild(artworkItem);
      
      // Observe the newly added image for lazy loading
      const imgElement = artworkItem.querySelector('img');
      if (imgElement) {
        observeImage(imgElement);
      }
    }

  } catch (error) {
    console.error('Error fetching DeviantArt gallery:', error);
    deviantartLoading.value.style.display = 'none';

    // Show demo content instead of error
    createDemoDeviantArtContent();
  } finally {
    button.classList.remove('loading');
  }
}

const fetchDeviantArtLatest = function (e, username) {
  const button = e.target;
  openDeviantArtGallery(username, button);
}

// Create a persistent observer for lazy loading images
let imageObserver = null;

// Store global listener refs for cleanup in onUnmounted
let windowClickHandler = null;
let documentKeydownHandler = null;
let scrollAnimationObserver = null;

const initLazyLoadImgs = function () {
  // Create observer if it doesn't exist
  if (!imageObserver) {
    imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.classList.add('lazy-img-loading');

          img.onload = function () {
            this.classList.remove('lazy-img-loading');
            this.classList.add('lazy-img-loaded');
          };

          if (img.complete) {
            img.classList.remove('lazy-img-loading');
            img.classList.add('lazy-img-loaded');
          }

          observer.unobserve(img);
        }
      });
    });
  }

  // Observe all existing images
  const images = document.querySelectorAll('img');
  images.forEach(img => {
    imageObserver.observe(img);
  });
}

// Helper function to observe a newly added image
const observeImage = function (img) {
  if (imageObserver && img) {
    imageObserver.observe(img);
  }
}



const attachCloseListeners = function () {
  const closeButtons = document.querySelectorAll('.modal-close');
  closeButtons.forEach(button => {
    button.addEventListener('click', function () {
      closeModals();
    });
  });

  // Store refs so they can be removed in onUnmounted
  windowClickHandler = function (event) {
    if (event.target === galleryModal.value || event.target === imageModal.value || event.target === deviantartModal.value) {
      closeModals();
    }
  };
  documentKeydownHandler = function (event) {
    if (event.key === 'Escape') {
      closeModals();
    }
  };

  window.addEventListener('click', windowClickHandler);
  document.addEventListener('keydown', documentKeydownHandler);
}

const addSmoothScrollingLinks = function () {
  // Add smooth scrolling for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href !== '#') {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
        }
      }
    });
  });
}

const addHoverEffectCards = function () {
  // Hover transform is handled by CSS in HobbyCard.vue (.hobby-card:hover)
  // Only handle scroll-triggered entrance animations here

  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  scrollAnimationObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // JS transforms required: reset the per-element entrance animation
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  const hobbyCards = document.querySelectorAll('.hobby-card');
  hobbyCards.forEach((card, index) => {
    // JS inline styles required: stagger delay (index * 0.1s) is computed per element
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
    scrollAnimationObserver.observe(card);
  });
}

const addRippleAnimationCSS = function () {
  // Add CSS for ripple animation
  const style = document.createElement('style');
  style.textContent = `
        @keyframes ripple {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
    `;
  document.head.appendChild(style);
}

const addClickEffectPrimaryBtns = function () {
  // Add click effect to primary button
  const primaryButtons = document.querySelectorAll('.primary-button');
  primaryButtons.forEach(button => {
    button.addEventListener('click', function (e) {
      // Create ripple effect
      const ripple = document.createElement('span');
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      // JS inline styles required: size and position are computed from click coordinates
      ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                background: rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                transform: scale(0);
                animation: ripple 0.6s linear;
                pointer-events: none;
            `;

      this.style.position = 'relative';
      this.style.overflow = 'hidden';
      this.appendChild(ripple);

      setTimeout(() => {
        ripple.remove();
      }, 600);
    });
  });
}


onMounted(() => {
  initLazyLoadImgs();
  attachCloseListeners();
  addSmoothScrollingLinks();
  addHoverEffectCards();
  addRippleAnimationCSS();
  addClickEffectPrimaryBtns();
});

onUnmounted(() => {
  if (windowClickHandler) window.removeEventListener('click', windowClickHandler);
  if (documentKeydownHandler) document.removeEventListener('keydown', documentKeydownHandler);
  if (imageObserver) imageObserver.disconnect();
  if (scrollAnimationObserver) scrollAnimationObserver.disconnect();
});

</script>

<template>
  <div class="hobbies-grid">
    <HobbyCard title="Digital Art Creation"
               img-src="https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg"
               img-alt="Digital Art Creation" skill="Intermediate" :started-year="2020" :description="digitalArtHobby.description"
               :tags="['Digital Art', 'Creativity', 'DeviantArt', 'Illustration', 'Design']" :achievements="[
        { title: 'Featured Artist on DeviantArt', date: '2024' },
        { title: '100+ Followers Milestone', date: '2023' }
      ]" :gallery-count="3" @open-gallery="openGallery('digital-art')">
      <template #actions>
        <button class="gallery-btn" @click="openGallery('digital-art')">
          <i class="fas fa-images"></i> Gallery (3)
        </button>

        <button class="deviantart-btn" @click="fetchDeviantArtLatest($event, 'th3r3v3nan7')">
          <i class="fas fa-sync-alt"></i> Latest DeviantArt
        </button>

        <a href="https://www.deviantart.com/th3r3v3nan7" class="external-link" target="_blank" rel="noreferrer">
          <i class="fas fa-external-link-alt"></i> DeviantArt Profile
        </a>
      </template>
    </HobbyCard>

    <div v-for="card in cardsDataFiltered" :key="card.key">
      <HobbyCard :title="card.title" :img-src="card.img" :img-alt="card.title" :skill="card.skill"
        :started-year="card.started" :description="card.description" :tags="card.tags" :achievements="card.achievements"
        :gallery-count="card.gallery" :external-links="card.links" @open-gallery="openGallery(card.key)" />
    </div>

    <div id="gallery-modal" class="modal" ref="galleryModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3 id="modal-title" ref="modalTitle">Gallery</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div id="gallery-grid" ref="galleryGrid" class="gallery-grid"></div>
        </div>
      </div>
    </div>
    <div id="image-modal" class="modal" ref="imageModal">
      <div class="modal-content image-modal-content">
        <button class="modal-close">&times;</button>
        <img id="modal-image" ref="modalImage" src="" alt="Gallery image" />
      </div>
    </div>

    <div id="deviantart-modal" class="modal" ref="deviantartModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3 id="deviantart-title">Latest DeviantArt Artworks</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div id="deviantart-loading" ref="deviantartLoading" class="loading-spinner" style="display: none">
            <div class="spinner"></div>
            <p>Loading latest artworks...</p>
          </div>
          <div id="deviantart-error" ref="deviantartError" class="error-message" style="display: none">
            <p>Unable to load DeviantArt gallery. Please try again later.</p>
          </div>
          <div id="deviantart-grid" class="gallery-grid" ref="deviantartGrid"></div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.hobbies-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
  max-width: 96rem;
  margin: 3rem auto;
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

.deviantart-btn:hover {
  background-color: #04b83f;
  border-color: #04b83f;
  transform: translateY(-1px);
}

.deviantart-btn i {
  width: 1rem;
  height: 1rem;
}

.deviantart-btn.loading i {
  animation: spin 1s linear infinite;
}

.modal {
  display: none;
  position: fixed;
  z-index: 1000;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  background-color: #00000080;
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.modal-content {
  background-color: #fff;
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
  background-color: #f3f4f6;
  color: var(--text-dark);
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
  border: 3px solid #f3f3f3;
  border-top: 3px solid var(--primary-color);
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

.error-message {
  text-align: center;
  padding: 2rem;
  color: var(--text-light);
}

.image-modal-content {
  max-width: 48rem;
  padding: 1rem;
}

.image-modal-content .modal-close {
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
}

@keyframes spin {
  0% {
    transform: rotate(0);
  }

  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 768px) {
  .hobbies-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.demo-note {
  text-align: center;
  padding: 1rem;
  color: #666;
  font-size: 0.875rem;
  grid-column: 1 / -1;
}

.lazy-img-loading {
  opacity: 0;
  transition: opacity 0.3s ease;
}

.lazy-img-loaded {
  opacity: 1;
}
</style>