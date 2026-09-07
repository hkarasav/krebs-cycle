import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manuals = [
  { source: "USER_MANUAL.md", output: "user-manual.html", lang: "en", brand: "MitoTrace · User manual", back: "Back to MitoTrace", print: "Print or save PDF", contents: "On this page", description: "Complete user manual for MitoTrace Longitudinal.", title: "MitoTrace User Manual" },
  { source: "USER_MANUAL_EL.md", output: "user-manual-el.html", lang: "el", brand: "MitoTrace · Εγχειρίδιο χρήσης", back: "Επιστροφή στο MitoTrace", print: "Εκτύπωση ή αποθήκευση PDF", contents: "Σε αυτή τη σελίδα", description: "Πλήρες εγχειρίδιο χρήσης για το MitoTrace Longitudinal.", title: "Εγχειρίδιο χρήσης MitoTrace" },
];

const escapeHtml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const inlineMarkdown = (value) => {
  let rendered = escapeHtml(value);
  rendered = rendered.replace(/`([^`]+)`/g, "<code>$1</code>");
  rendered = rendered.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  rendered = rendered.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a href="$2">$1</a>',
  );
  return rendered;
};

async function buildManual(manual) {
const sourcePath = resolve(projectRoot, "docs", manual.source);
const outputPath = resolve(projectRoot, "public", manual.output);
const markdown = await readFile(sourcePath, "utf8");
const lines = markdown.replaceAll("\r\n", "\n").split("\n");
const sections = [];
const body = [];
let listType = null;
let paragraph = [];

const flushParagraph = () => {
  if (paragraph.length > 0) {
    body.push(`<p>${inlineMarkdown(paragraph.join(" "))}</p>`);
    paragraph = [];
  }
};

const closeList = () => {
  if (listType) {
    body.push(`</${listType}>`);
    listType = null;
  }
};

for (const rawLine of lines) {
  const line = rawLine.trim();
  const heading = line.match(/^(#{1,3})\s+(.+)$/);
  const unorderedItem = line.match(/^[-*]\s+(.+)$/);
  const orderedItem = line.match(/^\d+\.\s+(.+)$/);

  if (heading) {
    flushParagraph();
    closeList();
    const level = heading[1].length;
    const title = heading[2];
    const id = slugify(title.replace(/^\d+\.\s*/, ""));
    if (level === 2) sections.push({ id, title });
    body.push(
      `<h${level}${level > 1 ? ` id="${id}"` : ""}>${inlineMarkdown(title)}</h${level}>`,
    );
  } else if (unorderedItem || orderedItem) {
    flushParagraph();
    const nextListType = unorderedItem ? "ul" : "ol";
    if (listType !== nextListType) {
      closeList();
      listType = nextListType;
      body.push(`<${listType}>`);
    }
    body.push(`<li>${inlineMarkdown((unorderedItem ?? orderedItem)[1])}</li>`);
  } else if (line === "") {
    flushParagraph();
    closeList();
  } else {
    paragraph.push(line.replace(/\s{2}$/, ""));
  }
}

flushParagraph();
closeList();

const tableOfContents = sections
  .map(({ id, title }) => `<li><a href="#${id}">${inlineMarkdown(title)}</a></li>`)
  .join("\n");

const html = `<!doctype html>
<html lang="${manual.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${manual.description}">
  <title>${manual.title}</title>
  <style>
    :root { color-scheme: light; --paper:#f7f3ea; --card:#fffdf8; --ink:#102a43; --muted:#52677c; --line:#ded7c9; --accent:#c74940; --link:#236b91; --soft:#e8f2f6; }
    @media (prefers-color-scheme: dark) { :root { color-scheme:dark; --paper:#101820; --card:#17222c; --ink:#eff6fb; --muted:#b6c4cf; --line:#354653; --accent:#ff7b70; --link:#78c4ee; --soft:#1d3442; } }
    * { box-sizing:border-box; }
    html { scroll-behavior:smooth; }
    body { margin:0; background:var(--paper); color:var(--ink); font:16px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif; }
    a { color:var(--link); text-underline-offset:.18em; }
    .topbar { position:sticky; top:0; z-index:2; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.85rem clamp(1rem,4vw,3rem); border-bottom:1px solid var(--line); background:color-mix(in srgb,var(--card) 94%,transparent); backdrop-filter:blur(12px); }
    .brand { color:var(--ink); font-weight:800; text-decoration:none; }
    .actions { display:flex; gap:.65rem; }
    .button { display:inline-flex; align-items:center; min-height:2.45rem; padding:.45rem .8rem; border:1px solid var(--line); border-radius:.7rem; background:var(--card); color:var(--ink); font:inherit; font-weight:700; text-decoration:none; cursor:pointer; }
    .layout { width:min(1180px,calc(100% - 2rem)); margin:2rem auto 5rem; display:grid; grid-template-columns:17rem minmax(0,1fr); gap:2rem; align-items:start; }
    aside { position:sticky; top:5rem; max-height:calc(100vh - 6rem); overflow:auto; padding:1rem; border:1px solid var(--line); border-radius:1rem; background:var(--card); }
    aside strong { display:block; margin-bottom:.6rem; color:var(--accent); font-size:.75rem; letter-spacing:.12em; text-transform:uppercase; }
    aside ol { margin:0; padding-left:1.35rem; }
    aside li { margin:.22rem 0; color:var(--muted); font-size:.88rem; }
    aside a { color:inherit; text-decoration:none; }
    aside a:hover { color:var(--link); text-decoration:underline; }
    article { padding:clamp(1.4rem,4vw,3.5rem); border:1px solid var(--line); border-radius:1.25rem; background:var(--card); box-shadow:0 16px 50px rgb(20 36 50 / .06); }
    article > h1:first-child { margin-top:0; max-width:18ch; font:clamp(2.25rem,6vw,4.5rem)/1.02 Georgia,serif; letter-spacing:-.035em; }
    h2 { margin-top:3rem; padding-top:.5rem; border-top:1px solid var(--line); font:clamp(1.55rem,3vw,2.25rem)/1.18 Georgia,serif; }
    h3 { margin-top:2rem; font-size:1.1rem; }
    p,li { max-width:76ch; }
    code { padding:.12rem .3rem; border-radius:.3rem; background:var(--soft); font-size:.9em; }
    article > p:nth-of-type(-n+3) { color:var(--muted); }
    article > p:last-child { padding:1rem 1.1rem; border-left:4px solid var(--accent); border-radius:.4rem; background:var(--soft); }
    @media (max-width:850px) { .layout { grid-template-columns:1fr; } aside { position:static; max-height:none; } .actions button { display:none; } }
    @media print { .topbar,aside { display:none; } body { background:#fff; color:#000; } .layout { display:block; width:100%; margin:0; } article { border:0; box-shadow:none; padding:0; } h2 { break-after:avoid; } a { color:inherit; text-decoration:none; } }
  </style>
</head>
<body>
  <header class="topbar">
    <a class="brand" href="/">${manual.brand}</a>
    <div class="actions">
      <a class="button" href="/">${manual.back}</a>
      <button class="button" type="button" onclick="window.print()">${manual.print}</button>
    </div>
  </header>
  <main class="layout">
    <aside aria-label="${manual.contents}">
      <strong>${manual.contents}</strong>
      <ol>${tableOfContents}</ol>
    </aside>
    <article>${body.join("\n")}</article>
  </main>
</body>
</html>
`;

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, html, "utf8");
console.log(`Generated ${outputPath}`);
}

for (const manual of manuals) await buildManual(manual);
