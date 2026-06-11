// Vercel serverless function: serves per-project Open Graph tags to social
// media crawlers. Normal visitors never hit this — vercel.json routes only
// crawler user-agents here for /projects/:id.

const DESCRIPTION_LIMIT = 200;
const SITE_NAME = "Panayot Kindalov | Web Developer";

const escapeHtml = function (value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
};

const stripHtmlTags = function (html) {
  return String(html || "")
    .replace(/<\/?[^>]+(>|$)/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
};

const truncateAtWord = function (text, limit) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(" ");
  return `${lastSpace > 0 ? cut.slice(0, lastSpace) : cut}…`;
};

const fetchProject = async function (idOrSlug) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY env vars");
  }

  const isNumericId = /^\d+$/.test(idOrSlug);
  const filter = isNumericId ? `id=eq.${idOrSlug}` : `slug=eq.${encodeURIComponent(idOrSlug)}`;
  const url = `${supabaseUrl}/rest/v1/projects?${filter}&isDraft=eq.false&select=id,slug,title,description,cover_image,images&limit=1`;

  const response = await fetch(url, {
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
    },
  });
  if (!response.ok) {
    throw new Error(`Supabase REST error: ${response.status}`);
  }
  const rows = await response.json();
  return rows?.[0] ?? null;
};

export default async function handler(req, res) {
  try {
    const { id } = req.query;
    if (!id) {
      res.status(400).send("Missing project id");
      return;
    }

    const project = await fetchProject(id);
    if (!project) {
      res.status(404).send("Project not found");
      return;
    }

    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const projectUrl = `https://${host}/projects/${project.id}`;
    const title = escapeHtml(`${project.title} | ${SITE_NAME}`);
    const description = escapeHtml(
      truncateAtWord(stripHtmlTags(project.description), DESCRIPTION_LIMIT)
    );
    const imageUrl = project.cover_image || project.images?.[0] || null;

    const imageTags = imageUrl
      ? `<meta property="og:image" content="${escapeHtml(imageUrl)}" />
    <meta name="twitter:card" content="summary_large_image" />`
      : `<meta name="twitter:card" content="summary" />`;

    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${escapeHtml(projectUrl)}" />
    ${imageTags}
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
  </head>
  <body>
    <p><a href="${escapeHtml(projectUrl)}">${title}</a></p>
  </body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(html);
  } catch (error) {
    console.error("project-og error:", error);
    res.status(500).send("Failed to build project preview");
  }
}
