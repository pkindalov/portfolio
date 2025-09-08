import { defineStore } from "pinia";
import { supabase } from "@/supabase.js";
import { useToast } from "vue-toastification";
import projectDefaultImg from "@/assets/images/projects_default.jpg";
import projects from "@/data/projectData.js";

const BUCKET = "project-images";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

// prettier-ignore
function transliterateCyrillic(str) {
  const cyrillicMap = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht",
    ъ: "a", ы: "y", ь: "", э: "e", ю: "yu", я: "ya"
  };
  if (!str) return "";
  return str.replace(/[А-Яа-яЁё]/g, (ch) => cyrillicMap[ch.toLowerCase()] ?? "");
}

function slugify(input) {
  if (!input) return "";
  // prettier-ignore
  const withLatin = /[А-Яа-яЁё]/.test(input) ? transliterateCyrillic(input) : input;

  // prettier-ignore
  const s = withLatin
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return s || Date.now().toString(36);
}

const isPresent = (v) => typeof v === "string" && v.trim().length > 0;
const hasMinLength = (v, n) => isPresent(v) && v.trim().length >= n;
const isValidSlug = (s) => !s || /^[a-z0-9\-]+$/.test(s);
// prettier-ignore
const parseTags = (s) => (!s ? [] : s.split(",").map((t) => t.trim()).filter(Boolean));
const selectWithCategory =
    "id,slug,title,description,alt,cover_image,images,tags,category_id,project_categories(name)";

function validateCoverFile(f) {
  if (!f) return { ok: true, message: "" };
  if (!ACCEPTED_TYPES.includes(f.type))
    return { ok: false, message: "Cover must be PNG/JPEG/WEBP." };
  if (f.size > MAX_FILE_SIZE)
    return { ok: false, message: "Cover must be smaller than 5MB." };
  return { ok: true, message: "" };
}

function validateImageFiles(files) {
  if (!files || files.length === 0) return { ok: true, message: "" };
  if (files.length > 8)
    return { ok: false, message: "Maximum 8 images allowed." };
  for (const f of files) {
    if (!ACCEPTED_TYPES.includes(f.type))
      return { ok: false, message: "All images must be PNG/JPEG/WEBP." };
    if (f.size > MAX_FILE_SIZE)
      return { ok: false, message: "Each image must be smaller than 5MB." };
  }
  return { ok: true, message: "" };
}

function extractStoragePath(publicUrl) {
  try {
    if (!publicUrl) return null;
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
    const objIdx = parts.indexOf("object");
    if (
      objIdx !== -1 &&
      parts[objIdx + 1] === "public" &&
      parts[objIdx + 2] === BUCKET
    ) {
      return decodeURIComponent(parts.slice(objIdx + 3).join("/"));
    }
    return null;
  } catch (e) {
    console.warn("extractStoragePath error", e);
    return null;
  }
}

function extractImageUrlsFromHtml(html) {
  if (!html) return [];
  try {
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      return Array.from(doc.querySelectorAll("img"))
        .map((img) => img.getAttribute("src"))
        .filter(Boolean);
    } else {
      const urls = [];
      const re = /<img[^>]+src=(?:'|")([^'"]+)(?:'|")[^>]*>/g;
      let m;
      while ((m = re.exec(html)) !== null) urls.push(m[1]);
      return urls;
    }
  } catch (e) {
    console.warn("extractImageUrlsFromHtml error", e);
    return [];
  }
}

function sanitizeTerm(raw) {
  if (!raw) return "";
  return raw
    .replace(/[,()%"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildTagsElement(token) {
  if (!token) return "";
  const escaped = token.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const needsQuotes = /[,\s{}"]/.test(escaped);
  return needsQuotes ? `"${escaped}"` : escaped;
}

function normalizeRow(row) {
  const relatedCat =
      row.project_categories &&
      (Array.isArray(row.project_categories)
          ? row.project_categories[0]
          : row.project_categories);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    alt: row.alt ?? row.title ?? "",
    cover_image: row.cover_image ?? null,
    img:
        row.cover_image ?? (Array.isArray(row.images) && row.images[0]) ?? null,
    images: Array.isArray(row.images) ? row.images : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    _source: "supabase",
    category: {
      id: row.category_id ?? null,
      name: relatedCat?.name ?? row.category_name ?? null,
    },
  };
}

export const useProjectsStore = defineStore("projects", {
  state: () => ({
    // UI / form state (create)
    busy: false,
    errorMsg: "",
    successMsg: "",
    title: "",
    slug: "",
    description: "",
    tagsInput: "",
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
    projects: [],
    project: null,
    featuredProjects: [],
    isLoading: false,
    loadingError: null,
    totalItems: 0,
    deletingProjectId: null,
    listErrorMessage: null,
  }),

  getters: {
    // prettier-ignore
    uploadPercent: (state) =>
        state.totalUnits === 0 ? 0 : Math.round((state.completedUnits / state.totalUnits) * 100),

    computedSlug: (state) =>
      state.slug && state.slug.trim()
        ? slugify(state.slug)
        : slugify(state.title),

    isSlugManual: (state) => !!(state.slug && state.slug.trim()),

    isFormValid: (state) => {
      const titleOk = hasMinLength(state.title, 3);
      const slugOk = isValidSlug(state.slug);
      const descOk = hasMinLength(state.description, 10);
      const tagsOk = parseTags(state.tagsInput).length <= 10;
      const coverOk = validateCoverFile(state.coverFile).ok;
      const imagesOk = validateImageFiles(state.imageFiles).ok;
      return titleOk && slugOk && descOk && tagsOk && coverOk && imagesOk;
    },
  },

  actions: {
    computeSlug() {
      return this.slug && this.slug.trim()
        ? slugify(this.slug)
        : slugify(this.title);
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
      switch (field) {
        case "title":
          this.errors.title = !hasMinLength(this.title, 3)
            ? "Title must be at least 3 characters."
            : "";
          break;
        case "slug":
          this.errors.slug = !isValidSlug(this.slug)
            ? "Slug must contain only lowercase letters, numbers and hyphens."
            : "";
          break;
        case "description":
          this.errors.description = !hasMinLength(this.description, 10)
            ? "Description must be at least 10 characters."
            : "";
          break;
        case "tagsInput":
          this.errors.tagsInput =
            parseTags(this.tagsInput).length > 10
              ? "Maximum 10 tags allowed."
              : "";
          break;
        case "coverFile": {
          const r = validateCoverFile(this.coverFile);
          this.errors.coverFile = r.ok ? "" : r.message;
          break;
        }
        case "imageFiles": {
          const r = validateImageFiles(this.imageFiles);
          this.errors.imageFiles = r.ok ? "" : r.message;
          break;
        }
        default:
          break;
      }
    },

    validateAll() {
      Object.keys(this.errors).forEach((k) => this.validateField(k));
      return Object.values(this.errors).every((msg) => !msg);
    },

    async uploadFileToStorage(file, remotePath) {
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(remotePath, file, { upsert: true });
      if (error) throw error;
      const { data: publicData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(remotePath);
      const publicUrl = publicData?.publicUrl ?? publicData?.publicURL ?? null;
      if (!publicUrl)
        throw new Error("Failed to get public URL for uploaded file.");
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

      if (!this.validateAll()) {
        toast.error("Please fix the errors before creating the project.");
        return { ok: false, message: "validation_failed" };
      }

      this.busy = true;
      this.errorMsg = "";
      this.successMsg = "";

      this.totalUnits =
        (this.coverFile ? 1 : 0) +
        (this.imageFiles ? this.imageFiles.length : 0);
      this.completedUnits = 0;

      try {
        const projectSlug = this.computedSlug || slugify(this.title);
        if (!projectSlug) throw new Error("Invalid project slug.");

        const tags = parseTags(this.tagsInput);

        let coverUrl = "";
        if (this.coverFile) {
          const safeName = `cover_${Date.now()}_${this.coverFile.name.replace(/\s+/g, "_")}`;
          const coverPath = `projects/${projectSlug}/${safeName}`;
          try {
            coverUrl = await this.uploadFileToStorage(
              this.coverFile,
              coverPath,
            );
            this.completedUnits += 1;
          } catch (err) {
            toast.error("Cover upload failed: " + (err?.message ?? "unknown"));
            throw err;
          }
        }

        const imagesUrls = await this.uploadFiles(
          this.imageFiles,
          projectSlug,
          "img",
        );

        const payload = {
          slug: projectSlug,
          title: this.title,
          description: this.description,
          alt: this.title,
          cover_image: coverUrl || null,
          images: imagesUrls,
          tags,
        };

        const { data, error } = await supabase
          .from("projects")
          .insert(payload)
          .select()
          .single();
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

        return { ok: true, data };
      } catch (err) {
        console.error("Create project error", err);
        this.errorMsg = err?.message || "Failed to create project";
        try {
          useToast().error("❌ " + this.errorMsg);
        } catch (e) {
          /* silent */
        }
        return { ok: false, message: this.errorMsg };
      } finally {
        this.busy = false;
        if (this.totalUnits === 0) this.completedUnits = 0;
        else
          this.completedUnits = Math.min(this.completedUnits, this.totalUnits);
      }
    },

    async fetchProjects(page = 1, itemsPerPage = 10, search = "") {
      this.isLoading = true;
      this.listErrorMessage = null;

      try {
        const from = (page - 1) * itemsPerPage;
        const to = from + itemsPerPage - 1;
        const fields = "id,slug,title,cover_image,images,tags,created_at";

        const raw = (search || "").trim();
        let query;

        if (raw) {
          const safe = sanitizeTerm(raw);
          if (safe.length > 0) {
            const likeTerm = `%${safe}%`;
            const tagsElem = buildTagsElement(safe);
            const orExpr = `title.ilike.${likeTerm},slug.ilike.${likeTerm},tags.cs.{${tagsElem}}`;

            query = supabase
              .from("projects")
              .select(fields, { count: "exact" })
              .or(orExpr)
              .order("created_at", { ascending: false })
              .range(from, to);
          } else {
            query = supabase
              .from("projects")
              .select(fields, { count: "exact" })
              .order("created_at", { ascending: false })
              .range(from, to);
          }
        } else {
          query = supabase
            .from("projects")
            .select(fields, { count: "exact" })
            .order("created_at", { ascending: false })
            .range(from, to);
        }

        const { data = [], error = null, count = 0 } = (await query) ?? {};
        if (error) throw error;

        this.projects = Array.isArray(data) ? data : [];
        this.totalItems =
          typeof count === "number"
            ? count
            : Array.isArray(data)
              ? data.length
              : 0;
      } catch (err) {
        console.error("fetchProjects error", err);
        this.listErrorMessage = err?.message ?? "Failed to load projects";
      } finally {
        this.isLoading = false;
      }
    },

    async removeStorageObject(publicUrl) {
      if (!publicUrl) {
        console.warn("removeStorageObject: no url provided");
        return false;
      }

      const tryRemovePath = async (path) => {
        if (!path) return { ok: false, error: "no-path" };
        try {
          const normalized = path.startsWith("/") ? path.slice(1) : path;
          const { error } = await supabase.storage
            .from(BUCKET)
            .remove([normalized]);
          if (error) {
            return { ok: false, error };
          }
          return { ok: true };
        } catch (e) {
          return { ok: false, error: e };
        }
      };

      try {
        let path = extractStoragePath(publicUrl);
        if (!path) {
          try {
            const u = new URL(publicUrl);
            const pathname = decodeURIComponent(u.pathname || "");
            const a = `/storage/v1/object/public/${BUCKET}/`;
            const idxA = pathname.indexOf(a);
            if (idxA !== -1) path = pathname.slice(idxA + a.length);

            if (!path) {
              const bucketSeg = `/${BUCKET}/`;
              const bidx = pathname.indexOf(bucketSeg);
              if (bidx !== -1) path = pathname.slice(bidx + bucketSeg.length);
            }

            if (!path) {
              const fullStr = publicUrl;
              const bucketPos = fullStr.indexOf(`${BUCKET}/`);
              if (bucketPos !== -1) {
                const after = fullStr.slice(bucketPos + `${BUCKET}/`.length);
                path = decodeURIComponent(after.split(/[?#]/)[0]);
              }
            }
          } catch (e) {}
        }

        if (path) {
          let res = await tryRemovePath(path);
          if (res.ok) return true;

          try {
            const decodedPath = decodeURIComponent(path);
            if (decodedPath !== path) {
              res = await tryRemovePath(decodedPath);
              if (res.ok) return true;
            }
          } catch (e) {}

          // parent directory listing fallback
          // try {
          //   const filename = path.split("/").pop();
          //   const parent = path.includes("/")
          //     ? path.slice(0, path.lastIndexOf("/"))
          //     : "";
          //   if (filename) {
          //     console.info(
          //       "removeStorageObject: searching parent dir for filename:",
          //       parent,
          //       filename,
          //     );
          //     const { data: list, error: listErr } = await supabase.storage
          //       .from(BUCKET)
          //       .list(parent, { limit: 1000 });
          //     if (!listErr && Array.isArray(list)) {
          //       const match = list.find(
          //         (item) =>
          //           item.name === filename ||
          //           decodeURIComponent(item.name) === filename,
          //       );
          //       if (match) {
          //         const candidate = parent
          //           ? `${parent}/${match.name}`
          //           : match.name;
          //         console.info(
          //           "removeStorageObject: found file in parent dir:",
          //           candidate,
          //         );
          //         const r2 = await tryRemovePath(candidate);
          //         if (r2.ok) {
          //           console.info(
          //             "removeStorageObject: removed by parent->candidate:",
          //             candidate,
          //           );
          //           return true;
          //         }
          //       }
          //     } else {
          //       console.warn(
          //         "removeStorageObject: could not list parent dir",
          //         parent,
          //         listErr,
          //       );
          //     }
          //   }
          // } catch (e) {
          //   console.warn("removeStorageObject: parent-list fallback error", e);
          // }
        }

        // 4) scan projects/* for filename fallback
        // try {
        //   const urlObj = new URL(publicUrl);
        //   const filename = decodeURIComponent(
        //     urlObj.pathname.split("/").pop() || "",
        //   );
        //   if (filename) {
        //     const { data: projectFolders, error: pfErr } =
        //       await supabase.storage
        //         .from(BUCKET)
        //         .list("projects", { limit: 1000 });
        //     if (!pfErr && Array.isArray(projectFolders)) {
        //       for (const folder of projectFolders) {
        //         const folderPath = `projects/${folder.name}`;
        //         try {
        //           const { data: files, error: filesErr } =
        //             await supabase.storage
        //               .from(BUCKET)
        //               .list(folderPath, { limit: 1000 });
        //           if (!filesErr && Array.isArray(files)) {
        //             const fileMatch = files.find(
        //               (f) =>
        //                 f.name === filename ||
        //                 decodeURIComponent(f.name) === filename,
        //             );
        //             if (fileMatch) {
        //               const candidate = `${folderPath}/${fileMatch.name}`;
        //               const rr = await tryRemovePath(candidate);
        //               if (rr.ok) {
        //                 return true;
        //               } else {
        //                 console.warn(
        //                   "removeStorageObject: failed remove for projects-scan candidate:",
        //                   candidate,
        //                   rr.error,
        //                 );
        //               }
        //             }
        //           }
        //         } catch (e) {
        //
        //         }
        //       }
        //     } else {
        //       console.warn(
        //         "removeStorageObject: could not list projects top-level",
        //         pfErr,
        //       );
        //     }
        //   }
        // } catch (e) {
        //
        // }

        // console.warn(
        //   "removeStorageObject: could not determine storage path or removal failed for URL:",
        //   publicUrl,
        // );
        return false;
      } catch (err) {
        console.warn(
          "removeStorageObject: unexpected error for URL:",
          publicUrl,
          err,
        );
        return false;
      }
    },
    async deleteProject(
      project,
      { currentPage = 1, itemsPerPage = 10, search = "" } = {},
    ) {
      const toast = useToast();
      if (!project || !project.id) {
        return { ok: false, message: "Invalid project" };
      }

      this.deletingProjectId = project.id;

      try {
        let projectRow = project;
        try {
          const { data: fetched, error: fetchErr } = await supabase
            .from("projects")
            .select("id, slug, title, description, cover_image, images")
            .eq("id", project.id)
            .single();

          if (!fetchErr && fetched) projectRow = fetched;
          else
            console.warn(
              "Could not fetch full project row before delete:",
              fetchErr,
            );
        } catch (e) {
          console.warn("Error fetching project row before delete:", e);
        }

        const coverUrl = projectRow.cover_image ?? null;
        const imagesArray = Array.isArray(projectRow.images)
          ? projectRow.images.filter(Boolean)
          : [];
        const embeddedUrls = extractImageUrlsFromHtml(projectRow.description);
        const uniqueUrls = Array.from(
          new Set([
            ...(coverUrl ? [coverUrl] : []),
            ...imagesArray,
            ...(embeddedUrls || []),
          ]).values(),
        );

        this.totalUnits = uniqueUrls.length;
        this.completedUnits = 0;

        for (const url of uniqueUrls) {
          try {
            const ok = await this.removeStorageObject(url);
            if (!ok) console.warn("Failed to remove storage object for", url);
          } catch (e) {
            console.warn("Error removing storage object for", url, e);
          } finally {
            this.completedUnits = Math.min(
              this.completedUnits + 1,
              this.totalUnits,
            );
          }
        }

        const { error } = await supabase
          .from("projects")
          .delete()
          .eq("id", project.id);

        if (error) throw error;

        this.projects = this.projects.filter((p) => p.id !== project.id);
        this.totalItems = Math.max(0, this.totalItems - 1);

        toast.success(`Project "${project.title || project.slug}" deleted`);

        if (this.projects.length === 0 && currentPage > 1) {
          await this.fetchProjects(currentPage - 1, itemsPerPage, search);
        }

        return { ok: true };
      } catch (err) {
        console.error("deleteProject error", err);
        toast.error("Failed to delete project: " + (err?.message ?? ""));
        return { ok: false, message: err?.message ?? "Failed to delete" };
      } finally {
        this.deletingProjectId = null;
        if (this.totalUnits === 0) this.completedUnits = 0;
        else
          this.completedUnits = Math.min(this.completedUnits, this.totalUnits);
      }
    },
    async fetchProjectsByCount(count = null) {
      this.isLoading = true;
      let queryResult = {};
      try {
        if (count && Number.isFinite(count)) {
          queryResult = await supabase
            .from("projects")
            .select(
              "id, slug, title, description, alt, cover_image, images, tags, created_at",
            )
            .limit(count);
        } else {
          queryResult = await supabase
            .from("projects")
            .select(
              "id, slug, title, description, alt, cover_image, images, tags, created_at",
            );
        }

        const { data, error } = queryResult;
        if (error) throw error;
        this.featuredProjects = Array.isArray(data)
          ? data.map((row) => ({
              // normalize to the same shape your local data uses
              id: row.id,
              slug: row.slug ?? `sb-${row.id}`,
              img: row.cover_image ?? projectDefaultImg,
              alt: row.alt ?? row.title ?? "Project",
              title: row.title ?? "(untitled)",
              tags: Array.isArray(row.tags) ? row.tags : [],
              description: row.description ?? "",
              // preserve original raw object if you need other fields later
              _raw: row,
            }))
          : [];
      } catch (err) {
        console.error("fetchSupabaseProjects error", err);
        this.loadingError =
          err?.message ?? "Failed to load projects from Supabase";
      } finally {
        this.isLoading = false;
      }
    },

    async loadProjectByIdOrSlug(projectIdOrSlug) {
      this.isLoading = true;
      this.loadingError = null;
      this.project = null;

      if (!projectIdOrSlug) {
        this.loadingError = "Missing project id.";
        this.isLoading = false;
        return;
      }

      try {
        let found = null;

        if (!Number.isFinite(projectIdOrSlug)) {
          found =
            projects.find((p) => p.id === projectIdOrSlug) ||
            projects.find((p) => String(p.id) === String(projectIdOrSlug));
        }

        if (!found) {
          found = projects.find((p) => p.slug === projectIdOrSlug);
        }

        if (found) {
          this.project = {
            ...found,
            images: found.images ?? [],
            img: found.img ?? found.cover_image ?? found.images?.[0] ?? null,
            _source: "local",
            category: {
              id: found.category_id ?? null,
              name: found.category_name ?? found.category ?? null,
            },
          };
          this.isLoading = false;
          return;
        }

        let { data, error } = await supabase
          .from("projects")
          .select(selectWithCategory)
          .eq("id", projectIdOrSlug)
          .single();

        if (error) {
          console.warn("supabase id lookup:", error.message ?? error);
        }

        if (data) {
          this.project = normalizeRow(data);
          this.isLoading = false;
          return;
        }

        //Looking for a project by slug
        ({ data, error } = await supabase
          .from("projects")
          .select(selectWithCategory)
          .eq("slug", projectIdOrSlug)
          .single());

        if (error) {
          console.warn("supabase slug lookup:", error.message ?? error);
        }
        if (data) {
          this.project = normalizeRow(data);
          this.isLoading = false;
          return;
        }

        this.loadingError = "Project not found.";
      } catch (err) {
        console.error("loadProject error", err);
        this.loadingError = err?.message ?? "Failed to load project";
      } finally {
        this.isLoading = false;
      }
    },
  },
});
