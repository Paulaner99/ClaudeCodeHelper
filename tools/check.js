// Rebuilds the two cheat sheet PDFs, then checks the whole course.
// Usage: node tools/check.js      Needs: curl, and Playwright with Chromium.
// If something is wrong it says what, and exits with an error: do not publish then.
const { execFile, execFileSync } = require('node:child_process');
const { promisify } = require('node:util');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const CORE = 5; // lessons 1 to 5 are the course, the others are optional
const WORDS = [2400, 4800]; // the course: 15 to 30 minutes at 160 words a minute
const OPTIONAL_WORDS = 640; // each optional lesson: 4 minutes at most
const MAX_PDF_PAGES = 2;
const PLUGIN = 'mattpocock-skills';
const MARKETPLACE = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/.claude-plugin/marketplace.json';
const SITE = 'https://paulaner99.github.io/ClaudeCodeHelper/'; // offline until GitHub Pages is switched on: a note, not an error
const NOT_SKILLS = ['plugin', 'grill']; // a built-in command, and the search example in lesson 1

const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const list = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.html')).sort().map((f) => `${dir}/${f}`);
const curl = (...args) => execFileSync('curl', ['-sSL', '-m', '60', ...args], { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
const fetchJson = (url) => JSON.parse(curl('-f', url));
const count = (text) => text.split(/\s+/).filter(Boolean).length;
const mainOf = (html) => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const textOf = (html) => html.replace(/<[^>]+>/g, ' ');
const commandsIn = (html) => [...html.matchAll(/(?<=[\s>])\/([a-z][a-z-]+)/g)].map((m) => m[1]).filter((name) => !NOT_SKILLS.includes(name));

const lessons = { en: list('lessons/en'), it: list('lessons/it') };
const pages = ['en', 'it'].flatMap((lang) => [...lessons[lang], ...list(`reference/${lang}`)]);

async function buildPdfs() {
  const browser = await chromium.launch();
  for (const lang of ['en', 'it']) {
    const file = path.join(ROOT, 'reference', lang, 'cheat-sheet');
    const page = await browser.newPage();
    await page.goto(pathToFileURL(`${file}.html`).href);
    await page.evaluate(() => document.fonts.ready);
    const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1');
    // A fixed date keeps the file identical when the text has not changed.
    fs.writeFileSync(`${file}.pdf`, Buffer.from(pdf.replace(/\(D:\d{14}/g, '(D:20260101000000'), 'latin1'));
    const total = (pdf.match(/\/Type\s*\/Page\b/g) || []).length;
    check(total >= 1 && total <= MAX_PDF_PAGES, `reference/${lang}/cheat-sheet.pdf has ${total} pages, the limit is ${MAX_PDF_PAGES}`);
  }
  await browser.close();
}

// The version and the skills that people get today when they install the plugin.
function publishedPlugin() {
  const entry = fetchJson(MARKETPLACE).plugins.find((p) => p.name === PLUGIN);
  if (!entry) throw new Error(`${PLUGIN} is no longer in the official marketplace`);
  const source = entry.source.url.replace('https://github.com/', 'https://raw.githubusercontent.com/').replace(/\.git$/, '') + `/${entry.source.sha}`;
  const manifest = fetchJson(`${source}/.claude-plugin/plugin.json`);
  return { version: manifest.version, source, skills: new Set(manifest.skills.map((s) => path.basename(s))) };
}

function checkSkills(plugin) {
  for (const page of pages) {
    for (const name of new Set(commandsIn(mainOf(read(page))))) {
      check(plugin.skills.has(name), `${page} teaches /${name}, which is not in ${PLUGIN} ${plugin.version}`);
    }
  }
  check(read('README.md').includes(`${PLUGIN} ${plugin.version}`), `README.md does not say it was checked against ${PLUGIN} ${plugin.version}`);
}

// Both languages must have the same pages, the same structure, the same commands and the same links.
function checkLanguages() {
  for (const en of pages.filter((p) => p.includes('/en/'))) {
    const it = en.replace('/en/', '/it/');
    if (!pages.includes(it)) { problems.push(`${it} is missing`); continue; }
    const [a, b] = [en, it].map((p) => mainOf(read(p)));
    const views = {
      structure: (html) => [...html.matchAll(/<(\/?[a-z0-9]+)(?: class="([^"]*)")?[^>]*?(data-right)?>/g)].map((m) => m.slice(1).filter(Boolean).join('.')),
      commands: commandsIn,
      links: (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace('/docs/it/', '/docs/en/').replace('/it/', '/en/')),
    };
    for (const [what, view] of Object.entries(views)) {
      const [x, y] = [view(a), view(b)];
      const at = x.findIndex((v, i) => v !== y[i]);
      check(at < 0 && x.length === y.length, `${en} and ${it} have different ${what}: "${x.at(at < 0 ? x.length : at)}" against "${y.at(at < 0 ? x.length : at)}"`);
    }
  }
  check(lessons.en.length === lessons.it.length, 'the two languages have a different number of lessons');
}

function checkLessons() {
  for (const lang of ['en', 'it']) {
    for (const page of lessons[lang].slice(CORE)) {
      const words = count(textOf(mainOf(read(page))));
      check(words <= OPTIONAL_WORDS, `${page} has ${words} words, the limit is ${OPTIONAL_WORDS}`);
    }
    const total = lessons[lang].slice(0, CORE).reduce((sum, page) => sum + count(textOf(mainOf(read(page)))), 0);
    check(total >= WORDS[0] && total <= WORDS[1], `the ${lang} course has ${total} words, expected ${WORDS.join(' to ')}`);
    console.log(`${lang}: ${total} words, about ${Math.round(total / 160)} minutes`);
  }
  for (const page of pages) {
    for (const [, quiz] of read(page).matchAll(/<div class="quiz">([\s\S]*?)<\/div>/g)) {
      const answers = [...quiz.matchAll(/<button type="button"( data-right)?>([\s\S]*?)<\/button>/g)];
      const question = textOf(quiz.match(/<p>([\s\S]*?)<\/p>/)[1]);
      check(answers.filter((a) => a[1]).length === 1, `${page}: "${question}" needs exactly one right answer`);
      check(new Set(answers.map((a) => count(a[2]))).size === 1, `${page}: the answers to "${question}" have different lengths, which gives the answer away`);
    }
  }
}

async function checkLinks() {
  const web = new Set();
  for (const file of ['README.md', 'RESOURCES.md', 'index.html', ...pages]) {
    const targets = file.endsWith('.md') ? /\]\(([^)]+)\)/g : /(?:href|src)="([^"]+)"/g;
    for (const [, target] of read(file).matchAll(targets)) {
      if (target.startsWith('http')) web.add(target.split('#')[0]);
      else check(fs.existsSync(path.join(ROOT, path.dirname(file), target)), `${file} links to ${target}, which does not exist`);
    }
  }
  await Promise.all([...web].map(async (url) => {
    let status = '000';
    try { status = (await promisify(execFile)('curl', ['-sSL', '-m', '20', '-o', '/dev/null', '-w', '%{http_code}', url])).stdout; } catch {}
    if (url !== SITE && (status === '404' || status === '410')) problems.push(`broken link (${status}): ${url}`);
    else if (status !== '200') console.log(`note: could not check ${url} (${status})`);
  }));
}

(async () => {
  await buildPdfs();
  const plugin = publishedPlugin();
  console.log(`published today: ${PLUGIN} ${plugin.version}, files at ${plugin.source}`);
  checkSkills(plugin);
  checkLanguages();
  checkLessons();
  await checkLinks();
  if (problems.length) {
    console.error(`\nFAILED\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log('OK');
})();
