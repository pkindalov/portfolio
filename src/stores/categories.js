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

    // create and return the created row (uses .select() to get inserted row back)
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
        // push locally for immediate UI feedback
        if (data) this.categories.push(data);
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
