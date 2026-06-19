import { defineStore } from "pinia";
import { supabase } from "@/supabase.js";
import { useToast } from "vue-toastification";

const BUCKET = "cv-certificates";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf"];

const sanitizeFileName = function(originalName) {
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
};

const extractStoragePath = function(publicUrl) {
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
};

const validateCertFile = function(file) {
  if (!file) return { ok: true, message: "" };
  if (!ACCEPTED_TYPES.includes(file.type)) return { ok: false, message: "File must be PNG/JPEG/WEBP or PDF." };
  if (file.size > MAX_FILE_SIZE) return { ok: false, message: "File must be smaller than 5MB." };
  return { ok: true, message: "" };
};

const isPresent = (v) => typeof v === "string" && v.trim().length > 0;
const hasMinLength = (v, n) => isPresent(v) && v.trim().length >= n;

const emptyForm = function() {
  return {
    type: "experience",
    title: "",
    organization: "",
    location: "",
    period: "",
    summary: "",
    highlights: [],
    projects: [],
    tags: [],
    certificateUrl: "",
    sortOrder: 0,
    certFile: null,
    certPreview: null,
    errors: {
      type: "",
      title: "",
      organization: "",
      period: "",
      certFile: "",
    },
  };
};

export const useCvEntriesStore = defineStore("cvEntries", {
  state: () => ({
    entries: [],
    totalItems: 0,
    isLoading: false,
    isBusy: false,
    loadingError: null,
    deletingId: null,
    ...emptyForm(),
  }),

  getters: {
    isFormValid: (state) => {
      const typeOk = ["experience", "education", "certification"].includes(state.type);
      const titleOk = hasMinLength(state.title, 2);
      const orgOk = hasMinLength(state.organization, 2);
      const periodOk = hasMinLength(state.period, 1);
      const certFileOk = validateCertFile(state.certFile).ok;
      return typeOk && titleOk && orgOk && periodOk && certFileOk;
    },
  },

  actions: {
    validateField(field) {
      switch (field) {
        case "title":
          this.errors.title = !hasMinLength(this.title, 2) ? "Title must be at least 2 characters." : "";
          break;
        case "organization":
          this.errors.organization = !hasMinLength(this.organization, 2) ? "Organization must be at least 2 characters." : "";
          break;
        case "period":
          this.errors.period = !hasMinLength(this.period, 1) ? "Period is required." : "";
          break;
        case "certFile": {
          const r = validateCertFile(this.certFile);
          this.errors.certFile = r.ok ? "" : r.message;
          break;
        }
      }
    },

    validateAll() {
      ["title", "organization", "period", "certFile"].forEach((k) => this.validateField(k));
      return Object.values(this.errors).every((msg) => !msg);
    },

    async setCertFile(file) {
      this.certFile = file ?? null;
      this.certPreview = null;
      if (file && file.type !== "application/pdf") {
        await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => { this.certPreview = ev.target.result; resolve(); };
          reader.onerror = () => resolve();
          reader.readAsDataURL(file);
        });
      }
      this.validateField("certFile");
    },

    resetForm() {
      const fresh = emptyForm();
      Object.keys(fresh).forEach((k) => { this[k] = fresh[k]; });
    },

    async _uploadCert(file) {
      const safeName = sanitizeFileName(file.name);
      const path = `certificates/${safeName}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      return data?.publicUrl ?? null;
    },

    async _deleteCertByUrl(url) {
      if (!url) return;
      const path = extractStoragePath(url);
      if (!path) return;
      const normalized = path.startsWith("/") ? path.slice(1) : path;
      try { await supabase.storage.from(BUCKET).remove([normalized]); } catch { /* best-effort */ }
    },

    _buildPayload() {
      return {
        type: this.type,
        title: this.title.trim(),
        organization: this.organization.trim(),
        location: this.location.trim(),
        period: this.period.trim(),
        summary: this.summary.trim(),
        highlights: this.highlights.filter((h) => h.trim()),
        projects: this.projects.filter((p) => p.name?.trim()),
        tags: this.tags.filter((t) => t.name?.trim()),
        sort_order: Number(this.sortOrder) || 0,
      };
    },

    /* ---------- public fetch (CV page) ---------- */
    async fetchEntries() {
      this.isLoading = true;
      this.loadingError = null;
      try {
        const { data, error } = await supabase
          .from("cv_entries")
          .select("id, type, title, organization, location, period, summary, highlights, projects, tags, certificate_url, sort_order")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true });
        if (error) throw error;
        this.entries = Array.isArray(data) ? data : [];
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load CV entries";
        this.entries = [];
      } finally {
        this.isLoading = false;
      }
    },

    /* ---------- admin paginated fetch ---------- */
    async fetchEntriesAdmin(page = 1, itemsPerPage = 20) {
      this.isLoading = true;
      this.loadingError = null;
      page = Math.max(1, Number(page) || 1);
      itemsPerPage = Math.max(1, Number(itemsPerPage) || 20);
      try {
        const { count, error: countErr } = await supabase
          .from("cv_entries")
          .select("id", { count: "exact", head: true });
        if (countErr) throw countErr;

        this.totalItems = typeof count === "number" ? count : 0;
        if (this.totalItems === 0) { this.entries = []; return; }

        const maxPage = Math.max(1, Math.ceil(this.totalItems / itemsPerPage));
        const safePage = Math.min(Math.max(1, page), maxPage);
        const from = (safePage - 1) * itemsPerPage;
        const to = from + itemsPerPage - 1;

        const { data, error } = await supabase
          .from("cv_entries")
          .select("id, type, title, organization, location, period, sort_order, certificate_url")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true })
          .range(from, to);
        if (error) throw error;
        this.entries = Array.isArray(data) ? data : [];
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load CV entries";
        this.entries = [];
        this.totalItems = 0;
      } finally {
        this.isLoading = false;
      }
    },

    async fetchEntryById(id) {
      this.isLoading = true;
      this.loadingError = null;
      try {
        const { data, error } = await supabase
          .from("cv_entries")
          .select("id, type, title, organization, location, period, summary, highlights, projects, tags, certificate_url, sort_order")
          .eq("id", id)
          .single();
        if (error) throw error;
        return data;
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load entry";
        return null;
      } finally {
        this.isLoading = false;
      }
    },

    /* ---------- create ---------- */
    async createEntry() {
      const toast = useToast();
      if (!this.validateAll()) {
        toast.error("Please fix the errors before saving.");
        return { ok: false };
      }
      this.isBusy = true;
      let uploadedUrl = null;
      try {
        let certUrl = this.certificateUrl.trim() || null;
        if (this.certFile) {
          uploadedUrl = await this._uploadCert(this.certFile);
          certUrl = uploadedUrl;
        }
        const { data, error } = await supabase
          .from("cv_entries")
          .insert({ ...this._buildPayload(), certificate_url: certUrl })
          .select("id, type, title, organization, location, period, summary, highlights, projects, tags, certificate_url, sort_order")
          .single();
        if (error) throw error;
        uploadedUrl = null;
        toast.success("Entry created");
        this.resetForm();
        return { ok: true, data };
      } catch (err) {
        if (uploadedUrl) await this._deleteCertByUrl(uploadedUrl);
        toast.error("Failed to create entry: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- update ---------- */
    async updateEntry(id, intendedCertUrl, originalCertUrl) {
      const toast = useToast();
      if (!this.validateAll()) {
        toast.error("Please fix the errors before saving.");
        return { ok: false };
      }
      this.isBusy = true;
      let newlyUploadedUrl = null;
      try {
        let certUrl = intendedCertUrl;
        if (this.certFile) {
          certUrl = await this._uploadCert(this.certFile);
          newlyUploadedUrl = certUrl;
        }
        const { data, error } = await supabase
          .from("cv_entries")
          .update({ ...this._buildPayload(), certificate_url: certUrl, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("id, type, title, organization, location, period, summary, highlights, projects, tags, certificate_url, sort_order")
          .single();
        if (error) throw error;
        newlyUploadedUrl = null;

        if (this.certFile && originalCertUrl) {
          await this._deleteCertByUrl(originalCertUrl);
        } else if (!this.certFile && intendedCertUrl === null && originalCertUrl) {
          await this._deleteCertByUrl(originalCertUrl);
        }

        toast.success("Entry updated");
        this.resetForm();
        return { ok: true, data };
      } catch (err) {
        if (newlyUploadedUrl) await this._deleteCertByUrl(newlyUploadedUrl);
        toast.error("Failed to update entry: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.isBusy = false;
      }
    },

    /* ---------- delete ---------- */
    async deleteEntry(entry) {
      const toast = useToast();
      if (!entry?.id) return { ok: false };
      this.deletingId = entry.id;
      try {
        const { error } = await supabase.from("cv_entries").delete().eq("id", entry.id);
        if (error) throw error;
        if (entry.certificate_url) await this._deleteCertByUrl(entry.certificate_url);
        this.entries = this.entries.filter((e) => e.id !== entry.id);
        this.totalItems = Math.max(0, this.totalItems - 1);
        toast.success(`"${entry.title}" deleted`);
        return { ok: true };
      } catch (err) {
        toast.error("Failed to delete: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.deletingId = null;
      }
    },
  },
});
