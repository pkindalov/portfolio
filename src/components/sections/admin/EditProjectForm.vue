<script setup>
import { reactive, ref, computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const toast = useToast();
const router = useRouter();
const route = useRoute();

const BUCKET = "project-images";
const projectId = route.params.id;

// form + existing
const title = ref("");
const slug = ref("");
const description = ref("");
const tagsInput = ref("");
const coverFile = ref(null); // new cover file
const imageFiles = ref([]); // newly added files

const existingCover = ref(null); // URL
const existingImages = ref([]); // array of URLs

// previews
const coverPreview = ref(null);
const imagesPreviews = ref([]);

// UI state
const loading = ref(false);
const busy = ref(false);
const errorMsg = ref("");
const successMsg = ref("");

// validation (same as create)
const errors = reactive({
  title: "",
  slug: "",
  description: "",
  tagsInput: "",
  coverFile: "",
  imageFiles: "",
});

const MAX_FILE_SIZE = 5 * 1024 * 1024;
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

/* ---------------- slugify & transliteration ---------------- */
const cyrillicMap = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sht",
  ъ: "a",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};
function transliterateCyrillic(str) {
  if (!str) return "";
  return str.replace(/[А-Яа-яЁё]/g, (ch) => {
    const lower = ch.toLowerCase();
    return cyrillicMap[lower] ?? "";
  });
}
function slugify(input) {
  if (!input) return "";
  let s = /[А-Яа-яЁё]/.test(input) ? transliterateCyrillic(input) : input;
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  s = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || Date.now().toString(36);
}

/* slug auto-sync: if user edits slug input we treat it as manual */
const slugManual = ref(false);
function onSlugInput(e) {
  slugManual.value = !!(e.target.value && e.target.value.trim());
  validateField("slug");
}
watch(slug, (val) => {
  if (!val || !val.trim()) slugManual.value = false;
});
// **Important**: watch title — if slug isn't manual, update slug live
watch(title, (newTitle) => {
  if (!slugManual.value) {
    slug.value = slugify(newTitle);
    validateField("slug");
  }
});
const computedSlug = computed(() => {
  return slug.value && slug.value.trim()
    ? slugify(slug.value)
    : slugify(title.value);
});
const isSlugManual = computed(() => slugManual.value);

/* ---------------- file previews handlers ---------------- */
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
  const r = new FileReader();
  r.onload = (ev) => (coverPreview.value = ev.target.result);
  r.readAsDataURL(coverFile.value);
}
async function generateImagesPreviews() {
  imagesPreviews.value = [];
  for (const f of imageFiles.value) {
    const r = new FileReader();
    await new Promise((res) => {
      r.onload = (ev) => {
        imagesPreviews.value.push(ev.target.result);
        res();
      };
      r.readAsDataURL(f);
    });
  }
}

/* ---------------- progress counters ---------------- */
const totalUnits = ref(0);
const completedUnits = ref(0);
const uploadPercent = computed(() => {
  if (totalUnits.value === 0) return 0;
  return Math.round((completedUnits.value / totalUnits.value) * 100);
});

/* ---------------- storage helpers ---------------- */
async function uploadFileToStorage(file, remotePath) {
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
  const promises = files.map((file) => {
    const safeName = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
    const path = `projects/${projectSlug}/${prefix}_${safeName}`;
    return uploadFileToStorage(file, path)
      .then((url) => {
        completedUnits.value += 1;
        return url;
      })
      .catch((err) => {
        completedUnits.value += 1;
        throw err;
      });
  });
  return Promise.all(promises);
}

/* robust extraction of storage path from public URL */
function extractStoragePath(url) {
  try {
    if (!url) return null;
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean); // no empty strings
    // Common patterns:
    // - /storage/v1/object/public/<bucket>/<path...>
    // - /object/public/<bucket>/<path...>
    // - or might contain /<bucket>/<path...>
    // 1) find index of 'public' followed by bucket
    const pubIdx = parts.indexOf("public");
    if (pubIdx !== -1 && parts[pubIdx + 1] === BUCKET) {
      return decodeURIComponent(parts.slice(pubIdx + 2).join("/"));
    }
    // 2) find bucket directly
    const bucketIdx = parts.indexOf(BUCKET);
    if (bucketIdx !== -1) {
      return decodeURIComponent(parts.slice(bucketIdx + 1).join("/"));
    }
    // 3) fallback: sometimes URLs encode the path after '/object' differently
    const objIdx = parts.indexOf("object");
    if (
      objIdx !== -1 &&
      parts[objIdx + 1] === "public" &&
      parts[objIdx + 2] === BUCKET
    ) {
      return decodeURIComponent(parts.slice(objIdx + 3).join("/"));
    }
    return null;
  } catch (err) {
    console.warn("extractStoragePath error", err);
    return null;
  }
}

/* remove single storage object by public URL; returns boolean success */
async function removeStorageObjectByUrl(url) {
  const path = extractStoragePath(url);
  if (!path) {
    console.warn("Could not detect storage path from URL:", url);
    return false;
  }
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) {
    console.warn("storage remove error", error);
    return false;
  }
  return true;
}

/* ---------------- fetch project ---------------- */
async function fetchProject() {
  if (!projectId) {
    toast.error("Missing project id");
    return;
  }
  loading.value = true;
  try {
    const { data, error } = await supabase
      .from("projects")
      .select("id,slug,title,description,alt,cover_image,images,tags")
      .eq("id", projectId)
      .single();
    if (error) throw error;
    title.value = data.title || "";
    slug.value = data.slug || "";
    description.value = data.description || "";
    tagsInput.value = (data.tags || []).join(", ");
    existingCover.value = data.cover_image || null;
    existingImages.value = Array.isArray(data.images)
      ? data.images.slice()
      : [];
    coverPreview.value = existingCover.value;
    // if slug is non-empty assume user had it manually set earlier
    slugManual.value = !!(slug.value && slug.value.trim());
  } catch (err) {
    console.error("fetchProject error", err);
    toast.error("Failed to load project: " + (err?.message ?? ""));
  } finally {
    loading.value = false;
  }
}

/* ---------------- delete flow (images & cover) with modal ---------------- */
const showConfirmDelete = ref(false);
const deleting = reactive({ url: null, type: null }); // type: 'image' | 'cover'

function promptDeleteImage(url) {
  deleting.url = url;
  deleting.type = "image";
  showConfirmDelete.value = true;
}
function promptDeleteCover(url) {
  deleting.url = url;
  deleting.type = "cover";
  showConfirmDelete.value = true;
}
function cancelDelete() {
  showConfirmDelete.value = false;
  deleting.url = null;
  deleting.type = null;
}

async function confirmDelete() {
  // called when user confirms modal
  const { url, type } = deleting;
  if (!url || !type) {
    cancelDelete();
    return;
  }

  busy.value = true;
  try {
    // 1) attempt to remove storage object
    const removed = await removeStorageObjectByUrl(url);
    if (!removed) {
      toast.error("Failed to delete file from storage — action cancelled.");
      // do not update DB if storage removal failed (keeps UI consistent)
      return;
    }

    // 2) update DB accordingly
    if (type === "image") {
      const newImages = existingImages.value.filter((u) => u !== url);
      const { error } = await supabase
        .from("projects")
        .update({ images: newImages })
        .eq("id", projectId);
      if (error) throw error;
      existingImages.value = newImages;
      toast.success("Image removed from project and storage.");
    } else if (type === "cover") {
      const { error } = await supabase
        .from("projects")
        .update({ cover_image: null })
        .eq("id", projectId);
      if (error) throw error;
      existingCover.value = null;
      coverPreview.value = null;
      toast.success("Cover removed from project and storage.");
    }
  } catch (err) {
    console.error("confirmDelete error", err);
    toast.error("Failed to remove file: " + (err?.message ?? ""));
  } finally {
    busy.value = false;
    cancelDelete();
  }
}

/* ---------------- update flow (upload new files + update DB) ---------------- */
async function handleUpdate() {
  if (!validateAll()) {
    toast.error("Please fix the errors before updating the project.");
    return;
  }

  busy.value = true;
  errorMsg.value = "";
  successMsg.value = "";

  const coverUnit = coverFile.value ? 1 : 0;
  const imagesUnit = imageFiles.value ? imageFiles.value.length : 0;
  totalUnits.value = coverUnit + imagesUnit;
  completedUnits.value = 0;

  try {
    const projectSlug =
      slug.value && slug.value.trim()
        ? slugify(slug.value)
        : slugify(title.value);
    if (!projectSlug) throw new Error("Invalid project slug.");

    const tags = tagsInput.value
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    // 1) upload new cover if present
    let coverUrl = existingCover.value || null;
    if (coverFile.value) {
      const safeName = `cover_${Date.now()}_${coverFile.value.name.replace(/\s+/g, "_")}`;
      const coverPath = `projects/${projectSlug}/${safeName}`;
      coverUrl = await uploadFileToStorage(coverFile.value, coverPath);
      completedUnits.value += 1;
    }

    // 2) upload new images
    const newImagesUrls = await uploadFiles(
      imageFiles.value,
      projectSlug,
      "img",
    );

    // 3) final images array = existingImages + newImagesUrls
    const finalImages = (existingImages.value || []).slice();
    newImagesUrls.forEach((u) => finalImages.push(u));

    // 4) update DB row
    const payload = {
      slug: projectSlug,
      title: title.value,
      description: description.value,
      alt: title.value,
      cover_image: coverUrl || null,
      images: finalImages,
      tags: tags,
    };
    const { data, error } = await supabase
      .from("projects")
      .update(payload)
      .eq("id", projectId)
      .select()
      .single();
    if (error) throw error;

    successMsg.value = "Project updated";
    toast.success("✅ Project updated");

    // navigate back after slight delay
    setTimeout(() => router.push("/admin/dashboard"), 700);
  } catch (err) {
    console.error("Update project error", err);
    const msg = err?.message || "Failed to update project";
    errorMsg.value = msg;
    toast.error("❌ " + msg);
  } finally {
    busy.value = false;
    // cap completedUnits
    if (totalUnits.value === 0) completedUnits.value = 0;
    else
      completedUnits.value = Math.min(completedUnits.value, totalUnits.value);
  }
}

/* lifecycle */
onMounted(fetchProject);
</script>

<template>
  <div class="admin-card admin-wrap">
    <div class="admin-header">
      <h3 class="section-title no-margin">Edit Project</h3>
    </div>

    <div v-if="loading" class="muted">Loading project…</div>

    <div v-else>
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
          @input="onSlugInput"
          type="text"
          placeholder="project-slug (auto from title if empty)"
          :class="{ 'error-input': errors.slug }"
          @blur="validateField('slug')"
        />
        <div class="slug-row">
          <small v-if="errors.slug" class="error">{{ errors.slug }}</small>
          <small v-else class="muted">
            Preview:
            <strong style="margin-left: 6px">{{ computedSlug }}</strong>
            <span v-if="!isSlugManual" style="margin-left: 6px">— auto</span>
            <span v-else style="margin-left: 6px">— manual</span>
          </small>
        </div>
      </div>

      <div class="form-group">
        <label for="description">Description</label>
        <textarea
          id="description"
          v-model="description"
          rows="5"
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

      <!-- Existing cover -->
      <div v-if="existingCover" class="form-group">
        <label>Existing cover</label>
        <div class="preview-wrapper" style="width: 320px">
          <img :src="existingCover" class="cover-preview" />
          <div style="margin-top: 8px">
            <button
              class="outline-button"
              @click="promptDeleteCover(existingCover)"
              :disabled="busy"
            >
              Remove cover
            </button>
          </div>
        </div>
      </div>

      <div class="form-group">
        <label for="cover">Replace cover (optional)</label>
        <input
          id="cover"
          type="file"
          accept="image/*"
          @change="onCoverChange"
        />
        <small v-if="errors.coverFile" class="error">{{
          errors.coverFile
        }}</small>

        <div v-if="coverPreview" class="preview-block">
          <strong>New cover preview:</strong>
          <div class="preview-wrapper">
            <img
              :src="coverPreview"
              alt="cover preview"
              class="cover-preview"
            />
          </div>
        </div>
      </div>

      <!-- Existing images -->
      <div class="form-group" v-if="existingImages && existingImages.length">
        <label>Existing images</label>
        <div class="preview-list">
          <div v-for="(u, i) in existingImages" :key="u" class="preview-item">
            <img :src="u" class="thumb" />
            <div style="display: flex; gap: 0.5rem; margin-top: 6px">
              <button
                class="outline-button"
                @click="promptDeleteImage(u)"
                :disabled="busy"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
        <small class="muted"
          >Removing an image deletes it from storage and from the project
          immediately.</small
        >
      </div>

      <div class="form-group">
        <label for="images">Add images</label>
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

        <div
          v-if="imagesPreviews && imagesPreviews.length"
          class="preview-list"
        >
          <div v-for="(src, i) in imagesPreviews" :key="i" class="preview-item">
            <img :src="src" class="thumb" />
          </div>
        </div>
      </div>

      <!-- Progress -->
      <div v-if="totalUnits > 0" class="progress-wrap">
        <div class="progress-label">Uploading files — {{ uploadPercent }}%</div>
        <div class="progress-bar">
          <div
            class="progress-fill"
            :style="{ width: uploadPercent + '%' }"
          ></div>
        </div>
        <div class="progress-sub muted" style="margin-top: 6px">
          {{ completedUnits }}/{{ totalUnits }} files uploaded
        </div>
      </div>

      <div class="actions-row">
        <button
          class="primary-button"
          @click="handleUpdate"
          :disabled="busy || !isFormValid"
        >
          <span v-if="!busy">Update Project</span>
          <span v-else>Updating…</span>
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

    <!-- Confirm delete modal (images & cover) -->
    <div
      v-if="showConfirmDelete"
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal">
        <h4>Delete image?</h4>
        <p>
          Are you sure you want to permanently delete this
          <strong>{{
            deleting.type === "cover" ? "cover image" : "image"
          }}</strong>
          from the project and storage?
        </p>

        <div
          style="
            display: flex;
            gap: 0.5rem;
            justify-content: flex-end;
            margin-top: 1rem;
          "
        >
          <button class="outline-button" @click="cancelDelete" :disabled="busy">
            Cancel
          </button>
          <button
            class="primary-button"
            @click="confirmDelete"
            :disabled="busy"
          >
            Yes, delete
          </button>
        </div>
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

/* Modal styles (improved) */
.modal-backdrop {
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
  max-width: 520px;
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}
.slug-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-top: 4px;
  flex-wrap: wrap;
}
</style>
