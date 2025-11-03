<script setup>
import { ref, onMounted } from 'vue'
import HobbyCard from "@/components/sections/beyond-code/HobbyCard.vue";
import galleryData from "@/data/hobbiesData.js";
import latestDeviantArt from "@/data/latestDeviantArt.js";


const ttDesc = `My passion for table tennis began in college and has grown into
a serious pursuit. I love the fast-paced nature of the game and
the mental strategy involved.`

const artDesc = `Creating digital art has become my creative outlet and a way to
express my imagination. I work primarily with digital painting and illustration.`

const modalTitle = ref(null);
const galleryGrid = ref(null);
const galleryModal = ref(null);
const modalImage = ref(null);
const imageModal = ref(null);
const deviantartModal = ref(null);
const deviantartLoading = ref(null);
const deviantartError = ref(null);
const deviantartGrid = ref(null);

const simpleCards = ref([
  {
    key: 'photography',
    title: 'Photography',
    img: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/photography_1.jpeg',
    skill: 'Intermediate',
    started: 2019,
    description: `Photography allows me to capture the beauty of everyday moments...`,
    tags: ['Photography', 'Nature', 'Travel', 'Landscape', 'Art'],
    achievements: [
      { title: 'Local Photo Contest Winner', date: '2024' },
      { title: 'Photography Exhibition', date: '2023' }
    ],
    gallery: 2,
    links: [{ label: 'Instagram', href: '#', external: false }, { label: 'Flickr', href: '#', external: false }]
  },
  {
    key: 'reading',
    title: 'Reading & Literature',
    img: 'https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/reading_1.jpeg',
    skill: 'Enthusiast',
    started: 2015,
    description: `Books have always been my escape and source of knowledge...`,
    tags: ['Reading', 'Literature', 'Learning', 'Philosophy', 'Fiction'],
    achievements: [{ title: '50 Books Challenge Completed', date: '2024' }, { title: 'Book Club Leader', date: '2023' }],
    gallery: 2,
    links: [{ label: 'Goodreads', href: '#', external: false }, { label: 'Book Blog', href: '#', external: false }]
  }
])


const openGallery = function (hobby) {
  const images = galleryData[hobby];
  if (!images) return;

  // Set modal title
  const hobbyTitles = {
    'table-tennis': 'Table Tennis',
    'digital-art': 'Digital Art Creation',
    'photography': 'Photography',
    'reading': 'Reading & Literature'
  };
  // console.log(modalTitle.value);
  // if (modalTitle.value) {
  //   modalTitle.value.textContent = `${hobbyTitles[hobby]} Gallery`;
  // }

  modalTitle.value && (modalTitle.value.textContent = `${hobbyTitles[hobby]} Gallery`);
  galleryGrid.value && (galleryGrid.value.innerHTML = '');

  console.log(galleryGrid.value);

  // if(galleryGrid.value) {
  //   galleryGrid.value.innerHTML = '';
  //   console.log('galleryGrid.value', galleryGrid.value);
  //   console.log(galleryGrid.value);
  // }

  images.forEach((image, index) => {
    const galleryItem = document.createElement('div');
    galleryItem.className = 'gallery-item';
    galleryItem.innerHTML = `
                <img src="${image.src}" alt="${image.alt}">
            `;

    // Add click event to open image in full view
    galleryItem.addEventListener('click', function () {
      console.log('open image ' + image.src + ' ' + image.alt);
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


  // implement: open modal, navigate to route, etc.
  console.log('Open gallery for', hobby)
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

  const demoArtworks = [
    {
      title: "Digital Fantasy Portrait",
      date: "2024-01-15",
      image: "https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg",
      link: "https://www.deviantart.com/th3r3v3nan7"
    },
    {
      title: "Character Design Study",
      date: "2024-01-10",
      image: "https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_2.jpeg",
      link: "https://www.deviantart.com/th3r3v3nan7"
    },
    {
      title: "Digital Workspace Setup",
      date: "2024-01-05",
      image: "https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_3.jpeg",
      link: "https://www.deviantart.com/th3r3v3nan7"
    }
  ];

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
  demoNote.style.cssText = 'text-align: center; padding: 1rem; color: #666; font-size: 0.875rem; grid-column: 1 / -1;';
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
    console.log('Fetching DeviantArt gallery for:', username);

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

    // Try different CORS proxies and RSS URLs
    // const proxies = [
    //   'https://api.allorigins.win/get?url=',
    //   'https://corsproxy.io/?',
    //   'https://api.codetabs.com/v1/proxy?quest=',
    //   'https://thingproxy.freeboard.io/fetch/',
    //   'https://cors-anywhere.herokuapp.com/'
    // ];

    const proxies = [];

    // for (const proxy of proxies) {
      for (const rssUrl of rssUrls) {
        try {
          // console.log('Trying:', proxy + encodeURIComponent(rssUrl));
          // const proxyUrl = proxy + encodeURIComponent(rssUrl);
          // response = await fetch(proxyUrl);
          console.log(rssUrl);
          response = await fetch(rssUrl);

          if (response.ok) {

            const text = await response.text();
              // Check if response is XML, not HTML error
              if (text && text.trim().match(/^<\?xml|<rss|<feed/i)) {
                data = { contents: text };
                console.log('Success with other proxy');
                break;
              // } 

            // if (proxy.includes('allorigins')) {
              data = await response.json();
              if (data.contents && data.contents.trim().match(/^<\?xml|<rss|<feed/i)) {
                console.log('Success with allorigins');
                break;
              }
            } else {
              const text = await response.text();
              // Check if response is XML, not HTML error
              if (text && text.trim().match(/^<\?xml|<rss|<feed/i)) {
                data = { contents: text };
                console.log('Success with other proxy');
                break;
              } else {
                console.log('Response is not XML');
              }
            }
          }
        } catch (e) {
          console.log('Failed with:', proxy, e.message);
          continue;
        }
      }
      // if (data && data.contents) break;
    // }

    if (!data || !data.contents) {
      throw new Error('All RSS feed attempts failed');
    }

    console.log('RSS data received, parsing...');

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
    console.log('Found items:', items.length);

    if (items.length === 0) {
      // If no RSS items, try to create mock data for demonstration
      console.log('No RSS items found, creating demo content');
      createDemoDeviantArtContent();
      return;
    }

    // Clear loading and show artworks
    deviantartLoading.value.style.display = 'none';

    // Process up to 12 latest artworks
    const maxItems = Math.min(items.length, 12);

    for (let i = 0; i < maxItems; i++) {
      const item = items[i];
      const title = item.querySelector('title')?.textContent || 'Untitled';
      const link = item.querySelector('link')?.textContent || '#';
      const pubDate = item.querySelector('pubDate')?.textContent || '';
      const description = item.querySelector('description')?.textContent || '';

      console.log('Processing item:', title);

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

const initLazyLoadImgs = function () {
  // Create observer if it doesn't exist
  if (!imageObserver) {
    imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.style.opacity = '0';
          img.style.transition = 'opacity 0.3s ease';

          img.onload = function () {
            this.style.opacity = '1';
          };

          // Handle images that are already loaded
          if (img.complete) {
            img.style.opacity = '1';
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

  // Close modal when clicking outside
  window.addEventListener('click', function (event) {
    if (event.target === galleryModal.value || event.target === imageModal.value || event.target === deviantartModal.value) {
      closeModals();
    }
  });

  // Close modal with Escape key
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeModals();
    }
  });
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
  // Add hover effects to cards
  const hobbyCards = document.querySelectorAll('.hobby-card');
  hobbyCards.forEach(card => {
    card.addEventListener('mouseenter', function () {
      this.style.transform = 'translateY(-4px)';
    });

    card.addEventListener('mouseleave', function () {
      this.style.transform = 'translateY(0)';
    });
  });

  // Add scroll-triggered animations
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  // Observe hobby cards for scroll animations
  hobbyCards.forEach((card, index) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
    observer.observe(card);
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

</script>

<template>
  <div class="hobbies-grid">
    <!-- Table Tennis - custom actions slot -->
    <HobbyCard title="Table Tennis"
      img-src="https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/table_tennis_1.jpeg" img-alt="Table Tennis"
      skill="Advanced" :started-year="2018" :description="ttDesc"
      :tags="['Sport', 'Competition', 'Strategy', 'Fitness']" :achievements="[
        { title: 'Local Tournament Semi-finalist', date: '2024' },
        { title: 'Club Champion', date: '2023' }
      ]" @open-gallery="openGallery('table-tennis')">
      <template #actions>
        <button class="gallery-btn" @click="openGallery('table-tennis')">
          <i class="fas fa-images"></i> Gallery (2)
        </button>
        <a href="#" class="external-link">
          <i class="fas fa-external-link-alt"></i> Local Club
        </a>
      </template>
    </HobbyCard>

    <!-- Digital Art -->
    <HobbyCard title="Digital Art Creation"
      img-src="https://skyagent-artifacts.skywork.ai/page/qus57u83px/images/digital_art_1.jpeg"
      img-alt="Digital Art Creation" skill="Intermediate" :started-year="2020" :description="artDesc"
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

    <div v-for="card in simpleCards" :key="card.key">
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
