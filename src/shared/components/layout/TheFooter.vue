<script setup>
import DonationButtons from '@/shared/components/ui/DonationButtons.vue';

const currentYear = new Date().getFullYear();

const donationLinks = {
  kofi: import.meta.env.VITE_KOFI_URL || 'https://ko-fi.com/pkindalov',
  paypal: import.meta.env.VITE_PAYPAL_URL || 'https://www.paypal.com/paypalme/pkindalov',
  revolut: import.meta.env.VITE_REVOLUTE_URL || 'https://revolut.me/pkindalov',
};

const navLinks = [
  { label: 'Projects', to: '/projects' },
  { label: 'Skills', to: '/skills' },
  { label: 'Current Focus', to: '/current-focus' },
  { label: 'About', to: '/about' },
  { label: 'Beyond Code', to: '/beyond-code' },
  { label: 'Contact', to: '/contact' },
];

const socialLinks = [
  {
    label: 'GitHub',
    href: 'https://github.com/pkindalov',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>`,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/panayot-kindalov-50741613b/',
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`,
  },
];

const siteUrl = window.location.origin;

const shareLinks = [
  {
    label: 'Share this site on Facebook',
    network: 'facebook',
    href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(siteUrl)}`,
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 320 512" fill="currentColor"><path d="M80 299.3V512H196V299.3h86.5l18-97.8H196V166.9c0-51.7 20.3-71.5 72.7-71.5c16.3 0 29.4 .4 37 1.2V7.9C291.4 4 256.4 0 236.2 0C129.3 0 80 50.5 80 159.4v42.1H14v97.8H80z"/></svg>`,
  },
  {
    label: 'Share this site on LinkedIn',
    network: 'linkedin',
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(siteUrl)}`,
    icon: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`,
  },
];

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
</script>

<template>
  <footer class="footer">
    <div class="footer-accent"></div>
    <div class="container">
      <div class="footer-body">
        <!-- Brand -->
        <div class="footer-brand">
          <router-link to="/" class="footer-logo">
            <span class="logo-bracket">&lt;</span><span class="logo-p">P</span><span class="logo-name">Kindalov</span><span class="logo-bracket">/&gt;</span>
          </router-link>
          <p class="footer-tagline">Building thoughtful digital experiences.</p>
          <div class="footer-socials">
            <a
              v-for="social in socialLinks"
              :key="social.label"
              :href="social.href"
              :aria-label="social.label"
              target="_blank"
              rel="noopener noreferrer"
              class="social-icon"
              v-html="social.icon"
            ></a>
            <span class="socials-divider" aria-hidden="true"></span>
            <a
              v-for="share in shareLinks"
              :key="share.label"
              :href="share.href"
              :aria-label="share.label"
              :title="share.label"
              target="_blank"
              rel="noopener noreferrer"
              :class="['social-icon', 'share-icon', `share-icon--${share.network}`]"
              v-html="share.icon"
            ></a>
          </div>
        </div>

        <!-- Nav -->
        <nav class="footer-nav" aria-label="Footer navigation">
          <span class="footer-nav-heading">Explore</span>
          <ul>
            <li v-for="link in navLinks" :key="link.to">
              <router-link :to="link.to" class="footer-link">{{ link.label }}</router-link>
            </li>
          </ul>
        </nav>

        <!-- Support -->
        <div class="footer-support">
          <span class="footer-nav-heading">Support</span>
          <p class="footer-support-text">If you enjoy my work, a small contribution means a lot.</p>
          <DonationButtons
            :kofi="donationLinks.kofi"
            :paypal="donationLinks.paypal"
            :revolut="donationLinks.revolut"
            kofiMode="button"
            text=""
          />
        </div>
      </div>

      <!-- Bottom bar -->
      <div class="footer-bottom">
        <p class="footer-copy">&copy; {{ currentYear }} Panayot Kindalov. All rights reserved.</p>
        <button class="back-to-top" @click="scrollToTop" aria-label="Back to top">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="18 15 12 9 6 15"></polyline>
          </svg>
          Back to top
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  background-color: var(--bg-color);
  border-top: 1px solid var(--border-color);
  position: relative;
}

.footer-accent {
  height: 3px;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-dark));
  border-radius: 0 0 2px 2px;
}

.footer-body {
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
  padding: 3rem 0 2rem;
}

/* Brand */
.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.footer-logo {
  display: inline-flex;
  align-items: center;
  font-family: var(--code-font);
  font-weight: 600;
  font-size: 1.1rem;
  letter-spacing: -0.5px;
  text-decoration: none;
  transition: opacity 0.2s ease;
}

.footer-logo:hover {
  opacity: 0.75;
}

.logo-bracket {
  color: var(--primary-color);
  font-weight: 500;
}

.logo-p {
  color: var(--primary-color);
  font-weight: 700;
  font-size: 1.3rem;
}

.logo-name {
  color: var(--text-dark);
  font-weight: 600;
}

.footer-tagline {
  font-size: 0.9rem;
  color: var(--text-light);
  max-width: 22ch;
}

.footer-socials {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.social-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--border-color);
  color: var(--text-light);
  transition: var(--transition);
}

.social-icon:hover {
  color: white;
  background-color: var(--primary-color);
  border-color: var(--primary-color);
  transform: translateY(-2px);
}

.socials-divider {
  width: 1px;
  align-self: stretch;
  background-color: var(--border-color);
  margin: 0 0.25rem;
}

/* share icons: brand-filled + arrow badge to distinguish from profile links */
.share-icon {
  position: relative;
  color: #fff;
}

.share-icon::after {
  content: '\2197';
  position: absolute;
  top: -0.35rem;
  right: -0.35rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background-color: var(--bg-color);
  border: 1px solid var(--border-color);
  color: var(--text-light);
  font-size: 0.6rem;
  line-height: 1;
}

.share-icon--facebook,
.share-icon--facebook:hover {
  background-color: #1877f2;
  border-color: #1877f2;
}

.share-icon--linkedin,
.share-icon--linkedin:hover {
  background-color: #0a66c2;
  border-color: #0a66c2;
}

.share-icon:hover {
  filter: brightness(1.12);
}

/* Nav */
.footer-nav ul {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.footer-nav-heading {
  display: block;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-light);
  margin-bottom: 0.85rem;
}

.footer-link {
  font-size: 0.9rem;
  color: var(--text-light);
  text-decoration: none;
  transition: color 0.2s ease;
}

.footer-link:hover {
  color: var(--primary-color);
}

/* Support */
.footer-support {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.footer-support-text {
  font-size: 0.875rem;
  color: var(--text-light);
  max-width: 26ch;
  line-height: 1.5;
}

.footer-support :deep(.donation) {
  margin-top: 0;
}

.footer-support :deep(.donation-buttons) {
  flex-direction: column;
  align-items: flex-start;
}

/* Bottom bar */
.footer-bottom {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.25rem 0;
  border-top: 1px solid var(--border-color);
}

.footer-copy {
  font-size: 0.82rem;
  color: var(--light-text);
}

.back-to-top {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--text-light);
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  padding: 0.4rem 0.85rem;
  cursor: pointer;
  transition: var(--transition);
}

.back-to-top:hover {
  color: var(--primary-color);
  border-color: var(--primary-color);
  transform: translateY(-2px);
}

@media (min-width: 640px) {
  .footer-bottom {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
}

@media (min-width: 768px) {
  .footer-body {
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
  }

  .footer-tagline {
    max-width: 28ch;
  }

  .footer-nav ul {
    flex-direction: column;
  }
}
</style>
