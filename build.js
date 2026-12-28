// Turns src/ into the web pages, the CSV and (if puppeteer-core is installed) the PDFs.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const read = (f) => fs.readFileSync(path.join(__dirname, "src", f), "utf8").trim();
const out = (f, s) => fs.writeFileSync(path.join(__dirname, f), s);
const pages = [["index.html", "30-day plan"], ["article.html", "SEO article"], ["emails.html", "Email sequence"]];
const layout = (file, title, desc, h1, intro, main, extra = "") => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="stylesheet" href="style.css">${extra}</head>
<body><header><nav aria-label="Main"><b>Mahal</b>${pages.map(([f, t]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav><h1>${h1}</h1><p>${intro}</p></header>
<main>${main}</main><footer>Written for Mahal Coffee, a fictional brand created as a portfolio project.</footer></body></html>
`;

const START = Date.UTC(2027, 0, 1); // Friday
const plan = read("plan.txt").split(/\r?\n/).map((l, i) => {
  const [dow, format, pillar, direction, caption, cta] = l.split("|");
  const d = new Date(START + i * 864e5);
  if (d.toUTCString().slice(0, 3) !== dow) throw new Error(`Day ${i + 1} is not a ${dow}`);
  return { day: i + 1, date: d.toISOString().slice(0, 10), dow, format, pillar, direction, caption, cta };
});
if (plan.length !== 30 || plan.some((p) => !p.cta)) throw new Error("The plan needs 30 complete days");
const formats = [...new Set(plan.map((p) => p.format))];
const count = (f) => plan.filter((p) => p.format === f).length;
out("index.html", layout("index.html", "Mahal: 30-day content plan", "A month of ready-to-post captions with visual direction for a coffee brand.", "Thirty days of posts, ready to go",
  `January 2027 for Instagram. ${formats.map((f) => `${count(f)} ${f === "Story" ? "stories" : f.toLowerCase() + "s"}`).join(", ")}. Each day has a finished caption, a call to action and a note for whoever films it.`,
  `<div class="filters" role="group" aria-label="Show">${["All", ...formats].map((f, i) => `<button type="button" aria-pressed="${!i}" data-f="${f}">${f === "All" ? f : f === "Story" ? "Stories" : f + "s"}</button>`).join("")}</div>
  ${plan.map((p) => `<article class="day" data-f="${p.format}"><div class="n">${p.day}<small>${p.dow} ${+p.date.slice(8)} Jan</small></div><div><p class="cap">${p.caption}</p><p class="cta">${p.cta}</p></div><div class="dir"><b>${p.format}, ${p.pillar.toLowerCase()}</b>${p.direction}</div></article>`).join("\n")}
  <script>document.querySelector(".filters").addEventListener("click",e=>{const f=e.target.dataset.f;if(!f)return;document.querySelectorAll(".filters button").forEach(b=>b.setAttribute("aria-pressed",b===e.target));document.querySelectorAll(".day").forEach(d=>d.hidden=f!=="All"&&d.dataset.f!==f)})</script>`));
const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
out("content-plan.csv", "\ufeff" + [["Day", "Date", "Weekday", "Format", "Pillar", "Visual direction", "Caption", "Call to action"], ...plan.map((p) => [p.day, p.date, p.dow, p.format, p.pillar, p.direction, p.caption, p.cta])].map((r) => r.map(cell).join(",")).join("\r\n"));

const body = read("article.html"), KEY = "V60 coffee at home";
const seo = { title: "How to Make V60 Coffee at Home: A Beginner’s Guide", desc: "Learn how to make V60 coffee at home with 15 g of coffee, 250 g of water and three minutes. Step-by-step recipe, plus fixes for sour or bitter cups." };
const text = body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), words = text.split(" ").length;
if (seo.title.length > 60 || seo.desc.length > 155 || words < 800 || words > 1200) throw new Error(`SEO limits: title ${seo.title.length}, description ${seo.desc.length}, words ${words}`);
const ld = { "@context": "https://schema.org", "@type": "Article", headline: seo.title, description: seo.desc, datePublished: "2027-01-05", author: { "@type": "Organization", name: "Mahal Coffee" } };
out("article.html", layout("article.html", seo.title, seo.desc, "How to make V60 coffee at home", "A beginner’s guide in three numbers and one adjustment.",
  `<div class="article"><div class="prose">${body}</div><aside class="brief"><h2>SEO brief</h2><dl><dt>Primary keyword</dt><dd>${KEY}</dd><dt>Related phrases</dt><dd>V60 recipe, pour over for beginners, V60 ratio, V60 grind size, why is my coffee sour</dd><dt>Search intent</dt><dd>Informational: the reader wants to do it today</dd><dt>Title tag, ${seo.title.length} characters</dt><dd>${seo.title}</dd><dt>Meta description, ${seo.desc.length} characters</dt><dd>${seo.desc}</dd><dt>URL slug</dt><dd>/v60-coffee-at-home</dd><dt>Internal links to add</dt><dd>Beans shop, brewing class, menu</dd><dt>Image alt text</dt><dd>Pouring water in slow circles over a V60 dripper on a kitchen scale</dd><dt>Length</dt><dd>${words} words</dd></dl></aside></div>`,
  `<script type="application/ld+json">${JSON.stringify(ld)}</script>`));

const mails = JSON.parse(read("emails.json"));
out("emails.html", layout("emails.html", "Mahal: welcome email sequence", "Four welcome emails that take a new subscriber from a free recipe to a first order.", "Four emails, nine days, one first order",
  "A welcome sequence for people who sign up to get the V60 recipe card. It helps first and sells once.",
  mails.map((m) => `<section class="mail"><div><h2>${m.when}</h2><p>${m.goal}</p></div><article class="msg"><header><b>${m.subject}</b><p>${m.preview}</p></header><div>${m.body.map((p) => `<p>${p}</p>`).join("")}<span class="btn">${m.button}</span><p>${m.sign}</p></div></article></section>`).join("\n")));
console.log(`${plan.length} days, article ${words} words, title ${seo.title.length}, description ${seo.desc.length}, ${mails.length} emails`);

(async () => {
  let puppeteer; try { puppeteer = require("puppeteer-core"); } catch { return console.log("PDFs skipped: run npm install first"); }
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--allow-file-access-from-files"] });
  const pg = await b.newPage();
  for (const [f, pdf] of [["index.html", "content-plan.pdf"], ["article.html", "seo-article.pdf"], ["emails.html", "email-sequence.pdf"]]) {
    await pg.goto(pathToFileURL(path.join(__dirname, f)).href); await pg.evaluate(() => document.fonts.ready);
    await pg.pdf({ path: path.join(__dirname, pdf), preferCSSPageSize: true, printBackground: true });
  }
  await b.close();
})();
