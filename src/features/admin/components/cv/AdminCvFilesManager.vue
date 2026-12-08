<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useCvFilesStore } from "@/features/cv/stores/cvFiles.js";

const ACCEPT_ATTRIBUTE = ".pdf,.doc,.docx";

const router = useRouter();
const store = useCvFilesStore();

const label = ref("");
const selectedFile = ref(null);
const fileInput = ref(null);
const fileToDelete = ref(null);

onMounted(() => store.fetchAll());

const handleFileChange = function (event) {
  selectedFile.value = event.target.files[0] ?? null;
};

const submitUpload = async function () {
  const result = await store.upload(label.value, selectedFile.value);
  if (!result.ok) return;
  label.value = "";
  selectedFile.value = null;
  fileInput.value.value = "";
};

const confirmDelete = async function () {
  const result = await store.remove(fileToDelete.value);
  if (result.ok) fileToDelete.value = null;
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
        <button class="outline-button" @click="router.push('/admin/dashboard')">Back to dashboard</button>
      </div>

      <form class="upload-form" @submit.prevent="submitUpload">
        <label class="field">
          <span class="field-label">Label</span>
          <input v-model="label" type="text" placeholder="e.g. 2026 – Full-stack" :disabled="store.isBusy" />
        </label>
        <label class="field">
          <span class="field-label">File (PDF, DOC, DOCX – max 10MB)</span>
          <input ref="fileInput" type="file" :accept="ACCEPT_ATTRIBUTE" :disabled="store.isBusy" @change="handleFileChange" />
        </label>
        <button class="primary-button" type="submit" :disabled="store.isBusy">
          {{ store.isBusy ? "Uploading…" : "Upload" }}
        </button>
      </form>

      <div v-if="store.isLoading" class="muted">Loading…</div>
      <div v-else-if="store.loadingError" class="muted error">{{ store.loadingError }}</div>
      <div v-else-if="!store.files.length" class="muted empty">
        No CV versions yet. The site currently serves the built-in fallback PDF.
      </div>

      <div v-else class="file-list">
        <div v-for="cvFile in store.files" :key="cvFile.id" class="file-card">
          <div class="file-info">
            <strong class="file-label">{{ cvFile.label }}</strong>
            <span class="muted file-meta">{{ cvFile.file_name }} · {{ formatDate(cvFile.created_at) }}</span>
          </div>
          <div class="file-actions">
            <span v-if="cvFile.is_active" class="active-badge">Active</span>
            <template v-else>
              <button class="outline-button sm" :disabled="store.busyId === cvFile.id" @click="store.setActive(cvFile)">
                Make active
              </button>
              <button class="outline-button sm danger" :disabled="store.busyId === cvFile.id" @click="fileToDelete = cvFile">
                Delete
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div v-if="fileToDelete" class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="delete-cv-title">
        <h4 id="delete-cv-title">Delete CV version?</h4>
        <p>Delete <strong>{{ fileToDelete.label }}</strong> ({{ fileToDelete.file_name }}) permanently?</p>
        <div class="modal-actions">
          <button class="outline-button" :disabled="store.busyId !== null" @click="fileToDelete = null">Cancel</button>
          <button class="primary-button" :disabled="store.busyId !== null" @click="confirmDelete">Yes, delete</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.admin-wrap {
  max-width: 68.75rem;
  margin: 2rem auto;
  padding-top: 3.2rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  gap: 1rem;
  flex-wrap: wrap;
}

.no-margin { margin: 0; }
.empty { margin-top: 1rem; }

.upload-form {
  display: flex;
  align-items: flex-end;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.5rem;
  padding: 1rem;
  border: 1px dashed var(--border-color);
  border-radius: 10px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1;
  min-width: 14rem;
}

.field-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-light);
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.file-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 0.875rem 1rem;
  background: var(--card-bg, #fff);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  transition: box-shadow 0.2s ease-in-out;
}

.file-card:hover { box-shadow: var(--shadow-md); }

.file-info {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.file-label { word-break: break-word; }
.file-meta { font-size: 0.8rem; word-break: break-all; }

.file-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.active-badge {
  padding: 0.2rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  background-color: rgba(34, 197, 94, 0.12);
  color: #15803d;
}

.outline-button.sm {
  padding: 0.3rem 0.6rem;
  font-size: 0.82rem;
  min-height: 1.875rem;
}

.outline-button.danger {
  border-color: #f87171;
  color: #dc2626;
}

.outline-button.danger:hover:not(:disabled) {
  background-color: rgba(239, 68, 68, 0.06);
}

.primary-button, .outline-button {
  min-height: 2.25rem;
  padding: 0.45rem 0.7rem;
  line-height: 1;
}

.modal-backdrop {
  padding: 1rem;
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  z-index: 3000;
}

.modal {
  width: 100%;
  max-width: 32.5rem;
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}

.modal-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
  justify-content: flex-end;
}

.muted { color: var(--text-light); }
.error { color: tomato; }
</style>
