// Builds the hub page in dist/ and gathers each project's production build.
//
//   deno task site                     build from each project's local dist/
//   deno task site --staging=staging   use artifacts a CI job already built
//
// The staging layout mirrors the repository: staging/Demos/D1/index.html, and so on.
//
// The hub is written to be indexed, not just visited: every project gets an
// /about/ page (the compiled project pages are canvases with no text to crawl),
// and sitemap.xml + robots.txt are generated so the whole archive is walkable.

type Build = "vite" | "godot" | "static";

type Project = {
  path: string;
  label: string;
  group: string;
  /** Featured projects render as large cards above the compact archive list. */
  featured?: boolean;
  title: string;
  description: string;
  /** Publish-safe paraphrase of what the assignment asked for; shown on the about page. */
  assignment?: string;
  stack: string[];
  repo: string;
  legacySite: string | null;
  head: string;
  build: Build;
  /** Teammates who committed to this project; shown on its about page. */
  credits?: string[];
};

type Manifest = {
  site: {
    title: string;
    course: string;
    term?: string;
    lede: string;
    repo: string;
  };
  projects: Project[];
};

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const DIST = `${ROOT}/dist`;

const flags = new Map<string, string>();
for (const arg of Deno.args) {
  const match = arg.match(/^--([\w-]+)(?:=(.*))?$/);
  if (match) flags.set(match[1], match[2] ?? "true");
}
const staging = flags.get("staging");

const manifest: Manifest = JSON.parse(
  await Deno.readTextFile(`${ROOT}/projects.json`),
);
const base = manifest.site.repo.replace(/\/$/, "").split("/").pop()!;
const repoUrl = manifest.site.repo.replace(/\/$/, "");
const repoOwner = repoUrl.includes("github.com/")
  ? repoUrl.split("github.com/")[1].split("/")[0]
  : "";
// GitHub Pages serves this repository at https://<owner>.github.io/<name>/;
// the host is case-insensitive but the canonical form is lowercase.
const pagesUrl = repoOwner
  ? `https://${repoOwner.toLowerCase()}.github.io/${base}`
  : repoUrl;

/** Runs git at the archive root; returns "" when git is unavailable. */
function git(args: string[]): string {
  try {
    const out = new Deno.Command("git", {
      args,
      cwd: ROOT,
      stdout: "piped",
      stderr: "null",
    }).outputSync();
    return out.success ? new TextDecoder().decode(out.stdout).trim() : "";
  } catch {
    return "";
  }
}

// --- history facts -----------------------------------------------------------
//
// Merges are excluded throughout: the archive's own sync merges carry sync
// dates, not work dates, and would otherwise blur every stat.

type Facts = {
  first: string; // YYYY-MM-DD, earliest non-merge commit
  last: string; // YYYY-MM-DD, latest non-merge commit
  count: string; // non-merge commits touching the project path
  firstIso: string; // full ISO, for structured data / sitemap
  lastIso: string;
};

const factsCache = new Map<string, Facts | null>();

function facts(project: Project): Facts | null {
  if (factsCache.has(project.path)) return factsCache.get(project.path)!;
  const path = ["--", project.path];
  const first =
    git(["log", "--reverse", "--no-merges", "--format=%cs", ...path])
      .split("\n")[0];
  const last = git(["log", "-1", "--no-merges", "--format=%cs", ...path]);
  const count = git(["rev-list", "--count", "--no-merges", "HEAD", ...path]);
  const firstIso =
    git(["log", "--reverse", "--no-merges", "--format=%cI", ...path])
      .split("\n")[0];
  const lastIso = git(["log", "-1", "--no-merges", "--format=%cI", ...path]);
  const result: Facts | null = first && count
    ? {
      first,
      last: last || first,
      count,
      firstIso: firstIso || first,
      lastIso: lastIso || last,
    }
    : null;
  factsCache.set(project.path, result);
  return result;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function day(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** Full month name + year, for timeline month headings. */
const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// --- shared helpers ----------------------------------------------------------

async function copyTree(from: string, to: string): Promise<void> {
  await Deno.mkdir(to, { recursive: true });
  for await (const entry of Deno.readDir(from)) {
    const source = `${from}/${entry.name}`;
    const target = `${to}/${entry.name}`;
    if (entry.isDirectory) await copyTree(source, target);
    else if (entry.isFile) await Deno.copyFile(source, target);
    else if (entry.isSymlink) {
      await Deno.symlink(await Deno.readLink(source), target);
    }
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** JSON for <script type="application/ld+json">, safe against </script>. */
function jsonLd(value: unknown): string {
  return JSON.stringify(value).replaceAll("</", "<\\/");
}

/** Reads <title> from an HTML file so the static index can name each sketch. */
async function pageTitle(file: string): Promise<string> {
  try {
    const html = await Deno.readTextFile(file);
    return html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ??
      file.split("/").pop()!.replace(/\.html$/, "");
  } catch {
    return file.split("/").pop()!.replace(/\.html$/, "");
  }
}

/** Small landing page for a project that ships plain .html files instead of a build. */
async function writeStaticIndex(
  project: Project,
  outDir: string,
): Promise<void> {
  const pages: { file: string; title: string }[] = [];
  for await (const entry of Deno.readDir(`${ROOT}/${project.path}`)) {
    if (entry.isFile && entry.name.endsWith(".html")) {
      pages.push({
        file: entry.name,
        title: await pageTitle(`${ROOT}/${project.path}/${entry.name}`),
      });
    }
  }
  pages.sort((a, b) => a.file.localeCompare(b.file));
  const items = pages
    .map(
      (page) =>
        `<li><a href="./${encodeURIComponent(page.file)}">${
          escapeHtml(page.title)
        }</a><span>${escapeHtml(page.file)}</span></li>`,
    )
    .join("\n        ");
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(project.title)}</title>
    <style>
      body { font: 16px/1.6 ui-sans-serif, system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1.25rem; color: #16161a; background: #f6f5f1; }
      h1 { font-size: 1.6rem; letter-spacing: -0.02em; margin: 0 0 0.4rem; }
      p { color: #64645f; margin: 0 0 1.6rem; }
      ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.6rem; }
      li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.9rem 1rem; background: #fff; border: 1px solid #e2dfd7; border-radius: 12px; }
      span { color: #9a9aa4; font-family: ui-monospace, monospace; font-size: 0.8rem; }
      a { color: #2f5fe0; font-weight: 600; text-decoration: none; }
      a:hover { text-decoration: underline; }
    </style>
  </head>
  <body>
    <h1>${escapeHtml(project.title)}</h1>
    <p>${escapeHtml(project.description)}</p>
    <ul>
        ${items}
    </ul>
  </body>
</html>
`;
  await Deno.writeTextFile(`${outDir}/index.html`, html);
}

// --- hub fragments -----------------------------------------------------------

/** One entry in the render pipeline: a project plus its build and history. */
type Entry = { project: Project; built: boolean; f: Facts | null };

/** Dates as "Oct 9" or "Oct 9 → Nov 2". */
function span(f: Facts | null): string {
  if (!f) return "";
  return f.first === f.last
    ? day(Date.parse(f.first))
    : `${day(Date.parse(f.first))} → ${day(Date.parse(f.last))}`;
}

/** Big card for the selected-work section: the projects a visitor should see. */
function featureCard({ project, built, f }: Entry): string {
  const href = `${project.path}/`;
  const title = built
    ? `<a href="${href}">${escapeHtml(project.title)}</a>`
    : escapeHtml(project.title);
  const open = built ? `<a class="open" href="${href}">Open</a>` : "";
  const source =
    `<a href="${manifest.site.repo}/tree/main/${project.path}">Source</a>`;
  const team = project.credits?.length
    ? ` · team of ${project.credits.length + 1}`
    : "";
  const bits: string[] = [];
  if (!built) bits.push(`<span class="badge">Build unavailable</span>`);
  else if (f) bits.push(`${f.count} commit${f.count === "1" ? "" : "s"}`);
  bits.push(span(f));
  bits.push(escapeHtml(project.stack.join(" · ")));
  return `        <article class="feature" data-stack="${
    escapeHtml(project.stack.join("|"))
  }">
          <span class="label">${escapeHtml(project.label)}${team}</span>
          <h3>${title}</h3>
          <p>${escapeHtml(project.description)}</p>
          <div class="card-foot">
            <span class="meta">${bits.filter(Boolean).join(" · ")}</span>
            <span class="links">${open}<a href="${href}about/">About</a>${source}</span>
          </div>
        </article>`;
}

/** One compact row in the full-archive list. */
function row({ project, built, f }: Entry): string {
  const href = `${project.path}/`;
  const title = built
    ? `<a href="${href}">${escapeHtml(project.title)}</a>`
    : escapeHtml(project.title);
  const meta = [escapeHtml(project.stack.join(" · ")), span(f)].filter(Boolean)
    .join(" · ");
  const links = built
    ? `<a href="${href}">Open</a><a href="${href}about/">About</a>`
    : `<a href="${href}about/">About</a>`;
  return `          <article class="row" data-stack="${
    escapeHtml(project.stack.join("|"))
  }">
            <span class="label">${escapeHtml(project.label)}</span>
            <div class="what">
              <h3>${title}</h3>
              <p>${escapeHtml(project.description)}</p>
            </div>
            <span class="meta">${meta}</span>
            <span class="links">${links}</span>
          </article>`;
}

/** The compact archive list, still grouped by course milestone. */
function archive(items: Entry[]): string {
  const groups = ["Demos", "Exercises", "Section"];
  const titles: Record<string, string> = {
    Demos: "Demos",
    Exercises: "Exercises",
    Section: "Section activities",
  };
  const blocks: string[] = [];
  for (const group of groups) {
    const list = items.filter((e) => e.project.group === group);
    if (!list.length) continue;
    blocks.push(`        <div class="subgroup">
          <span class="subhead">${titles[group]}</span>
${list.map(row).join("\n")}
        </div>`);
  }
  return blocks.join("\n");
}

function sections(entries: Entry[]): string {
  const featured = entries.filter((e) => e.project.featured);
  const rest = entries.filter((e) => !e.project.featured);
  const selected = featured.length
    ? `      <section class="group" id="selected">
        <div class="group-head">
          <h2>Selected work</h2>
          <span class="count">team demos</span>
        </div>
        <div class="features">
${featured.map(featureCard).join("\n")}
        </div>
      </section>`
    : "";
  const listed = rest.length
    ? `      <section class="group" id="archive">
        <div class="group-head">
          <h2>All projects</h2>
          <span class="count">${rest.length} more</span>
        </div>
${archive(rest)}
      </section>`
    : "";
  return [selected, listed].filter(Boolean).join("\n\n");
}

/** Gantt-style timeline: one bar per project, positioned by real commit dates. */
function timeline(
  entries: { project: Project; f: Facts }[],
  quarter: string,
): string {
  if (entries.length === 0) return "";
  const start = Math.min(...entries.map((e) => Date.parse(e.f.first)));
  const end = Math.max(...entries.map((e) => Date.parse(e.f.last)));
  const span = Math.max(end - start, 1);
  const pct = (ms: number) => ((ms - start) / span) * 100;

  // Month headings across the quarter.
  const months: { label: string; left: number; width: number }[] = [];
  const cursor = new Date(start);
  cursor.setUTCDate(1);
  while (cursor.getTime() <= end) {
    const monthStart = Math.max(cursor.getTime(), start);
    const next = new Date(cursor);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const monthEnd = Math.min(next.getTime(), end + 1);
    const isFirst = months.length === 0;
    months.push({
      label: isFirst
        ? `${MONTH_LONG[cursor.getUTCMonth()]} ${cursor.getUTCFullYear()}`
        : MONTH_LONG[cursor.getUTCMonth()],
      left: pct(monthStart),
      width: ((monthEnd - monthStart) / span) * 100,
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  const rows = entries
    .map(({ project, f }) => {
      const from = Date.parse(f.first);
      const to = Date.parse(f.last);
      const left = pct(from);
      const width = Math.max(((to - from) / span) * 100, 0.75);
      const dates = from === to ? day(from) : `${day(from)} → ${day(to)}`;
      return `        <a class="trow" href="${project.path}/about/" data-stack="${
        escapeHtml(project.stack.join("|"))
      }">
          <span class="tmeta">
            <span class="tlabel">${escapeHtml(project.label)}</span>
            <span class="tname">${escapeHtml(project.title)}</span>
          </span>
          <span class="track"><span class="bar" style="left:${
        left.toFixed(2)
      }%;width:${width.toFixed(2)}%"></span></span>
          <span class="tdates">${dates}</span>
        </a>`;
    })
    .join("\n");

  const headings = months
    .map(
      (m) =>
        `        <span class="tl-month" style="left:${
          m.left.toFixed(2)
        }%;width:${m.width.toFixed(2)}%">${escapeHtml(m.label)}</span>`,
    )
    .join("\n");

  return `      <section class="group" id="timeline">
        <div class="group-head">
          <h2>Timeline</h2>
          <span class="count">${escapeHtml(quarter)}</span>
        </div>
        <div class="rail-wrap">
          <div class="tl-months">
${headings}
          </div>
          <div class="rail" style="--months:${months.length}">
${rows}
          </div>
        </div>
      </section>`;
}

// --- per-project about pages -------------------------------------------------
//
// The compiled project pages are games: a canvas, no indexable text. These
// static pages give search engines (and anyone landing on a shared link) the
// context: what it is, when it was built, who built it, and where to play it.

async function writeAboutPage(
  project: Project,
  f: Facts | null,
): Promise<void> {
  const dir = `${DIST}/${project.path}/about`;
  await Deno.mkdir(dir, { recursive: true });
  const aboutUrl = `${pagesUrl}/${project.path}/about/`;
  const playUrl = `${pagesUrl}/${project.path}/`;
  const kicker = [
    manifest.site.course,
    manifest.site.term,
    project.group,
    project.label,
  ].filter(Boolean).join(" · ");
  const metaRows = [
    f ? `Started <b>${day(Date.parse(f.first))}</b>` : null,
    f ? `Last worked on <b>${day(Date.parse(f.last))}</b>` : null,
    f ? `<b>${f.count}</b> commit${f.count === "1" ? "" : "s"}` : null,
    `<b>${escapeHtml(project.stack.join(" · "))}</b>`,
  ].filter(Boolean).join("</li>\n      <li>");
  const credits = project.credits?.length
    ? `      <p class="about-credits">With ${
      project.credits.map(escapeHtml).join(", ")
    }.</p>`
    : "";
  const assignmentBlock = project.assignment
    ? `      <section class="about-assignment">
        <h2>The assignment</h2>
        <p>${escapeHtml(project.assignment)}</p>
      </section>`
    : "";
  const ld = jsonLd({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: project.title,
    description: project.description,
    url: playUrl,
    applicationCategory: "GameApplication",
    operatingSystem: "Web",
    ...(f?.firstIso ? { dateCreated: f.firstIso } : {}),
    ...(f?.lastIso ? { dateModified: f.lastIso } : {}),
    author: { "@type": "Person", name: "m1stD3V", url: repoUrl },
    ...(project.credits?.length
      ? {
        contributor: project.credits.map((name) => ({
          "@type": "Person",
          name,
        })),
      }
      : {}),
    keywords: project.stack.join(", "),
  });
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(project.title)} — ${
    escapeHtml(manifest.site.title)
  }</title>
    <meta name="description" content="${escapeHtml(project.description)}">
    <link rel="canonical" href="${aboutUrl}">
    <meta property="og:title" content="${escapeHtml(project.title)}">
    <meta property="og:description" content="${
    escapeHtml(project.description)
  }">
    <meta property="og:type" content="website">
    <meta property="og:url" content="${aboutUrl}">
    <link rel="stylesheet" href="../../styles.css">
    <link rel="icon" href="../../favicon.svg" type="image/svg+xml">
    <script type="application/ld+json">${ld}</script>
  </head>
  <body class="about-page">
    <main class="about">
      <p class="kicker">${escapeHtml(kicker)}</p>
      <h1>${escapeHtml(project.title)}</h1>
      <p class="lede">${escapeHtml(project.description)}</p>
${assignmentBlock}
      <ul class="about-meta">
        <li>${metaRows}</li>
      </ul>
${credits}
      <div class="hero-actions">
        <a class="btn primary" href="../">Play it</a>
        <a class="btn" href="${manifest.site.repo}/tree/main/${project.path}">Source</a>
        <a class="btn" href="../../">All projects</a>
      </div>
    </main>
  </body>
</html>
`;
  await Deno.writeTextFile(`${dir}/index.html`, html);
}

// --- sitemap + robots --------------------------------------------------------

async function writeSitemap(
  entries: { loc: string; lastmod?: string }[],
): Promise<void> {
  const urls = entries
    .map(
      ({ loc, lastmod }) =>
        `  <url><loc>${loc}</loc>${
          lastmod ? `<lastmod>${lastmod}</lastmod>` : ""
        }</url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  await Deno.writeTextFile(`${DIST}/sitemap.xml`, xml);
}

// --- gather ------------------------------------------------------------------

await Deno.remove(DIST, { recursive: true }).catch(() => {});
await Deno.mkdir(DIST, { recursive: true });

const built = new Map<string, boolean>();
for (const project of manifest.projects) {
  const outDir = `${DIST}/${project.path}`;
  let ok = false;

  if (staging) {
    // CI already produced one artifact per project; copy it into place.
    try {
      await Deno.stat(`${staging}/${project.path}`);
      await copyTree(`${staging}/${project.path}`, outDir);
      ok = true;
    } catch {
      ok = false;
    }
  } else if (project.build === "static") {
    for await (const entry of Deno.readDir(`${ROOT}/${project.path}`)) {
      if (entry.isFile && entry.name.endsWith(".html")) {
        await Deno.mkdir(outDir, { recursive: true });
        await Deno.copyFile(
          `${ROOT}/${project.path}/${entry.name}`,
          `${outDir}/${entry.name}`,
        );
        ok = true;
      }
    }
    if (ok) await writeStaticIndex(project, outDir);
  } else {
    try {
      await Deno.stat(`${ROOT}/${project.path}/dist`);
      // A build made for a different base path would 404 once published here.
      let stale = false;
      if (project.build === "vite") {
        const html = await Deno.readTextFile(
          `${ROOT}/${project.path}/dist/index.html`,
        );
        if (!html.includes(`/${base}/${project.path}/`)) {
          console.log(
            `  ${project.path}: dist/ was built for a different base path; ` +
              `run \`deno task build --only=${project.label}\`.`,
          );
          stale = true;
        }
      }
      if (!stale) {
        await copyTree(`${ROOT}/${project.path}/dist`, outDir);
        ok = true;
      }
    } catch {
      ok = false;
    }
  }
  built.set(project.path, ok);
}

// --- render ------------------------------------------------------------------

const allFacts = new Map<string, Facts | null>();
for (const project of manifest.projects) {
  allFacts.set(project.path, facts(project));
}

const entries: Entry[] = manifest.projects.map((project) => ({
  project,
  built: built.get(project.path) ?? false,
  f: allFacts.get(project.path) ?? null,
}));

const dated = manifest.projects
  .map((project) => ({ project, f: allFacts.get(project.path) }))
  .filter((e): e is { project: Project; f: Facts } => e.f !== null)
  .sort((a, b) => Date.parse(a.f.first) - Date.parse(b.f.first));

const quarter = dated.length
  ? (() => {
    const end = Math.max(...dated.map((e) => Date.parse(e.f.last)));
    return `${day(Date.parse(dated[0].f.first))} → ${day(end)}, ${
      new Date(end).getUTCFullYear()
    }`;
  })()
  : "";

const totalCommits = git(["rev-list", "--count", "HEAD"]) || "0";
const latest = git(["log", "-1", "--format=%cs"]) || "";
const builtCount = [...built.values()].filter(Boolean).length;

const meta = `<p class="stats">${
  [
    `<b>${manifest.projects.length}</b> projects`,
    `<b>${totalCommits}</b> commit${totalCommits === "1" ? "" : "s"}`,
    `<b>${builtCount}</b> live`,
    quarter ? escapeHtml(quarter) : "",
  ].filter(Boolean).join(" · ")
}</p>`;

// Distinct stacks in manifest order: the five-second skills read.
const skills: string[] = [];
for (const project of manifest.projects) {
  for (const name of project.stack) {
    if (!skills.includes(name)) skills.push(name);
  }
}
const skillsHtml = `<p class="skills"><span>Built with</span> ${
  skills.map(escapeHtml).join(" · ")
}</p>`;

const kicker = [manifest.site.course, manifest.site.term].filter(Boolean).join(
  " · ",
);

const hubLd = jsonLd({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: manifest.site.title,
  description: manifest.site.lede,
  itemListElement: manifest.projects.map((project, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: project.title,
    url: `${pagesUrl}/${project.path}/about/`,
  })),
});

for (const file of ["styles.css", "main.js", "favicon.svg"]) {
  await Deno.copyFile(`${ROOT}/site/${file}`, `${DIST}/${file}`);
}
await Deno.writeTextFile(`${DIST}/.nojekyll`, "");

const template = await Deno.readTextFile(`${ROOT}/site/index.html`);
const page = template
  .replaceAll("<!--TITLE-->", escapeHtml(manifest.site.title))
  .replaceAll("<!--DESCRIPTION-->", escapeHtml(manifest.site.lede))
  .replaceAll("<!--COURSE-->", escapeHtml(kicker))
  .replaceAll("<!--LEDE-->", escapeHtml(manifest.site.lede))
  .replaceAll("<!--PAGES-->", pagesUrl)
  .replaceAll("<!--REPO-->", manifest.site.repo)
  .replaceAll("<!--JSONLD-->", hubLd)
  .replace("<!--META-->", meta)
  .replace("<!--SKILLS-->", skillsHtml)
  .replace("<!--TIMELINE-->", timeline(dated, quarter))
  .replace("<!--SECTIONS-->", sections(entries));

await Deno.writeTextFile(`${DIST}/index.html`, page);

// About pages for every project, plus the crawlable surface.
for (const project of manifest.projects) {
  await writeAboutPage(project, allFacts.get(project.path) ?? null);
}
await writeSitemap([
  { loc: `${pagesUrl}/`, lastmod: latest ? `${latest}` : undefined },
  ...manifest.projects.flatMap((project) => {
    const f = allFacts.get(project.path);
    return [
      ...(built.get(project.path)
        ? [{ loc: `${pagesUrl}/${project.path}/`, lastmod: f?.lastIso }]
        : []),
      { loc: `${pagesUrl}/${project.path}/about/`, lastmod: f?.lastIso },
    ];
  }),
]);
await Deno.writeTextFile(
  `${DIST}/robots.txt`,
  `User-agent: *\nAllow: /\n\nSitemap: ${pagesUrl}/sitemap.xml\n`,
);

// --- report ------------------------------------------------------------------

console.log(`Built ${DIST}`);
for (const project of manifest.projects) {
  const status = built.get(project.path) ? "ok" : "missing build";
  console.log(`  ${project.path.padEnd(24)} ${status}`);
}
if (staging && builtCount < manifest.projects.length) {
  const missing = manifest.projects
    .filter((p) => !built.get(p.path))
    .map((p) => p.label)
    .join(", ");
  console.log(`::warning::No build artifact for: ${missing}`);
}
