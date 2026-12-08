import { defineStore } from "pinia";
import { supabase } from "@/supabase.js";
import { useToast } from "vue-toastification";
import { sanitizeFileName, hasMinLength } from "@/shared/utils/common.js";

const BUCKET = "cv-files";
const FALLBACK_CV_URL = "/resources/PanayotKindalovResumeActual2025.pdf";
const PAGE_SIZE = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MIN_LABEL_LENGTH = 3;
const ACCEPTED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const CV_COLUMNS = "id, label, file_name, storage_path, is_active, created_at";

const buildDownloadUrl = function (cvFile) {
  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(cvFile.storage_path, { download: cvFile.file_name });
  return data?.publicUrl ?? FALLBACK_CV_URL;
};

export const useCvFilesStore = defineStore("cvFiles", {
  state: () => ({
    files: [],
    page: 1,
    totalItems: 0,
    activeDownloadUrl: FALLBACK_CV_URL,
    isLoading: false,
    isBusy: false,
    busyId: null,
    loadingError: null,
  }),

  getters: {
    totalPages: (state) => Math.max(1, Math.ceil(state.totalItems / PAGE_SIZE)),
  },

  actions: {
    validateFile(file) {
      if (!file) return "Please choose a file.";
      if (!ACCEPTED_TYPES.includes(file.type)) return "File must be PDF, DOC or DOCX.";
      if (file.size > MAX_FILE_SIZE) return "File must be smaller than 10MB.";
      return "";
    },

    async fetchActive() {
      try {
        const { data, error } = await supabase
          .from("cv_files")
          .select(CV_COLUMNS)
          .eq("is_active", true)
          .maybeSingle();
        if (error) throw error;
        this.activeDownloadUrl = data ? buildDownloadUrl(data) : FALLBACK_CV_URL;
      } catch (err) {
        console.error("[cvFiles] Failed to load active CV:", err);
        this.activeDownloadUrl = FALLBACK_CV_URL;
      }
    },

    async fetchAll(requestedPage = this.page) {
      this.isLoading = true;
      this.loadingError = null;
      try {
        const { count, error: countError } = await supabase
          .from("cv_files")
          .select("id", { count: "exact", head: true });
        if (countError) throw countError;

        this.totalItems = typeof count === "number" ? count : 0;
        this.page = Math.min(Math.max(1, requestedPage), this.totalPages);
        const from = (this.page - 1) * PAGE_SIZE;

        const { data, error } = await supabase
          .from("cv_files")
          .select(CV_COLUMNS)
          .order("created_at", { ascending: false })
          .range(from, from + PAGE_SIZE - 1);
        if (error) throw error;
        this.files = Array.isArray(data) ? data : [];
      } catch (err) {
        this.loadingError = err?.message ?? "Failed to load CV files";
        this.files = [];
        this.totalItems = 0;
      } finally {
        this.isLoading = false;
      }
    },

    async upload(label, file) {
      const toast = useToast();
      const fileError = this.validateFile(file);
      if (fileError) {
        toast.error(fileError);
        return { ok: false };
      }
      if (!hasMinLength(label, MIN_LABEL_LENGTH)) {
        toast.error(`Label must be at least ${MIN_LABEL_LENGTH} characters.`);
        return { ok: false };
      }

      this.isBusy = true;
      const storagePath = sanitizeFileName(file.name);
      let isFileUploaded = false;
      try {
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storagePath, file);
        if (uploadError) throw uploadError;
        isFileUploaded = true;

        const { error: insertError } = await supabase
          .from("cv_files")
          .insert({ label: label.trim(), file_name: file.name, storage_path: storagePath });
        if (insertError) throw insertError;

        toast.success("CV uploaded");
        await this.fetchAll(1);
        return { ok: true };
      } catch (err) {
        if (isFileUploaded) await this._removeStoredFile(storagePath);
        toast.error("Failed to upload CV: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.isBusy = false;
      }
    },

    async setActive(cvFile) {
      const toast = useToast();
      this.busyId = cvFile.id;
      try {
        const { error } = await supabase.rpc("set_active_cv", { p_id: cvFile.id });
        if (error) throw error;
        toast.success(`"${cvFile.label}" is now the active CV`);
        await this.fetchAll();
        return { ok: true };
      } catch (err) {
        toast.error("Failed to set active CV: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.busyId = null;
      }
    },

    async remove(cvFile) {
      const toast = useToast();
      if (cvFile.is_active) {
        toast.error("Make another version active before deleting this one.");
        return { ok: false };
      }

      this.busyId = cvFile.id;
      try {
        const { error } = await supabase.from("cv_files").delete().eq("id", cvFile.id);
        if (error) throw error;
        await this._removeStoredFile(cvFile.storage_path);
        toast.success(`"${cvFile.label}" deleted`);
        await this.fetchAll();
        return { ok: true };
      } catch (err) {
        toast.error("Failed to delete CV: " + (err?.message ?? ""));
        return { ok: false };
      } finally {
        this.busyId = null;
      }
    },

    async _removeStoredFile(storagePath) {
      try {
        const { error } = await supabase.storage.from(BUCKET).remove([storagePath]);
        if (error) throw error;
      } catch (err) {
        console.error("[cvFiles] Failed to remove stored file:", err);
      }
    },
  },
});
