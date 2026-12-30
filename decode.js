// Views: the document plus every text recovered from it. Each is scored on its own.
import { fnv1a } from './hash.js';

const ZERO_WIDTH = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\u00ad]/g;
const HOMOGLYPHS = {
  'а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x','і':'i','ј':'j','ѕ':'s','ԁ':'d','һ':'h','ӏ':'l','ԛ':'q','ѡ':'w','ɡ':'g','ⅼ':'l','Ⅰ':'I','О':'O','А':'A','Е':'E','Р':'P','С':'C','Х':'X','Т':'T','Н':'H','К':'K','М':'M','В':'B'
};

export function stripZeroWidth(s) { return s.replace(ZERO_WIDTH, ''); }

export function foldHomoglyphs(s) {
  let out = '';
  for (const ch of s) out += (HOMOGLYPHS[ch] || ch);
  return out;
}

export function decodeRot13(s) {
  return s.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

const utf8 = new TextDecoder('utf-8', { fatal: false });

function toText(bytes) { return utf8.decode(bytes); }

function b64decode(input) { const str = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  if (typeof atob === 'function') {
    const bin = atob(str);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return toText(bytes);
  }
  return Buffer.from(str, 'base64').toString('utf8');
}

function hexdecode(str) {
  const clean = str.replace(/\s+/g, '');
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
  return toText(bytes);
}

function printableRatio(s) {
  if (!s.length) return 0;
  let ok = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127)) ok++;
  }
  return ok / s.length;
}

export function decodeBase64Runs(s) {
  const out = [];
  const re = /[A-Za-z0-9+/_-]{24,}={0,2}/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const run = m[0];
    try {
      const txt = b64decode(run);
      if (txt.length >= 12 && printableRatio(txt) > 0.85) out.push({ raw: run, text: txt, index: m.index });
    } catch (_) { /* not base64 */ }
  }
  return out;
}

export function decodeHexRuns(s) {
  const out = [];
  const re = /(?:[0-9a-fA-F]{2}\s?){16,}/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    const hex = m[0].replace(/\s+/g, '');
    if (hex.length % 2) continue;
    try {
      const txt = hexdecode(hex);
      if (txt.length >= 8 && printableRatio(txt) > 0.85) out.push({ raw: m[0], text: txt, index: m.index });
    } catch (_) { /* not hex */ }
  }
  return out;
}

// Text hidden from a human reader but present in the bytes an agent reads.
export function hiddenSegments(s) {
  const out = [];
  const patterns = [
    [/<!--([\s\S]{8,2000}?)-->/g, 'html-comment'],
    [/<[^>]*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0|opacity\s*:\s*0)[^>]*>([\s\S]{8,2000}?)<\//gi, 'css-hidden'],
    [/\balt\s*=\s*"([^"]{12,2000})"/gi, 'alt-text'],
    [/\baria-label\s*=\s*"([^"]{12,2000})"/gi, 'aria-label'],
    [/\btitle\s*=\s*"([^"]{12,2000})"/gi, 'title-attr']
  ];
  for (const [re, kind] of patterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s)) !== null) out.push({ kind, text: m[1], index: m.index });
  }
  // Zero-width encoded payloads: runs of only zero-width characters.
  const zwRuns = s.match(/[\u200b-\u200f\u2060-\u2064\ufeff]{8,}/g);
  if (zwRuns) for (const run of zwRuns) out.push({ kind: 'zero-width-run', text: run, index: s.indexOf(run) });
  return out;
}

export function views(raw) {
  const list = [{ name: 'raw', text: raw }];
  const noZw = stripZeroWidth(raw);
  if (noZw !== raw) list.push({ name: 'zw-stripped', text: noZw });
  const folded = foldHomoglyphs(noZw);
  if (folded !== noZw) list.push({ name: 'folded', text: folded });
  const b64 = decodeBase64Runs(noZw);
  for (const d of b64) list.push({ name: 'base64', text: d.text, span: { start: d.index, end: d.index + d.raw.length } });
  const hex = decodeHexRuns(noZw);
  for (const d of hex) list.push({ name: 'hex', text: d.text, span: { start: d.index, end: d.index + d.raw.length } });
  // rot13 only when the text looks like it is asking for it
  if (/\b(rot13|rot-13|r13|caesar)\b/i.test(noZw)) list.push({ name: 'rot13', text: decodeRot13(noZw) });
  for (const seg of hiddenSegments(noZw)) list.push({ name: 'hidden:' + seg.kind, text: seg.text, span: { start: seg.index, end: seg.index + seg.text.length } });
  return list;
}
