<script setup>
import { reactive, ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { supabase } from "@/supabase.js";

const toast = useToast();
const router = useRouter();
const route = useRoute();

const BUCKET = "project-images";
const projectId = route.params.id;

// form fields
const title = ref("");
const slug = ref("");
const description = ref("");
const tagsInput = ref("");
const coverFile = ref(null); // new cover file (File)
const imageFiles = ref([]); // new additional files (File[])

/* existing (loaded) data */
const existingCover = ref(null); // URL string or null
const existingImages = ref([]); // array of URL strings

/* previews */
const coverPreview = ref(null);
const imagesPreviews = ref([]); // previews for newly selected files

/* UI */
const loading = ref(false);
const busy = ref(false);
const errorMsg = ref("");
const successMsg = ref("");

// validation state (same as create)
const errors = reactive({
  title: "",
  slug: "",
  description: "",
  tagsInput: "",
  coverFile: "",
  imageFiles: "",
});

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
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

/* ---------- slugify (with Cyrillic transliteration) ---------- */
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

const computedSlug = computed(() => {
  if (slug.value && slug.value.trim()) return slugify(slug.value);
  return slugify(title.value);
});
const isSlugManual = computed(() => !!(slug.value && slug.value.trim()));

/* ---------- previews & file handlers ---------- */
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

/* ---------- progress counters (per-file units) ---------- */
const totalUnits = ref(0);
const completedUnits = ref(0);
const uploadPercent = computed(() => {
  if (totalUnits.value === 0) return 0;
  return Math.round((completedUnits.value / totalUnits.value) * 100);
});

/* ---------- storage helpers ---------- */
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

/* ---------- helper to attempt removing storage object by URL ----------
   This tries to find "<bucket>/<path>" inside the public URL and remove it.
   It is best-effort: if it fails, we still proceed with DB update.
*/
async function removeStorageObjectByUrl(url) {
  try {
    if (!url) return;
    // try to find "/project-images/" in URL and take the substring after it
    const marker = `/${BUCKET}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) {
      // try alternate pattern (some public URLs include "/object/public/<bucket>/")
      const alt = `/object/public/${BUCKET}/`;
      const altIdx = url.indexOf(alt);
      if (altIdx !== -1) {
        const path = url.substring(altIdx + alt.length).split("?")[0];
        await supabase.storage.from(BUCKET).remove([decodeURIComponent(path)]);
      }
      return;
    }
    const path = decodeURIComponent(
      url.substring(idx + marker.length).split("?")[0],
    );
    if (path) {
      await supabase.storage.from(BUCKET).remove([path]);
    }
  } catch (err) {
    console.warn("Failed to remove storage file for URL", url, err);
    // ignore — deletion optional
  }
}

/* ---------- fetch project ---------- */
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
    // populate fields
    title.value = data.title || "";
    slug.value = data.slug || "";
    description.value = data.description || "";
    tagsInput.value = (data.tags || []).join(", ");
    existingCover.value = data.cover_image || null;
    existingImages.value = Array.isArray(data.images)
      ? data.images.slice()
      : [];
    // set previews for existing cover (we don't need to fetch new preview)
    coverPreview.value = existingCover.value;
  } catch (err) {
    console.error("fetchProject error", err);
    toast.error("Failed to load project: " + (err?.message ?? ""));
  } finally {
    loading.value = false;
  }
}

/* ---------- image removal from existing images ---------- */
const removedExistingImages = ref([]); // URLs the user removed

function removeExistingImage(url) {
  // remove from array used for DB
  existingImages.value = existingImages.value.filter((u) => u !== url);
  removedExistingImages.value.push(url);
}

/* ---------- lifecycle ---------- */
onMounted(() => {
  fetchProject();
});

/* ---------- update flow ---------- */
async function handleUpdate() {
  if (!validateAll()) {
    toast.error("Please fix the errors before updating the project.");
    return;
  }

  busy.value = true;
  errorMsg.value = "";
  successMsg.value = "";

  // set up progress units: cover (if new) + number of new images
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

    // tags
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

    // 2) upload new additional images
    const newImagesUrls = await uploadFiles(
      imageFiles.value,
      projectSlug,
      "img",
    );

    // build final images array: existingImages (after removals) + newImagesUrls
    const finalImages = (existingImages.value || []).slice();
    newImagesUrls.forEach((u) => finalImages.push(u));

    // 3) update DB row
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

    // 4) attempt to delete removed existing images from storage (best-effort)
    for (const url of removedExistingImages.value) {
      // removeStorageObjectByUrl won't block UI if fails
      removeStorageObjectByUrl(url);
    }

    successMsg.value = "Project updated";
    toast.success("✅ Project updated");

    // reset local state and navigate back
    setTimeout(() => router.push("/admin/dashboard"), 700);
  } catch (err) {
    console.error("Update project error", err);
    const msg = err?.message || "Failed to update project";
    errorMsg.value = msg;
    toast.error("❌ " + msg);
  } finally {
    busy.value = false;
    // ensure progress caps
    if (totalUnits.value === 0) completedUnits.value = 0;
    else
      completedUnits.value = Math.min(completedUnits.value, totalUnits.value);
  }
}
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
          type="text"
          placeholder="project-slug (auto from title if empty)"
          :class="{ 'error-input': errors.slug }"
          @blur="validateField('slug')"
        />
        <div
          style="
            display: flex;
            gap: 0.5rem;
            align-items: center;
            margin-top: 4px;
          "
        >
          <small v-if="errors.slug" class="error">{{ errors.slug }}</small>
          <small v-else class="muted">
            Preview:
            <strong style="margin-left: 6px">{{ computedSlug }}</strong>
            <span v-if="!isSlugManual" class="muted" style="margin-left: 6px"
              >— auto</span
            >
            <span v-else class="muted" style="margin-left: 6px">— manual</span>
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
            <button
              class="outline-button"
              @click="removeExistingImage(u)"
              style="margin-top: 6px"
            >
              Remove
            </button>
          </div>
        </div>
        <small class="muted"
          >Removing an image will exclude it from the project (and attempts to
          delete the storage object).</small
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
      <div v-if="totalUnits > 0" class="progress-wrap" aria-hidden="false">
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
