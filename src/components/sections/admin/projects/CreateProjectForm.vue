<script setup>
/* TipTap implementation (defensive about editor shape) */
import { ref, computed, watch, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import { useProjectsStore } from "@/stores/projects";

import { EditorContent, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import DOMPurify from "dompurify";
import RichTextEditor from "@/components/ui/RichTextEditor.vue";

const projects = useProjectsStore();
const router = useRouter();

const coverInputRef = ref(null);
const imagesInputRef = ref(null);
const imagePicker = ref(null);
const editorUploading = ref(false);
const showRawEditor = ref(false);

const computedSlug = computed(() => projects.computedSlug);
const isSlugManual = computed(() => !!(projects.slug && projects.slug.trim()));
const uploadPercent = computed(() => projects.uploadPercent);
const isFormValid = computed(() => projects.isFormValid);

// helper: safe accessors that handle Editor instance or potential ref/proxy shapes
function safeGetEditorInstance(maybeEditor) {
  if (!maybeEditor) return null;
  if (typeof maybeEditor.getHTML === "function") return maybeEditor;
  if (maybeEditor.value && typeof maybeEditor.value.getHTML === "function")
    return maybeEditor.value;
  return null;
}
function safeGetHTML(maybeEditor) {
  const ed = safeGetEditorInstance(maybeEditor);
  if (!ed) return "";
  try {
    return ed.getHTML();
  } catch {
    return "";
  }
}
function safeSetContent(maybeEditor, content) {
  const ed = safeGetEditorInstance(maybeEditor);
  if (!ed) return false;
  try {
    // use commands if available (preferred)
    if (ed.commands && typeof ed.commands.setContent === "function") {
      ed.commands.setContent(content || "");
      return true;
    }
    // fallback to setting root HTML (less ideal)
    if (ed.view && ed.view.dom) {
      ed.view.dom.innerHTML = content || "";
      return true;
    }
  } catch (e) {
    console.warn("safeSetContent failed", e);
  }
  return false;
}

// create the editor
const editor = useEditor({
  extensions: [
    StarterKit,
    // Link.configure({ openOnClick: true }),
    Image,
    Placeholder.configure({ placeholder: "Write a short description..." }),
  ],
  content: projects.description || "",
  onUpdate({ editor: ed }) {
    // ed should be the Editor instance passed by TipTap; use safeGetHTML
    const raw = safeGetHTML(ed);
    const safe = DOMPurify.sanitize(raw || "");
    // avoid toggling if equal
    if ((projects.description || "") !== safe) {
      projects.description = safe === "<p><br></p>" ? "" : safe;
    }
  },
  onBlur({ editor: ed }) {
    // validate description on blur; ensure store has sanitized value
    const raw = safeGetHTML(ed);
    projects.description = DOMPurify.sanitize(raw || "") === "<p><br></p>" ? "" : DOMPurify.sanitize(raw || "");
    projects.validateField("description");
  },
});


watch(
    () => projects.description,
    (v) => {
      const current = safeGetHTML(editor);
      const sanitized = DOMPurify.sanitize(v || "");
      if (sanitized !== current) {
        safeSetContent(editor, sanitized || "");
      }
    }
);

// toolbar actions
function toggleBold() {
  const ed = safeGetEditorInstance(editor);
  ed?.chain().focus().toggleBold().run();
}
function toggleItalic() {
  const ed = safeGetEditorInstance(editor);
  ed?.chain().focus().toggleItalic().run();
}
function toggleBullet() {
  const ed = safeGetEditorInstance(editor);
  ed?.chain().focus().toggleBulletList().run();
}
function addLink() {
  const url = prompt("Enter URL (include https://)");
  if (!url) return;
  const ed = safeGetEditorInstance(editor);
  ed?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
}

// IMAGE HANDLING
function triggerImagePick() {
  imagePicker.value && imagePicker.value.click();
}

async function onImagePicked(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  // basic validation (same as your store)
  const accepted = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
  const MAX_FILE = 5 * 1024 * 1024;
  if (!accepted.includes(file.type)) {
    alert("Only PNG/JPEG/WEBP images are allowed.");
    e.target.value = "";
    return;
  }
  if (file.size > MAX_FILE) {
    alert("Image must be smaller than 5MB.");
    e.target.value = "";
    return;
  }

  editorUploading.value = true;
  try {
    const slug = projects.computedSlug || String(Date.now().toString(36));
    const safeName = `editor_${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
    const path = `projects/${slug}/${safeName}`;

    // call your store action (uses supabase)
    const publicUrl = await projects.uploadFileToStorage(file, path);

    if (!publicUrl) throw new Error("No URL returned from upload.");

    // insert image into editor at selection/cursor
    const ed = safeGetEditorInstance(editor);
    ed?.chain().focus().setImage({ src: publicUrl }).run();
  } catch (err) {
    console.error("editor image upload failed", err);
    alert("Image upload failed — check console for details.");
  } finally {
    editorUploading.value = false;
    e.target.value = "";
  }
}

// cover/images handlers (same as store wiring)
function onCoverChange(e) {
  const file = e.target.files?.[0] ?? null;
  projects.setCoverFile(file);
  if (!file && coverInputRef.value) coverInputRef.value.value = "";
}

function onImagesChange(e) {
  const files = e.target.files ? Array.from(e.target.files) : [];
  projects.setImageFiles(files);
  if (!files.length && imagesInputRef.value) imagesInputRef.value.value = "";
}

// create handling
async function handleCreate() {
  // ensure sanitized one more time
  projects.description = DOMPurify.sanitize(projects.description || "");
  const res = await projects.createProject();
  if (res && res.ok) {
    setTimeout(() => router.push("/projects"), 700);
  } else {
    console.warn("Create failed:", res?.message);
  }
}
function handleCancel() {
  router.push("/admin/dashboard");
}

onBeforeUnmount(() => {
  editor?.destroy && editor.destroy();
});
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
      <RichTextEditor v-model="projects.description" :placeholder="'Short description...'" :uploadPathHint="projects.computedSlug"/>

      <!--      Show raw editor: <button @click="showRawEditor = !showRawEditor">{{showRawEditor ? 'Off' : 'On'}}</button>-->
      Show raw editor:
      <label class="toggle">
        <input
            class="toggle-input"
            type="checkbox"
            v-model="showRawEditor"
            aria-label="Show raw editor"
        />
        <span class="toggle-track" aria-hidden="true">
    <span class="toggle-thumb"></span>
  </span>
        <span class="toggle-text" aria-hidden="true">{{ showRawEditor ? 'On' : 'Off' }}</span>
      </label>

      <textarea v-if="showRawEditor" rows="15" cols="5" v-model="projects.description">{{ projects.description }}</textarea>

      <div style="margin-top:6px">
        <small v-if="projects.errors.description" class="error">{{ projects.errors.description }}</small>
        <small v-else class="muted">You can insert images via the toolbar.</small>
      </div>

      <div v-if="editorUploading" style="margin-top:8px">
        <small class="muted">Uploading image…</small>
      </div>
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

    <!-- Cover -->
    <div class="form-group">
      <label for="cover">Cover image</label>
      <input id="cover" ref="coverInputRef" type="file" accept="image/*" @change="onCoverChange" />
      <small v-if="projects.errors.coverFile" class="error">{{ projects.errors.coverFile }}</small>

      <div v-if="projects.coverPreview" class="preview-block">
        <strong>Preview:</strong>
        <div class="preview-wrapper">
          <img :src="projects.coverPreview" alt="cover preview" class="cover-preview" />
        </div>
      </div>
    </div>

    <!-- Other images -->
    <div class="form-group">
      <label for="images">Other images</label>
      <input id="images" ref="imagesInputRef" type="file" accept="image/*" multiple @change="onImagesChange" />
      <small v-if="projects.errors.imageFiles" class="error">{{ projects.errors.imageFiles }}</small>

      <div v-if="projects.imagesPreviews && projects.imagesPreviews.length" class="preview-list">
        <div v-for="(src, i) in projects.imagesPreviews" :key="i" class="preview-item">
          <img :src="src" class="thumb" />
        </div>
      </div>
    </div>

    <!-- upload progress -->
    <div v-if="projects.totalUnits > 0" class="progress-wrap" aria-hidden="false">
      <div class="progress-label">Uploading files — {{ uploadPercent }}%</div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: uploadPercent + '%' }"></div>
      </div>
      <div class="progress-sub muted" style="margin-top:6px">
        {{ projects.completedUnits }}/{{ projects.totalUnits }} files uploaded
      </div>
    </div>

    <!-- actions -->
    <div class="actions-row">
      <button class="primary-button" @click="handleCreate" :disabled="projects.busy || !isFormValid">
        <span v-if="!projects.busy">Create Project</span>
        <span v-else>Creating…</span>
      </button>

      <button class="outline-button" @click="handleCancel" :disabled="projects.busy">Cancel</button>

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


/* TipTap content */
.tiptap-content { min-height:140px; border:1px solid var(--border-color); border-radius:8px; padding:0.75rem; }
.editor-toolbar { display:flex; gap:6px; margin-bottom:8px; }
.tool { padding:6px 8px; border-radius:6px; border:1px solid var(--border-color); background:transparent; cursor:pointer; }

.tiptap-content {
  min-height: 140px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 0.75rem;
  background: transparent;
  transition: box-shadow .15s ease, border-color .15s ease;
  /* ensure inner editable area fills container nicely */
  box-sizing: border-box;
}

/* the actual editable element inside TipTap is .ProseMirror */
.tiptap-content .ProseMirror {
  min-height: 100px;   /* space for text */
  outline: none;       /* remove browser default focus outline */
  border: none;        /* remove any inner borders */
  padding: 0;          /* outer padding handled by .tiptap-content */
  margin: 0;
  caret-color: var(--primary-color); /* nice caret color */
  box-sizing: border-box;
}

/* remove weird inner rectangle for focused editable (webkit/blink) */
.tiptap-content .ProseMirror:focus {
  outline: none !important;
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.04); /* subtle focus ring */
  border-color: var(--primary-color);
}

/* keep paragraphs compact (no big default margins) */
.tiptap-content .ProseMirror p {
  margin: 0;
  line-height: 1.5;
}

.tiptap-content .ProseMirror .placeholder {
  color: var(--text-light);
}

/* If scoped styles don't reach the editor (rare), use deep selector */
:deep(.tiptap-content .ProseMirror:focus) {
  outline: none;
}

/* Previews (cover/images) */
.preview-block { margin-top:0.75rem; }
.preview-wrapper { width:260px; margin-top:0.5rem; }
.cover-preview { width:100%; height:140px; object-fit:cover; border-radius:8px; border:1px solid var(--border-color); }
.preview-list { display:flex; gap:0.5rem; margin-top:0.5rem; flex-wrap:wrap; }
.preview-item { width:120px; }
.thumb { width:100%; height:80px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color); }

/* Progress */
.progress-wrap { margin:1rem 0; }
.progress-label { font-size:0.9rem; margin-bottom:6px; }
.progress-bar { width:100%; height:10px; background:var(--border-color); border-radius:999px; overflow:hidden; }
.progress-fill { height:100%; background:linear-gradient(90deg,var(--primary-color),var(--primary-dark)); width:0%; transition:width 300ms ease; }
.progress-sub { font-size:0.85rem; }

/* Actions */
.actions-row { display:flex; gap:1rem; margin-top:1rem; align-items:center; }
.msg { margin-left:auto; }
.error { color:#c0392b; }
.success { color:green; }
.error-input { border-color:#c0392b; }
.primary-button[disabled] { background-color:#ccc; cursor:not-allowed; }


.toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
  user-select: none;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial;
}

.toggle-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}


.toggle-track {
  width: 48px;
  height: 28px;
  background: #e5e7eb;           /* light gray */
  border-radius: 9999px;
  position: relative;
  flex-shrink: 0;
  transition: background 200ms ease;
  box-sizing: border-box;
}


.toggle-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 22px;
  height: 22px;
  background: #ffffff;
  border-radius: 50%;
  box-shadow: 0 2px 6px rgba(0,0,0,0.18);
  transition: transform 180ms cubic-bezier(.2,.9,.3,1), box-shadow 180ms;
}

.toggle-input:checked + .toggle-track {
  background: var(--primary-color);
}
.toggle-input:checked + .toggle-track .toggle-thumb {
  transform: translateX(20px); /* computed: track(48) - thumb(22) - margins(3+3) = 20px */
}

.toggle-input:focus-visible + .toggle-track {
  box-shadow: 0 0 0 4px rgb(14, 165, 233, 0.18);
}


.toggle-text {
  font-size: 0.9rem;
  color: #374151;
}


@media (prefers-reduced-motion: reduce) {
  .toggle-track,
  .toggle-thumb {
    transition: none;
  }
}


</style>
