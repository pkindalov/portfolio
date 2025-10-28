// src/stores/projects.js
import {defineStore} from "pinia";
import {supabase} from "@/supabase.js";
import {useToast} from "vue-toastification";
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
    const withLatin = /[А-Яа-яЁё]/.test(input) ? transliterateCyrillic(input) : input;
    const s = withLatin
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return s || Date.now().toString(36);
}

function sanitizeFileName(originalName) {
    if (!originalName) return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const extMatch = originalName.match(/(\.[^.]*)$/);
    const ext = extMatch ? extMatch[0].toLowerCase() : "";
    const base = originalName.replace(/(\.[^.]*)$/, "");

    const transl = transliterateCyrillic(base);

    const cleaned = transl
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9-_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/(^-|-$)/g, "")
        .toLowerCase() || "file";

    const rand = Math.random().toString(36).slice(2, 8);
    return `${Date.now()}_${rand}_${cleaned}${ext}`;
}

const isPresent = (v) => typeof v === "string" && v.trim().length > 0;
const hasMinLength = (v, n) => isPresent(v) && v.trim().length >= n;
const isValidSlug = (s) => !s || /^[a-z0-9\-]+$/.test(s);
const parseTags = (s) => (!s ? [] : s.split(",").map((t) => t.trim()).filter(Boolean));
const selectWithCategory =
    "id,slug,title,description,alt,cover_image,images,tags,category_id,project_categories(name, description)";

function validateCoverFile(f) {
    if (!f) return {ok: true, message: ""};
    if (!ACCEPTED_TYPES.includes(f.type)) return {ok: false, message: "Cover must be PNG/JPEG/WEBP."};
    if (f.size > MAX_FILE_SIZE) return {ok: false, message: "Cover must be smaller than 5MB."};
    return {ok: true, message: ""};
}

function validateImageFiles(files) {
    if (!files || files.length === 0) return {ok: true, message: ""};
    if (files.length > 8) return {ok: false, message: "Maximum 8 images allowed."};
    for (const f of files) {
        if (!ACCEPTED_TYPES.includes(f.type)) return {ok: false, message: "All images must be PNG/JPEG/WEBP."};
        if (f.size > MAX_FILE_SIZE) return {ok: false, message: "Each image must be smaller than 5MB."};
    }
    return {ok: true, message: ""};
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
        return [];
    }
}

export const useProjectsStore = defineStore("projects", {
    state: () => ({
        busy: false,
        errorMsg: "",
        successMsg: "",
        title: "",
        slug: "",
        description: "",
        tagsInput: "",
        categoryId: null,
        year: new Date().getFullYear(),
        isDraft: false,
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
        // session upload slug (temp folder for editor uploads before final slug exists)
        _sessionUploadSlug: null,
        pendingUploads: [], // track normalized storage paths uploaded in this session
    }),

    getters: {
        uploadPercent: (state) => (state.totalUnits === 0 ? 0 : Math.round((state.completedUnits / state.totalUnits) * 100)),
        computedSlug: (state) => (state.slug && state.slug.trim() ? slugify(state.slug) : slugify(state.title)),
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
            return this.slug && this.slug.trim() ? slugify(this.slug) : slugify(this.title);
        },

        _ensureSessionUploadSlug() {
            if (!this._sessionUploadSlug) {
                const rand = Math.random().toString(36).slice(2, 8);
                this._sessionUploadSlug = `tmp-${Date.now().toString(36)}-${rand}`;
            }
            return this._sessionUploadSlug;
        },
        _clearSessionUploadSlug() {
            this._sessionUploadSlug = null;
        },

        addPendingUpload(normalizedPath) {
            if (!normalizedPath) return;
            const p = normalizedPath.startsWith("/") ? normalizedPath.slice(1) : normalizedPath;
            if (!this.pendingUploads.includes(p)) this.pendingUploads.push(p);
        },
        removePendingUpload(normalizedPath) {
            if (!normalizedPath) return;
            const p = normalizedPath.startsWith("/") ? normalizedPath.slice(1) : normalizedPath;
            this.pendingUploads = this.pendingUploads.filter((x) => x !== p);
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
                    this.errors.title = !hasMinLength(this.title, 3) ? "Title must be at least 3 characters." : "";
                    break;
                case "slug":
                    this.errors.slug = !isValidSlug(this.slug) ? "Slug must contain only lowercase letters, numbers and hyphens." : "";
                    break;
                case "description":
                    this.errors.description = !hasMinLength(this.description, 10) ? "Description must be at least 10 characters." : "";
                    break;
                case "tagsInput":
                    this.errors.tagsInput = parseTags(this.tagsInput).length > 10 ? "Maximum 10 tags allowed." : "";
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

        async removePath(path) {
            if (!path) return false;
            const normalized = path.startsWith("/") ? path.slice(1) : path;
            try {
                const {error} = await supabase.storage.from(BUCKET).remove([normalized]);
                if (!error) {
                    this.removePendingUpload(normalized);
                    return true;
                }
            } catch (e) {}
            try {
                const decoded = decodeURIComponent(normalized);
                if (decoded !== normalized) {
                    const {error: e2} = await supabase.storage.from(BUCKET).remove([decoded]);
                    if (!e2) {
                        this.removePendingUpload(decoded);
                        return true;
                    }
                }
            } catch (e) {}
            return false;
        },

        async removeStorageObject(publicUrl) {
            if (!publicUrl) {
                console.warn("removeStorageObject: no url provided");
                return false;
            }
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
                    const ok = await this.removePath(path);
                    if (ok) return true;
                    try {
                        const decoded = decodeURIComponent(path);
                        if (decoded !== path) {
                            const ok2 = await this.removePath(decoded);
                            if (ok2) return true;
                        }
                    } catch (e) {
                    }
                }
                return false;
            } catch (err) {
                console.warn("removeStorageObject: unexpected error for URL:", publicUrl, err);
                return false;
            }
        },

        /* ---------- upload helpers (sanitized) ---------- */
        // Determine folder (slug) to use for upload:
        // prefer explicitly passed projectSlug param,
        // else prefer computedSlug (derived from title/slug),
        // otherwise use a stable session slug.
        _determineUploadFolder(projectSlug = null) {
            if (projectSlug && String(projectSlug).trim()) return String(projectSlug);
            // computedSlug uses state.title or state.slug
            const cs = this.computedSlug;
            if (cs && cs.trim()) return cs;
            // else fallback to session
            return this._ensureSessionUploadSlug();
        },

        // Upload file to storage; will sanitize filenames and track pendingUploads.
        // remotePath may be full or partial; if you pass (folder/file) it will be used.
        // If you pass null for projectSlug, the store determines folder via _determineUploadFolder.
        async uploadFileToStorage(fileOrBlob, remotePath = null, projectSlug = null) {
            try {
                // If remotePath provided and looks like full path use it; else build
                let finalPath = null;
                if (remotePath && typeof remotePath === "string" && remotePath.length) {
                    // normalize path but sanitize last segment if needed
                    const parts = remotePath.split("/").filter(Boolean);
                    if (parts.length > 0) {
                        let last = parts.pop();
                        try {
                            last = decodeURIComponent(last);
                        } catch (e) { /* ignore */
                        }
                        const needsSanitize = /[^\x00-\x7F]/.test(last) || /[^A-Za-z0-9\-\._]/.test(last);
                        if (needsSanitize) last = sanitizeFileName(last);
                        else last = last.replace(/\s+/g, "_");
                        parts.push(last);
                        finalPath = parts.join("/");
                    } else {
                        finalPath = sanitizeFileName((fileOrBlob && fileOrBlob.name) || "file");
                    }
                } else {
                    // build from folder + sanitized name
                    const folderSlug = this._determineUploadFolder(projectSlug);
                    const safeName = sanitizeFileName((fileOrBlob && fileOrBlob.name) || "file");
                    finalPath = `projects/${folderSlug}/${safeName}`;
                }

                const normalized = finalPath.startsWith("/") ? finalPath.slice(1) : finalPath;

                // If we received a Blob without a name, try to create a File with proper name
                let toUpload = fileOrBlob;
                if (toUpload && typeof toUpload === "object" && !(toUpload instanceof File) && toUpload instanceof Blob) {
                    // create File from Blob, use last segment as filename
                    const filename = normalized.split("/").pop() || `file_${Date.now()}`;
                    toUpload = new File([toUpload], filename, {type: toUpload.type || "application/octet-stream"});
                }


                const {error} = await supabase.storage.from(BUCKET).upload(normalized, toUpload, {upsert: true});
                if (error) throw error;

                // track
                this.addPendingUpload(normalized);

                const {data: publicData} = supabase.storage.from(BUCKET).getPublicUrl(normalized);
                const publicUrl = publicData?.publicUrl ?? publicData?.publicURL ?? null;
                if (!publicUrl) throw new Error("Failed to get public URL for uploaded file.");
                return publicUrl;
            } catch (err) {
                throw err;
            }
        },

        async uploadFiles(files, projectSlug, prefix = "img") {
            if (!files || files.length === 0) return [];
            const results = [];
            for (const file of files) {
                const safeName = sanitizeFileName(file.name);
                const path = `projects/${this._determineUploadFolder(projectSlug)}/${prefix}_${safeName}`;
                const url = await this.uploadFileToStorage(file, path, projectSlug);
                this.completedUnits += 1;
                results.push(url);
            }
            return results;
        },

        /* ---------- cleanup folder (list & remove) ---------- */
        async cleanupProjectFolder(folderPath, referencedPathsSet = null) {
            if (!folderPath) return {ok: false, message: "no-folder"};
            try {
                const prefix = folderPath.replace(/^\/+/, "");
                const {data: list, error: listErr} = await supabase.storage.from(BUCKET).list(prefix, {limit: 1000});
                if (listErr) {
                    console.warn("cleanupProjectFolder: list error for", prefix, listErr);
                    return {ok: false, message: "list_failed", error: listErr};
                }
                if (!Array.isArray(list) || list.length === 0) return {ok: true, removed: 0};

                const toRemove = [];
                for (const it of list) {
                    const candidate = `${prefix}/${it.name}`;
                    if (referencedPathsSet) {
                        if (!referencedPathsSet.has(candidate) && !referencedPathsSet.has(it.name)) {
                            toRemove.push(candidate);
                        }
                    } else {
                        toRemove.push(candidate);
                    }
                }
                if (toRemove.length === 0) return {ok: true, removed: 0};

                const normalized = toRemove.map((p) => (p.startsWith("/") ? p.slice(1) : p));
                const {error: remErr} = await supabase.storage.from(BUCKET).remove(normalized);
                if (remErr) {
                    // fallback to individual deletes
                    let removedCount = 0;
                    for (const p of normalized) {
                        try {
                            const ok = await this.removePath(p);
                            if (ok) removedCount++;
                        } catch (e) {
                            console.warn("cleanupProjectFolder: individual remove failed for", p, e);
                        }
                    }
                    return {ok: true, removed: removedCount};
                } else {
                    // prune pendingUploads
                    for (const p of normalized) this.removePendingUpload(p);
                    return {ok: true, removed: normalized.length};
                }
            } catch (e) {
                console.warn("cleanupProjectFolder: unexpected error", e);
                return {ok: false, message: "unexpected", error: e};
            }
        },

        /* ---------- createProject with session-folder -> final-folder move ---------- */
        async createProject() {
            const toast = useToast();
            if (!this.validateAll()) {
                toast.error("Please fix the errors before creating the project.");
                return {ok: false, message: "validation_failed"};
            }

            this.busy = true;
            this.errorMsg = "";
            this.successMsg = "";

            this.totalUnits = (this.coverFile ? 1 : 0) + (this.imageFiles ? this.imageFiles.length : 0);
            this.completedUnits = 0;

            try {
                // Final slug
                const finalSlug = this.computedSlug || slugify(this.title);
                if (!finalSlug) throw new Error("Invalid project slug.");

                const tags = parseTags(this.tagsInput);

                // upload cover (if present)
                let coverUrl = "";
                if (this.coverFile) {
                    const safe = sanitizeFileName(this.coverFile.name);
                    const coverPath = `projects/${finalSlug}/cover_${safe}`;
                    coverUrl = await this.uploadFileToStorage(this.coverFile, coverPath, finalSlug);
                    this.completedUnits += 1;
                }

                // upload any imageFiles field
                const imagesUrls = await this.uploadFiles(this.imageFiles, finalSlug, "img");

                // initial payload: descriptions may still contain session-folder image URLs
                const payload = {
                    slug: finalSlug,
                    title: this.title,
                    description: this.description,
                    alt: this.title,
                    cover_image: coverUrl || null,
                    images: imagesUrls,
                    tags,
                    isDraft: this.isDraft,
                    category_id: this.categoryId,
                    year: this.year,
                };

                // insert row
                let {data, error} = await supabase.from("projects").insert(payload).select().single();
                if (error) throw error;

                // If there was a session upload slug (tmp folder), move files from session folder into final folder,
                // and replace occurrences of session URLs inside description and images list.
                if (this._sessionUploadSlug && this._sessionUploadSlug !== finalSlug) {
                    try {
                        const sessionFolder = `projects/${this._sessionUploadSlug}`;
                        const listResult = await supabase.storage.from(BUCKET).list(sessionFolder, {limit: 1000});
                        const list = listResult.data || [];
                        if (Array.isArray(list) && list.length) {
                            const urlMap = {}; // oldPublic -> newPublic

                            for (const item of list) {
                                try {
                                    const oldPath = `${sessionFolder}/${item.name}`;
                                    // get public URL for old file
                                    const {data: oldPublicData} = supabase.storage.from(BUCKET).getPublicUrl(oldPath);
                                    const oldPublicUrl = oldPublicData?.publicUrl ?? oldPublicData?.publicURL ?? null;
                                    if (!oldPublicUrl) {
                                        console.warn("createProject: couldn't get public URL for", oldPath);
                                        continue;
                                    }

                                    // fetch blob from public URL
                                    const res = await fetch(oldPublicUrl);
                                    if (!res.ok) {
                                        console.warn("createProject: failed to fetch blob for", oldPublicUrl, res.status);
                                        continue;
                                    }
                                    const blob = await res.blob();
                                    // create File with original item.name to preserve extension
                                    const fileName = decodeURIComponent(item.name);
                                    const fileObj = new File([blob], fileName, {type: blob.type || "application/octet-stream"});

                                    // upload to new final path
                                    const newPath = `projects/${finalSlug}/${item.name}`;
                                    const newPublicUrl = await this.uploadFileToStorage(fileObj, newPath, finalSlug);

                                    // map old -> new
                                    if (oldPublicUrl && newPublicUrl) urlMap[oldPublicUrl] = newPublicUrl;
                                    // also map path-based matches (in case description contains raw path)
                                    const oldPathPretty = oldPath.startsWith("/") ? oldPath.slice(1) : oldPath;
                                    const newPathPretty = newPath.startsWith("/") ? newPath.slice(1) : newPath;
                                    urlMap[oldPathPretty] = newPublicUrl;
                                } catch (e) {
                                    console.warn("createProject: moving session file failed for", item.name, e);
                                }
                            }

                            // Replace URLs in description and imagesUrls array
                            let updatedDescription = data.description || "";
                            for (const [oldUrl, newUrl] of Object.entries(urlMap)) {
                                if (!oldUrl || !newUrl) continue;
                                // replace exact old public URL occurrences
                                updatedDescription = updatedDescription.split(oldUrl).join(newUrl);
                                // replace encoded variants
                                try {
                                    const encoded = encodeURI(oldUrl);
                                    updatedDescription = updatedDescription.split(encoded).join(newUrl);
                                } catch (e) { /* ignore */
                                }
                                // also handle path-only occurrences:
                                const oldPathOnly = oldUrl.split("/").slice(-2).join("/"); // naive fallback
                                updatedDescription = updatedDescription.split(oldPathOnly).join(newUrl);
                            }

                            // Update imagesUrls array (if any of them are old session URLs)
                            const updatedImages = (data.images || []).map((imgUrl) => urlMap[imgUrl] || imgUrl);

                            // Persist DB update if anything changed
                            const needUpdate =
                                updatedDescription !== (data.description || "") ||
                                JSON.stringify(updatedImages) !== JSON.stringify(data.images || []);

                            if (needUpdate) {
                                const {data: newRow, error: updErr} = await supabase
                                    .from("projects")
                                    .update({
                                        description: updatedDescription,
                                        images: updatedImages,
                                        cover_image: data.cover_image, // leave as-is unless replaced
                                    })
                                    .eq("id", data.id)
                                    .select()
                                    .single();
                                if (updErr) {
                                    console.warn("createProject: failed to update row after moving session files", updErr);
                                } else {
                                    data = newRow;
                                }
                            }

                            // remove all files from session folder after successful migration
                            try {
                                await this.cleanupProjectFolder(sessionFolder);
                            } catch (e) {
                                console.warn("createProject: cleanup session folder failed", e);
                            }
                        }
                    } catch (e) {
                        console.warn("createProject: session-folder migration failed", e);
                    } finally {
                        // clear session slug after attempt (we moved everything we could)
                        this._clearSessionUploadSlug();
                    }
                }

                // prune pending uploads (keep only ones referenced)
                try {
                    const referencedPaths = new Set();
                    if (data.cover_image) {
                        const p = extractStoragePath(data.cover_image);
                        if (p) referencedPaths.add(p.startsWith("/") ? p.slice(1) : p);
                    }
                    if (Array.isArray(data.images)) {
                        for (const pub of data.images) {
                            const p = extractStoragePath(pub);
                            if (p) referencedPaths.add(p.startsWith("/") ? p.slice(1) : p);
                        }
                    }
                    const embedded = extractImageUrlsFromHtml(data.description || "");
                    for (const pub of embedded) {
                        const p = extractStoragePath(pub);
                        if (p) referencedPaths.add(p.startsWith("/") ? p.slice(1) : p);
                    }

                    // remove pending uploads not referenced
                    const toPrune = this.pendingUploads.filter((p) => !referencedPaths.has(p));
                    await Promise.allSettled(toPrune.map((p) => this.removePath(p)));
                    // keep only referenced in pendingUploads
                    this.pendingUploads = this.pendingUploads.filter((p) => referencedPaths.has(p));
                } catch (e) {
                    console.warn("createProject: pending prune failed", e);
                }

                this.successMsg = "Project created successfully";
                toast.success("✅ Project created");

                // reset form
                this.title = "";
                this.slug = "";
                this.description = "";
                this.tagsInput = "";
                this.coverFile = null;
                this.coverPreview = null;
                this.imageFiles = [];
                this.imagesPreviews = [];
                Object.keys(this.errors).forEach((k) => (this.errors[k] = ""));

                return {ok: true, data};
            } catch (err) {
                console.error("Create project error", err);
                // try to remove pending uploads if creation failed
                try {
                    const cleanup = [...this.pendingUploads];
                    if (cleanup.length) {
                        await Promise.allSettled(cleanup.map((p) => this.removePath(p)));
                        this.pendingUploads = [];
                    }
                } catch (e) {
                    console.warn("createProject: cleanup pending failed", e);
                }

                this.errorMsg = err?.message || "Failed to create project";
                try {
                    useToast().error("❌ " + this.errorMsg);
                } catch (e) {
                }
                return {ok: false, message: this.errorMsg};
            } finally {
                this.busy = false;
                if (this.totalUnits === 0) this.completedUnits = 0;
                else this.completedUnits = Math.min(this.completedUnits, this.totalUnits);
            }
        },

        /* ---------- fetchProjects ---------- */
        async fetchProjects(page = 1, itemsPerPage = 10, search = "", isDraft = false) {
            this.isLoading = true;
            this.listErrorMessage = null;

            // Normalize inputs
            page = Number(page) || 1;
            itemsPerPage = Number(itemsPerPage) || 10;
            if (itemsPerPage <= 0) itemsPerPage = 10;

            try {
                const fields = "id,slug,title,cover_image,images,tags, description, year";
                const raw = (search || "").trim();
                const buildBase = (query) => {
                    query = query.eq("isDraft", isDraft);
                    if (raw) {
                        const safe = sanitizeTerm(raw);
                        if (safe.length > 0) {
                            const likeTerm = `%${safe}%`;
                            const tagsElem = buildTagsElement(safe);
                            const orExpr = `title.ilike.${likeTerm},slug.ilike.${likeTerm}, description.ilike.${likeTerm},tags.cs.{${tagsElem}}`;
                            query = query.or(orExpr);
                        }
                    }
                    return query;
                };

                let countRes = await buildBase(
                    supabase.from("projects").select("id", { count: "exact", head: true })
                );

                if (countRes?.error) {
                    throw countRes.error;
                }

                const total = typeof countRes?.count === "number" ? countRes.count : 0;
                this.totalItems = total;

                // No matches -> short-circuit (no need for a data query)
                if (total === 0) {
                    this.projects = [];
                    return this.projects;
                }

                // 2) Compute safe page number (clamp into valid range)
                const maxPage = Math.max(1, Math.ceil(total / itemsPerPage));
                const safePage = Math.min(Math.max(1, page), maxPage);

                const from = (safePage - 1) * itemsPerPage;
                const to = from + itemsPerPage - 1;

                // 3) Data request with same filters but now using range
                let dataQuery = buildBase(
                    supabase
                        .from("projects")
                        .select(fields, { count: "exact" }) // count here is optional but kept
                        .order("year", { ascending: false })
                        .range(from, to)
                );

                const dataRes = (await dataQuery) ?? {};
                if (dataRes.error) {
                    throw dataRes.error;
                }

                this.projects = Array.isArray(dataRes.data) ? dataRes.data : [];
                // keep totalItems from the count query as truth; fallback to count if needed
                this.totalItems = typeof countRes.count === "number" ? countRes.count : this.projects.length;
                return this.projects;
            } catch (err) {
                console.error("fetchProjects error", err);
                this.listErrorMessage = err?.message ?? "Failed to load projects";
                this.projects = [];
                this.totalItems = 0;
                return this.projects;
            } finally {
                this.isLoading = false;
            }
        },


        /* ---------- deleteProject (folder-first + fallback) ---------- */
        getProjectFolderFromStoragePath(pathOrUrl) {
            if (!pathOrUrl) return null;
            try {
                let p = extractStoragePath(pathOrUrl) ?? null;
                if (!p) {
                    try {
                        const u = new URL(pathOrUrl);
                        const pathname = decodeURIComponent(u.pathname || "");
                        const idx = pathname.indexOf("/projects/");
                        if (idx !== -1) {
                            const after = pathname.slice(idx + 1);
                            p = after;
                        }
                    } catch (e) {
                        const idx2 = String(pathOrUrl).indexOf("projects/");
                        if (idx2 !== -1) {
                            p = String(pathOrUrl).slice(idx2);
                        }
                    }
                }
                if (!p) return null;
                if (p.startsWith("/")) p = p.slice(1);
                const parts = p.split("/").filter(Boolean);
                if (parts.length >= 2 && parts[0] === "projects") return `projects/${parts[1]}`;
                if (parts.length >= 1 && parts[0] === "projects") return `projects/${parts[1] || parts[0]}`;
                return null;
            } catch (e) {
                return null;
            }
        },

        async deleteProject(project, {currentPage = 1, itemsPerPage = 10, search = ""} = {}) {
            const toast = useToast();
            if (!project || !project.id) return {ok: false, message: "Invalid project"};

            this.deletingProjectId = project.id;

            try {
                // fetch fresh row
                let projectRow = project;
                try {
                    const {data: fetched, error: fetchErr} = await supabase
                        .from("projects")
                        .select("id, slug, title, description, cover_image, images")
                        .eq("id", project.id)
                        .single();
                    if (!fetchErr && fetched) projectRow = fetched;
                    else console.warn("Could not fetch full project row before delete:", fetchErr);
                } catch (e) {
                    console.warn("Error fetching project row before delete:", e);
                }

                // build folder candidates: final slug, session folder, derived from URLs
                const folderCandidates = new Set();
                if (projectRow && projectRow.slug) folderCandidates.add(`projects/${projectRow.slug}`);
                if (this._sessionUploadSlug) folderCandidates.add(`projects/${this._sessionUploadSlug}`);

                const urls = [];
                if (projectRow.cover_image) urls.push(projectRow.cover_image);
                if (Array.isArray(projectRow.images)) urls.push(...projectRow.images.filter(Boolean));
                const embedded = extractImageUrlsFromHtml(projectRow.description || "");
                if (Array.isArray(embedded)) urls.push(...embedded.filter(Boolean));

                for (const u of urls) {
                    const candidate = this.getProjectFolderFromStoragePath(u);
                    if (candidate) folderCandidates.add(candidate);
                }

                // attempt folder cleanup first
                for (const folder of folderCandidates) {
                    try {
                        await this.cleanupProjectFolder(folder);
                    } catch (e) {
                        console.warn("deleteProject: cleanupProjectFolder threw for", folder, e);
                    }
                }

                // fallback: attempt to remove explicit URLs / paths
                try {
                    const coverUrl = projectRow.cover_image ?? null;
                    const imagesArray = Array.isArray(projectRow.images) ? projectRow.images.filter(Boolean) : [];
                    const embeddedUrls = extractImageUrlsFromHtml(projectRow.description || "");
                    const uniqueUrls = Array.from(new Set([...(coverUrl ? [coverUrl] : []), ...imagesArray, ...(embeddedUrls || [])]).values());

                    this.totalUnits = uniqueUrls.length;
                    this.completedUnits = 0;

                    for (const url of uniqueUrls) {
                        try {
                            const path = extractStoragePath(url);
                            if (path) {
                                const ok = await this.removePath(path);
                                if (!ok) {
                                    await this.removeStorageObject(url);
                                }
                            } else {
                                await this.removeStorageObject(url);
                            }
                        } catch (e) {
                            console.warn("Error removing storage object for", url, e);
                        } finally {
                            this.completedUnits = Math.min(this.completedUnits + 1, this.totalUnits);
                        }
                    }
                } catch (e) {
                    console.warn("deleteProject: fallback remove-by-url error", e);
                }

                // delete DB row
                const {error} = await supabase.from("projects").delete().eq("id", project.id);
                if (error) throw error;

                this.projects = this.projects.filter((p) => p.id !== project.id);
                this.totalItems = Math.max(0, this.totalItems - 1);

                // also try to cleanup session folder (best-effort)
                if (this._sessionUploadSlug) {
                    try {
                        await this.cleanupProjectFolder(`projects/${this._sessionUploadSlug}`);
                        this._clearSessionUploadSlug();
                    } catch (e) { /* ignore */
                    }
                }

                toast.success(`Project "${project.title || project.slug}" deleted`);
                if (this.projects.length === 0 && currentPage > 1) await this.fetchProjects(currentPage - 1, itemsPerPage, search);

                return {ok: true};
            } catch (err) {
                console.error("deleteProject error", err);
                toast.error("Failed to delete project: " + (err?.message ?? ""));
                return {ok: false, message: err?.message ?? "Failed to delete"};
            } finally {
                this.deletingProjectId = null;
                if (this.totalUnits === 0) this.completedUnits = 0;
                else this.completedUnits = Math.min(this.completedUnits, this.totalUnits);
            }
        },

        /* ---------- fetchProjectsByCount & loadProjectByIdOrSlug (unchanged) ---------- */
        async fetchProjectsByCount(count = null) {
            this.isLoading = true;
            let queryResult = {};
            try {
                if (count && Number.isFinite(count)) {
                    queryResult = await supabase
                        .from("projects")
                        .select("id, slug, title, description, alt, cover_image, images, tags, year")
                        .eq("isDraft", false)
                        .limit(count);
                } else {
                    queryResult = await supabase
                        .from("projects")
                        .select("id, slug, title, description, alt, cover_image, images, tags, year")
                        .eq("isDraft", false);
                }

                const {data, error} = queryResult;
                if (error) throw error;
                this.featuredProjects = Array.isArray(data)
                    ? data.map((row) => ({
                        id: row.id,
                        slug: row.slug ?? `sb-${row.id}`,
                        img: row.cover_image ?? projectDefaultImg,
                        alt: row.alt ?? row.title ?? "Project",
                        title: row.title ?? "(untitled)",
                        tags: Array.isArray(row.tags) ? row.tags : [],
                        description: row.description ?? "",
                        year: row.year ? row.year : new Date().getFullYear(),
                        _raw: row,
                    }))
                    : [];
            } catch (err) {
                console.error("fetchSupabaseProjects error", err);
                this.loadingError = err?.message ?? "Failed to load projects from Supabase";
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
                    found = projects.find((p) => p.id === projectIdOrSlug) || projects.find((p) => String(p.id) === String(projectIdOrSlug));
                }
                if (!found) found = projects.find((p) => p.slug === projectIdOrSlug);
                if (found) {
                    this.project = {
                        ...found,
                        images: found.images ?? [],
                        img: found.img ?? found.cover_image ?? found.images?.[0] ?? null,
                        _source: "local",
                        category: {
                            id: found.category_id ?? null,
                            name: found.category_name ?? found.category ?? null,
                            description: found.description ?? null,
                        },
                    };
                    this.isLoading = false;
                    return;
                }

                let {
                    data,
                    error
                } = await supabase.from("projects").select(selectWithCategory).eq("id", projectIdOrSlug).single();
                if (error) console.warn("supabase id lookup:", error.message ?? error);
                if (data) {
                    this.project = normalizeRow(data);
                    console.log(data);
                    this.isLoading = false;
                    return;
                }

                ({
                    data,
                    error
                } = await supabase.from("projects").select(selectWithCategory).eq("slug", projectIdOrSlug).single());
                if (error) console.warn("supabase slug lookup:", error.message ?? error);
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

/* ---------- small helpers used above ---------- */
function sanitizeTerm(raw) {
    if (!raw) return "";
    return raw.replace(/[,()%"'\\]/g, " ").replace(/\s+/g, " ").trim();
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
        (Array.isArray(row.project_categories) ? row.project_categories[0] : row.project_categories);

    // console.log(row);

    return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        alt: row.alt ?? row.title ?? "",
        cover_image: row.cover_image ?? null,
        img: row.cover_image ?? (Array.isArray(row.images) && row.images[0]) ?? null,
        images: Array.isArray(row.images) ? row.images : [],
        tags: Array.isArray(row.tags) ? row.tags : [],
        year: row.year ? row.year : new Date().getFullYear(),
        _source: "supabase",
        category: {
            id: row.category_id ?? null,
            name: relatedCat?.name ?? row.category_name ?? null,
            description: relatedCat?.description ?? null,
        },
    };
}
