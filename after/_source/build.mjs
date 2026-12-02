import { build } from "esbuild"
import { createHash } from "node:crypto"
import { createRequire } from "node:module"
import { readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const source = path.dirname(fileURLToPath(import.meta.url))
const output = path.dirname(source)
const repository = path.dirname(output)
const hash = bytes => createHash("sha256").update(bytes).digest("hex")
const components = ["WorthTheJourneyNav.tsx", "WorthTheJourneyHero.tsx", "WorthTheJourneyPage.tsx"]
const existing = new Map()
for (const name of (await readdir(path.join(repository, "assets"))).sort()) {
    const filename = path.join(repository, "assets", name)
    existing.set(hash(await readFile(filename)), "../assets/" + name)
}
const assets = new Map()
const transformed = new Map()
await mkdir(path.join(output, "assets"), { recursive: true })
await mkdir(path.join(source, ".build"), { recursive: true })
for (const name of components) {
    let code = await readFile(path.join(source, name), "utf8")
    const matches = [...code.matchAll(/data:((?:image|font)\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)/g)]
    for (const [uri, mime, data] of matches) {
        const bytes = Buffer.from(data, "base64")
        const digest = hash(bytes)
        if (!assets.has(digest)) {
            const extension = mime.startsWith("font/") ? "woff2" : bytes.subarray(0, 4).toString() === "RIFF" ? "webp" : "png"
            const url = existing.get(digest) ?? "./assets/" + digest.slice(0, 16) + "." + extension
            assets.set(digest, { sha256: digest, mime, bytes: bytes.length, url, reused: existing.has(digest) })
            if (!existing.has(digest)) await writeFile(path.join(output, url), bytes)
        }
        code = code.replaceAll(uri, assets.get(digest).url)
    }
    // React 18 escapes style text children during SSR. Keep exactly the same CSS,
    // emitted as a raw stylesheet so the server and hydrated styles are identical.
    code = code.replace(/<style>\{(CSS|FOOTER_CSS)\}<\/style>/g, '<style dangerouslySetInnerHTML={{ __html: $1 }} />')
    transformed.set(path.join(source, name), code)
}
const plugin = {
    name: "local-approved-assets",
    setup(builder) {
        builder.onLoad({ filter: /WorthTheJourney(?:Nav|Hero|Page)\.tsx$/ }, async args => ({
            contents: transformed.get(args.path), loader: "tsx", resolveDir: source,
        }))
    },
}
const shared = {
    absWorkingDir: source, bundle: true, plugins: [plugin], logLevel: "warning",
    define: { "process.env.NODE_ENV": '"production"' },
}
const client = await build({ ...shared, entryPoints: ["client.tsx"], platform: "browser", target: "es2020", minify: true, write: false })
const app = client.outputFiles[0].contents
const appName = "app-" + hash(app).slice(0, 16) + ".js"
await writeFile(path.join(output, "assets", appName), app)
await build({ ...shared, entryPoints: ["render.tsx"], platform: "node", format: "cjs", outfile: path.join(source, ".build", "render.cjs") })
const require = createRequire(import.meta.url)
const { render } = require(path.join(source, ".build", "render.cjs"))
const list = [...assets.values()]
const preload = list.filter(asset => asset.mime.startsWith("font/")).map(asset =>
    `<link rel="preload" href="${asset.url}" as="font" type="font/woff2" crossorigin>`).join("\n")
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Worth The Journey — After case study</title>
<link rel="canonical" href="https://cases.ctrlseq.com/after/">
<link rel="icon" href="data:,">
${preload}
<style>body{margin:0;font-size:12px}#after-root{width:100%}</style>
<script defer src="./assets/${appName}"></script>
</head>
<body><div id="after-root">${render()}</div></body>
</html>
`
await writeFile(path.join(output, "index.html"), html)
await writeFile(path.join(source, "assets-manifest.json"), JSON.stringify({
    components: await Promise.all(components.map(async name => ({ name, sha256: hash(await readFile(path.join(source, name))) }))),
    runtime: { react: "18.3.1", reactDom: "18.3.1", file: "./assets/" + appName, sha256: hash(app) },
    assets: list,
}, null, 2) + "\n")
// Only prune obsolete generated JS; existing Before files are never written.
for (const name of await readdir(path.join(output, "assets"))) {
    if (/^app-[a-f0-9]{16}\.js$/.test(name) && name !== appName) await rm(path.join(output, "assets", name))
}
console.log(`Built /after/: ${list.filter(asset => asset.reused).length} existing images reused, ${list.filter(asset => !asset.reused).length} local fonts, bundled React, no CDN dependencies.`)
