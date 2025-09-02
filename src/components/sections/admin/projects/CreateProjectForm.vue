<script setup>
import { ref, computed, watch } from "vue";
import { useRouter } from "vue-router";
import { useProjectsStore } from "@/stores/projects";

const projects = useProjectsStore();
const router = useRouter();

const coverInputRef = ref(null);
const imagesInputRef = ref(null);

const computedSlug = computed(() => projects.computeSlug());
const isSlugManual = computed(() => !!(projects.slug && projects.slug.trim()));
const uploadPercent = computed(() => projects.uploadPercent); // getter from store
const isFormValid = computed(() => projects.isFormValid);

function onCoverChange(e) {
  const file = e.target.files?.[0] ?? null;
  projects.setCoverFile(file);
  // if user cleared file input, ensure store is in sync
  if (!file) {
    // make sure DOM input is cleared
    if (coverInputRef.value) coverInputRef.value.value = "";
  }
}

function onImagesChange(e) {
  const files = e.target.files ? Array.from(e.target.files) : [];
  projects.setImageFiles(files);
  if (!files.length && imagesInputRef.value) imagesInputRef.value.value = "";
}

function handleCreate() {
  // store.createProject performs validation and shows toasts itself
  projects.createProject();
}

function handleCancel() {
  router.push("/admin/dashboard");
}

// When store clears coverFile or imageFiles, clear the input DOM value so UI resets completely
watch(
    () => projects.coverFile,
    (v) => {
      if (!v && coverInputRef.value) coverInputRef.value.value = "";
    }
);
watch(
    () => projects.imageFiles,
    (v) => {
      if ((!v || v.length === 0) && imagesInputRef.value) imagesInputRef.value.value = "";
    }
);
</script>

<template>
  <div class="admin-card admin-wrap">
    <div class="form-group">
      <label for="title">Title</label>
      <input
          id="title"
          v-model="projects.title"
          type="text"
          placeholder="Project title"
          :class="{ 'error-input': projects.errors.title }"
          @blur="projects.validateField('title')"
      />
      <small v-if="projects.errors.title" class="error">{{ projects.errors.title }}</small>
    </div>

    <div class="form-group">
      <label for="slug">Slug (optional)</label>
      <input
          id="slug"
          v-model="projects.slug"
          type="text"
          placeholder="project-slug (auto from title if empty)"
          :class="{ 'error-input': projects.errors.slug }"
          @blur="projects.validateField('slug')"
      />
      <div style="display:flex; gap:0.5rem; align-items:center; margin-top:4px;">
        <small v-if="projects.errors.slug" class="error">{{ projects.errors.slug }}</small>
        <small v-else class="muted">
          Preview: <strong style="margin-left:6px">{{ computedSlug }}</strong>
          <span v-if="!isSlugManual" class="muted" style="margin-left:6px">— auto</span>
          <span v-else class="muted" style="margin-left:6px">— manual</span>
        </small>
      </div>
    </div>

    <div class="form-group">
      <label for="description">Description</label>
      <textarea
          id="description"
          v-model="projects.description"
          rows="5"
          placeholder="Short description"
          :class="{ 'error-input': projects.errors.description }"
          @blur="projects.validateField('description')"
      ></textarea>
      <small v-if="projects.errors.description" class="error">{{ projects.errors.description }}</small>
    </div>

    <div class="form-group">
      <label for="tags">Tags (comma separated)</label>
      <input
          id="tags"
          v-model="projects.tagsInput"
          placeholder="HTML, CSS, Vue"
          :class="{ 'error-input': projects.errors.tagsInput }"
          @blur="projects.validateField('tagsInput')"
      />
      <small v-if="projects.errors.tagsInput" class="error">{{ projects.errors.tagsInput }}</small>
    </div>

    <div class="form-group">
      <label for="cover">Cover image</label>
      <input
          id="cover"
          ref="coverInputRef"
          type="file"
          accept="image/*"
          @change="onCoverChange"
      />
      <small v-if="projects.errors.coverFile" class="error">{{ projects.errors.coverFile }}</small>

      <div v-if="projects.coverPreview" class="preview-block">
        <strong>Preview:</strong>
        <div class="preview-wrapper">
          <img :src="projects.coverPreview" alt="cover preview" class="cover-preview" />
        </div>
      </div>
    </div>

    <div class="form-group">
      <label for="images">Other images</label>
      <input
          id="images"
          ref="imagesInputRef"
          type="file"
          accept="image/*"
          multiple
          @change="onImagesChange"
      />
      <small v-if="projects.errors.imageFiles" class="error">{{ projects.errors.imageFiles }}</small>

      <div v-if="projects.imagesPreviews && projects.imagesPreviews.length" class="preview-list">
        <div v-for="(src, i) in projects.imagesPreviews" :key="i" class="preview-item">
          <img :src="src" class="thumb" />
        </div>
      </div>
    </div>

    <!-- Progress bar -->
    <div v-if="projects.totalUnits > 0" class="progress-wrap" aria-hidden="false">
      <div class="progress-label">Uploading files — {{ uploadPercent }}%</div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: uploadPercent + '%' }"></div>
      </div>
      <div class="progress-sub muted" style="margin-top:6px">
        {{ projects.completedUnits }}/{{ projects.totalUnits }} files uploaded
      </div>
    </div>

    <div class="actions-row">
      <button class="primary-button" @click="handleCreate" :disabled="projects.busy || !isFormValid">
        <span v-if="!projects.busy">Create Project</span>
        <span v-else>Creating…</span>
      </button>

      <button class="outline-button" @click="handleCancel" :disabled="projects.busy">
        Cancel
      </button>

      <div class="msg">
        <span v-if="projects.errorMsg" class="error">{{ projects.errorMsg }}</span>
        <span v-if="projects.successMsg" class="success">{{ projects.successMsg }}</span>
      </div>
    </div>
  </div>
</template>


<style scoped>
.admin-wrap {
  max-width: 900px;
  margin: 0 auto;
}
.no-margin {
  margin: 0;
}
.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.admin-card {
  background: var(--card-bg);
  padding: 1.5rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.form-group input,
.form-group textarea {
  padding: 0.75rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: calc(var(--border-radius) / 1.6);
  transition: var(--transition);
  font-size: 0.95rem;
  background: transparent;
}
.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.04);
}
.muted {
  color: var(--text-light);
}

/* Previews */
.preview-block {
  margin-top: 0.75rem;
}
.preview-wrapper {
  width: 260px;
  margin-top: 0.5rem;
}
.cover-preview {
  width: 100%;
  height: 140px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}
.preview-list {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
  flex-wrap: wrap;
}
.preview-item {
  width: 120px;
}
.thumb {
  width: 100%;
  height: 80px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--border-color);
}

/* Progress */
.progress-wrap {
  margin: 1rem 0;
}
.progress-label {
  font-size: 0.9rem;
  margin-bottom: 6px;
}
.progress-bar {
  width: 100%;
  height: 10px;
  background: var(--border-color);
  border-radius: 999px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-dark));
  width: 0%;
  transition: width 300ms ease;
}
.progress-sub {
  font-size: 0.85rem;
}

/* Actions */
.actions-row {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
  align-items: center;
}
.msg {
  margin-left: auto;
}
.error {
  color: #c0392b;
}
.success {
  color: green;
}
.error-input {
  border-color: #c0392b;
}
.primary-button[disabled] {
  background-color: #ccc;
  cursor: not-allowed;
}
</style>
