import { defineStore } from "pinia";
import { supabase } from "@/supabase.js";
import { useToast } from "vue-toastification";

const BUCKET = "focus-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

function sanitizeFileName(originalName) {
  if (!originalName) return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const extMatch = originalName.match(/(\.[^.]*)$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : "";
  const base = originalName.replace(/(\.[^.]*)$/, "");
  const cleaned = base
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/(^-|-$)/g, "")
    .toLowerCase() || "file";
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${rand}_${cleaned}${ext}`;
}

function extractStoragePath(publicUrl) {
  if (!publicUrl) return null;
  try {
    const u = new URL(publicUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    const pubIdx = parts.indexOf("public");
    if (pubIdx !== -1 && parts[pubIdx + 1] === BUCKET) {
      return decodeURIComponent(parts.slice(pubIdx + 2).join("/"));
    }
    const bucketIdx = parts.indexOf(BUCKET);
    if (bucketIdx !== -1) {
      return decodeURIComponent(parts.slice(bucketIdx + 1).join("/"));
    }
    return null;
  } catch {
    return null;
  }
}

function validateImageFile(file) {
  if (!file) return { ok: true, message: "" };
  if (!ACCEPTED_TYPES.includes(file.type)) return { ok: false, message: "Image must be PNG/JPEG/WEBP." };
  if (file.size > MAX_FILE_SIZE) return { ok: false, message: "Image must be smaller than 5MB." };
  return { ok: true, message: "" };
}

const isPresent = (v) => typeof v === "string" && v.trim().length > 0;
const hasMinLength = (v, n) => isPresent(v) && v.trim().length >= n;
const stripHtmlTags = (s) => (typeof s === "string" ? s.replace(/<[^>]*>/g, "") : "").trim();

export const useCurrentFocusStore = defineStore("currentFocus", {
  state: () => ({
    focuses: [],
    totalItems: 0,
    isLoading: false,
    isBusy: false,
    loadingError: null,
    deletingId: null,
    // form state
    title: "",
    description: "",
    progress: 0,
    status: "active",
    imageFile: null,
    imagePreview: null,
    errors: {
      title: "",
      description: "",
      progress: "",
      imageFile: "",
    },
  }),

  getters: {
    isFormValid: (state) => {
      const titleOk = hasMinLength(state.title, 3);
      const descOk = hasMinLength(stripHtmlTags(state.description), 10);
      const p = Number(state.progress);
      const progressOk = Number.isInteger(p) && p >= 0 && p <= 100;
      const imageOk = validateImageFile(state.imageFile).ok;
      return titleOk && descOk && progressOk && imageOk;
    },
  },

  actions: {
    validateField(field) {
      switch (field) {
        case "title":
          this.errors.title = !hasMinLength(this.title, 3) ? "Title must be at least 3 characters." : "";
          break;
        case "description":
          this.errors.description = !hasMinLength(stripHtmlTags(this.description), 10) ? "Description must be at least 10 characters." : "";
          break;
        case "progress": {
          const n = Number(this.progress);
          this.errors.progress = !Number.isInteger(n) || n < 0 || n > 100 ? "Progress must be 0–100." : "";
          break;
        }
        case "imageFile": {
          const r = validateImageFile(this.imageFile);
          this.errors.imageFile = r.ok ? "" : r.message;
          break;
        }
      }
    },

    validateAll() {
      ["title", "description", "progress", "imageFile"].forEach((k) => this.validateField(k));
      return Object.values(this.errors).every((msg) => !msg);
    },

    async setImageFile(file) {
      this.imageFile = file ?? null;
      this.imagePreview = null;
      if (file) {
        await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            this.imagePreview = ev.target.result;
            resolve();
          };
          reader.onerror = () => resolve();
          reader.readAsDataURL(file);
        });
      }
      this.validateField("imageFile");
    },

    resetForm() {
      this.title = "";
      this.description = "";
      this.progress = 0;
      this.status = "active";
      this.imageFile = null;
      this.imagePreview = null;
      Object.keys(this.errors).forEach((k) => (this.errors[k] = ""));
    },

    async _uploadImage(file) {
      const safeName = sanitizeFileName(file.name);
      const path = `focuses/${safeName}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      return data?.publicUrl ?? null;
    },

    async _deleteImageByUrl(url) {
      if (!url) return;
      const path = extractStoragePath(url);
      if (!path) return;
      const normalized = path.startsWith("/") ? path.slice(1) : path;
      try {
        await supabase.storage.from(BUCKET).remove([normalized]);
      } catch {
        // best-effort
      }
    },

    /* ---------- public fetch ---------- */
    async fetchFocuses() {
      this.isLoading = true;
      this.loadingError = null;
      try {
        const { data, error } = await supabase
          .from("current_focuses")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        this.focuses = Array.isArray(data) ? data : [];
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load focuses";
        this.focuses = [];
      } finally {
        this.isLoading = false;
      }
    },

    /* ---------- admin paginated fetch ---------- */
    async fetchFocusesAdmin(page = 1, itemsPerPage = 10) {
      this.isLoading = true;
      this.loadingError = null;
      page = Math.max(1, Number(page) || 1);
      itemsPerPage = Math.max(1, Number(itemsPerPage) || 10);
      try {
        const { count, error: countErr } = await supabase
          .from("current_focuses")
          .select("id", { count: "exact", head: true });
        if (countErr) throw countErr;

        this.totalItems = typeof count === "number" ? count : 0;
        if (this.totalItems === 0) {
          this.focuses = [];
          return;
        }

        const maxPage = Math.max(1, Math.ceil(this.totalItems / itemsPerPage));
        const safePage = Math.min(Math.max(1, page), maxPage);
        const from = (safePage - 1) * itemsPerPage;
        const to = from + itemsPerPage - 1;

        const { data, error } = await supabase
          .from("current_focuses")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, to);
        if (error) throw error;
        this.focuses = Array.isArray(data) ? data : [];
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load focuses";
        this.focuses = [];
        this.totalItems = 0;
      } finally {
        this.isLoading = false;
      }
    },

    /* ---------- fetch single by id ---------- */
    async fetchFocusById(id) {
      this.isLoading = true;
      this.loadingError = null;
      try {
        const { data, error } = await supabase
          .from("current_focuses")
          .select("*")
          .eq("id", id)
          .single();
        if (error) throw error;
        return data;
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load focus";
        return null;
      } finally {
        this.isLoading = false;
      }
    },

    /* ---------- create ---------- */
    async createFocus() {
      const toast = useToast();
      if (!this.validateAll()) {
        toast.error("Please fix the errors before saving.");
        return { ok: false, message: "validation_failed" };
      }

      this.isBusy = true;
      let uploadedUrl = null;
      try {
        if (this.imageFile) {
          uploadedUrl = await this._uploadImage(this.imageFile);
        }

        const { data, error } = await supabase
          .from("current_focuses")
          .insert({
            title: this.title.trim(),
            description: this.description.trim(),
            progress: Number(this.progress),
            status: this.status,
            image_url: uploadedUrl,
          })
          .select()
          .single();
        if (error) throw error;

        uploadedUrl = null; // DB succeeded — prevent cleanup in catch
        toast.success("Focus created");
        this.resetForm();
        return { ok: true, data };
      } catch (err) {
        if (uploadedUrl) await this._deleteImageByUrl(uploadedUrl);
        toast.error("Failed to create focus: " + (err?.message ?? ""));
        return { ok: false, message: err?.message ?? "Failed to create" };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- update ---------- */
    // intendedImageUrl: what should be stored in DB (null if user removed the image)
    // originalImageUrl: what was in DB when the form loaded (needed for storage cleanup)
    async updateFocus(id, intendedImageUrl = null, originalImageUrl = null) {
      const toast = useToast();
      if (!this.validateAll()) {
        toast.error("Please fix the errors before saving.");
        return { ok: false, message: "validation_failed" };
      }

      this.isBusy = true;
      let newlyUploadedUrl = null;
      try {
        let imageUrl = intendedImageUrl;

        if (this.imageFile) {
          // Upload new file first — if this throws, the old image is untouched
          imageUrl = await this._uploadImage(this.imageFile);
          newlyUploadedUrl = imageUrl;
        }

        const { data, error } = await supabase
          .from("current_focuses")
          .update({
            title: this.title.trim(),
            description: this.description.trim(),
            progress: Number(this.progress),
            status: this.status,
            image_url: imageUrl,
          })
          .eq("id", id)
          .select()
          .single();
        if (error) throw error;

        newlyUploadedUrl = null; // DB succeeded — prevent cleanup in catch

        // Delete old storage object only after DB update succeeds
        if (this.imageFile && originalImageUrl) {
          await this._deleteImageByUrl(originalImageUrl);
        } else if (!this.imageFile && intendedImageUrl === null && originalImageUrl) {
          // User removed the image without uploading a replacement
          await this._deleteImageByUrl(originalImageUrl);
        }

        toast.success("Focus updated");
        this.resetForm();
        return { ok: true, data };
      } catch (err) {
        if (newlyUploadedUrl) await this._deleteImageByUrl(newlyUploadedUrl);
        toast.error("Failed to update focus: " + (err?.message ?? ""));
        return { ok: false, message: err?.message ?? "Failed to update" };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- delete ---------- */
    async deleteFocus(focus) {
      const toast = useToast();
      if (!focus?.id) return { ok: false, message: "Invalid focus" };

      this.deletingId = focus.id;
      try {
        const { error } = await supabase.from("current_focuses").delete().eq("id", focus.id);
        if (error) throw error;

        // Delete storage only after DB record is gone
        if (focus.image_url) {
          await this._deleteImageByUrl(focus.image_url);
        }

        this.focuses = this.focuses.filter((f) => f.id !== focus.id);
        this.totalItems = Math.max(0, this.totalItems - 1);
        toast.success(`"${focus.title}" deleted`);
        return { ok: true };
      } catch (err) {
        toast.error("Failed to delete: " + (err?.message ?? ""));
        return { ok: false, message: err?.message ?? "Failed to delete" };
      } finally {
        this.deletingId = null;
      }
    },
  },
});
