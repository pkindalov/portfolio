<script setup>
import { ref, watch, onBeforeUnmount } from "vue";
import { useToast } from "vue-toastification";
import { EditorContent, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import DOMPurify from "dompurify";

import { useProjectsStore } from "@/features/projects/stores/projects"; // fallback uploader

// Props / emits
const props = defineProps({
  modelValue: { type: String, default: "" }, // v-model
  placeholder: { type: String, default: "Write content..." },
  // optional function (file, suggestedPath) => Promise<publicUrl>
  uploadFile: { type: Function, default: null },
  // optional slug / path hint for uploads
  uploadPathHint: { type: String, default: "" },
});
const emit = defineEmits(["update:modelValue", "blur"]);

// local refs
const imagePicker = ref(null);
const uploading = ref(false);
const toast = useToast();
const projects = useProjectsStore(); // fallback uploader if props.uploadFile not provided

// safe helpers to guard editor shape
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
    if (ed.commands && typeof ed.commands.setContent === "function") {
      ed.commands.setContent(content || "");
      return true;
    }
    if (ed.view && ed.view.dom) {
      ed.view.dom.innerHTML = content || "";
      return true;
    }
  } catch (e) {
    console.warn("safeSetContent failed", e);
  }
  return false;
}

// create tiptap editor
const editor = useEditor({
  extensions: [
    StarterKit,
    // Link.configure({ openOnClick: true }),
    Image,
    Placeholder.configure({ placeholder: props.placeholder }),
  ],
  content: props.modelValue || "",
  onUpdate({ editor: ed }) {
    // sanitize and emit model update
    try {
      const raw = safeGetHTML(ed);
      const safe = DOMPurify.sanitize(raw || "");
      emit("update:modelValue", safe === "<p><br></p>" ? "" : safe);
    } catch (e) {
      // ignore
    }
  },
  onBlur({ editor: ed }) {
    // sanitize and emit
    try {
      const raw = safeGetHTML(ed);
      emit("update:modelValue", DOMPurify.sanitize(raw || "") === "<p><br></p>" ? "" : DOMPurify.sanitize(raw || ""));
    } catch (e) {
      /* noop */
    }
    emit("blur");
  },
});

// watch for external model changes
watch(
    () => props.modelValue,
    (v) => {
      const current = safeGetHTML(editor);
      const sanitized = DOMPurify.sanitize(v || "");
      if (sanitized !== current) {
        safeSetContent(editor, sanitized || "");
      }
    }
);

// toolbar helpers
function isActive(format) {
  const ed = safeGetEditorInstance(editor);
  try {
    return ed ? ed.isActive(format) : false;
  } catch {
    return false;
  }
}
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

// image handling
function triggerImagePick() {
  imagePicker.value && imagePicker.value.click();
}

async function onImagePicked(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  // basic validation
  const accepted = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
  const MAX_FILE = 5 * 1024 * 1024;
  if (!accepted.includes(file.type)) {
    toast.error("Only PNG/JPEG/WEBP images are allowed.");
    e.target.value = "";
    return;
  }
  if (file.size > MAX_FILE) {
    toast.error("Image must be smaller than 5MB.");
    e.target.value = "";
    return;
  }

  uploading.value = true;
  try {
    // suggested path (optional)
    const base = props.uploadPathHint || projects.computedSlug || String(Date.now().toString(36));
    const safeName = `editor_${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
    const suggestedPath = `projects/${base}/${safeName}`;

    // if user provided uploadFile prop -> use it
    let publicUrl = null;
    if (typeof props.uploadFile === "function") {
      publicUrl = await props.uploadFile(file, suggestedPath);
    } else {
      // fallback to store uploader
      publicUrl = await projects.uploadFileToStorage(file, suggestedPath);
    }

    if (!publicUrl) throw new Error("Upload returned no URL");

    const ed = safeGetEditorInstance(editor);
    ed?.chain().focus().setImage({ src: publicUrl }).run();
  } catch (err) {
    console.error("editor image upload failed", err);
    toast.error("Image upload failed — check console for details.");
  } finally {
    uploading.value = false;
    e.target.value = "";
  }
}

onBeforeUnmount(() => {
  editor?.destroy && editor.destroy();
});
</script>

<template>
  <div class="rte-wrap">
    <div class="editor-toolbar" aria-hidden="false">
      <button type="button" class="tool" @click="toggleBold" :aria-pressed="isActive('bold')">B</button>
      <button type="button" class="tool" @click="toggleItalic" :aria-pressed="isActive('italic')">I</button>
      <button type="button" class="tool" @click="toggleBullet">• List</button>
      <button type="button" class="tool" @click="addLink">Link</button>
      <button type="button" class="tool" @click="triggerImagePick">Image</button>
    </div>

    <EditorContent :editor="editor" class="tiptap-content" />

    <input
        ref="imagePicker"
        type="file"
        accept="image/*"
        @change="onImagePicked"
        class="visually-hidden"
    />

    <div class="rte-meta">
      <small v-if="uploading" class="muted">Uploading image…</small>
    </div>
  </div>
</template>



<style scoped>
.rte-wrap {
  width: 100%;
}
.editor-toolbar {
  display: flex;
  gap: 0.375rem;
  margin-bottom: 0.5rem;
}
.tool {
  padding: 0.375rem 0.5rem;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  background: transparent;
  cursor: pointer;
  transition: background 0.2s ease-in-out;
}
.tool:hover {
  background: var(--hover-bg, rgba(0, 0, 0, 0.05));
}
.tool:focus-visible {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}
.tiptap-content {
  min-height: 8.75rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 0.75rem;
  background: transparent;
  transition: box-shadow .15s ease, border-color .15s ease;
  box-sizing: border-box;
}
.tiptap-content .ProseMirror {
  min-height: 6.25rem;
  outline: none;
  border: none;
  padding: 0;
  margin: 0;
  caret-color: var(--primary-color);
  box-sizing: border-box;
}
.tiptap-content .ProseMirror:focus {
  outline: none !important;
  box-shadow: 0 0 0 6px rgba(14, 165, 233, 0.04);
  border-color: var(--primary-color);
}
.rte-meta {
  margin-top: 8px;
}
.muted { color: var(--text-light); font-size: 0.9rem; }
.visually-hidden { display: none; }
</style>
