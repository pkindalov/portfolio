import { defineStore } from "pinia";
import { supabase } from "@/supabase.js";
import { useToast } from "vue-toastification";
import { hasMinLength } from "@/shared/utils/common.js";

export const useCvSkillsStore = defineStore("cvSkills", {
  state: () => ({
    skills: [],
    isLoading: false,
    isBusy: false,
    loadingError: null,
    deletingId: null,
    renamingCategory: false,
    deletingCategory: false,
    // form state (for inline add/edit)
    editingId: null,
    category: "",
    name: "",
    tag: "",
    sortOrder: 0,
    proficiency: null,
    errors: {
      category: "",
      name: "",
    },
  }),

  getters: {
    isFormValid: (state) => hasMinLength(state.category, 1) && hasMinLength(state.name, 1),
    skillGroups: (state) => {
      const map = new Map();
      for (const skill of state.skills) {
        if (!map.has(skill.category)) map.set(skill.category, []);
        map.get(skill.category).push(skill);
      }
      return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
    },
  },

  actions: {
    validateField(field) {
      switch (field) {
        case "category":
          this.errors.category = !hasMinLength(this.category, 1) ? "Category is required." : "";
          break;
        case "name":
          this.errors.name = !hasMinLength(this.name, 1) ? "Name is required." : "";
          break;
      }
    },

    validateAll() {
      ["category", "name"].forEach((k) => this.validateField(k));
      return Object.values(this.errors).every((msg) => !msg);
    },

    resetForm() {
      this.editingId = null;
      this.category = "";
      this.name = "";
      this.tag = "";
      this.sortOrder = 0;
      this.proficiency = null;
      this.errors.category = "";
      this.errors.name = "";
    },

    startEdit(skill) {
      this.editingId = skill.id;
      this.category = skill.category;
      this.name = skill.name;
      this.tag = skill.tag ?? "";
      this.sortOrder = skill.sort_order ?? 0;
      this.proficiency = skill.proficiency ?? null;
      this.errors.category = "";
      this.errors.name = "";
    },

    /* ---------- public fetch ---------- */
    async fetchSkills() {
      this.isLoading = true;
      this.loadingError = null;
      try {
        const { data, error } = await supabase
          .from("cv_skills")
          .select("id, category, name, tag, sort_order, proficiency")
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });
        if (error) throw error;
        this.skills = Array.isArray(data) ? data : [];
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load skills";
        this.skills = [];
      } finally {
        this.isLoading = false;
      }
    },

    /* ---------- create ---------- */
    async createSkill() {
      const toast = useToast();
      if (!this.validateAll()) {
        toast.error("Please fill required fields.");
        return { ok: false };
      }
      this.isBusy = true;
      try {
        const { data, error } = await supabase
          .from("cv_skills")
          .insert({
            category: this.category.trim(),
            name: this.name.trim(),
            tag: this.tag.trim() || null,
            sort_order: Number(this.sortOrder) || 0,
            proficiency: this.proficiency != null ? Number(this.proficiency) : null,
          })
          .select("id, category, name, tag, sort_order, proficiency")
          .single();
        if (error) throw error;
        this.skills.push(data);
        toast.success("Skill added");
        this.resetForm();
        return { ok: true, data };
      } catch (err) {
        toast.error("Failed to add skill: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- create without touching shared form state ---------- */
    async createSkillDirect(payload) {
      const toast = useToast();
      this.isBusy = true;
      try {
        const { data, error } = await supabase
          .from("cv_skills")
          .insert({
            category: payload.category.trim(),
            name: payload.name.trim(),
            tag: payload.tag?.trim() || null,
            sort_order: Number(payload.sortOrder) || 0,
            proficiency: payload.proficiency != null ? Number(payload.proficiency) : null,
          })
          .select("id, category, name, tag, sort_order, proficiency")
          .single();
        if (error) throw error;
        this.skills.push(data);
        toast.success("Skill added");
        return { ok: true, data };
      } catch (err) {
        toast.error("Failed to add skill: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- update ---------- */
    async updateSkill(id) {
      const toast = useToast();
      if (!this.validateAll()) {
        toast.error("Please fill required fields.");
        return { ok: false };
      }
      this.isBusy = true;
      try {
        const { data, error } = await supabase
          .from("cv_skills")
          .update({
            category: this.category.trim(),
            name: this.name.trim(),
            tag: this.tag.trim() || null,
            sort_order: Number(this.sortOrder) || 0,
            proficiency: this.proficiency != null ? Number(this.proficiency) : null,
          })
          .eq("id", id)
          .select("id, category, name, tag, sort_order, proficiency")
          .single();
        if (error) throw error;
        const idx = this.skills.findIndex((s) => s.id === id);
        if (idx !== -1) this.skills[idx] = data;
        toast.success("Skill updated");
        this.resetForm();
        return { ok: true, data };
      } catch (err) {
        toast.error("Failed to update skill: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- rename category ---------- */
    async renameCategory(oldName, newName) {
      const toast = useToast();
      const trimmed = newName.trim();
      if (!trimmed || trimmed === oldName) return { ok: false };
      this.renamingCategory = true;
      try {
        const { error } = await supabase
          .from("cv_skills")
          .update({ category: trimmed })
          .eq("category", oldName);
        if (error) throw error;
        this.skills = this.skills.map((s) =>
          s.category === oldName ? { ...s, category: trimmed } : s
        );
        toast.success(`Category renamed to "${trimmed}"`);
        return { ok: true };
      } catch (err) {
        toast.error("Failed to rename category: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.renamingCategory = false;
      }
    },

    /* ---------- delete category ---------- */
    async deleteCategory(name) {
      const toast = useToast();
      this.deletingCategory = true;
      try {
        const { error } = await supabase
          .from("cv_skills")
          .delete()
          .eq("category", name);
        if (error) throw error;
        this.skills = this.skills.filter((s) => s.category !== name);
        toast.success(`Category "${name}" and all its skills deleted`);
        return { ok: true };
      } catch (err) {
        toast.error("Failed to delete category: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.deletingCategory = false;
      }
    },

    /* ---------- delete skill ---------- */
    async deleteSkill(id) {
      const toast = useToast();
      this.deletingId = id;
      try {
        const { error } = await supabase.from("cv_skills").delete().eq("id", id);
        if (error) throw error;
        this.skills = this.skills.filter((s) => s.id !== id);
        toast.success("Skill removed");
        return { ok: true };
      } catch (err) {
        toast.error("Failed to remove skill: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.deletingId = null;
      }
    },
  },
});
