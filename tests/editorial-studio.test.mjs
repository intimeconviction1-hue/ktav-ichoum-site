import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../redaction.html',import.meta.url),'utf8');
const js=await readFile(new URL('../assets/editorial-studio.js',import.meta.url),'utf8');
const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
test('editorial shell contains no candidate content and requires password',()=>{assert.match(html,/type="password"/);assert.match(html,/id="workspace" hidden/);assert.match(html,/noindex,nofollow/);assert.equal((html.match(/name="check"/g)||[]).length,7);});
test('editorial client does not persist credentials or inject HTML',()=>{assert.doesNotMatch(js,/localStorage|sessionStorage|document\.cookie|innerHTML/);assert.match(js,/Authorization:'Bearer '/);assert.match(js,/cache:'no-store'/);assert.match(js,/publicationAllowed:false/);});
test('editorial workspace security headers',()=>{const h=config.headers.find(x=>x.source==='/redaction').headers;assert.ok(h.some(x=>x.key==='Cache-Control'&&x.value==='private, no-store'));assert.ok(h.some(x=>x.key==='X-Robots-Tag'&&x.value.includes('noindex')));assert.ok(h.some(x=>x.key==='Content-Security-Policy'&&x.value.includes("connect-src 'self'")));});
