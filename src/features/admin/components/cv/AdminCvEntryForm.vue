<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "vue-toastification";
import { useCvEntriesStore } from "@/features/cv/stores/cvEntries.js";
import { useCvSkillsStore } from "@/features/cv/stores/cvSkills.js";

const props = defineProps({
  entryId: {
    default: null,
    validator: (v) => v === null || typeof v === "string",
  },
});

const router = useRouter();
const toast = useToast();
const store = useCvEntriesStore();
const skillsStore = useCvSkillsStore();

/* ---------- stable-key list items ---------- */
let _kSeed = 0;
const nextKey = function () { return ++_kSeed; };

const highlightItems = ref([]);  // { value: string, _k: number }[]
const projectItems = ref([]);    // { name: string, description: string, _k: number }[]
const tagItems = ref([]);        // { name: string, tag: string, _k: number }[]

const syncToStore = function () {
  store.setListFields({
    highlights: highlightItems.value.map((h) => h.value),
    projects: projectItems.value.map(({ _k, ...rest }) => rest),
    tags: tagItems.value.map(({ _k, ...rest }) => rest),
  });
};

/* ---------- skill picker ---------- */
const selectedSkillId = ref("");
const showSkillModal = ref(false);

const modalForm = ref({ category: "", name: "", tag: "", sortOrder: 0, proficiency: null });
const modalBusy = ref(false);
const modalErrors = ref({ category: "", name: "" });

const openSkillModal = function () {
  modalForm.value = { category: "", name: "", tag: "", sortOrder: 0, proficiency: null };
  modalErrors.value = { category: "", name: "" };
  showSkillModal.value = true;
};

const closeSkillModal = function () { showSkillModal.value = false; };

const addSkillFromLibrary = function () {
  const skill = skillsStore.skills.find((s) => s.id === selectedSkillId.value);
  if (!skill) return;
  const alreadyAdded = tagItems.value.some((t) => t.name === skill.name);
  if (!alreadyAdded) tagItems.value.push({ name: skill.name, tag: skill.tag ?? "", _k: nextKey() });
  selectedSkillId.value = "";
};

const saveNewSkill = async function () {
  modalErrors.value.category = modalForm.value.category.trim() ? "" : "Category is required.";
  modalErrors.value.name = modalForm.value.name.trim() ? "" : "Name is required.";
  if (modalErrors.value.category || modalErrors.value.name) return;

  modalBusy.value = true;
  try {
    const result = await skillsStore.createSkillDirect(modalForm.value);
    if (result.ok) {
      tagItems.value.push({ name: result.data.name, tag: result.data.tag ?? "", _k: nextKey() });
      closeSkillModal();
    }
  } catch (err) {
    console.error("[cv-form] Failed to save new skill:", err);
  } finally {
    modalBusy.value = false;
  }
};

const isEditMode = props.entryId !== null;
const isFormLoading = ref(isEditMode);
const existingCertUrl = ref(null);
const originalCertUrl = ref(null);
const loadError = ref(null);
const certFileInputRef = ref(null);

const isCertification = computed(() => store.type === "certification");

watch(() => store.type, function (newType) {
  if (newType !== "certification") {
    if (store.certFile) store.setCertFile(null);
    if (certFileInputRef.value) certFileInputRef.value.value = "";
    store.setCertificateUrl("");
  } else if (existingCertUrl.value && !store.certificateUrl) {
    store.setCertificateUrl(existingCertUrl.value);
  }
});

onMounted(async () => {
  store.resetForm();
  if (isEditMode) {
    const [entry] = await Promise.all([
      store.fetchEntryById(props.entryId),
      skillsStore.fetchSkills(),
    ]);
    if (!entry) { loadError.value = "Entry not found."; isFormLoading.value = false; return; }
    store.setScalarFields({
      type: entry.type,
      title: entry.title,
      organization: entry.organization,
      location: entry.location ?? "",
      period: entry.period,
      summary: entry.summary ?? "",
      sortOrder: entry.sort_order ?? 0,
    });
    store.setCertificateUrl(entry.certificate_url ?? "");
    existingCertUrl.value = entry.certificate_url ?? null;
    originalCertUrl.value = entry.certificate_url ?? null;
    highlightItems.value = Array.isArray(entry.highlights)
      ? entry.highlights.map((v) => ({ value: v, _k: nextKey() }))
      : [];
    projectItems.value = Array.isArray(entry.projects)
      ? entry.projects.map((p) => ({ ...p, _k: nextKey() }))
      : [];
    tagItems.value = Array.isArray(entry.tags)
      ? entry.tags.map((t) => ({ ...t, _k: nextKey() }))
      : [];
    isFormLoading.value = false;
  } else {
    await skillsStore.fetchSkills();
  }
});

onUnmounted(() => store.resetForm());

/* ---------- highlights ---------- */
const addHighlight = function () { highlightItems.value.push({ value: "", _k: nextKey() }); };
const removeHighlight = function (index) { highlightItems.value.splice(index, 1); };

/* ---------- projects ---------- */
const addProject = function () { projectItems.value.push({ name: "", description: "", _k: nextKey() }); };
const removeProject = function (index) { projectItems.value.splice(index, 1); };

/* ---------- tags ---------- */
const addTag = function () { tagItems.value.push({ name: "", tag: "", _k: nextKey() }); };
const removeTag = function (index) { tagItems.value.splice(index, 1); };

/* ---------- certificate file ---------- */
const handleCertFileChange = async function (event) {
  const file = event.target.files?.[0] ?? null;
  try {
    await store.setCertFile(file);
    if (file && !store.errors.certFile) {
      store.setCertificateUrl("");
    } else if (!file && existingCertUrl.value) {
      store.setCertificateUrl(existingCertUrl.value);
    }
  } catch (err) {
    console.error("[cv-form] Error processing certificate file:", err);
  }
};

const removeExistingCert = function () {
  existingCertUrl.value = null;
  store.setCertificateUrl("");
};

/* ---------- submit ---------- */
const handleSubmit = async function () {
  if (store.isBusy) return;
  syncToStore();
  try {
    let result;
    if (isEditMode) {
      const certUrl = store.certFile ? null : (store.certificateUrl.trim() || null);
      result = await store.updateEntry(props.entryId, certUrl, originalCertUrl.value);
    } else {
      result = await store.createEntry();
    }
    if (result.ok) router.push("/admin/cv");
  } catch (err) {
    console.error("[cv-form] Unexpected error during submit:", err);
    toast.error("An unexpected error occurred. Please try again.");
  }
};

const cancel = function () { router.push("/admin/cv"); };
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="card-header">
        <button type="button" class="back-link" @click="cancel">← Back to CV Entries</button>
        <h3 class="section-title">{{ isEditMode ? "Edit Entry" : "Add CV Entry" }}</h3>
      </div>

      <div v-if="isFormLoading" class="loading-state">
        <span class="loading-spinner"></span>
        <span class="muted">Loading…</span>
      </div>
      <div v-else-if="loadError" class="error-msg">{{ loadError }}</div>

      <form v-else @submit.prevent="handleSubmit" novalidate class="cv-form">

        <!-- Type + Sort Order row -->
        <div class="row-2col">
          <div class="field-group">
            <label for="cv-type">Type</label>
            <select id="cv-type" v-model="store.type">
              <option value="experience">Experience</option>
              <option value="education">Education</option>
              <option value="certification">Certification</option>
            </select>
          </div>
          <div class="field-group">
            <label for="cv-sort">Sort Order</label>
            <input id="cv-sort" v-model.number="store.sortOrder" type="number" min="0" step="1" placeholder="0" />
            <small class="hint muted">Lower = shown first.</small>
          </div>
        </div>

        <!-- Title -->
        <div class="field-group" :class="{ error: store.errors.title }">
          <label for="cv-title">Title <span class="required">*</span></label>
          <input
            id="cv-title"
            v-model="store.title"
            type="text"
            placeholder="e.g. Full Stack Developer"
            @blur="store.validateField('title')"
          />
          <span v-if="store.errors.title" class="field-error">{{ store.errors.title }}</span>
        </div>

        <!-- Organization + Location row -->
        <div class="row-2col">
          <div class="field-group" :class="{ error: store.errors.organization }">
            <label for="cv-org">Organization <span class="required">*</span></label>
            <input
              id="cv-org"
              v-model="store.organization"
              type="text"
              placeholder="e.g. ACME Ltd"
              @blur="store.validateField('organization')"
            />
            <span v-if="store.errors.organization" class="field-error">{{ store.errors.organization }}</span>
          </div>
          <div class="field-group">
            <label for="cv-location">Location</label>
            <input id="cv-location" v-model="store.location" type="text" placeholder="e.g. Sofia, Bulgaria" />
          </div>
        </div>

        <!-- Period -->
        <div class="field-group" :class="{ error: store.errors.period }">
          <label for="cv-period">Period <span class="required">*</span></label>
          <input
            id="cv-period"
            v-model="store.period"
            type="text"
            placeholder="e.g. Jan 2022 – Present"
            @blur="store.validateField('period')"
          />
          <span v-if="store.errors.period" class="field-error">{{ store.errors.period }}</span>
        </div>

        <!-- Summary -->
        <div class="field-group">
          <label for="cv-summary">Summary</label>
          <textarea id="cv-summary" v-model="store.summary" rows="4" placeholder="Short summary shown below the title…" />
        </div>

        <!-- Highlights -->
        <div class="field-group">
          <label>Highlights</label>
          <div class="dynamic-list">
            <div
              v-for="(item, index) in highlightItems"
              :key="item._k"
              class="dynamic-row"
            >
              <input
                v-model="item.value"
                type="text"
                :placeholder="`Highlight ${index + 1}`"
                class="flex-input"
              />
              <button type="button" class="remove-btn" @click="removeHighlight(index)" aria-label="Remove highlight">✕</button>
            </div>
            <button type="button" class="add-btn outline-button sm" @click="addHighlight">+ Add highlight</button>
          </div>
        </div>

        <!-- Key Projects -->
        <div class="field-group">
          <label>Key Projects</label>
          <div class="dynamic-list">
            <div
              v-for="(project, index) in projectItems"
              :key="project._k"
              class="project-row"
            >
              <div class="project-fields">
                <input v-model="project.name" type="text" placeholder="Project name" />
                <textarea v-model="project.description" rows="2" placeholder="Short description…" />
              </div>
              <button type="button" class="remove-btn" @click="removeProject(index)" aria-label="Remove project">✕</button>
            </div>
            <button type="button" class="add-btn outline-button sm" @click="addProject">+ Add project</button>
          </div>
        </div>

        <!-- Tags / Skills -->
        <div class="field-group">
          <label>Tags / Skills</label>
          <small class="hint muted">Pick from the skills library or add a custom tag. The optional filter tag links the chip to /projects?tag=value.</small>

          <!-- Skill picker (has skills) -->
          <div v-if="skillsStore.skills.length" class="skill-picker-row">
            <select v-model="selectedSkillId" class="flex-input">
              <option value="">— Pick from skills library —</option>
              <optgroup v-for="group in skillsStore.skillGroups" :key="group.category" :label="group.category">
                <option v-for="skill in group.items" :key="skill.id" :value="skill.id">{{ skill.name }}</option>
              </optgroup>
            </select>
            <button type="button" class="outline-button sm" :disabled="!selectedSkillId" @click="addSkillFromLibrary">Add</button>
            <button type="button" class="outline-button sm" @click="openSkillModal">+ New skill</button>
          </div>

          <!-- Empty skills library -->
          <div v-else-if="!skillsStore.isLoading" class="empty-skills-row">
            <span class="muted">Skills library is empty.</span>
            <button type="button" class="outline-button sm" @click="openSkillModal">+ Add first skill</button>
          </div>

          <!-- Current tags list -->
          <div class="dynamic-list">
            <div
              v-for="(item, index) in tagItems"
              :key="item._k"
              class="dynamic-row tag-row"
            >
              <input v-model="item.name" type="text" placeholder="Label (e.g. Vue.js)" class="flex-input" />
              <input v-model="item.tag" type="text" placeholder="Filter tag (optional)" class="flex-input tag-filter" />
              <button type="button" class="remove-btn" @click="removeTag(index)" aria-label="Remove tag">✕</button>
            </div>
            <button type="button" class="add-btn outline-button sm" @click="addTag">+ Add custom tag</button>
          </div>
        </div>

        <!-- Certificate (certifications only) -->
        <div v-if="isCertification" class="field-group cert-section">
          <label>Certificate Image</label>
          <small class="hint muted">Enter a URL or upload a file (PNG/JPEG/WEBP/PDF, max 5MB). Uploading a file overrides the URL.</small>

          <div class="cert-url-row">
            <input
              v-model="store.certificateUrl"
              type="url"
              placeholder="https://example.com/certificate.png"
              :disabled="store.certFile != null"
            />
          </div>

          <div class="cert-or-divider"><span>or upload a file</span></div>

          <div v-if="(existingCertUrl && !store.certFile)" class="cert-preview-wrap">
            <img
              v-if="!existingCertUrl.endsWith('.pdf')"
              :src="existingCertUrl"
              alt="Current certificate"
              class="cert-preview-img"
            />
            <a v-else :href="existingCertUrl" target="_blank" class="cert-pdf-link">View current PDF →</a>
            <button type="button" class="outline-button sm" @click="removeExistingCert">Remove</button>
          </div>

          <div v-if="store.certFile" class="cert-preview-wrap">
            <img v-if="store.certPreview" :src="store.certPreview" alt="New certificate preview" class="cert-preview-img" />
            <span v-else class="muted">PDF selected: {{ store.certFile.name }}</span>
          </div>

          <input
            ref="certFileInputRef"
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            @change="handleCertFileChange"
          />
          <span v-if="store.errors.certFile" class="field-error">{{ store.errors.certFile }}</span>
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
    </div>
  </div>

  <!-- Add New Skill modal -->
  <Teleport to="body">
    <div v-if="showSkillModal" class="modal-overlay" @click.self="closeSkillModal">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Add new skill">
        <h4 class="modal-title">Add New Skill</h4>

        <div class="modal-form">
          <div class="modal-row">
            <div class="field-group" :class="{ error: modalErrors.category }">
              <label>Category <span class="required">*</span></label>
              <input
                v-model="modalForm.category"
                type="text"
                list="modal-categories"
                placeholder="e.g. Frontend"
                @blur="modalErrors.category = modalForm.category.trim() ? '' : 'Category is required.'"
              />
              <datalist id="modal-categories">
                <option v-for="group in skillsStore.skillGroups" :key="group.category" :value="group.category" />
              </datalist>
              <span v-if="modalErrors.category" class="field-error">{{ modalErrors.category }}</span>
            </div>

            <div class="field-group" :class="{ error: modalErrors.name }">
              <label>Skill Name <span class="required">*</span></label>
              <input
                v-model="modalForm.name"
                type="text"
                placeholder="e.g. Vue.js"
                @blur="modalErrors.name = modalForm.name.trim() ? '' : 'Name is required.'"
              />
              <span v-if="modalErrors.name" class="field-error">{{ modalErrors.name }}</span>
            </div>
          </div>

          <div class="modal-row">
            <div class="field-group">
              <label>Proficiency %</label>
              <input v-model.number="modalForm.proficiency" type="number" min="0" max="100" step="1" placeholder="e.g. 85" />
              <small class="hint muted">0–100, leave blank if unknown</small>
            </div>

            <div class="field-group">
              <label>Project Filter Tag</label>
              <input v-model="modalForm.tag" type="text" placeholder="e.g. VueJS (optional)" />
              <small class="hint muted">Links chip to /projects?tag=value</small>
            </div>

            <div class="field-group">
              <label>Sort Order</label>
              <input v-model.number="modalForm.sortOrder" type="number" min="0" step="1" placeholder="0" />
            </div>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="outline-button" @click="closeSkillModal">Cancel</button>
          <button type="button" class="primary-button" :disabled="modalBusy" @click="saveNewSkill">
            <span v-if="modalBusy">Saving…</span>
            <span v-else>Save & Add</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.admin-wrap {
  max-width: 52rem;
  margin: 2rem auto;
  padding-top: 3.2rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.card-header {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 0.25rem;
}

.back-link {
  background: none;
  border: none;
  padding: 0;
  color: var(--text-light);
  font-size: 0.85rem;
  cursor: pointer;
  text-align: left;
  transition: color 0.15s ease;
}

.back-link:hover { color: var(--primary-color); }

.cv-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-top: 1.25rem;
}

.row-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

@media (max-width: 36rem) {
  .row-2col { grid-template-columns: 1fr; }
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

.required { color: tomato; }

.field-group input[type="text"],
.field-group input[type="number"],
.field-group input[type="url"],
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

.field-group textarea { resize: vertical; }

.field-group.error input,
.field-group.error textarea,
.field-group.error select {
  border-color: tomato;
}

.field-error { font-size: 0.82rem; color: tomato; }
.hint { font-size: 0.82rem; }

/* Dynamic lists */
.dynamic-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.dynamic-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tag-row {
  flex-wrap: wrap;
}

.flex-input { flex: 1; min-width: 0; }

.tag-filter { max-width: 11rem; }

.project-row {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.project-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.project-fields input,
.project-fields textarea {
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.9rem;
  background: var(--card-bg, #fff);
  color: inherit;
  width: 100%;
  resize: vertical;
}

.remove-btn {
  background: none;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  width: 1.875rem;
  height: 1.875rem;
  flex-shrink: 0;
  cursor: pointer;
  color: var(--text-light);
  font-size: 0.75rem;
  transition: border-color 0.15s, color 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.remove-btn:hover { border-color: tomato; color: tomato; }

.add-btn {
  align-self: flex-start;
}

/* Certificate section */
.cert-section {
  border: 1px dashed var(--border-color);
  padding: 1rem;
  border-radius: 10px;
}

.cert-url-row input {
  width: 100%;
  padding: 0.55rem 0.7rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.95rem;
  background: var(--card-bg, #fff);
  color: inherit;
}

.cert-url-row input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.cert-or-divider {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-light);
  font-size: 0.8rem;
  margin: 0.25rem 0;
}

.cert-or-divider::before,
.cert-or-divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: var(--border-color);
}

.cert-preview-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.cert-preview-img {
  max-width: 100%;
  max-height: 14rem;
  object-fit: contain;
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.cert-pdf-link {
  font-size: 0.9rem;
  color: var(--primary-color);
}

.form-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: flex-end;
  flex-wrap: wrap;
  padding-top: 0.5rem;
  border-top: 1px solid var(--border-color);
}

.primary-button, .outline-button {
  min-height: 2.375rem;
  padding: 0.5rem 1rem;
  line-height: 1;
}

.outline-button.sm {
  min-height: 1.875rem;
  padding: 0.3rem 0.65rem;
  font-size: 0.85rem;
}

.primary-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.muted { color: var(--text-light); }
.error-msg { color: tomato; margin-top: 1rem; }

/* Skill picker */
.skill-picker-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
}

.skill-picker-row select {
  padding: 0.45rem 0.6rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.9rem;
  background: var(--card-bg, #fff);
  color: inherit;
}

.empty-skills-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  font-size: 0.88rem;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  padding: 1rem;
}

.modal-card {
  background: var(--card-bg, #fff);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 1.5rem;
  width: 100%;
  max-width: 34rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
}

.modal-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.modal-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 0.75rem;
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

.modal-card .field-group input {
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.9rem;
  background: var(--card-bg, #fff);
  color: inherit;
  width: 100%;
}

.modal-card .field-group.error input { border-color: tomato; }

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

@keyframes spin { to { transform: rotate(360deg); } }
</style>
