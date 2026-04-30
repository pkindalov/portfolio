// src/stores/categories.js
import { defineStore } from "pinia";
import { supabase } from "@/supabase";

export const useCategoriesStore = defineStore("categories", {
  state: () => ({
    categories: [], // current page rows
    loading: false,
    error: null,
    page: 1,
    perPage: 10,
    total: 0, // total rows in table
  }),
  getters: {
    totalPages: (state) =>
      Math.max(1, Math.ceil((state.total ?? 0) / state.perPage)),
    from() {
      return (this.page - 1) * this.perPage + 1;
    },
    to() {
      return Math.min(this.page * this.perPage, this.total);
    },
  },
  actions: {
    async getAllCategories() {
      this.loading = true;
      this.error = null;

      try {
        const {data, error} = await supabase
            .from("project_categories")
            .select("id,name, description", {count: "exact"})
            .order("name", {ascending: true});

        if (error) throw error;
        this.categories = data ?? [];
        return {data};
      } catch (err) {
        this.error = err?.message ?? String(err);
        return {error: this.error};
      } finally {
        this.loading = false;
      }
    },
    // page: 1-based, perPage default 10
    async fetchAll(page = 1, perPage = 10) {
      this.loading = true;
      this.error = null;
      try {
        // normalize args into integers
        page = Math.max(1, Number(page) || 1);
        perPage = Math.max(1, Number(perPage) || 10);

        const from = (page - 1) * perPage;
        const to = page * perPage - 1;

        const { data, error, count } = await supabase
          .from("project_categories")
          .select("id,name, description", { count: "exact" })
          .order("name", { ascending: true })
          .range(from, to);

        if (error) throw error;

        this.categories = data ?? [];
        this.page = page;
        this.perPage = perPage;
        this.total = typeof count === "number" ? count : data?.length ?? 0;
        return { data, count: this.total };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    async create({ name, description }) {
      this.loading = true;
      this.error = null;
      try {
        const { data, error } = await supabase
          .from("project_categories")
          .insert([{ name, description }])
          .select()
          .single();
        if (error) throw error;
        // refresh current page (new item may affect ordering/pagination)
        await this.fetchAll(this.page, this.perPage);
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    async update({id, name, description}) {
      this.loading = true;
      this.error = null;
      try {
        const { data, error } = await supabase
          .from("project_categories")
          .update({ name, description })
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;
        // refresh current page to ensure ordering consistency
        await this.fetchAll(this.page, this.perPage);
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    // safe remove (keeps previous behavior: checks projects first)
    async remove(id) {
      this.loading = true;
      this.error = null;
      try {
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
          return { error: { message } };
        }

        const { data, error } = await supabase
          .from("project_categories")
          .delete()
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;

        // If deletion causes current page to become empty (e.g. last item on last page),
        // move back one page (but at least 1), then refresh.
        const newTotal = Math.max(0, (this.total || 0) - 1);
        const newTotalPages = Math.max(1, Math.ceil(newTotal / this.perPage));
        if (this.page > newTotalPages) {
          this.page = newTotalPages;
        }
        await this.fetchAll(this.page, this.perPage);
        return { data };
      } catch (err) {
        this.error = err?.message ?? String(err);
        return { error: this.error };
      } finally {
        this.loading = false;
      }
    },

    // convenience helpers for UI controls:
    async goToPage(page) {
      return this.fetchAll(page, this.perPage);
    },
    async setPerPage(perPage) {
      this.perPage = perPage;
      this.page = 1;
      return this.fetchAll(this.page, this.perPage);
    },
  },
});
