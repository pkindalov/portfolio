<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useCvFilesStore } from "@/features/cv/stores/cvFiles.js";

const ACCEPT_ATTRIBUTE = ".pdf,.doc,.docx";

const router = useRouter();
const store = useCvFilesStore();

const label = ref("");
const autoLabel = ref("");
const selectedFile = ref(null);
const fileInput = ref(null);
const fileToDelete = ref(null);
const previewFile = ref(null);

const closePreviewOnEscape = function (event) {
  if (event.key === "Escape") previewFile.value = null;
};

onMounted(() => {
  store.fetchAll(1);
  window.addEventListener("keydown", closePreviewOnEscape);
});

onUnmounted(() => window.removeEventListener("keydown", closePreviewOnEscape));

const stripExtension = function (fileName) {
  return fileName.replace(/\.[^.]+$/, "");
};

const handleFileChange = function (event) {
  selectedFile.value = event.target.files[0] ?? null;
  const isLabelUntouched = label.value === "" || label.value === autoLabel.value;
  if (!isLabelUntouched) return;
  autoLabel.value = selectedFile.value ? stripExtension(selectedFile.value.name) : "";
  label.value = autoLabel.value;
};

const submitUpload = async function () {
  const result = await store.upload(label.value, selectedFile.value);
  if (!result.ok) return;
  label.value = "";
  autoLabel.value = "";
  selectedFile.value = null;
  fileInput.value.value = "";
};

const confirmDelete = async function () {
  const result = await store.remove(fileToDelete.value);
  if (result.ok) fileToDelete.value = null;
};

const isPdf = function (fileName) {
  return fileName.toLowerCase().endsWith(".pdf");
};

const getFallbackIconClass = function (fileName) {
  return isPdf(fileName) ? "fa-solid fa-file-pdf" : "fa-solid fa-file-word";
};

const formatDate = function (isoDate) {
  return new Date(isoDate).toLocaleDateString();
};
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header">
        <h3 class="section-title no-margin">CV Files</h3>
        <button class="quiet-link" type="button" @click="router.push('/admin/dashboard')">Dashboard</button>
      </div>

      <form class="upload-form" @submit.prevent="submitUpload">
        <input
          v-model="label"
          class="text-input"
          type="text"
          aria-label="Label"
          placeholder="Label, e.g. 2026 – Full-stack"
          :disabled="store.isBusy"
        />
        <label class="dropzone">
          <input
            ref="fileInput"
            class="visually-hidden"
            type="file"
            :accept="ACCEPT_ATTRIBUTE"
            :disabled="store.isBusy"
            @change="handleFileChange"
          />
          <span v-if="selectedFile" class="dropzone-name">{{ selectedFile.name }}</span>
          <template v-else>
            <span class="dropzone-text">Choose a PDF, DOC or DOCX file</span>
            <span class="muted dropzone-hint">max 10MB</span>
          </template>
        </label>
        <button class="primary-button upload-button" type="submit" :disabled="store.isBusy">
          {{ store.isBusy ? "Uploading…" : "Upload" }}
        </button>
      </form>

      <p v-if="store.isLoading" class="muted state-message">Loading…</p>
      <p v-else-if="store.loadingError" class="state-message error">{{ store.loadingError }}</p>
      <p v-else-if="!store.files.length" class="muted state-message">
        No CV versions yet. The site currently serves the built-in fallback PDF
      </p>

      <ul v-else class="file-list">
        <li
          v-for="cvFile in store.files"
          :key="cvFile.id"
          class="file-row"
          :class="{ 'file-row--active': cvFile.is_active }"
        >
          <div class="file-main">
            <div class="file-thumbnail">
              <img
                v-if="cvFile.thumbnail_path"
                :src="store.getThumbnailUrl(cvFile)"
                alt=""
                loading="lazy"
              />
              <i v-else :class="getFallbackIconClass(cvFile.file_name)" aria-hidden="true"></i>
            </div>
            <div class="file-info">
              <span class="file-label">{{ cvFile.label }}</span>
              <span class="muted file-meta">{{ cvFile.file_name }} · {{ formatDate(cvFile.created_at) }}</span>
            </div>
          </div>
          <div class="file-actions">
            <button
              v-if="isPdf(cvFile.file_name)"
              class="icon-action"
              type="button"
              :aria-label="`Preview ${cvFile.label}`"
              title="Preview"
              @click="previewFile = cvFile"
            >
              <i class="fa-solid fa-eye" aria-hidden="true"></i>
            </button>
            <a
              class="icon-action"
              :href="store.getDownloadUrl(cvFile)"
              download
              :aria-label="`Download ${cvFile.label}`"
              title="Download"
            >
              <i class="fa-solid fa-download" aria-hidden="true"></i>
            </a>
            <span v-if="cvFile.is_active" class="status-pill">Active</span>
            <template v-else>
              <button class="row-button" type="button" :disabled="store.busyId === cvFile.id" @click="store.setActive(cvFile)">
                Make active
              </button>
              <button class="row-button row-button--danger" type="button" :disabled="store.busyId === cvFile.id" @click="fileToDelete = cvFile">
                Delete
              </button>
            </template>
          </div>
        </li>
      </ul>

      <nav v-if="store.totalPages > 1" class="pagination" aria-label="CV files pagination">
        <button class="row-button" type="button" :disabled="store.page === 1 || store.isLoading" @click="store.fetchAll(store.page - 1)">
          Previous
        </button>
        <span class="muted pagination-info">Page {{ store.page }} of {{ store.totalPages }}</span>
        <button class="row-button" type="button" :disabled="store.page >= store.totalPages || store.isLoading" @click="store.fetchAll(store.page + 1)">
          Next
        </button>
      </nav>
    </div>

    <div v-if="previewFile" class="modal-backdrop" @click.self="previewFile = null">
      <div class="modal preview-modal" role="dialog" aria-modal="true" aria-labelledby="preview-cv-title">
        <div class="preview-header">
          <h4 id="preview-cv-title" class="preview-title">{{ previewFile.label }}</h4>
          <div class="preview-actions">
            <a class="row-button" :href="store.getDownloadUrl(previewFile)" download>Download</a>
            <button class="row-button" type="button" aria-label="Close preview" @click="previewFile = null">Close</button>
          </div>
        </div>
        <iframe class="preview-frame" :src="store.getPreviewUrl(previewFile)" :title="`Preview of ${previewFile.label}`"></iframe>
      </div>
    </div>

    <div v-if="fileToDelete" class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="delete-cv-title">
        <h4 id="delete-cv-title" class="modal-title">Delete CV version?</h4>
        <p class="modal-text">Delete <strong>{{ fileToDelete.label }}</strong> ({{ fileToDelete.file_name }}) permanently?</p>
        <div class="modal-actions">
          <button class="outline-button" type="button" :disabled="store.busyId !== null" @click="fileToDelete = null">Cancel</button>
          <button class="primary-button danger-button" type="button" :disabled="store.busyId !== null" @click="confirmDelete">Yes, delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.admin-wrap {
  --danger-color: #b91c1c;
  --success-color: #16a34a;
  --control-height: 2.75rem;
  --row-height: 4rem;
  --focus-ring: 0 0 0 0.1875rem rgba(14, 165, 233, 0.35);
  --ease: 0.2s ease-in-out;

  max-width: 68.75rem;
  margin: 2rem auto;
  padding-top: 3.2rem;
  padding-inline: 0.75rem;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.no-margin { margin: 0; }

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.quiet-link {
  min-height: 2.5rem;
  padding: 0 0.5rem;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--text-light);
  font: inherit;
  cursor: pointer;
  transition: color var(--ease), background-color var(--ease);
}

.quiet-link:hover { color: var(--text-dark); background-color: var(--bg-color); }
.quiet-link:focus-visible { outline: none; box-shadow: var(--focus-ring); }

/* Upload card: one row on desktop, stacked on mobile */
.upload-form {
  display: grid;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 0.75rem;
}

@media (min-width: 48rem) {
  .upload-form {
    grid-template-columns: 1fr 1fr auto;
    align-items: stretch;
  }
}

.text-input {
  width: 100%;
  min-height: var(--control-height);
  padding: 0 0.75rem;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
  background: var(--card-bg);
  color: var(--text-dark);
  font: inherit;
  transition: border-color var(--ease), box-shadow var(--ease), background-color var(--ease);
}

.text-input::placeholder { color: var(--light-text); }
.text-input:hover:not(:disabled) { border-color: var(--light-text); }
.text-input:focus-visible {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: var(--focus-ring);
}
.text-input:disabled { background: var(--bg-color); color: var(--light-text); cursor: not-allowed; }

.dropzone {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  min-height: var(--control-height);
  padding: 0 0.75rem;
  border: 1px dashed var(--light-text);
  border-radius: var(--border-radius);
  background: var(--card-bg);
  color: var(--text-dark);
  cursor: pointer;
  transition: border-color var(--ease), background-color var(--ease), box-shadow var(--ease);
}

.dropzone:hover { border-color: var(--primary-color); background-color: var(--bg-color); }
.dropzone:has(:focus-visible) {
  border-color: var(--primary-color);
  box-shadow: var(--focus-ring);
}
.dropzone:has(:disabled) {
  background: var(--bg-color);
  border-color: var(--border-color);
  color: var(--light-text);
  cursor: not-allowed;
}

.dropzone-text,
.dropzone-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropzone-hint { font-size: 0.875rem; white-space: nowrap; }

.upload-button {
  min-height: var(--control-height);
  padding-inline: 1.5rem;
}

/* Version list */
.file-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--border-color);
  border-radius: 0.75rem;
  overflow: hidden;
}

.file-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: var(--row-height);
  padding: 0.75rem 1rem;
  background: var(--card-bg);
  transition: background-color var(--ease);
}

.file-row + .file-row { border-top: 1px solid var(--border-color); }
.file-row:hover { background-color: var(--bg-color); }
.file-row--active { background-color: var(--bg-color); }

.file-main {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
}

.file-thumbnail {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 4rem;
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 0.375rem;
  background: var(--bg-color);
  color: var(--text-light);
  font-size: 1.25rem;
}

.file-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}

.file-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.file-label {
  color: var(--text-dark);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.file-meta { font-size: 0.875rem; overflow-wrap: anywhere; }

.file-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding-inline: 0.5rem;
  color: var(--text-light);
  font-size: 0.875rem;
}

.status-pill::before {
  content: "";
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--success-color);
}

.row-button {
  min-height: 2.5rem;
  padding: 0 0.75rem;
  border: 1px solid var(--border-color);
  border-radius: 0.375rem;
  background: transparent;
  color: var(--text-dark);
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
  transition: color var(--ease), background-color var(--ease), border-color var(--ease), box-shadow var(--ease);
}

.row-button:hover:not(:disabled) { border-color: var(--primary-color); color: var(--primary-dark); }
.row-button:active:not(:disabled) { background-color: var(--bg-color); }
.row-button:focus-visible { outline: none; border-color: var(--primary-color); box-shadow: var(--focus-ring); }
.row-button:disabled { color: var(--light-text); cursor: not-allowed; }

.row-button--danger { border-color: transparent; color: var(--text-light); }
.row-button--danger:hover:not(:disabled) {
  border-color: transparent;
  background-color: rgba(185, 28, 28, 0.08);
  color: var(--danger-color);
}

@media (max-width: 36rem) {
  .file-row { flex-wrap: wrap; }
  .file-actions { margin-left: auto; }
}

/* Empty, loading and error */
.state-message {
  margin: 0;
  padding: 2rem 1rem;
  text-align: center;
}

.error { color: var(--danger-color); }
.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1rem;
}

.pagination-info { font-size: 0.875rem; }

.muted { color: var(--text-light); }

/* Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.45);
}

.modal {
  width: 100%;
  max-width: 28rem;
  padding: 1.5rem;
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 0.75rem;
  box-shadow: var(--shadow-lg);
}

.icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid transparent;
  border-radius: 0.375rem;
  background: transparent;
  color: var(--text-light);
  cursor: pointer;
  text-decoration: none;
  transition: color var(--ease), background-color var(--ease), border-color var(--ease), box-shadow var(--ease);
}

.icon-action:hover { color: var(--primary-dark); background-color: var(--bg-color); }
.icon-action:focus-visible { outline: none; border-color: var(--primary-color); box-shadow: var(--focus-ring); }

a.row-button {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

.preview-modal {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-width: 60rem;
  height: 85vh;
  padding: 1rem;
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.preview-title {
  margin: 0;
  font-weight: 600;
  color: var(--text-dark);
  overflow-wrap: anywhere;
}

.preview-actions { display: flex; flex-shrink: 0; gap: 0.5rem; }

.preview-frame {
  flex: 1;
  width: 100%;
  border: 1px solid var(--border-color);
  border-radius: 0.5rem;
  background: var(--bg-color);
}

.modal-title { margin: 0 0 0.5rem; font-weight: 600; color: var(--text-dark); }
.modal-text { margin: 0; color: var(--text-light); overflow-wrap: anywhere; }

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.modal-actions .outline-button,
.modal-actions .primary-button { min-height: var(--control-height); padding-inline: 1.25rem; }

.danger-button { background-color: var(--danger-color); border-color: var(--danger-color); }
.danger-button:hover:not(:disabled) { background-color: #991b1b; border-color: #991b1b; }

@media (prefers-reduced-motion: reduce) {
  .quiet-link, .text-input, .dropzone, .file-row, .row-button { transition: none; }
}
</style>
