<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useCurrentFocusStore } from "@/features/current-focus/stores/currentFocus.js";
import RichTextEditor from "@/shared/components/ui/RichTextEditor.vue";
import FocusItem from "@/features/current-focus/components/FocusItem.vue";

const props = defineProps({
  focusId: {
    type: [String, Number],
    default: null,
  },
});

const router = useRouter();
const store = useCurrentFocusStore();

const isEditMode = Boolean(props.focusId);
const existingImageUrl = ref(null);
const originalImageUrl = ref(null);
const loadError = ref(null);
const showPreview = ref(false);

const STATUS_LABELS = { active: "Active", paused: "Paused", completed: "Completed" };

const previewImageUrl = computed(() => store.imagePreview || existingImageUrl.value || null);

onMounted(async () => {
  store.resetForm();
  if (isEditMode) {
    const focus = await store.fetchFocusById(props.focusId);
    if (!focus) {
      loadError.value = "Focus not found.";
      return;
    }
    store.title = focus.title;
    store.description = focus.description;
    store.progress = focus.progress;
    store.status = focus.status;
    existingImageUrl.value = focus.image_url ?? null;
    originalImageUrl.value = focus.image_url ?? null;
  }
});

onUnmounted(() => {
  store.resetForm();
});

async function handleImageChange(event) {
  const file = event.target.files?.[0] ?? null;
  await store.setImageFile(file);
}

function removeExistingImage() {
  existingImageUrl.value = null;
}

async function handleSubmit() {
  if (store.isBusy) return;
  let result;
  if (isEditMode) {
    result = await store.updateFocus(props.focusId, existingImageUrl.value, originalImageUrl.value);
  } else {
    result = await store.createFocus();
  }
  if (result.ok) {
    router.push("/admin/current-focus");
  }
}

function cancel() {
  router.push("/admin/current-focus");
}
</script>

<template>
  <div class="admin-wrap" :class="{ 'with-preview': showPreview }">
    <div class="admin-card">
      <div class="card-header">
        <h3 class="section-title">{{ isEditMode ? "Edit Focus" : "Add Focus" }}</h3>
        <button type="button" class="outline-button preview-toggle" @click="showPreview = !showPreview">
          {{ showPreview ? "Hide Preview" : "Show Preview" }}
        </button>
      </div>

      <div v-if="store.isLoading" class="loading-state">
        <span class="loading-spinner"></span>
        <span class="muted">Loading…</span>
      </div>
      <div v-else-if="loadError" class="error-msg">{{ loadError }}</div>

      <div v-else class="form-preview-layout" :class="{ split: showPreview }">
        <form @submit.prevent="handleSubmit" novalidate class="focus-form">
          <!-- Title -->
          <div class="field-group" :class="{ error: store.errors.title }">
            <label for="focus-title">Title</label>
            <input
              id="focus-title"
              v-model="store.title"
              type="text"
              placeholder="e.g. Building a Vue portfolio"
              @blur="store.validateField('title')"
            />
            <span v-if="store.errors.title" class="field-error">{{ store.errors.title }}</span>
          </div>

          <!-- Description -->
          <div id="focus-desc" class="field-group" :class="{ error: store.errors.description }">
            <label>Description</label>
            <RichTextEditor
              v-model="store.description"
              placeholder="What are you working on and why?"
              @blur="store.validateField('description')"
            />
            <span v-if="store.errors.description" class="field-error">{{ store.errors.description }}</span>
          </div>

          <!-- Progress -->
          <div class="field-group" :class="{ error: store.errors.progress }">
            <label for="focus-progress">Progress ({{ store.progress }}%)</label>
            <input
              id="focus-progress"
              v-model.number="store.progress"
              type="range"
              min="0"
              max="100"
              step="1"
              @change="store.validateField('progress')"
            />
            <span v-if="store.errors.progress" class="field-error">{{ store.errors.progress }}</span>
          </div>

          <!-- Status -->
          <div class="field-group">
            <label for="focus-status">Status</label>
            <select id="focus-status" v-model="store.status">
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <!-- Image -->
          <div class="field-group" :class="{ error: store.errors.imageFile }">
            <label>Cover Image</label>

            <div v-if="existingImageUrl && !store.imagePreview" class="image-preview-wrap">
              <img :src="existingImageUrl" alt="Current image" class="image-preview" />
              <button type="button" class="outline-button remove-img-btn" @click="removeExistingImage">Remove image</button>
            </div>

            <div v-if="store.imagePreview" class="image-preview-wrap">
              <img :src="store.imagePreview" alt="New image preview" class="image-preview" />
            </div>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              @change="handleImageChange"
            />
            <small class="hint muted">PNG/JPEG/WEBP, max 5MB. {{ isEditMode ? "Upload a new file to replace the current image." : "" }}</small>
            <span v-if="store.errors.imageFile" class="field-error">{{ store.errors.imageFile }}</span>
          </div>

          <div class="form-actions">
            <button type="button" class="outline-button" @click="cancel">Cancel</button>
            <button
              type="submit"
              class="primary-button"
              :disabled="store.isBusy || !store.isFormValid"
            >
              <span v-if="store.isBusy">Saving…</span>
              <span v-else>{{ isEditMode ? "Update" : "Create" }}</span>
            </button>
          </div>
        </form>

        <div v-if="showPreview" class="preview-panel">
          <p class="preview-label muted">Live Preview</p>
          <FocusItem
            :header="store.title || 'Title'"
            :description="store.description"
            :progress-num-percent="store.progress"
            :status="STATUS_LABELS[store.status] ?? store.status"
            :image-url="previewImageUrl"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.admin-wrap {
  max-width: 45rem;
  margin: 2rem auto;
  padding-top: 3.2rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  transition: max-width 0.3s ease;
}

.admin-wrap.with-preview {
  max-width: 75rem;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.preview-toggle {
  white-space: nowrap;
  font-size: 0.85rem;
}

.form-preview-layout {
  display: flex;
  flex-direction: column;
}

.form-preview-layout.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  align-items: start;
}

@media (max-width: 56.25rem) {
  .form-preview-layout.split {
    grid-template-columns: 1fr;
  }
}

.preview-panel {
  position: sticky;
  top: 1rem;
}

.preview-label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0 0 0.75rem;
}

.focus-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-top: 1.25rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field-group label {
  font-weight: 600;
  font-size: 0.9rem;
}

.field-group input[type="text"],
.field-group textarea,
.field-group select {
  padding: 0.55rem 0.7rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.95rem;
  background: var(--card-bg, #fff);
  color: inherit;
  width: 100%;
}

.field-group input[type="range"] {
  width: 100%;
  cursor: pointer;
}

.field-group.error input,
.field-group.error textarea,
.field-group.error select {
  border-color: tomato;
}

.field-error {
  font-size: 0.82rem;
  color: tomato;
}

.hint {
  font-size: 0.82rem;
}

.image-preview-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.image-preview {
  width: 100%;
  max-width: 30rem;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  display: block;
}

.remove-img-btn {
  align-self: flex-start;
  font-size: 0.85rem;
  padding: 0.3rem 0.6rem;
}

.form-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.primary-button, .outline-button {
  min-height: 2.375rem;
  padding: 0.5rem 1rem;
  line-height: 1;
}

.primary-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.muted { color: var(--text-light); }
.error-msg { color: tomato; }

.loading-state {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 0;
}

.loading-spinner {
  display: inline-block;
  width: 1.25rem;
  height: 1.25rem;
  border: 2px solid var(--border-color);
  border-top-color: var(--primary-color);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
