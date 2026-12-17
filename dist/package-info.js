import { readFileSync } from 'node:fs';
// Electron packages dist, data and package.json as sibling uab-* resources.
const prefix = new URL('.', import.meta.url).pathname.endsWith('/uab-dist/') ? 'uab-' : '';
export const dataDirectory = new URL(`../${prefix}data/`, import.meta.url);
const metadata = new URL(`../${prefix}package.json`, import.meta.url);
export const VERSION = JSON.parse(readFileSync(metadata, 'utf8')).version;
//# sourceMappingURL=package-info.js.map