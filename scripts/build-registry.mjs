#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PLUGINS_DIR = path.join(ROOT, 'plugins');
const REGISTRY_PATH = path.join(ROOT, 'melune-registry.json');
const DESKTOP_REGISTRY_PATH = path.join(ROOT, 'melune-desktop-registry.json');
const RAW_BASE = 'https://raw.githubusercontent.com/xhd796626-cloud/music-ext-lab/main';
const checkOnly = process.argv.includes('--check');

function sha256Utf8(content) {
  return crypto.createHash('sha256').update(Buffer.from(content, 'utf8')).digest('hex').toLowerCase();
}

function checkLegacyWebViewSyntax(pluginId, code) {
  const errors = [];
  try {
    // eslint-disable-next-line no-new-func
    new Function(code);
  } catch (err) {
    errors.push(`SyntaxError: ${err && err.message ? err.message : String(err)}`);
  }
  const stripped = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
  if (/\?\.(?!\d)/.test(stripped)) {
    errors.push('Contains ES2020 optional chaining (?.) incompatible with Android 6-10 WebView');
  }
  if (/\?\?/.test(stripped)) {
    errors.push('Contains ES2020 nullish coalescing (??) incompatible with Android 6-10 WebView');
  }
  if (/\\p\{[^}]+\}/i.test(code)) {
    errors.push('Contains ES2018 Unicode property regex (\\p{...}) incompatible with Chrome < 64');
  }
  if (errors.length) {
    throw new Error(`[LEGACY SYNTAX GUARD FAILED] ${pluginId}:\n  - ${errors.join('\n  - ')}`);
  }
}

const dirs = fs
  .readdirSync(PLUGINS_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const plugins = [];
let hasMismatch = false;

for (const dir of dirs) {
  const pluginDir = path.join(PLUGINS_DIR, dir);
  const manifestPath = path.join(pluginDir, 'melune-plugin.json');
  if (!fs.existsSync(manifestPath)) continue;

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const entry = manifest.entry || 'index.js';
  const entryPath = path.join(pluginDir, entry);
  if (!fs.existsSync(entryPath)) {
    throw new Error(`Missing entry file for ${dir}: ${entryPath}`);
  }

  const code = fs.readFileSync(entryPath, 'utf8');
  checkLegacyWebViewSyntax(manifest.id || dir, code);
  const digest = sha256Utf8(code);

  if (manifest.sha256 !== digest) {
    if (checkOnly) {
      console.error(`[SHA MISMATCH] ${manifest.id}: manifest=${manifest.sha256} actual=${digest}`);
      hasMismatch = true;
    } else {
      manifest.sha256 = digest;
      fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    }
  }

  plugins.push({
    ...manifest,
    sha256: digest,
    downloadUrl: `${RAW_BASE}/plugins/${dir}/${entry}`,
  });
}

// Keep melune-omni-sources #1 and melune-lx-source-adapter #2
plugins.sort((a, b) => {
  const rank = (id) => (id === 'melune-omni-sources' ? 0 : id === 'melune-lx-source-adapter' ? 1 : 2);
  const diff = rank(a.id) - rank(b.id);
  if (diff !== 0) return diff;
  return a.id.localeCompare(b.id);
});

const registry = {
  protocol: 'melune-registry/v1',
  id: 'xhd796626-cloud-music-ext-lab',
  name: 'Music Ext Lab · 社区实验扩展源',
  maintainer: 'xhd796626-cloud',
  description: '个人维护的第三方实验扩展源（melune-ext/v1），附带 SHA-256 强制校验与 ES2019 兼容门禁，仅供学习与测试使用。',
  homepage: 'https://github.com/xhd796626-cloud/music-ext-lab',
  updatedAt: new Date().toISOString().slice(0, 10),
  plugins,
};

const desktopPlugins = plugins.filter(
  (p) => !Array.isArray(p.platforms) || p.platforms.includes('desktop'),
);

const desktopRegistry = {
  protocol: 'melune-registry/v1',
  id: 'xhd796626-cloud-music-ext-lab-desktop',
  name: 'Music Ext Lab · 桌面端实验扩展源',
  maintainer: 'xhd796626-cloud',
  description: '面向桌面端客户端的第三方实验扩展源（melune-ext/v1），含全部兼容桌面端的扩展与 SHA-256 校验。',
  homepage: 'https://github.com/xhd796626-cloud/music-ext-lab',
  updatedAt: new Date().toISOString().slice(0, 10),
  plugins: desktopPlugins,
};

const serialized = `${JSON.stringify(registry, null, 2)}\n`;
const serializedDesktop = `${JSON.stringify(desktopRegistry, null, 2)}\n`;

if (checkOnly) {
  const existing = fs.existsSync(REGISTRY_PATH) ? fs.readFileSync(REGISTRY_PATH, 'utf8') : '';
  const parsedExisting = existing ? JSON.parse(existing) : null;
  if (!parsedExisting || JSON.stringify(parsedExisting.plugins) !== JSON.stringify(registry.plugins)) {
    console.error('[REGISTRY MISMATCH] melune-registry.json is out of sync');
    hasMismatch = true;
  }
  const existingDesktop = fs.existsSync(DESKTOP_REGISTRY_PATH) ? fs.readFileSync(DESKTOP_REGISTRY_PATH, 'utf8') : '';
  const parsedDesktop = existingDesktop ? JSON.parse(existingDesktop) : null;
  if (!parsedDesktop || JSON.stringify(parsedDesktop.plugins) !== JSON.stringify(desktopRegistry.plugins)) {
    console.error('[REGISTRY MISMATCH] melune-desktop-registry.json is out of sync');
    hasMismatch = true;
  }
  if (hasMismatch) process.exit(1);
  console.log(`Verified ${plugins.length} mobile/all & ${desktopPlugins.length} desktop melune-ext/v1 plugin(s) cleanly.`);
} else {
  fs.writeFileSync(REGISTRY_PATH, serialized, 'utf8');
  fs.writeFileSync(DESKTOP_REGISTRY_PATH, serializedDesktop, 'utf8');
  console.log(`Built melune-registry.json (${plugins.length}) & melune-desktop-registry.json (${desktopPlugins.length}).`);
}
