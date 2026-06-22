<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useCvSkillsStore } from "@/features/cv/stores/cvSkills.js";

const router = useRouter();
const store = useCvSkillsStore();

onMounted(() => store.fetchSkills());

const handleSave = async function () {
  if (store.isBusy) return;
  const result = store.editingId
    ? await store.updateSkill(store.editingId)
    : await store.createSkill();
  if (result.ok) store.resetForm();
};

const cancelEdit = function () { store.resetForm(); };

/* ---------- category rename ---------- */
const renamingCategory = ref(null);
const renameValue = ref("");

const startRename = function (name) {
  confirmDeleteFor.value = null;
  skillToDelete.value = null;
  renamingCategory.value = name;
  renameValue.value = name;
};

const cancelRename = function () {
  renamingCategory.value = null;
  renameValue.value = "";
};

const saveRename = async function (oldName) {
  if (!renameValue.value.trim() || renameValue.value.trim() === oldName) {
    cancelRename();
    return;
  }
  const result = await store.renameCategory(oldName, renameValue.value);
  if (result.ok) cancelRename();
};

/* ---------- category delete ---------- */
const confirmDeleteFor = ref(null);

const askDelete = function (name) {
  renamingCategory.value = null;
  skillToDelete.value = null;
  confirmDeleteFor.value = name;
};

const cancelDelete = function () { confirmDeleteFor.value = null; };

const executeDelete = async function (name) {
  const result = await store.deleteCategory(name);
  if (result.ok) confirmDeleteFor.value = null;
};

/* ---------- skill delete ---------- */
const skillToDelete = ref(null);

const promptSkillDelete = function (id) {
  renamingCategory.value = null;
  confirmDeleteFor.value = null;
  skillToDelete.value = id;
};

const cancelSkillDelete = function () { skillToDelete.value = null; };

const confirmSkillDelete = async function () {
  if (!skillToDelete.value) return;
  const result = await store.deleteSkill(skillToDelete.value);
  if (result.ok) skillToDelete.value = null;
};

const startEdit = function (skill) {
  skillToDelete.value = null;
  renamingCategory.value = null;
  renameValue.value = "";
  confirmDeleteFor.value = null;
  store.startEdit(skill);
};
</script>

<template>
  <div class="admin-wrap">
    <div class="admin-card">
      <div class="admin-header">
        <div class="header-left">
          <button type="button" class="back-link" @click="router.push('/admin/cv')">← Back to CV Entries</button>
          <h3 class="section-title no-margin">Skills Manager</h3>
        </div>
      </div>

      <!-- Add Skill form (hidden while a skill is being edited inline) -->
      <div v-show="!store.editingId" class="skill-form-card">
        <h4 class="form-title">Add Skill</h4>
        <form class="skill-form" @submit.prevent="handleSave" novalidate>
          <div class="form-row">
            <div class="field-group" :class="{ error: store.errors.category }">
              <label for="sk-category">Category <span class="required">*</span></label>
              <input
                id="sk-category"
                v-model="store.category"
                type="text"
                list="existing-categories"
                placeholder="e.g. Frontend"
                @blur="store.validateField('category')"
              />
              <datalist id="existing-categories">
                <option
                  v-for="group in store.skillGroups"
                  :key="group.category"
                  :value="group.category"
                />
              </datalist>
              <span v-if="store.errors.category" class="field-error">{{ store.errors.category }}</span>
            </div>

            <div class="field-group" :class="{ error: store.errors.name }">
              <label for="sk-name">Skill Name <span class="required">*</span></label>
              <input
                id="sk-name"
                v-model="store.name"
                type="text"
                placeholder="e.g. Vue.js"
                @blur="store.validateField('name')"
              />
              <span v-if="store.errors.name" class="field-error">{{ store.errors.name }}</span>
            </div>

            <div class="field-group">
              <label for="sk-tag">Project Filter Tag</label>
              <input id="sk-tag" v-model="store.tag" type="text" placeholder="e.g. VueJS (optional)" />
              <small class="hint muted">Links chip to /projects?tag=value</small>
            </div>

            <div class="field-group">
              <label for="sk-proficiency">Proficiency %</label>
              <input id="sk-proficiency" v-model.number="store.proficiency" type="number" min="0" max="100" step="1" placeholder="e.g. 85" />
              <small class="hint muted">0–100, leave blank if unknown</small>
            </div>

            <div class="field-group">
              <label for="sk-order">Sort Order</label>
              <input id="sk-order" v-model.number="store.sortOrder" type="number" min="0" step="1" placeholder="0" />
            </div>
          </div>

          <div class="form-actions">
            <button type="submit" class="primary-button" :disabled="store.isBusy || !store.isFormValid">
              <span v-if="store.isBusy">Saving…</span>
              <span v-else>Add Skill</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Skills list -->
      <div v-if="store.isLoading" class="muted loading-msg">Loading…</div>
      <div v-else-if="store.loadingError" class="error-msg">{{ store.loadingError }}</div>
      <div v-else-if="!store.skills.length" class="muted empty-msg">No skills yet.</div>

      <div v-else class="groups-list">
        <div
          v-for="group in store.skillGroups"
          :key="group.category"
          class="skill-group-block"
        >
          <!-- Rename mode -->
          <div v-if="renamingCategory === group.category" class="group-header-row">
            <input
              v-model="renameValue"
              class="rename-input"
              @keydown.enter="saveRename(group.category)"
              @keydown.escape="cancelRename"
            />
            <div class="group-actions">
              <button
                class="outline-button xs"
                :disabled="store.renamingCategory || !renameValue.trim()"
                @click="saveRename(group.category)"
              >
                <span v-if="store.renamingCategory">…</span>
                <span v-else>Save</span>
              </button>
              <button class="outline-button xs" @click="cancelRename">Cancel</button>
            </div>
          </div>

          <!-- Delete confirmation mode -->
          <div v-else-if="confirmDeleteFor === group.category" class="group-header-row">
            <span class="group-label confirm-text">
              Delete all {{ group.items.length }} skill(s) in "{{ group.category }}"?
            </span>
            <div class="group-actions">
              <button
                class="outline-button xs danger"
                :disabled="store.deletingCategory"
                @click="executeDelete(group.category)"
              >
                <span v-if="store.deletingCategory">…</span>
                <span v-else>Yes, delete</span>
              </button>
              <button class="outline-button xs" @click="cancelDelete">Cancel</button>
            </div>
          </div>

          <!-- Normal mode -->
          <div v-else class="group-header-row">
            <h4 class="group-label">{{ group.category }}</h4>
            <div class="group-actions">
              <button class="outline-button xs" @click="startRename(group.category)">Rename</button>
              <button class="outline-button xs danger" @click="askDelete(group.category)">Delete all</button>
            </div>
          </div>
          <div class="skills-grid">
            <div
              v-for="skill in group.items"
              :key="skill.id"
              class="skill-row"
              :class="{ editing: store.editingId === skill.id }"
            >
              <!-- Inline edit mode -->
              <template v-if="store.editingId === skill.id">
                <div class="inline-edit-grid">
                  <input v-model="store.category" type="text" list="existing-categories" placeholder="Category" class="ie-input" />
                  <input v-model="store.name" type="text" placeholder="Skill name" class="ie-input" />
                  <input v-model.number="store.proficiency" type="number" min="0" max="100" step="1" placeholder="% (opt)" class="ie-input ie-input--sm" />
                  <input v-model="store.tag" type="text" placeholder="Tag (opt)" class="ie-input" />
                  <input v-model.number="store.sortOrder" type="number" min="0" step="1" placeholder="Order" class="ie-input ie-input--sm" />
                </div>
                <div class="skill-actions">
                  <button
                    class="outline-button xs"
                    :disabled="store.isBusy || !store.isFormValid"
                    @click="handleSave"
                  >
                    <span v-if="store.isBusy">…</span>
                    <span v-else>Save</span>
                  </button>
                  <button class="outline-button xs" @click="cancelEdit">Cancel</button>
                </div>
              </template>

              <!-- Confirm delete mode -->
              <template v-else-if="skillToDelete === skill.id">
                <div class="skill-info">
                  <span class="confirm-text skill-confirm-text">Delete "{{ skill.name }}"?</span>
                </div>
                <div class="skill-actions">
                  <button
                    class="outline-button xs danger"
                    :disabled="store.deletingId === skill.id"
                    @click="confirmSkillDelete"
                  >
                    <span v-if="store.deletingId === skill.id">…</span>
                    <span v-else>Yes, delete</span>
                  </button>
                  <button class="outline-button xs" @click="cancelSkillDelete">Cancel</button>
                </div>
              </template>

              <!-- Normal view -->
              <template v-else>
                <div class="skill-info">
                  <span class="skill-name">{{ skill.name }}</span>
                  <span v-if="skill.proficiency != null" class="skill-proficiency">{{ skill.proficiency }}%</span>
                  <span v-if="skill.tag" class="skill-tag muted">→ {{ skill.tag }}</span>
                  <span class="skill-order muted">order: {{ skill.sort_order }}</span>
                </div>
                <div class="skill-actions">
                  <button
                    class="outline-button xs"
                    :disabled="store.editingId != null"
                    @click="startEdit(skill)"
                  >Edit</button>
                  <button
                    class="outline-button xs danger"
                    :disabled="store.editingId != null"
                    @click="promptSkillDelete(skill.id)"
                  >Delete</button>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
*, *::before, *::after { box-sizing: border-box; }

.admin-wrap {
  max-width: 68.75rem;
  margin: 2rem auto;
  padding-top: 3.2rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.admin-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 1.25rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.back-link {
  background: none;
  border: none;
  padding: 0;
  color: var(--text-light);
  font-size: 0.85rem;
  cursor: pointer;
  text-align: left;
  transition: color 0.15s;
}

.back-link:hover { color: var(--primary-color); }
.no-margin { margin: 0; }

/* Add/Edit form card */
.skill-form-card {
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 1rem;
  margin-bottom: 1.75rem;
  background: var(--bg-color, #f9f9f9);
}

.form-title {
  margin: 0 0 0.875rem;
  font-size: 0.9rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-light);
}

.skill-form { display: flex; flex-direction: column; gap: 0.875rem; }

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  gap: 0.875rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field-group label {
  font-weight: 600;
  font-size: 0.85rem;
}

.required { color: tomato; }

.field-group input {
  padding: 0.5rem 0.65rem;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-size: 0.9rem;
  background: var(--card-bg, #fff);
  color: inherit;
  width: 100%;
}

.field-group.error input { border-color: tomato; }
.field-error { font-size: 0.78rem; color: tomato; }
.hint { font-size: 0.78rem; }

.form-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

/* Skills list */
.loading-msg, .empty-msg { padding: 0.5rem 0; }

.groups-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.skill-group-block {
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 0.875rem 1rem;
}

.group-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}

.group-label {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-light);
}

.confirm-text {
  font-size: 0.82rem;
  text-transform: none;
  letter-spacing: 0;
}

.skill-confirm-text {
  font-size: 0.95rem;
  font-weight: 700;
  color: #e53e3e;
}

.group-actions {
  display: flex;
  gap: 0.35rem;
  flex-shrink: 0;
}

.rename-input {
  flex: 1;
  min-width: 8rem;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--primary-color);
  border-radius: 6px;
  font-size: 0.85rem;
  background: var(--card-bg, #fff);
  color: inherit;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.skills-grid {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.skill-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.4rem 0.6rem;
  border-radius: 6px;
  border: 1px solid transparent;
  transition: background 0.15s;
  flex-wrap: wrap;
}

.skill-row:hover { background: rgba(14, 165, 233, 0.04); }

.skill-row.editing {
  border-color: var(--primary-color);
  background: rgba(14, 165, 233, 0.05);
}

.skill-info {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  flex-wrap: wrap;
  flex: 1;
}

/* Inline edit grid */
.inline-edit-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  flex: 1;
  min-width: 0;
}

.ie-input {
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 0.85rem;
  background: var(--card-bg, #fff);
  color: inherit;
  min-width: 0;
  flex: 1;
}

.ie-input--sm { flex: 0 0 5rem; }

.ie-input:focus { outline: none; border-color: var(--primary-color); }

.skill-name { font-size: 0.9rem; font-weight: 500; }
.skill-proficiency { font-size: 0.78rem; font-weight: 600; color: var(--primary-color); }
.skill-tag, .skill-order { font-size: 0.78rem; }

.skill-actions { display: flex; gap: 0.35rem; flex-shrink: 0; }

.outline-button.xs {
  padding: 0.2rem 0.5rem;
  font-size: 0.78rem;
  min-height: 1.625rem;
}

.outline-button.danger { border-color: #f87171; color: #dc2626; }
.outline-button.danger:hover:not(:disabled) { background: rgba(239, 68, 68, 0.06); }

.primary-button, .outline-button {
  min-height: 2.25rem;
  padding: 0.45rem 0.7rem;
  line-height: 1;
}

.primary-button:disabled,
.outline-button:disabled { opacity: 0.5; cursor: not-allowed; }
.muted { color: var(--text-light); }
.error-msg { color: tomato; }
</style>
