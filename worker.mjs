import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== "sw.js")
  .map((f) => f.parentPath.slice(4) + "/" + f.name)
  .map((f) => "." + f);
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(readFileSync("dist/" + file));
writeFileSync(
  "dist/sw.js",
  `
const prefix='fluffy-'+self.registration.scope
const version=prefix+'-${hash.digest("hex").slice(0, 12)}'
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(files)})))
self.onactivate=e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith(prefix+'-')&&n!==version).map(n=>caches.delete(n)))).then(()=>clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(version).then(async c=>await c.match(e.request.mode==='navigate'?'./index.html':e.request)||fetch(e.request)))
}
`,
);
