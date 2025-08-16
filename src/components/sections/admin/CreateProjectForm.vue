<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { supabase } from "@/supabase.js";

const router = useRouter();
const BUCKET = "project-images";

const title = ref("");
const slug = ref("");
const description = ref("");
const tagsInput = ref(""); // comma separated
const coverFile = ref(null); // File | null
const imageFiles = ref([]); // array of Files
const busy = ref(false);
const errorMsg = ref("");
const successMsg = ref("");

function computeSlug() {
  if (slug.value && slug.value.trim()) return slug.value.trim().toLowerCase();
  return title.value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-]/g, "");
}

function onCoverChange(e) {
  coverFile.value = e.target.files?.[0] ?? null;
  generateCoverPreview();
}

function onImagesChange(e) {
  imageFiles.value = e.target.files ? Array.from(e.target.files) : [];
  generateImagesPreviews();
}

const coverPreview = ref(null);
async function generateCoverPreview() {
  coverPreview.value = null;
  if (!coverFile.value) return;
  const reader = new FileReader();
  reader.onload = (ev) => (coverPreview.value = ev.target.result);
  reader.readAsDataURL(coverFile.value);
}

const imagesPreviews = ref([]);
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
  // IMPORTANT: remotePath is a path INSIDE the bucket (do NOT include the bucket name)
  // Example: projects/<slug>/cover_123_filename.jpg
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(remotePath, file, { upsert: true });
  if (error) throw error;

  // get public url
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

async function handleCreate() {
  errorMsg.value = "";
  successMsg.value = "";
  busy.value = true;

  try {
    if (!title.value.trim()) throw new Error("Title is required");

    const projectSlug = computeSlug();
    if (!projectSlug) throw new Error("Invalid project slug");

    // prepare tags array
    const tags = tagsInput.value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    // 1) upload cover first (if provided)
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

    const { error } = await supabase
      .from("projects")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;

    successMsg.value = "Project created successfully";
    setTimeout(() => router.push("/projects"), 700);
  } catch (err) {
    console.error("Create project error", err);
    errorMsg.value = err?.message || "Failed to create project";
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
      <label>Title</label>
      <input v-model="title" type="text" placeholder="Project title" />
    </div>

    <div class="form-group">
      <label>Slug (optional)</label>
      <input
        v-model="slug"
        type="text"
        placeholder="project-slug (auto from title if empty)"
      />
      <small class="muted">Slug will be auto-generated if empty.</small>
    </div>

    <div class="form-group">
      <label>Description</label>
      <textarea
        v-model="description"
        rows="5"
        placeholder="Short description"
      ></textarea>
    </div>

    <div class="form-group">
      <label>Tags (comma separated)</label>
      <input v-model="tagsInput" placeholder="HTML, CSS, Vue" />
    </div>

    <div class="form-group">
      <label>Cover image</label>
      <input type="file" accept="image/*" @change="onCoverChange" />
      <div v-if="coverPreview" class="preview-block">
        <strong>Preview:</strong>
        <div class="preview-wrapper">
          <img :src="coverPreview" alt="cover preview" class="cover-preview" />
        </div>
      </div>
    </div>

    <div class="form-group">
      <label>Other images</label>
      <input type="file" accept="image/*" multiple @change="onImagesChange" />
      <div v-if="imagesPreviews && imagesPreviews.length" class="preview-list">
        <div v-for="(src, i) in imagesPreviews" :key="i" class="preview-item">
          <img :src="src" class="thumb" />
        </div>
      </div>
    </div>

    <div class="actions-row">
      <button class="primary-button" @click="handleCreate" :disabled="busy">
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
</style>
