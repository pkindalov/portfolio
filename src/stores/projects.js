// stores/projects.js
import { defineStore } from "pinia";
import { supabase } from "@/supabase.js";
import { useToast } from "vue-toastification";
import { useRouter } from "vue-router";

const BUCKET = "project-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

export const useProjectsStore = defineStore("projects", {
  state: () => ({
    busy: false,
    errorMsg: "",
    successMsg: "",
    slug: "",
    title: "",
    tagsInput: "",
    description: "",
    coverFile: null,
    coverPreview: null,
    imageFiles: [],
    imagesPreviews: [],
    totalUnits: 0,
    completedUnits: 0,
    errors: {
      title: "",
      slug: "",
      description: "",
      tagsInput: "",
      coverFile: "",
      imageFiles: "",
    },
  }),

  getters: {
    uploadPercent: (state) =>
        state.totalUnits === 0
            ? 0
            : Math.round((state.completedUnits / state.totalUnits) * 100),
    isSlugManual: (state) => !!(state.slug && state.slug.trim()),
    computedSlug: (state) => {
      const s = state.slug && state.slug.trim() ? state.slug : state.title;
      return state.slugify ? state.slugify(s) : "";
    },
    isFormValid: (state) => {
      const titleOk =
          !!state.title && state.title.trim().length >= 3;
      const slugOk =
          !state.slug ||
          /^[a-z0-9\-]+$/.test(state.slug);
      const descOk =
          !!state.description && state.description.trim().length >= 10;
      const tagsOk = (() => {
        if (!state.tagsInput) return true;
        const tags = state.tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
        return tags.length <= 10;
      })();
      const coverOk = (() => {
        if (!state.coverFile) return true;
        return ACCEPTED_TYPES.includes(state.coverFile.type) && state.coverFile.size <= MAX_FILE_SIZE;
      })();
      const imagesOk = (() => {
        if (!state.imageFiles || state.imageFiles.length === 0) return true;
        if (state.imageFiles.length > 8) return false;
        for (const f of state.imageFiles) {
          if (!ACCEPTED_TYPES.includes(f.type)) return false;
          if (f.size > MAX_FILE_SIZE) return false;
        }
        return true;
      })();

      return titleOk && slugOk && descOk && tagsOk && coverOk && imagesOk;
    },
  },

  actions: {
    transliterateCyrillic(str) {
      const cyrillicMap = {
        а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z",
        и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
        с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht",
        ъ: "a", ы: "y", ь: "", э: "e", ю: "yu", я: "ya"
      };
      if (!str) return "";
      return str.replace(/[А-Яа-яЁё]/g, (ch) => {
        const lower = ch.toLowerCase();
        return cyrillicMap[lower] ?? "";
      });
    },

    slugify(input) {
      if (!input) return "";
      let s = /[А-Яа-яЁё]/.test(input) ? this.transliterateCyrillic(input) : input;
      s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      s = s
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "");
      return s || Date.now().toString(36);
    },

    computeSlug() {
      if (this.slug && this.slug.trim()) return this.slugify(this.slug);
      return this.slugify(this.title);
    },

    async generateCoverPreview(file = null) {
      this.coverPreview = null;
      const f = file ?? this.coverFile;
      if (!f) return;
      return new Promise((res) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          this.coverPreview = ev.target.result;
          res(this.coverPreview);
        };
        reader.readAsDataURL(f);
      });
    },

    async generateImagesPreviews(files = null) {
      this.imagesPreviews = [];
      const list = files ?? this.imageFiles ?? [];
      for (const f of list) {
        // create a promise wrapped FileReader to keep consistent ordering
        await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            this.imagesPreviews.push(ev.target.result);
            resolve();
          };
          reader.readAsDataURL(f);
        });
      }
    },

    async setCoverFile(file) {
      this.coverFile = file ?? null;
      await this.generateCoverPreview(file);
      this.validateField("coverFile");
    },

    async setImageFiles(filesArray) {
      this.imageFiles = Array.isArray(filesArray) ? filesArray : [];
      await this.generateImagesPreviews(this.imageFiles);
      this.validateField("imageFiles");
    },

    validateField(field) {
      const rules = {
        title: (v) => {
          if (!v || !v.trim()) return "Title is required.";
          if (v.trim().length < 3) return "Title must be at least 3 characters.";
          return "";
        },
        slug: (v) => {
          if (!v) return "";
          if (!/^[a-z0-9\-]+$/.test(v))
            return "Slug must contain only lowercase letters, numbers and hyphens.";
          return "";
        },
        description: (v) => {
          if (!v || !v.trim()) return "Description is required.";
          if (v.trim().length < 10) return "Description must be at least 10 characters.";
          return "";
        },
        tagsInput: (v) => {
          if (!v) return "";
          const tags = v.split(",").map((t) => t.trim()).filter(Boolean);
          if (tags.length > 10) return "Maximum 10 tags allowed.";
          return "";
        },
        coverFile: (f) => {
          if (!f) return "";
          if (!ACCEPTED_TYPES.includes(f.type)) return "Cover must be PNG/JPEG/WEBP.";
          if (f.size > MAX_FILE_SIZE) return "Cover must be smaller than 5MB.";
          return "";
        },
        imageFiles: (files) => {
          if (!files || files.length === 0) return "";
          if (files.length > 8) return "Maximum 8 images allowed.";
          for (const f of files) {
            if (!ACCEPTED_TYPES.includes(f.type)) return "All images must be PNG/JPEG/WEBP.";
            if (f.size > MAX_FILE_SIZE) return "Each image must be smaller than 5MB.";
          }
          return "";
        },
      };

      if (field === "coverFile") {
        this.errors.coverFile = rules.coverFile(this.coverFile);
      } else if (field === "imageFiles") {
        this.errors.imageFiles = rules.imageFiles(this.imageFiles);
      } else {
        const valueMap = {
          title: this.title,
          slug: this.slug,
          description: this.description,
          tagsInput: this.tagsInput,
        };
        this.errors[field] = rules[field](valueMap[field]);
      }
    },

    validateAll() {
      Object.keys(this.errors).forEach((k) => this.validateField(k));
      return Object.values(this.errors).every((v) => !v);
    },

    async uploadFileToStorage(file, remotePath) {
      // remotePath must be INSIDE the bucket: e.g. projects/<slug>/cover_123.png
      const { error } = await supabase.storage.from(BUCKET).upload(remotePath, file, { upsert: true });
      if (error) throw error;
      const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(remotePath);
      const publicUrl = publicData?.publicUrl ?? publicData?.publicURL ?? null;
      if (!publicUrl) throw new Error("Failed to get public URL for uploaded file.");
      return publicUrl;
    },

    async uploadFiles(files, projectSlug, prefix = "img") {
      if (!files || files.length === 0) return [];
      const promises = files.map((file) => {
        const safeName = `${Date.now()}_${file.name.replace(/\s+/g, "_")}`;
        const path = `projects/${projectSlug}/${prefix}_${safeName}`;
        return this.uploadFileToStorage(file, path)
            .then((url) => {
              this.completedUnits += 1;
              return url;
            })
            .catch((err) => {
              this.completedUnits += 1;
              throw err;
            });
      });
      return Promise.all(promises);
    },

    async createProject() {
      const toast = useToast();
      const router = useRouter();

      if (!this.validateAll()) {
        toast.error("Please fix the errors before creating the project.");
        return;
      }

      this.busy = true;
      this.errorMsg = "";
      this.successMsg = "";

      const coverUnit = this.coverFile ? 1 : 0;
      const imagesUnit = this.imageFiles ? this.imageFiles.length : 0;
      this.totalUnits = coverUnit + imagesUnit;
      this.completedUnits = 0;

      try {
        const projectSlug = this.computeSlug();
        if (!projectSlug) throw new Error("Invalid project slug.");

        const tags = this.tagsInput ? this.tagsInput.split(",").map((t) => t.trim()).filter(Boolean) : [];

        let coverUrl = "";
        if (this.coverFile) {
          const safeName = `cover_${Date.now()}_${this.coverFile.name.replace(/\s+/g, "_")}`;
          const coverPath = `projects/${projectSlug}/${safeName}`;
          try {
            coverUrl = await this.uploadFileToStorage(this.coverFile, coverPath);
            this.completedUnits += 1;
          } catch (err) {
            toast.error("Cover upload failed: " + (err?.message ?? "unknown"));
            throw err;
          }
        }

        const imagesUrls = await this.uploadFiles(this.imageFiles, projectSlug, "img");

        const payload = {
          slug: projectSlug,
          title: this.title,
          description: this.description,
          alt: this.title,
          cover_image: coverUrl || null,
          images: imagesUrls,
          tags: tags,
        };

        const { data, error } = await supabase.from("projects").insert(payload).select().single();
        if (error) throw error;

        this.successMsg = "Project created successfully";
        toast.success("✅ Project created");

        this.title = "";
        this.slug = "";
        this.description = "";
        this.tagsInput = "";
        this.coverFile = null;
        this.coverPreview = null;
        this.imageFiles = [];
        this.imagesPreviews = [];
        Object.keys(this.errors).forEach((k) => (this.errors[k] = ""));

        // navigate after small delay so toast is visible
        setTimeout(() => router.push("/projects"), 700);
      } catch (err) {
        console.error("Create project error", err);
        this.errorMsg = err?.message || "Failed to create project";
        try { useToast().error("❌ " + this.errorMsg); } catch (e) {}
      } finally {
        this.busy = false;
        if (this.totalUnits === 0) {
          this.completedUnits = 0;
        } else {
          this.completedUnits = Math.min(this.completedUnits, this.totalUnits);
        }
      }
    },
  },
});
