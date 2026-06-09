<script setup>
import {ref, computed, watch} from "vue";
import {supabase} from "@/supabase.js"; // assumes same import path
import {useToast} from "vue-toastification";

const BUCKET = "project-images";

// props
const props = defineProps({
  projectId: {type: [String, Number], required: false},
  slug: {type: String, required: true}, // project slug required to list folder
});

// emits not strictly required but we keep an event when changes happen
const emit = defineEmits(["changed"]);

// UI state
const visible = ref(false);
const loading = ref(false);
const storageFiles = ref([]); // { name, path, publicUrl, sizeReadable, updatedAt }
const embeddedUrls = ref([]);
const deleting = ref({}); // map path -> bool
const batchDeleting = ref(false);
const deletingMap = deleting; // alias
const confirm = ref(null); // { type: 'file'|'url', name, path, url }
const confirming = ref(false);
const updatingDb = ref(false);

const toast = useToast();

function open() {
  visible.value = true;
  refresh();
}

function close() {
  visible.value = false;
}

// helpers
function shortUrl(u) {
  if (!u) return "";
  try {
    const p = new URL(u);
    return (
        p.pathname.replace(/^\/+/, "").slice(0, 80) + (u.length > 80 ? "…" : "")
    );
  } catch {
    return u.slice(0, 80) + (u.length > 80 ? "…" : "");
  }
}

function formatBytes(n) {
  if (!n && n !== 0) return "";
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
  return Math.round(n / (1024 * 1024)) + " MB";
}

// derive folder path
const folderPath = computed(() => {
  const s = String(props.slug || "").trim();
  return s ? `projects/${s}` : null;
});

async function fetchStorageFiles() {
  storageFiles.value = [];
  if (!folderPath.value) return;
  loading.value = true;
  try {
    // list folder (limit tuned to 1000; adjust if you expect more)
    const {data: list, error} = await supabase.storage
        .from(BUCKET)
        .list(folderPath.value, {limit: 1000});
    if (error) throw error;
    if (!Array.isArray(list)) {
      storageFiles.value = [];
      return;
    }
    const entries = await Promise.all(
        list.map(async (it) => {
          const path = `${folderPath.value}/${it.name}`;
          // get public url
          const {data: publicData} = supabase.storage
              .from(BUCKET)
              .getPublicUrl(path);
          const publicUrl =
              publicData?.publicUrl ?? publicData?.publicURL ?? null;
          return {
            name: it.name,
            path,
            publicUrl,
            sizeReadable: it.size ? formatBytes(it.size) : "",
            updatedAt: it.updated_at
                ? new Date(it.updated_at).toLocaleString()
                : "",
          };
        }),
    );
    storageFiles.value = entries;
  } catch (err) {
    console.error("fetchStorageFiles error", err);
    toast.error("Failed to list storage folder: " + (err?.message ?? ""));
  } finally {
    loading.value = false;
  }
}

async function fetchEmbeddedFromProject() {
  embeddedUrls.value = [];
  if (!props.projectId) return;
  try {
    const {data, error} = await supabase
        .from("projects")
        .select("description")
        .eq("id", props.projectId)
        .single();
    if (error) throw error;
    const desc = data?.description ?? "";
    embeddedUrls.value = extractImageUrlsFromHtml(desc);
  } catch (err) {
    console.warn("fetchEmbeddedFromProject error", err);
    toast.warning(
        "Could not fetch project description to scan embedded images.",
    );
  }
}

async function refresh() {
  await Promise.all([fetchStorageFiles(), fetchEmbeddedFromProject()]);
}

// extract img srcs (same logic you have)
function extractImageUrlsFromHtml(html) {
  if (!html) return [];
  try {
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      return Array.from(doc.querySelectorAll("img"))
          .map((img) => img.getAttribute("src"))
          .filter(Boolean);
    } else {
      const urls = [];
      const re = /<img[^>]+src=(?:'|")([^'"]+)(?:'|")[^>]*>/g;
      let m;
      while ((m = re.exec(html)) !== null) urls.push(m[1]);
      return urls;
    }
  } catch (e) {
    console.warn("extractImageUrlsFromHtml error", e);
    return [];
  }
}

// detect if url belongs to our bucket (quick check)
function isUrlInBucket(url) {
  if (!url || !folderPath.value) return false;
  try {
    const u = new URL(url);
    // check path contains /project-images/ or contains /storage/v1/object/public/<BUCKET>/
    const path = u.pathname || "";
    if (
        path.includes(`/${BUCKET}/`) ||
        path.includes(`/storage/v1/object/public/${BUCKET}/`)
    )
      return true;
    // final fallback: hostname contains your supabase project - we won't try further here
    return url.includes(BUCKET); // cheap check
  } catch {
    return url.includes(BUCKET);
  }
}

// check if a file's publicUrl is referenced in the loaded project description
function isUrlReferencedInProject(url) {
  return embeddedUrls.value.includes(url);
}

// delete single storage file by its path
async function deleteStoragePath(path) {
  if (!path) throw new Error("no path");
  deleting.value[path] = true;
  try {
    const {error} = await supabase.storage.from(BUCKET).remove([path]);
    if (error) throw error;
    toast.success("Deleted " + path.split("/").pop());
    // refresh list & embedded scan
    await refresh();
    emit("changed");
    return true;
  } catch (err) {
    console.error("deleteStoragePath error", err);
    toast.error("Failed to delete: " + (err?.message ?? ""));
    return false;
  } finally {
    deleting.value[path] = false;
  }
}

// delete file by public url (derives path heuristics)
async function deleteByPublicUrl(publicUrl) {
  const path = tryDerivePathFromPublicUrl(publicUrl);
  if (!path) {
    toast.error("Could not derive storage path for this URL.");
    return false;
  }
  return await deleteStoragePath(path);
}

// heuristics to derive path (similar to your store)
function tryDerivePathFromPublicUrl(publicUrl) {
  try {
    const u = new URL(publicUrl);
    const pathname = decodeURIComponent(u.pathname || "");
    const a = `/storage/v1/object/public/${BUCKET}/`;
    const idxA = pathname.indexOf(a);
    if (idxA !== -1) return pathname.slice(idxA + a.length).replace(/^\/+/, "");

    const bucketSeg = `/${BUCKET}/`;
    const bidx = pathname.indexOf(bucketSeg);
    if (bidx !== -1)
      return pathname.slice(bidx + bucketSeg.length).replace(/^\/+/, "");

    const fullStr = publicUrl;
    const bucketPos = fullStr.indexOf(`${BUCKET}/`);
    if (bucketPos !== -1) {
      const after = fullStr.slice(bucketPos + `${BUCKET}/`.length);
      return decodeURIComponent(after.split(/[?#]/)[0]);
    }
    return null;
  } catch (e) {
    console.warn("tryDerivePathFromPublicUrl error", e);
    return null;
  }
}

// confirmation flow
function confirmDeleteFile(f) {
  confirm.value = {
    type: "file",
    name: f.name,
    path: f.path,
    url: f.publicUrl,
  };
}

function confirmDeleteAll() {
  confirm.value = {type: "all", name: "all files in folder"};
}

function cancelConfirm() {
  confirm.value = null;
}

async function doConfirmedDelete() {
  if (!confirm.value) return;
  confirming.value = true;
  try {
    if (confirm.value.type === "file" && confirm.value.path) {
      await deleteStoragePath(confirm.value.path);
    } else if (confirm.value.type === "all" && folderPath.value) {
      batchDeleting.value = true;
      // delete every discovered file
      for (const f of storageFiles.value.slice()) {
        try {
          await deleteStoragePath(f.path);
        } catch (e) {
          console.warn("batch delete issue", e);
        }
      }
      batchDeleting.value = false;
    }
  } finally {
    confirming.value = false;
    confirm.value = null;
  }
}

// delete a file whose URL was embedded
async function deleteEmbeddedByUrl(url) {
  deleting.value[url] = true;
  try {
    const ok = await deleteByPublicUrl(url);
    if (!ok) toast.warning("Tried to delete embedded file but failed.");
    else {
      // refresh embedded list
      await fetchEmbeddedFromProject();
      emit("changed");
    }
  } finally {
    deleting.value[url] = false;
  }
}

// remove references from DB (description/images) — optional
async function removeReferenceFromProject(url) {
  if (!props.projectId) {
    toast.error("Project id required to remove DB references.");
    return;
  }
  updatingDb.value = true;
  try {
    // fetch row
    const {data, error} = await supabase
        .from("projects")
        .select("description,images")
        .eq("id", props.projectId)
        .single();
    if (error) throw error;
    let desc = data?.description ?? "";
    const imagesArr = Array.isArray(data?.images) ? data.images.slice() : [];

    // remove url occurrences in description (simple replace, could be made robust)
    const safeUrl = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(safeUrl, "g");
    desc = desc.replace(re, "");

    // remove from images array if present
    const idx = imagesArr.indexOf(url);
    if (idx !== -1) imagesArr.splice(idx, 1);

    const {error: updErr} = await supabase
        .from("projects")
        .update({description: desc, images: imagesArr})
        .eq("id", props.projectId);
    if (updErr) throw updErr;

    toast.success("Removed reference from project DB.");
    await refresh();
    emit("changed");
  } catch (err) {
    console.error("removeReferenceFromProject error", err);
    toast.error("Failed to update project row: " + (err?.message ?? ""));
  } finally {
    updatingDb.value = false;
  }
}
</script>

<template>
  <div>
    <button class="outline-button" @click="open">Editor Images</button>

    <div v-if="visible" class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal">
        <header class="modal-header">
          <h3>Editor Images — {{ slug || "no slug" }}</h3>
          <button class="close" @click="close" aria-label="Close image manager">✕</button>
        </header>

        <div class="modal-body">
          <div v-if="loading" class="muted">Loading…</div>

          <div v-else>
            <section class="section">
              <h4>Files in storage (projects/{{ slug }})</h4>
              <div v-if="storageFiles.length === 0" class="muted">
                No files found in the folder.
              </div>
              <ul class="file-list">
                <li v-for="f in storageFiles" :key="f.name" class="file-row">
                  <div class="file-left">
                    <img
                        v-if="f.publicUrl"
                        :src="f.publicUrl"
                        class="thumb"
                        loading="lazy"
                        @error="(e) => { e.target.style.display = 'none' }"
                        alt=""
                    />
                    <div class="file-meta">
                      <strong class="fname">{{ f.name }}</strong>
                      <small class="muted"
                      >{{ f.sizeReadable }} • {{ f.updatedAt }}</small
                      >
                      <div class="public-url">
                        <a :href="f.publicUrl" target="_blank" rel="noopener">{{
                            shortUrl(f.publicUrl)
                          }}</a>
                      </div>
                    </div>
                  </div>

                  <div class="file-actions">
                    <button
                        class="outline-button"
                        @click="confirmDeleteFile(f)"
                        :disabled="deleting[f.path]"
                    >
                      <span v-if="!deleting[f.path]">Delete</span>
                      <span v-else>Deleting…</span>
                    </button>

                    <button
                        v-if="projectId && isUrlReferencedInProject(f.publicUrl)"
                        class="primary-button"
                        @click="removeReferenceFromProject(f.publicUrl)"
                        :disabled="updatingDb"
                    >
                      Remove reference from DB
                    </button>
                  </div>
                </li>
              </ul>

              <div
                  v-if="storageFiles.length > 0"
                  class="batch-actions"
              >
                <button class="outline-button" @click="refresh">Refresh</button>
                <button
                    class="primary-button"
                    @click="confirmDeleteAll"
                    :disabled="batchDeleting"
                >
                  <span v-if="!batchDeleting">Delete all</span>
                  <span v-else>Deleting…</span>
                </button>
              </div>
            </section>

            <section class="section section--spaced">
              <h4>Embedded image URLs found in description</h4>
              <div v-if="embeddedUrls.length === 0" class="muted">
                No embedded images found (or project missing).
              </div>
              <ul class="file-list">
                <li
                    v-for="u in embeddedUrls"
                    :key="u"
                    class="embedded-row"
                >
                  <div class="file-left">
                    <img
                        v-if="isUrlInBucket(u)"
                        :src="u"
                        class="thumb"
                        loading="lazy"
                        @error="(e) => { e.target.style.display = 'none' }"
                        alt=""
                    />
                    <div class="embedded-meta">
                      <a :href="u" target="_blank" rel="noopener">{{
                          shortUrl(u)
                        }}</a>
                      <small v-if="isUrlInBucket(u)" class="muted">
                        (in bucket)</small
                      >
                      <small v-else class="muted"> (external)</small>
                    </div>
                  </div>

                  <div class="embedded-actions">
                    <button
                        v-if="isUrlInBucket(u)"
                        class="outline-button"
                        @click="deleteEmbeddedByUrl(u)"
                        :disabled="deleting[u]"
                    >
                      <span v-if="!deleting[u]">Delete file</span>
                      <span v-else>Deleting…</span>
                    </button>

                    <button
                        v-if="projectId"
                        class="primary-button"
                        @click="removeReferenceFromProject(u)"
                        :disabled="updatingDb"
                    >
                      Remove reference from DB
                    </button>
                  </div>
                </li>
              </ul>
            </section>
          </div>
        </div>

        <footer class="modal-footer">
          <button class="outline-button" @click="close">Close</button>
        </footer>
      </div>
    </div>

    <!-- small confirm modal -->
    <div v-if="confirm" class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal small">
        <h4>Confirm delete?</h4>
        <p>
          Are you sure you want to delete
          <strong>{{ confirm.name || confirm.url }}</strong> ? This permanently
          removes the file from storage.
        </p>
        <div class="confirm-actions">
          <button class="outline-button" @click="cancelConfirm">Cancel</button>
          <button
              class="primary-button"
              @click="doConfirmedDelete"
              :disabled="confirming"
          >
            Yes, delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Minimal modal styles — copy your app styles in real project */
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
  max-width: 52.5rem;
  background: var(--card-bg, #fff);
  padding: 1rem;
  border-radius: 8px;
  border: 1px solid var(--border-color, #ddd);
  box-shadow: var(--shadow-lg, 0 6px 30px rgba(0, 0, 0, 0.2));
}

.modal.small {
  max-width: 26.25rem;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.close {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 1.1rem;
}

.modal-body {
  max-height: 60vh;
  overflow: auto;
}

.file-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.file-row,
.embedded-row {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  align-items: center;
  padding: 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--border-color, #eee);
  background: transparent;
}

/* left area: thumb + meta */
.file-left {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  min-width: 0;
  flex: 1 1 auto;
}

.thumb {
  width: 5.25rem;
  height: 4rem;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--border-color, #ddd);
  background: #f6f6f6;
  flex: 0 0 5.25rem;
}

.file-meta {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}

.public-url a {
  color: var(--primary-color, #0ea5e9);
  font-size: 0.85rem;
  text-decoration: none;
  word-break: break-all;
}

.file-actions {
  display: flex;
  gap: 0.5rem;
  white-space: nowrap;
  flex: 0 0 auto;
}

.section {
  margin-bottom: 0.75rem;
}

.section--spaced {
  margin-top: 1rem;
}

.batch-actions {
  margin-top: 0.5rem;
  display: flex;
  gap: 0.5rem;
}

.small {
  max-width: 26.25rem;
  padding: 1rem;
}

.muted {
  color: var(--text-light, #7b7b7b);
}

.primary-button,
.outline-button {
  padding: 0.375rem 0.625rem;
  border-radius: 6px;
  cursor: pointer;
  border: 1px solid var(--border-color, #ddd);
  background: transparent;
  transition: var(--transition, all 0.2s ease-in-out);
}
.primary-button:focus-visible,
.outline-button:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.primary-button {
  background: var(--primary-color, #0ea5e9);
  color: white;
  border-color: var(--primary-dark, #0891b2);
}

.confirm-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1rem;
}

/* Responsive: make sure long names wrap nicely */
.fname {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-block;
  max-width: 26.25rem;
}

.embedded-meta a {
  display: inline-block;
  max-width: 26.25rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
