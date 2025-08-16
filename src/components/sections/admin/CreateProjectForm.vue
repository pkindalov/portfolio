<script setup>
import { reactive, ref, computed } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const toast = useToast();
const router = useRouter();
const BUCKET = "project-images";

const title = ref("");
const slug = ref("");
const description = ref("");
const tagsInput = ref("");
const coverFile = ref(null);
const imageFiles = ref([]);

const busy = ref(false);
const errorMsg = ref("");
const successMsg = ref("");

const coverPreview = ref(null);
const imagesPreviews = ref([]);

const errors = reactive({
  title: "",
  slug: "",
  description: "",
  tagsInput: "",
  coverFile: "",
  imageFiles: "",
});

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per file
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

const rules = {
  title: (v) => {
    if (!v || !v.trim()) return "Title is required.";
    if (v.trim().length < 3) return "Title must be at least 3 characters.";
    return "";
  },
  slug: (v) => {
    if (!v) return "";
    if (!/^[a-z0-9\-]+$/.test(v))
      return "Slug must contain only lowercase letters, numbers and hyphens.";
    return "";
  },
  description: (v) => {
    if (!v || !v.trim()) return "Description is required.";
    if (v.trim().length < 10)
      return "Description must be at least 10 characters.";
    return "";
  },
  tagsInput: (v) => {
    if (!v) return "";
    const tags = v
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (tags.length > 10) return "Maximum 10 tags allowed.";
    return "";
  },
  coverFile: (f) => {
    if (!f) return "";
    if (!ACCEPTED_TYPES.includes(f.type)) return "Cover must be PNG/JPEG/WEBP.";
    if (f.size > MAX_FILE_SIZE) return "Cover must be smaller than 5MB.";
    return "";
  },
  imageFiles: (files) => {
    if (!files || files.length === 0) return "";
    if (files.length > 8) return "Maximum 8 images allowed.";
    for (const f of files) {
      if (!ACCEPTED_TYPES.includes(f.type))
        return "All images must be PNG/JPEG/WEBP.";
      if (f.size > MAX_FILE_SIZE) return "Each image must be smaller than 5MB.";
    }
    return "";
  },
};

function validateField(field) {
  if (field === "coverFile") {
    errors.coverFile = rules.coverFile(coverFile.value);
  } else if (field === "imageFiles") {
    errors.imageFiles = rules.imageFiles(imageFiles.value);
  } else {
    const value = {
      title: title.value,
      slug: slug.value,
      description: description.value,
      tagsInput: tagsInput.value,
    }[field];
    errors[field] = rules[field](value);
  }
}

function validateAll() {
  let ok = true;
  Object.keys(errors).forEach((k) => {
    validateField(k);
    if (errors[k]) ok = false;
  });
  return ok;
}

const isFormValid = computed(() => {
  return (
    rules.title(title.value) === "" &&
    rules.slug(slug.value) === "" &&
    rules.description(description.value) === "" &&
    rules.tagsInput(tagsInput.value) === "" &&
    rules.coverFile(coverFile.value) === "" &&
    rules.imageFiles(imageFiles.value) === ""
  );
});

function onCoverChange(e) {
  coverFile.value = e.target.files?.[0] ?? null;
  validateField("coverFile");
  generateCoverPreview();
}

function onImagesChange(e) {
  imageFiles.value = e.target.files ? Array.from(e.target.files) : [];
  validateField("imageFiles");
  generateImagesPreviews();
}

async function generateCoverPreview() {
  coverPreview.value = null;
  if (!coverFile.value) return;
  const reader = new FileReader();
  reader.onload = (ev) => (coverPreview.value = ev.target.result);
  reader.readAsDataURL(coverFile.value);
}

async function generateImagesPreviews() {
  imagesPreviews.value = [];
  for (const f of imageFiles.value) {
    const reader = new FileReader();
    await new Promise((res) => {
      reader.onload = (ev) => {
        imagesPreviews.value.push(ev.target.result);
        res();
      };
      reader.readAsDataURL(f);
    });
  }
}

async function uploadFileToStorage(file, remotePath) {
  // remotePath must be INSIDE the bucket: e.g. projects/<slug>/cover_123.png
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(remotePath, file, { upsert: true });
  if (error) throw error;
  const { data: publicData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(remotePath);
  const publicUrl = publicData?.publicUrl ?? publicData?.publicURL ?? null;
  if (!publicUrl)
    throw new Error("Failed to get public URL for uploaded file.");
  return publicUrl;
}

async function uploadFiles(files, projectSlug, prefix = "img") {
  if (!files || files.length === 0) return [];
  const uploadPromises = files.map((file) => {
    const safeName = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
    const path = `projects/${projectSlug}/${prefix}_${safeName}`;
    return uploadFileToStorage(file, path);
  });
  return Promise.all(uploadPromises);
}

function computeSlug() {
  if (slug.value && slug.value.trim()) return slug.value.trim().toLowerCase();
  return title.value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-]/g, "");
}

async function handleCreate() {
  if (!validateAll()) {
    toast.error("Please fix the errors before creating the project.");
    return;
  }

  busy.value = true;
  errorMsg.value = "";
  successMsg.value = "";

  try {
    const projectSlug = computeSlug();
    if (!projectSlug) throw new Error("Invalid project slug.");

    const tags = tagsInput.value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    let coverUrl = "";
    if (coverFile.value) {
      const safeName = `cover_${Date.now()}_${coverFile.value.name.replace(/\s+/g, "_")}`;
      const coverPath = `projects/${projectSlug}/${safeName}`;
      coverUrl = await uploadFileToStorage(coverFile.value, coverPath);
    }

    const imagesUrls = await uploadFiles(imageFiles.value, projectSlug, "img");

    const payload = {
      slug: projectSlug,
      title: title.value,
      description: description.value,
      alt: title.value,
      cover_image: coverUrl || null,
      images: imagesUrls,
      tags: tags,
    };

    const { data, error } = await supabase
      .from("projects")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;

    successMsg.value = "Project created successfully";
    toast.success("✅ Project created");
    title.value = "";
    slug.value = "";
    description.value = "";
    tagsInput.value = "";
    coverFile.value = null;
    imageFiles.value = [];
    coverPreview.value = null;
    imagesPreviews.value = [];
    Object.keys(errors).forEach((k) => (errors[k] = ""));

    setTimeout(() => router.push("/projects"), 700);
  } catch (err) {
    console.error("Create project error", err);
    const msg = err?.message || "Failed to create project";
    errorMsg.value = msg;
    toast.error("❌ " + msg);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="admin-card admin-wrap">
    <div class="admin-header">
      <h3 class="section-title no-margin">New Project</h3>
    </div>

    <div class="form-group">
      <label for="title">Title</label>
      <input
        id="title"
        v-model="title"
        type="text"
        placeholder="Project title"
        :class="{ 'error-input': errors.title }"
        @blur="validateField('title')"
      />
      <small v-if="errors.title" class="error">{{ errors.title }}</small>
    </div>

    <div class="form-group">
      <label for="slug">Slug (optional)</label>
      <input
        id="slug"
        v-model="slug"
        type="text"
        placeholder="project-slug (auto from title if empty)"
        :class="{ 'error-input': errors.slug }"
        @blur="validateField('slug')"
      />
      <small v-if="errors.slug" class="error">{{ errors.slug }}</small>
      <small class="muted">Slug will be auto-generated if empty.</small>
    </div>

    <div class="form-group">
      <label for="description">Description</label>
      <textarea
        id="description"
        v-model="description"
        rows="5"
        placeholder="Short description"
        :class="{ 'error-input': errors.description }"
        @blur="validateField('description')"
      ></textarea>
      <small v-if="errors.description" class="error">{{
        errors.description
      }}</small>
    </div>

    <div class="form-group">
      <label for="tags">Tags (comma separated)</label>
      <input
        id="tags"
        v-model="tagsInput"
        placeholder="HTML, CSS, Vue"
        :class="{ 'error-input': errors.tagsInput }"
        @blur="validateField('tagsInput')"
      />
      <small v-if="errors.tagsInput" class="error">{{
        errors.tagsInput
      }}</small>
    </div>

    <div class="form-group">
      <label for="cover">Cover image</label>
      <input id="cover" type="file" accept="image/*" @change="onCoverChange" />
      <small v-if="errors.coverFile" class="error">{{
        errors.coverFile
      }}</small>

      <div v-if="coverPreview" class="preview-block">
        <strong>Preview:</strong>
        <div class="preview-wrapper">
          <img :src="coverPreview" alt="cover preview" class="cover-preview" />
        </div>
      </div>
    </div>

    <div class="form-group">
      <label for="images">Other images</label>
      <input
        id="images"
        type="file"
        accept="image/*"
        multiple
        @change="onImagesChange"
      />
      <small v-if="errors.imageFiles" class="error">{{
        errors.imageFiles
      }}</small>

      <div v-if="imagesPreviews && imagesPreviews.length" class="preview-list">
        <div v-for="(src, i) in imagesPreviews" :key="i" class="preview-item">
          <img :src="src" class="thumb" />
        </div>
      </div>
    </div>

    <div class="actions-row">
      <button
        class="primary-button"
        @click="handleCreate"
        :disabled="busy || !isFormValid"
      >
        <span v-if="!busy">Create Project</span>
        <span v-else>Creating…</span>
      </button>

      <button
        class="outline-button"
        @click="$router.push('/admin/dashboard')"
        :disabled="busy"
      >
        Cancel
      </button>

      <div class="msg">
        <span v-if="errorMsg" class="error">{{ errorMsg }}</span>
        <span v-if="successMsg" class="success">{{ successMsg }}</span>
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
