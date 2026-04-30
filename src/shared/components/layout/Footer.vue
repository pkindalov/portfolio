<script setup></script>
<template>
  <footer class="footer">
    <div class="container">
      <p>&copy; 2025 Panayot Kindalov. All rights reserved.</p>
      <router-link :to="{path: '/', hash: '#home'}" class="back-to-top" aria-label="Back to top">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
      </router-link>
    </div>
  </footer>
</template>
<style scoped>
/* Footer */
.footer {
  background-color: var(--bg-color);
  padding: 2rem 0;
  text-align: center;
  position: relative;
}

.back-to-top {
  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  right: 2rem;
  top: 50%;
  transform: translateY(-50%);
  width: 48px;
  height: 48px;
  background-color: var(--primary-color);
  color: white;
  border-radius: 50%;
  transition: var(--transition);
}

.back-to-top:hover {
  background-color: var(--primary-dark);
  transform: translateY(-60%);
}
</style>
