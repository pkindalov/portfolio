// src/stores/categories.js
import { defineStore } from "pinia";
import { supabase } from "@/supabase";

export const useCategoriesStore = defineStore("categories", {
  state: () => ({
    categories: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchAll() {
      this.loading = true;
      this.error = null;
      try {
        const { data, error } = await supabase
          .from("project_categories")
          .select("id,name")
          .order("name", { ascending: true });
        if (error) throw error;
        this.categories = data ?? [];
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    async create(name) {
      this.loading = true;
      this.error = null;
      try {
        const { data, error } = await supabase
          .from("project_categories")
          .insert([{ name }])
          .select()
          .single();
        if (error) throw error;
        if (data) this.categories.push(data);
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    async update(id, name) {
      this.loading = true;
      this.error = null;
      try {
        const { data, error } = await supabase
          .from("project_categories")
          .update({ name })
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;
        const idx = this.categories.findIndex((c) => c.id === id);
        if (idx !== -1) this.categories.splice(idx, 1, data);
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    // remove with safety check for existing projects referencing this category
    async remove(id) {
      this.loading = true;
      this.error = null;
      try {
        // quick check: are there any projects that reference this category?
        // we limit to 1 row (we only need to know if any exist)
        const { data: refs, error: refsErr } = await supabase
          .from("projects")
          .select("id")
          .eq("category_id", id)
          .limit(1);
        if (refsErr) throw refsErr;

        if (Array.isArray(refs) && refs.length > 0) {
          const message =
            "Category is in use by one or more projects. Reassign or remove those projects before deleting this category.";
          this.error = message;
          // return an object shaped similar to supabase responses
          return { error: { message } };
        }

        // safe to delete
        const { data, error } = await supabase
          .from("project_categories")
          .delete()
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;

        this.categories = this.categories.filter((c) => c.id !== id);
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },
  },
});
