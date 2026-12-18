// Downloads every image the storefront uses into public/ and writes the
// catalog + store config as local JSON (with image paths rewritten to local files).
// Usage: node scripts/download-assets.mjs <dir-with-catalog.plain.json-and-store_config.plain.json>
import fs from "node:fs";
import path from "node:path";

const ORIGIN = "https://prasannatafoods.com";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const srcDir = process.argv[2];
if (!srcDir) throw new Error("Pass the folder holding catalog.plain.json and store_config.plain.json");

const catalog = JSON.parse(fs.readFileSync(path.join(srcDir, "catalog.plain.json"), "utf8"));
const storeConfig = JSON.parse(fs.readFileSync(path.join(srcDir, "store_config.plain.json"), "utf8"));

const jobs = []; // { url, dest }
const add = (url, dest) => jobs.push({ url, dest: path.join(root, "public", dest) });

// Global assets
add(`${ORIGIN}/1000196347-removebg-preview.webp`, "1000196347-removebg-preview.webp");
add(`${ORIGIN}/logo_cropped-800.webp`, "logo_cropped-800.webp");
add(`${ORIGIN}/favicon.svg`, "favicon.svg");
add(`${ORIGIN}/logo.jpg`, "seo/logo.jpg");

const extOf = (u) => {
  const clean = decodeURIComponent(u.split("?")[0]);
  const m = clean.match(/\.(jpe?g|png|webp|gif)$/i);
  return m ? m[0].toLowerCase() : ".jpg";
};

// Welcome popup
if (storeConfig.welcomePopup?.imageUrl) {
  const dest = `images/welcome-popup${extOf(storeConfig.welcomePopup.imageUrl)}`;
  add(storeConfig.welcomePopup.imageUrl, dest);
  storeConfig.welcomePopup.imageUrl = "/" + dest;
}

// Product images
for (const p of catalog.products) {
  delete p.imageVariants;
  delete p.imageWidth;
  if (!p.image) continue;
  if (p.image.startsWith("/")) {
    const safe = p.image.replace(/[^A-Za-z0-9/._-]/g, "_");
    add(`${ORIGIN}${encodeURI(p.image)}`, safe.slice(1));
    p.image = safe;
  } else {
    const dest = `images/products/${p.id}${extOf(p.image)}`;
    add(p.image, dest);
    p.image = "/" + dest;
  }
}

async function download({ url, dest }) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return "skip";
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url.split("?")[0]}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return "ok";
}

let ok = 0, skip = 0;
const failed = [];
for (let i = 0; i < jobs.length; i += 4) {
  const batch = jobs.slice(i, i + 4);
  const results = await Promise.allSettled(batch.map(download));
  results.forEach((r, j) => {
    if (r.status === "fulfilled") r.value === "ok" ? ok++ : skip++;
    else failed.push(`${batch[j].dest}: ${r.reason.message}`);
  });
}

const dataDir = path.join(root, "src", "data");
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, "catalog.json"), JSON.stringify(catalog, null, 2));
fs.writeFileSync(path.join(dataDir, "store-config.json"), JSON.stringify(storeConfig, null, 2));

console.log(`downloaded ${ok}, skipped ${skip}, failed ${failed.length}`);
failed.forEach((f) => console.log("  FAIL", f));
