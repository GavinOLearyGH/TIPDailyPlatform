// Browser/Node shared deterministic JSON. Consistency hashes, not signatures.
export class ContractError extends Error {
  constructor(code, message) { super(message); this.name = 'ContractError'; this.code = code; }
}
export function requireContract(ok, code, message) {
  if (!ok) throw new ContractError(code, message);
}
const fail = (message) => { throw new ContractError('invalid-json', message); };
const wellFormed = s => !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(s);
export function canonicalJSON(value) {
  const active = new Set();
  function encode(v) {
    if (v === null || typeof v === 'boolean') return JSON.stringify(v);
    if (typeof v === 'string') {
      if (!wellFormed(v)) fail('Unpaired Unicode surrogate');
      return JSON.stringify(v);
    }
    if (typeof v === 'number') {
      if (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v))) fail('Invalid or unsafe number');
      return JSON.stringify(v);
    }
    if (typeof v !== 'object' || active.has(v)) fail('Not an acyclic JSON value');
    active.add(v);
    let result;
    if (Array.isArray(v)) {
      if (Reflect.ownKeys(v).length !== v.length+1 || Object.keys(v).length !== v.length || !Array.from({length:v.length}, (_,i) => Object.hasOwn(v,i) && Object.hasOwn(Object.getOwnPropertyDescriptor(v,i),'value')).every(Boolean)) fail('Sparse or augmented array');
      result = '[' + v.map(encode).join(',') + ']';
    } else {
      if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) fail('Non-JSON object');
      if (Reflect.ownKeys(v).length !== Object.keys(v).length) fail('Non-JSON properties');
      result = '{' + Object.keys(v).sort().map(k => {
        if (!Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),'value')) fail('Accessor property');
        return encode(k) + ':' + encode(v[k]);
      }).join(',') + '}';
    }
    active.delete(v);
    return result;
  }
  return encode(value);
}
// Strict parser detects duplicate keys *before* ordinary JSON parsing loses them.
export function parseContractJSON(text) {
  requireContract(typeof text === 'string', 'invalid-json', 'Expected JSON text');
  let i = 0;
  function whitespace() { while (/[ \t\r\n]/.test(text[i] ?? 'x')) i++; }
  function readString() {
    const start = i++;
    while (i < text.length) {
      const char = text[i++];
      if (char === '\\') i++;
      else if (char === '"') { try { return JSON.parse(text.slice(start,i)); } catch { fail('Invalid string'); } }
    }
    fail('Unterminated string');
  }
  function read(depth = 0) {
    requireContract(depth <= 128, 'invalid-json', 'JSON nesting exceeds 128');
    whitespace();
    if (text[i] === '"') return readString();
    if (text[i] === '{') {
      i++; whitespace(); const obj = Object.create(null);
      if (text[i] === '}') { i++; return obj; }
      while (true) {
        whitespace(); if (text[i] !== '"') fail('Expected object key');
        const key = readString(); if (Object.hasOwn(obj,key)) fail('Duplicate object key: '+key);
        whitespace(); if (text[i++] !== ':') fail('Expected colon');
        obj[key] = read(depth+1); whitespace();
        const delim = text[i++]; if (delim === '}') return obj; if (delim !== ',') fail('Expected comma');
      }
    }
    if (text[i] === '[') {
      i++; whitespace(); const arr = [];
      if (text[i] === ']') { i++; return arr; }
      while (true) {
        arr.push(read(depth+1)); whitespace();
        const delim = text[i++]; if (delim === ']') return arr; if (delim !== ',') fail('Expected comma');
      }
    }
    const match = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(i));
    if (!match) fail('Invalid token');
    i += match[0].length; return JSON.parse(match[0]);
  }
  const result = read(); whitespace(); if (i !== text.length) fail('Trailing characters');
  return JSON.parse(canonicalJSON(result));
}
export const same = (a,b) => canonicalJSON(a) === canonicalJSON(b);
export async function sha256Bytes(bytes) {
  requireContract(bytes instanceof Uint8Array, 'invalid-bytes', 'Expected Uint8Array');
  requireContract(globalThis.crypto?.subtle, 'crypto-unavailable', 'Secure Web Crypto required');
  return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
export const digestJSON = value => sha256Bytes(new TextEncoder().encode(canonicalJSON(value)));
export function frozenJSON(value) {
  const copy = JSON.parse(canonicalJSON(value));
  function freeze(v) { if (v && typeof v === 'object') { Object.values(v).forEach(freeze); Object.freeze(v); } return v; }
  return freeze(copy);
}
