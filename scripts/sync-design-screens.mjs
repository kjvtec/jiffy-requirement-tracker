// คัดลอกภาพ Step และ mockup จากโฟลเดอร์ Design Screen เข้า public/designs
// ใช้: node scripts/sync-design-screens.mjs [โฟลเดอร์ต้นทาง]   (ค่าเริ่มต้น: โฟลเดอร์แม่ของ repo)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(process.argv[2] || path.join(repo, '..'));
const outDir = path.join(repo, 'public', 'designs');
const manifestFile = path.join(repo, 'src', 'lib', 'designScreens.json');

const topicsFile = path.join(source, '_shared', 'topics.json');
const topics = fs.existsSync(topicsFile) ? JSON.parse(fs.readFileSync(topicsFile, 'utf8')) : [];

const folders = fs
  .readdirSync(source, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^BR-\d\d-\d\d-\d\d /.test(d.name))
  .map((d) => d.name)
  .sort();
if (folders.length === 0) {
  console.error(`ไม่พบโฟลเดอร์ BR-xx-xx-xx ใน ${source} (ไม่ได้เปลี่ยนไฟล์ใด)`);
  process.exit(1);
}

// public/designs สร้างจากสคริปต์นี้ทั้งหมด จึงล้างก่อนคัดลอกใหม่
fs.rmSync(outDir, { recursive: true, force: true });
const manifest = {};

for (const name of folders) {
  const code = name.split(' ')[0];
  const from = path.join(source, name);
  const to = path.join(outDir, code);
  fs.mkdirSync(to, { recursive: true });

  const html = fs.readdirSync(from).find((f) => f.endsWith('.html'));
  const shots = fs.readdirSync(path.join(from, 'steps')).filter((f) => f.endsWith('.png')).sort();
  if (!html || shots.length === 0) throw new Error(`${name}: ไม่มี mockup หรือภาพ Step`);

  // CSP ของเว็บไม่อนุญาตฟอนต์ภายนอก จึงตัดลิงก์ออกแทนการผ่อน CSP (mockup จะใช้ฟอนต์สำรอง)
  const page = fs.readFileSync(path.join(from, html), 'utf8');
  fs.writeFileSync(path.join(to, 'mockup.html'), page.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>/g, ''), 'utf8');
  const topic = topics.find((t) => t.code === code);
  const steps = shots.map((file, i) => {
    fs.copyFileSync(path.join(from, 'steps', file), path.join(to, file));
    return { src: `/designs/${code}/${file}`, title: topic?.steps[i]?.t ?? '' };
  });
  // ใช้เวลาแก้ไขล่าสุดของภาพเป็นรุ่น เพื่อไม่ให้เบราว์เซอร์แสดงภาพเก่าจากแคช
  const version = Math.round(Math.max(...shots.map((f) => fs.statSync(path.join(from, 'steps', f)).mtimeMs)) / 1000);
  manifest[code] = { name, mockup: `/designs/${code}/mockup.html`, version, steps };
}

fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + '\n', 'utf8');
console.log(`ซิงค์ ${folders.length} หัวข้อ ${Object.values(manifest).reduce((n, m) => n + m.steps.length, 0)} ภาพ`);
