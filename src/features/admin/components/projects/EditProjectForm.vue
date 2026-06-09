<script setup>
import {reactive, ref, computed, onMounted, watch} from "vue";
import {useRoute, useRouter} from "vue-router";
import {useToast} from "vue-toastification";
import {supabase} from "@/supabase.js";
import RichTextEditor from "@/shared/components/ui/RichTextEditor.vue";
import Switch from "@/shared/components/ui/Switch.vue";
import {useAuthStore} from "@/features/admin/stores/auth.js";
import EditorImagesManager from "@/shared/components/ui/EditorImagesManager.vue";
import {stripPreCodeTagsKeepContent} from "@/shared/utils/common.js";
import PickNumberByRange from "@/shared/components/ui/PickNumberByRange.vue";
import SelectCategory from "@/features/admin/components/projects/categories/SelectCategory.vue";

const toast = useToast();
const router = useRouter();
const route = useRoute();

const BUCKET = "project-images";
const projectId = route.params.id;

// form
const title = ref("");
const slug = ref("");
const description = ref("");
const tagsInput = ref("");
const isDraft = ref(false);
const projectYear = ref(null);
const categoryId = ref(0);

// new uploaded files
const coverFile = ref(null);
const imageFiles = ref([]); // new files to add

// existing resources (objects with state)
const existingCover = ref(null); // { url, toDelete, deleting } or null
const existingImages = ref([]); // array of { url, toDelete, deleting }

// previews
const coverPreview = ref(null);
const imagesPreviews = ref([]);

// UI
const loading = ref(false);
const busy = ref(false);
const errorMsg = ref("");
const successMsg = ref("");

const showRawEditor = ref(false);

// validation (reused from create)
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
const auth = useAuthStore();
const isAdmin = computed(() => auth.isAdmin);

/* ---------- slugify w/ Cyrillic ---------- */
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

/* slug auto-sync */
const slugManual = ref(false);

function onSlugInput(e) {
  slugManual.value = !!(e.target.value && e.target.value.trim());
  validateField("slug");
}

watch(slug, (val) => {
  if (!val || !val.trim()) slugManual.value = false;
});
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

/* ---------- previews ---------- */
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

/* ---------- progress ---------- */
const totalUnits = ref(0);
const completedUnits = ref(0);
const uploadPercent = computed(() => {
  if (totalUnits.value === 0) return 0;
  return Math.round((completedUnits.value / totalUnits.value) * 100);
});

/* ---------- storage helpers ---------- */
async function uploadFileToStorage(file, remotePath) {
  const {error} = await supabase.storage
      .from(BUCKET)
      .upload(remotePath, file, {upsert: true});
  if (error) throw error;
  const {data: publicData} = supabase.storage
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
    const parts = u.pathname.split("/").filter(Boolean);
    const pubIdx = parts.indexOf("public");
    if (pubIdx !== -1 && parts[pubIdx + 1] === BUCKET) {
      return decodeURIComponent(parts.slice(pubIdx + 2).join("/"));
    }
    const bucketIdx = parts.indexOf(BUCKET);
    if (bucketIdx !== -1) {
      return decodeURIComponent(parts.slice(bucketIdx + 1).join("/"));
    }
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

/* remove storage object (returns boolean success) */
async function removeStorageObjectByUrl(url) {
  const path = extractStoragePath(url);
  if (!path) {
    console.warn("Could not detect storage path for URL:", url);
    return false;
  }
  const {error} = await supabase.storage.from(BUCKET).remove([path]);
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
    const {data, error} = await supabase
        .from("projects")
        .select("id,slug,title,description,alt,cover_image,images,tags, year, category_id, isDraft")
        .eq("id", projectId)
        .single();
    if (error) throw error;

    title.value = data.title || "";
    slug.value = data.slug || "";
    description.value = stripPreCodeTagsKeepContent(data.description) || "";
    tagsInput.value = (data.tags || []).join(", ");
    isDraft.value = data.isDraft || false;
    projectYear.value = data.year || new Date().getFullYear();
    categoryId.value = data.category_id || 0;

    existingCover.value = data.cover_image
        ? {url: data.cover_image, toDelete: false, deleting: false}
        : null;
    existingImages.value = (data.images || []).map((u) => ({
      url: u,
      toDelete: false,
      deleting: false,
    }));

    coverPreview.value = existingCover.value?.url ?? null;
    slugManual.value = !!(slug.value && slug.value.trim());
  } catch (err) {
    console.error("fetchProject error", err);
    toast.error("Failed to load project: " + (err?.message ?? ""));
  } finally {
    loading.value = false;
  }
}

/* ---------------- mark-for-delete + undo ---------------- */
const showConfirmDelete = ref(false);
const deleting = reactive({url: null, type: null}); // type: 'image'|'cover'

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

function confirmMarkForDelete() {
  const url = deleting.url;
  const type = deleting.type;
  showConfirmDelete.value = false;

  if (type === "image") {
    const img = existingImages.value.find((i) => i.url === url);
    if (img) {
      img.toDelete = true;
      toast.info("Image marked for deletion — click this toast to undo", {
        timeout: 8000,
        onClick: () => {
          img.toDelete = false;
          toast.success("Undo: image restored");
        },
      });
    }
  } else if (type === "cover") {
    if (existingCover.value) {
      existingCover.value.toDelete = true;
      toast.info("Cover marked for deletion — click this toast to undo", {
        timeout: 8000,
        onClick: () => {
          if (existingCover.value) existingCover.value.toDelete = false;
          toast.success("Undo: cover restored");
        },
      });
      // hide preview if you want:
      coverPreview.value = null;
    }
  }

  deleting.url = null;
  deleting.type = null;
}

async function handleUpdate() {
  if (!validateAll()) {
    toast.error("Please fix the errors before updating the project.");
    return;
  }

  busy.value = true;
  errorMsg.value = "";
  successMsg.value = "";

  // units: 1 per new file uploaded + 1 per file removed (we count removals as units for progress)
  const deletions =
      existingImages.value.filter((i) => i.toDelete).length +
      (existingCover.value?.toDelete ? 1 : 0);
  const uploads =
      (coverFile.value ? 1 : 0) +
      (imageFiles.value ? imageFiles.value.length : 0);
  totalUnits.value = deletions + uploads;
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

    // 1) process deletions first (so DB images array will be correct)
    // delete cover if marked
    if (existingCover.value?.toDelete) {
      existingCover.value.deleting = true;
      const ok = await removeStorageObjectByUrl(existingCover.value.url);
      existingCover.value.deleting = false;
      completedUnits.value += 1;
      if (!ok) {
        toast.error("Failed to delete cover from storage. See console.");
        console.warn("cover deletion failed for", existingCover.value.url);
      } else {
        existingCover.value = null;
      }
    }

    // images deletions
    for (const img of existingImages.value.slice()) {
      if (img.toDelete) {
        img.deleting = true;
        const ok = await removeStorageObjectByUrl(img.url);
        img.deleting = false;
        completedUnits.value += 1;
        if (!ok) {
          toast.error("Failed to delete file from storage. See console.");
          console.warn("image deletion failed for", img.url);
        } else {
          const idx = existingImages.value.findIndex((x) => x.url === img.url);
          if (idx !== -1) existingImages.value.splice(idx, 1);
        }
      }
    }

    // 2) upload cover if a new one was selected
    let coverUrl = existingCover.value?.url ?? null;
    if (coverFile.value) {
      const safeName = `cover_${Date.now()}_${coverFile.value.name.replace(/\s+/g, "_")}`;
      const coverPath = `projects/${projectSlug}/${safeName}`;
      coverUrl = await uploadFileToStorage(coverFile.value, coverPath);
      completedUnits.value += 1;
    }

    // 3) upload new images (parallel)
    const newImagesUrls = await uploadFiles(
        imageFiles.value,
        projectSlug,
        "img",
    );
    completedUnits.value += newImagesUrls.length;

    // 4) final images array = existingImages + newImagesUrls
    const finalImages = (existingImages.value || [])
        .map((i) => i.url)
        .concat(newImagesUrls);


    // 5) update DB row
    const payload = {
      slug: projectSlug,
      title: title.value,
      description: description.value,
      alt: title.value,
      cover_image: coverUrl || null,
      images: finalImages,
      tags: tags,
      isDraft: !!isDraft.value,
      year: projectYear.value,
      category_id: categoryId.value,
    };

    const {data, error} = await supabase
        .from("projects")
        .update(payload)
        .eq("id", projectId)
        .select()
        .single();
    if (error) throw error;

    successMsg.value = "Project updated";
    toast.success("✅ Project updated");

    // reset new-file state & previews
    coverFile.value = null;
    imageFiles.value = [];
    coverPreview.value = null;
    imagesPreviews.value = [];
    // refresh (or navigate away)
    setTimeout(() => router.push("/admin/dashboard"), 700);
  } catch (err) {
    console.error("Update project error", err);
    const msg = err?.message || "Failed to update project";
    errorMsg.value = msg;
    toast.error("❌ " + msg);
  } finally {
    busy.value = false;
    if (totalUnits.value === 0) completedUnits.value = 0;
    else
      completedUnits.value = Math.min(completedUnits.value, totalUnits.value);
  }
}

function onImagesChanged() {
  fetchProject();
}

const pickYear = function (year) {
  projectYear.value = Number.isFinite(year) ? year : new Date().getFullYear();
}

const selectCategory = function (category) {
  categoryId.value = Number.isFinite(category) ? +category : null;
}

function openSavedPreview() {
  if(!projectId) {
    toast.error("Project ID is missing. Project must be saved as a draft first");
    return
  }
  window.open(`/projects/preview/${encodeURIComponent(projectId)}`, "_blank");
}

onMounted(fetchProject);
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header">
        <h3 class="section-title no-margin">Edit Project</h3>
      </div>

      <div v-if="loading" class="muted">Loading project…</div>

      <div v-else>
        <div class="form-grid">
          <div class="form-field">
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

          <div class="form-field">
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
                <strong class="mono">{{ computedSlug }}</strong>
                <span v-if="!isSlugManual" class="muted-small">— auto</span>
                <span v-else class="muted-small">— manual</span>
              </small>
            </div>
          </div>

          <div class="form-field full">
            <label for="description">Description</label>
            <RichTextEditor
                v-model="description"
                :placeholder="'Write a short description...'"
                :uploadPathHint="computedSlug"
            />

            Show raw editor:
            <Switch
                v-model="showRawEditor"
                label-on-text="Raw"
                label-off-text="Preview"
            />
            <textarea
                v-if="showRawEditor"
                rows="15"
                cols="5"
                v-model.lazy="description"
            >{{ description }}</textarea>

            <small v-if="errors.description" class="error">{{
                errors.description
              }}</small>
          </div>


          <div class="form-field">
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
            <p>
              <label for="isDraft">Save as draft</label>
            </p>
            <Switch
                v-model="isDraft"
                label-on-text="Draft"
                label-off-text="Public"
            />
          </div>

          <div class="form-field">
            <label>Existing cover</label>
            <div v-if="existingCover" class="preview-wrapper preview-large">
              <img :src="existingCover.url" class="cover-preview"/>
              <div class="preview-actions">
                <button
                    class="outline-button"
                    @click="promptDeleteCover(existingCover.url)"
                    :disabled="busy || existingCover.deleting"
                >
                  <span v-if="!existingCover.deleting">Remove cover</span>
                  <span v-else>Removing…</span>
                </button>
                <span v-if="existingCover.toDelete" class="muted"
                >Marked for deletion</span
                >
              </div>
            </div>
            <div v-else class="muted">No cover set</div>
          </div>

          <div class="form-field full">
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
              <div class="preview-wrapper preview-large">
                <img
                    :src="coverPreview"
                    alt="cover preview"
                    class="cover-preview"
                />
              </div>
            </div>
          </div>

          <div v-if="isAdmin" class="editImgCont">
            <EditorImagesManager
                :projectId="projectId"
                :slug="slug"
                @changed="onImagesChanged"
            />
          </div>

          <div class="form-field full">
            <label>Existing images</label>
            <div
                v-if="existingImages && existingImages.length"
                class="preview-list"
            >
              <div
                  v-for="(i, idx) in existingImages"
                  :key="i.url"
                  class="preview-item"
              >
                <img :src="i.url" class="thumb"/>
                <div class="preview-actions">
                  <button
                      class="outline-button"
                      @click="promptDeleteImage(i.url)"
                      :disabled="busy || i.deleting"
                  >
                    <span v-if="!i.deleting && !i.toDelete">Remove</span>
                    <span v-else-if="i.deleting">Removing…</span>
                    <span v-else>Marked</span>
                  </button>
                  <span v-if="i.toDelete" class="muted"
                  >Marked for deletion</span
                  >
                </div>
              </div>
            </div>
            <div v-else class="muted">No images</div>
            <small class="muted"
            >Marked items will be deleted from storage only when you click
              Update.</small
            >
          </div>

          <div class="form-group form-field full">
            <PickNumberByRange :end="1990" :start="2040" :default-selected="projectYear" :disabled="false" @emitPickNumber="pickYear" id="pickYear"  name="pickYear"/>
          </div>

          <div class="form-group form-field full">
            <SelectCategory id="selectCategory" :default-selected="categoryId" name="selectCategory" @emitSelectedCategory="selectCategory" />
          </div>

          <div class="form-field full">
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
              <div
                  v-for="src in imagesPreviews"
                  :key="src"
                  class="preview-item"
              >
                <img :src="src" class="thumb"/>
              </div>
            </div>
          </div>
        </div>

        <!-- Progress -->
        <div v-if="totalUnits > 0" class="progress-wrap">
          <div class="progress-label">Progress — {{ uploadPercent }}%</div>
          <div class="progress-bar">
            <div
                class="progress-fill"
                :style="{ width: uploadPercent + '%' }"
            ></div>
          </div>
          <div class="progress-sub muted">
            {{ completedUnits }}/{{ totalUnits }} units completed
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
              @click="openSavedPreview"
              :disabled="busy"
              title="Open saved draft preview (project must be saved first)"
          >
            Preview (saved)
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

      <!-- Confirm mark-for-delete modal -->
      <div
          v-if="showConfirmDelete"
          class="modal-backdrop"
          role="dialog"
          aria-modal="true"
      >
        <div class="modal">
          <h4>Mark for deletion?</h4>
          <p>
            Are you sure you want to mark this file for deletion? It will be
            removed from storage only when you click
            <strong>Update Project</strong>. You can undo from the toast or by
            clicking "Undo" on the item before saving.
          </p>
          <div class="modal-actions">
            <button
                class="outline-button"
                @click="cancelDelete"
                :disabled="busy"
            >
              Cancel
            </button>
            <button
                class="primary-button"
                @click="confirmMarkForDelete"
                :disabled="busy"
            >
              Yes, mark
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Layout offset so card doesn't hide under fixed navbar */
.admin-wrap {
  max-width: 68.75rem;
  margin: 0 auto;
  padding-top: 5.2rem; /* adjust to match your navbar height */
  padding-left: 1rem;
  padding-right: 1rem;
}

.admin-card {
  background: var(--card-bg);
  padding: 1.75rem;
  border-radius: var(--border-radius);
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-md);
  margin-bottom: 2rem;
}

.admin-header {
  margin-bottom: 1.25rem;
}

/* Form grid */
.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem 1.25rem;
}

.form-field {
  display: flex;
  flex-direction: column;
}

.form-field.full {
  grid-column: 1 / -1;
}

/* two-column on wider screens */
@media (min-width: 900px) {
  .form-grid {
    grid-template-columns: 1fr 1fr;
  }

  .form-field.full {
    grid-column: 1 / -1;
  }
}

.form-field label {
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.form-field input,
.form-field textarea {
  padding: 0.85rem 1rem;
  border: 1px solid var(--border-color);
  border-radius: calc(var(--border-radius) / 1.6);
  transition: var(--transition);
  font-size: 1rem;
  background: transparent;
}

.form-field input:focus,
.form-field textarea:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.04);
}

.muted {
  color: var(--text-light);
}

.muted-small {
  font-size: 0.9rem;
  color: var(--text-light);
  margin-left: 6px;
}

.mono {
  font-family: var(--code-font);
}

/* Previews */
.preview-block {
  margin-top: 0.75rem;
}

.preview-wrapper {
  width: 100%;
  margin-top: 0.5rem;
}

.preview-large {
  max-width: 26.25rem;
}

.cover-preview {
  width: 100%;
  height: 10rem;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.preview-list {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.5rem;
  flex-wrap: wrap;
}

.preview-item {
  width: 7.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.thumb {
  width: 100%;
  height: 5rem;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--border-color);
}

/* actions inside preview */
.preview-actions {
  margin-top: 8px;
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

/* modal */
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
  max-width: 32.5rem;
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1rem;
}

/* Progress */
.progress-wrap {
  margin-top: 0.75rem;
}

.progress-bar {
  width: 100%;
  height: 10px;
  background: var(--border-color);
  border-radius: 999px;
  overflow: hidden;
  margin-top: 6px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--primary-color), var(--primary-dark));
  width: 0%;
  transition: width 300ms ease;
}

/* Actions */
.actions-row {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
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

/* Responsive tweak */
@media (min-width: 768px) {
  .cover-preview {
    height: 12.5rem;
  }
}

@media (max-width: 520px) {
  .admin-wrap {
    padding-top: 4rem;
  }

  .form-field{
    max-width: 16rem;
  }

  .actions-row{
    flex-direction: column;
  }

  .preview-wrapper {
    max-width: 100%;
  }

  .preview-large {
    max-width: 100%;
  }
}

.draft-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
  flex-wrap: wrap;
}

.draft-label {
  font-weight: 600;
}

/* visually-hidden helper for accessible inputs */
.sr-only {
  position: absolute !important;
  height: 1px;
  width: 1px;
  overflow: hidden;
  clip: rect(1px, 1px, 1px, 1px);
  white-space: nowrap;
}

/* small helper text under the toggle */
.draft-note {
  display: block;
  margin-left: 0;
  color: var(--text-light);
  font-size: 0.85rem;
  margin-top: 4px;
}
</style>
