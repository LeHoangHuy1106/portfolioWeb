// Builds the PRIVATE copy of the site into dist-private/: same room, games and skills,
// but no contact details (email, phone, chat apps, website, CV, location, birth year).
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
const skipFile = rel => /\.pdf$/i.test(rel) || /^assets\/icons\/contact-/.test(rel)

const fail = msg => { console.error('build-private: ' + msg); process.exit(1) }
const rel = p => path.relative(root, p).split(path.sep).join('/')

// 1. Fresh copy of the site.
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out)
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
// Room talk lines that point visitors at the mailbox.
cfg = cfg.split('\n').filter(l => !l.includes('📮')).join('\n')
cfg = cfg.replace(/\s*$/, '\n') + 'window.ROOM.privateMode = true // private build: no contact details\n'
fs.writeFileSync(cfgPath, cfg)

// 3. app.js: cut the contact popup, the About contact card and the CV button.
const appPath = path.join(out, 'app.js')
let app = fs.readFileSync(appPath, 'utf8')
const a = app.indexOf('//#contact-start'), b = app.indexOf('//#contact-end')
if (a < 0 || b < a) fail('app.js: //#contact-start … //#contact-end markers not found')
app = app.slice(0, a) + "function contactCard(){return ''}\nfunction cvButton(){return ''}\nfunction contactPop(){}\n" +
  app.slice(b + '//#contact-end'.length)
fs.writeFileSync(appPath, app)

// 4. Scan the output: any contact detail left fails the build.
const banned = [
  /kc80943/i, /lehoanghuy11062001/i, /@gmail\.com/i, /[\w.+-]+@[\w-]+\.(com|net|org|vn|io|me)\b/i,
  /868\D?781\D?600/, /0868/, /benkstudio/i, /facebook/i, /BCA\.mai/i, /zalo/i, /whatsapp/i, /wa\.me/i,
  /telegram/i, /t\.me\//i, /lhhuy_dev/i, /mailto:/i, /\btel:/i, /\.pdf\b/i, /\bCV\.pdf/i,
  /Quận\s*7/i, /District\s*7/i, /born:\s*"\d/i
]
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
      for (const re of banned) if (re.test(line)) leaks.push(r + ':' + (i + 1) + ': ' + re + '  ' + line.trim().slice(0, 120))
    })
  }
}
walk(out)
if (leaks.length) { console.error(leaks.join('\n')); fail(leaks.length + ' contact detail(s) left in dist-private') }

let files = 0, bytes = 0
const count = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) count(p); else { files++; bytes += fs.statSync(p).size } } }
count(out)
console.log('build-private: OK, ' + files + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB in dist-private/, no contact details found')
