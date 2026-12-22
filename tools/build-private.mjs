// Builds the PRIVATE copy of the site into dist-private/: same room, games and skills,
// but no contact details (email, phone, chat apps, website, CV, location, birth year)
// and the name shown as "BNA Dev" instead of the real name.
// Plain Node (16.7+), no npm packages:   node tools/build-private.mjs
// A second Netlify site runs this as its build command and publishes dist-private/.
// The build fails if any contact detail is still found in the output.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'dist-private')

// Not part of the site (or not wanted in it).
const skipTop = new Set(['.git', '.github', '.claude', '.netlify', 'node_modules', 'dist-private', 'tools',
  'effect.md', 'README-VI.md', 'sprites.html', 'netlify.toml', '.gitignore'])
const skipFile = rel => /\.pdf$/i.test(rel) || /^assets\/icons\/contact-/.test(rel) || /^assets\/about\/portrait\./.test(rel)

const fail = msg => { console.error('build-private: ' + msg); process.exit(1) }
const rel = p => path.relative(root, p).split(path.sep).join('/')

// 1. Fresh copy of the site.
// Empty the folder rather than delete it, so a local test server running inside it doesn't block the build.
fs.mkdirSync(out, { recursive: true })
for (const name of fs.readdirSync(out)) fs.rmSync(path.join(out, name), { recursive: true, force: true })
for (const name of fs.readdirSync(root)) {
  if (skipTop.has(name)) continue
  fs.cpSync(path.join(root, name), path.join(out, name), { recursive: true, filter: src => !skipFile(rel(src)) })
}

// 2. config.js: remove every contact field, drop the location and birth year, turn private mode on.
const cfgPath = path.join(out, 'config.js')
let cfg = fs.readFileSync(cfgPath, 'utf8')
const blank = ['aboutEmail', 'contactEmail', 'phone', 'contactPhone', 'telegram', 'zalo', 'whatsapp',
  'website', 'facebookUrl', 'born', 'cv']
for (const key of blank) {
  // The whole line goes, comment included: the comments name the services and the number too.
  const re = new RegExp('^[ \\t]*' + key + ':[ \\t]*"[^"\\n]*".*\\n', 'm')
  if (!re.test(cfg)) fail('config.js: field "' + key + '" not found')
  cfg = cfg.replace(re, '')
}
const loc = /location:\s*\{[^}]*\}/
if (!loc.test(cfg)) fail('config.js: location not found')
cfg = cfg.replace(loc, 'location: {en:"",vi:""}')
// The About page is gone in the private build: drop its content (bio, jobs, school…).
// Each value is cut by bracket matching, strings respected.
const cutValue = key => {
  const m = new RegExp('^[ \\t]*' + key + ':[ \\t]*', 'm').exec(cfg)
  if (!m) fail('config.js: field "' + key + '" not found')
  let i = m.index + m[0].length, depth = 0, q = null
  for (; i < cfg.length; i++) {
    const c = cfg[i]
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue }
    if (c === '"' || c === "'") { q = c; continue }
    if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') depth--
    if (depth === 0 && (c === ',' || c === '}' || c === ']' || c === '"')) { if (c !== ',') { i++; while (cfg[i] === ' ') i++; if (cfg[i] !== ',') fail('config.js: no comma after "' + key + '"') } break }
  }
  let end = cfg.indexOf('\n', i); end = end < 0 ? cfg.length : end + 1
  cfg = cfg.slice(0, m.index) + cfg.slice(end)
}
for (const key of ['headline', 'stackLine', 'lead', 'bio', 'strengths', 'goals', 'experience', 'education']) cutValue(key)
cfg = cfg.split('\n').filter(l => !/^\s*\/\/ About page/.test(l)).join('\n')
// Room talk lines that point visitors at the mailbox.
cfg = cfg.split('\n').filter(l => !l.includes('📮')).join('\n')
cfg = cfg.replace(/\s*$/, '\n') + 'window.ROOM.privateMode = true // private build: no contact details\n'
fs.writeFileSync(cfgPath, cfg)

// 3. app.js: cut the contact popup, the About contact card, the CV button and the About page.
const appPath = path.join(out, 'app.js')
let app = fs.readFileSync(appPath, 'utf8')
const a = app.indexOf('//#contact-start'), b = app.indexOf('//#contact-end')
if (a < 0 || b < a) fail('app.js: //#contact-start … //#contact-end markers not found')
app = app.slice(0, a) + "function contactCard(){return ''}\nfunction cvButton(){return ''}\nfunction contactPop(){}\n" +
  app.slice(b + '//#contact-end'.length)
// …and the whole About page (private: the board sways and the developer stretches instead).
const c = app.indexOf('//#about-start'), d = app.indexOf('//#about-end')
if (c < 0 || d < c) fail('app.js: //#about-start … //#about-end markers not found')
app = app.slice(0, c) + "let sheetOrder=[0]\nfunction about(){}\nfunction frontSheet(){}\nfunction layoutSheets(){}\nfunction printProfile(){}\n" +
  app.slice(d + '//#about-end'.length)
fs.writeFileSync(appPath, app)

// 4. Real name -> "BNA Dev" in every text file (title tag, About, room logo, comments…).
const renames = [[/Hoang Huy Le \(BNA dev\)/g, 'BNA Dev'], [/HOANG HUY LE/g, 'BNA DEV'], [/Hoang Huy Le/g, 'BNA Dev'],
  [/Lê Hoàng Huy/g, 'BNA Dev'], [/Le Hoang Huy/gi, 'BNA Dev'], [/HHL-OS · BNA dev/g, 'BNA-OS · BNA Dev'], [/HHL-OS/g, 'BNA-OS']]
const renameIn = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { renameIn(p); continue }
    if (!/\.(html?|js|css|json|webmanifest|xml|svg)$/i.test(e.name)) continue
    const before = fs.readFileSync(p, 'utf8')
    let after = before
    for (const [re, to] of renames) after = after.replace(re, to)
    if (after !== before) fs.writeFileSync(p, after)
  }
}
renameIn(out)

// 5. Scan the output: any contact detail left fails the build.
const banned = [
  /kc80943/i, /lehoanghuy11062001/i, /@gmail\.com/i, /[\w.+-]+@[\w-]+\.(com|net|org|vn|io|me)\b/i,
  /868\D?781\D?600/, /0868/, /benkstudio/i, /facebook/i, /BCA\.mai/i, /zalo/i, /whatsapp/i, /wa\.me/i,
  /telegram/i, /t\.me\//i, /lhhuy_dev/i, /mailto:/i, /\btel:/i, /\.pdf\b/i, /\bCV\.pdf/i,
  /Quận\s*7/i, /District\s*7/i, /born:\s*"\d/i,
  // Real name (the GitHub account LeHoangHuy1106 in game links is allowed for now, see allowed below).
  /Hoang\s*Huy/i, /Hoàng\s*Huy/i, /Le\s*Hoang/i, /Lê\s*Hoàng/i, /(?<!\p{L})Huy(?!\p{L})/u, /\bHHL\b/,
  // About page content (jobs, school, portrait).
  /OneChain/i, /saworld/i, /Playciti/i, /Ton\s*Duc\s*Thang/i, /Tôn\s*Đức\s*Thắng/i, /\bGPA\b/, /portrait\.webp/i
]
// Still in the game list, not decided yet: the GitHub account in Kala/demo links, the Google Play
// package ids com.onechain.* / game.onechain.*, and "Playciti (app.saworld.io)" in the Paws & Claws text.
const allowed = /lehoanghuy1106|\b(com|game)\.onechain\.\w+|Playciti \(app\.saworld\.io\)/gi
const textExt = /\.(html?|js|mjs|css|json|md|txt|svg|webmanifest|xml)$/i
const leaks = []
const walk = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name), r = path.relative(out, p).split(path.sep).join('/')
    if (e.isDirectory()) { walk(p); continue }
    if (/\.pdf$/i.test(r) || /contact-/i.test(r)) leaks.push(r + ': file should not be here')
    if (!textExt.test(r)) continue
    const lines = fs.readFileSync(p, 'utf8').split('\n')
    lines.forEach((line, i) => {
      const l = line.replace(allowed, '')
      for (const re of banned) if (re.test(l)) leaks.push(r + ':' + (i + 1) + ': ' + re + '  ' + line.trim().slice(0, 120))
    })
  }
}
walk(out)
if (leaks.length) { console.error(leaks.join('\n')); fail(leaks.length + ' contact detail(s) left in dist-private') }

let files = 0, bytes = 0
const count = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) count(p); else { files++; bytes += fs.statSync(p).size } } }
count(out)
console.log('build-private: OK, ' + files + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB in dist-private/, no contact details found')
