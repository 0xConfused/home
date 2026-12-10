// SPDX-License-Identifier: AGPL-3.0-or-later

import { CONFUSED_PROPERTIES, SUGGESTED_RESOURCES } from '../data/properties';

export type FavoriteToken = `a:${string}` | `r:${string}`;

export interface FavoritesState {
  tokens: FavoriteToken[];
}

type FavoritesCookieStatus = 'empty' | 'ok' | 'out_of_date';

interface LoadedFavoritesResult {
  state: FavoritesState;
  status: FavoritesCookieStatus;
  cookieVersion: number | null;
}

// Bump this version (1..63) whenever catalog items are added, removed, or reordered
// so persisted bitfields remain aligned with the current site catalog.
export const FAVORITES_COOKIE_VERSION = 2;

const VERSION_BITS = 6;
const MODE_BITS = 1;
const SPARSE_SLOT_BITS = 5;
const HEADER_BITS = VERSION_BITS + MODE_BITS;

const FAVORITES_COOKIE_NAME = '0xconfused_favorites';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

const APP_PREFIX = 'a:';
const RESOURCE_PREFIX = 'r:';

export function makeAppToken(id: string): FavoriteToken {
  return `${APP_PREFIX}${id}`;
}

export function makeResourceToken(url: string): FavoriteToken {
  return `${RESOURCE_PREFIX}${url}`;
}

const VALID_APP_IDS = new Set(CONFUSED_PROPERTIES.map((item) => item.id));
const VALID_RESOURCE_URLS = new Set(SUGGESTED_RESOURCES.map((item) => item.url));

const CATALOG_TOKENS: FavoriteToken[] = [
  ...CONFUSED_PROPERTIES.map((item) => makeAppToken(item.id)),
  ...SUGGESTED_RESOURCES.map((item) => makeResourceToken(item.url)),
];

const TOKEN_TO_BIT_INDEX = new Map<FavoriteToken, number>(
  CATALOG_TOKENS.map((token, index) => [token, index])
);

export function parseFavoriteToken(
  token: string
): { kind: 'app'; id: string } | { kind: 'resource'; url: string } | null {
  if (token.startsWith(APP_PREFIX)) {
    const id = token.slice(APP_PREFIX.length);
    return VALID_APP_IDS.has(id) ? { kind: 'app', id } : null;
  }
  if (token.startsWith(RESOURCE_PREFIX)) {
    const url = token.slice(RESOURCE_PREFIX.length);
    return VALID_RESOURCE_URLS.has(url) ? { kind: 'resource', url } : null;
  }
  return null;
}

export function sanitizeFavoriteTokens(rawEntries: readonly unknown[]): FavoriteToken[] {
  const tokens: FavoriteToken[] = [];
  const seen = new Set<string>();

  for (const entry of rawEntries) {
    if (typeof entry !== 'string') continue;
    const parsed = parseFavoriteToken(entry);
    if (!parsed) continue;

    const normalized: FavoriteToken =
      parsed.kind === 'app' ? makeAppToken(parsed.id) : makeResourceToken(parsed.url);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      tokens.push(normalized);
    }
  }

  return tokens;
}

class BitWriter {
  private bytes: number[] = [];
  private bitLength = 0;

  writeBit(bit: 0 | 1): void {
    const byteIndex = Math.floor(this.bitLength / 8);
    const bitInByte = 7 - (this.bitLength % 8);
    if (byteIndex >= this.bytes.length) {
      this.bytes.push(0);
    }
    if (bit === 1) {
      this.bytes[byteIndex] |= 1 << bitInByte;
    }
    this.bitLength += 1;
  }

  writeUint(value: number, bitCount: number): void {
    for (let i = bitCount - 1; i >= 0; i -= 1) {
      this.writeBit(((value >>> i) & 1) as 0 | 1);
    }
  }

  writeBigUint(value: bigint, bitCount: number): void {
    for (let i = bitCount - 1; i >= 0; i -= 1) {
      this.writeBit(((value >> BigInt(i)) & 1n) === 1n ? 1 : 0);
    }
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.bytes);
  }
}

class BitReader {
  private bitOffset = 0;

  constructor(private readonly bytes: Uint8Array) {}

  get totalBits(): number {
    return this.bytes.length * 8;
  }

  get bitsRead(): number {
    return this.bitOffset;
  }

  get remainingBits(): number {
    return this.totalBits - this.bitOffset;
  }

  readBit(): 0 | 1 | null {
    if (this.bitOffset >= this.totalBits) return null;
    const byteIndex = Math.floor(this.bitOffset / 8);
    const bitInByte = 7 - (this.bitOffset % 8);
    this.bitOffset += 1;
    return ((this.bytes[byteIndex] >> bitInByte) & 1) as 0 | 1;
  }

  readUint(bitCount: number): number | null {
    let value = 0;
    for (let i = 0; i < bitCount; i += 1) {
      const bit = this.readBit();
      if (bit === null) return null;
      value = value * 2 + bit;
    }
    return value;
  }

  readBigUint(bitCount: number): bigint | null {
    let value = 0n;
    for (let i = 0; i < bitCount; i += 1) {
      const bit = this.readBit();
      if (bit === null) return null;
      value = (value << 1n) | BigInt(bit);
    }
    return value;
  }
}

function factorialBigInt(n: number): bigint {
  let result = 1n;
  for (let i = 2; i <= n; i += 1) {
    result *= BigInt(i);
  }
  return result;
}

function getPermutationBitWidth(count: number): number {
  if (count <= 1) return 0;
  let maxVal = factorialBigInt(count) - 1n;
  let bits = 0;
  while (maxVal > 0n) {
    maxVal >>= 1n;
    bits += 1;
  }
  return Math.max(1, bits);
}

function encodePermutationBigInt(
  orderedIndices: readonly number[],
  sortedActive: readonly number[]
): bigint {
  const rankMap = new Map<number, number>(
    sortedActive.map((catalogIdx, rank) => [catalogIdx, rank])
  );
  const count = orderedIndices.length;
  const pool: number[] = Array.from({ length: count }, (_, idx) => idx);
  let value = 0n;

  for (let i = 0; i < count; i += 1) {
    const rank = rankMap.get(orderedIndices[i]) ?? 0;
    const pos = pool.indexOf(rank);
    pool.splice(pos, 1);
    value = value * BigInt(count - i) + BigInt(pos);
  }

  return value;
}

function decodePermutationBigInt(
  encodedValue: bigint,
  sortedActive: readonly number[]
): number[] | null {
  const count = sortedActive.length;
  if (encodedValue < 0n || encodedValue >= factorialBigInt(count)) {
    return null;
  }

  const digits = new Array<number>(count);
  let remaining = encodedValue;

  for (let i = count - 1; i >= 0; i -= 1) {
    const base = BigInt(count - i);
    digits[i] = Number(remaining % base);
    remaining /= base;
  }

  const pool: number[] = Array.from({ length: count }, (_, idx) => idx);
  const result: number[] = [];

  for (let i = 0; i < count; i += 1) {
    const pos = digits[i];
    if (pos < 0 || pos >= pool.length) return null;
    const [rank] = pool.splice(pos, 1);
    result.push(sortedActive[rank]);
  }

  return result;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input) || input.length % 4 === 1) {
    return null;
  }
  const padded =
    input.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((input.length + 3) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function encodeSparseBytes(selectedIndices: readonly number[]): Uint8Array {
  const writer = new BitWriter();
  writer.writeUint(FAVORITES_COOKIE_VERSION, VERSION_BITS);
  writer.writeBit(0);
  for (const idx of selectedIndices) {
    writer.writeUint(idx + 1, SPARSE_SLOT_BITS);
  }
  return writer.toUint8Array();
}

function encodeBitmaskBytes(selectedIndices: readonly number[]): Uint8Array {
  const selectedSet = new Set(selectedIndices);
  const sortedActive = [...selectedIndices].sort((a, b) => a - b);
  const isCustomOrder =
    selectedIndices.length > 1 &&
    selectedIndices.some((idx, pos) => idx !== sortedActive[pos]);

  const writer = new BitWriter();
  writer.writeUint(FAVORITES_COOKIE_VERSION, VERSION_BITS);
  writer.writeBit(1);

  for (let i = 0; i < CATALOG_TOKENS.length; i += 1) {
    writer.writeBit(selectedSet.has(i) ? 1 : 0);
  }

  writer.writeBit(isCustomOrder ? 1 : 0);

  if (isCustomOrder) {
    const permBits = getPermutationBitWidth(sortedActive.length);
    const permValue = encodePermutationBigInt(selectedIndices, sortedActive);
    writer.writeBigUint(permValue, permBits);
  }

  return writer.toUint8Array();
}

function encodeFavoritesCookieValue(tokensInput: readonly FavoriteToken[]): string {
  const tokens = sanitizeFavoriteTokens(tokensInput);
  const selectedIndices: number[] = [];

  for (const token of tokens) {
    const idx = TOKEN_TO_BIT_INDEX.get(token);
    if (idx !== undefined) {
      selectedIndices.push(idx);
    }
  }

  if (selectedIndices.length === 0) {
    return '';
  }

  const sparseBytes = encodeSparseBytes(selectedIndices);
  const bitmaskBytes = encodeBitmaskBytes(selectedIndices);

  const chosen =
    sparseBytes.length <= bitmaskBytes.length ? sparseBytes : bitmaskBytes;
  return bytesToBase64Url(chosen);
}

function decodeFavoritesCookie(raw: string): {
  tokens: FavoriteToken[];
  status: FavoritesCookieStatus;
  cookieVersion: number | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { tokens: [], status: 'empty', cookieVersion: null };
  }

  // Detect legacy "<version>.<payload>" format from earlier catalog encoding
  const legacyPrefixed = trimmed.match(/^([1-9]\d*)\.([A-Za-z0-9_-]+)$/);
  if (legacyPrefixed) {
    return {
      tokens: [],
      status: 'out_of_date',
      cookieVersion: Number(legacyPrefixed[1]),
    };
  }

  // Detect legacy JSON array cookie format
  if (trimmed.startsWith('%5B') || trimmed.startsWith('[')) {
    return { tokens: [], status: 'out_of_date', cookieVersion: null };
  }

  const bytes = base64UrlToBytes(trimmed);
  if (!bytes || bytes.length < 2) {
    return { tokens: [], status: 'out_of_date', cookieVersion: null };
  }

  const reader = new BitReader(bytes);
  const version = reader.readUint(VERSION_BITS);
  if (version === null || version !== FAVORITES_COOKIE_VERSION) {
    return {
      tokens: [],
      status: 'out_of_date',
      cookieVersion: version && version > 0 ? version : null,
    };
  }

  const mode = reader.readBit();
  if (mode === null) {
    return { tokens: [], status: 'out_of_date', cookieVersion: version };
  }

  let orderedIndices: number[] = [];

  if (mode === 0) {
    const seen = new Set<number>();
    while (reader.remainingBits >= SPARSE_SLOT_BITS) {
      const slot = reader.readUint(SPARSE_SLOT_BITS);
      if (slot === null) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }
      if (slot === 0) {
        break;
      }
      const idx = slot - 1;
      if (idx < 0 || idx >= CATALOG_TOKENS.length || seen.has(idx)) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }
      seen.add(idx);
      orderedIndices.push(idx);
    }

    if (orderedIndices.length === 0) {
      return { tokens: [], status: 'out_of_date', cookieVersion: version };
    }

    const expectedBytes = Math.ceil(
      (HEADER_BITS + orderedIndices.length * SPARSE_SLOT_BITS) / 8
    );
    if (bytes.length !== expectedBytes) {
      return { tokens: [], status: 'out_of_date', cookieVersion: version };
    }
  } else {
    const baseBits = HEADER_BITS + CATALOG_TOKENS.length + 1;
    if (bytes.length < Math.ceil(baseBits / 8)) {
      return { tokens: [], status: 'out_of_date', cookieVersion: version };
    }

    const sortedActive: number[] = [];
    for (let i = 0; i < CATALOG_TOKENS.length; i += 1) {
      const bit = reader.readBit();
      if (bit === null) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }
      if (bit === 1) {
        sortedActive.push(i);
      }
    }

    const isCustomOrder = reader.readBit();
    if (isCustomOrder === null || sortedActive.length === 0) {
      return { tokens: [], status: 'out_of_date', cookieVersion: version };
    }

    if (isCustomOrder === 0) {
      if (bytes.length !== Math.ceil(baseBits / 8)) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }
      orderedIndices = sortedActive;
    } else {
      if (sortedActive.length < 2) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }
      const permBits = getPermutationBitWidth(sortedActive.length);
      const expectedTotalBits = baseBits + permBits;
      if (bytes.length !== Math.ceil(expectedTotalBits / 8)) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }

      const permValue = reader.readBigUint(permBits);
      if (permValue === null) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }

      const decodedPerm = decodePermutationBigInt(permValue, sortedActive);
      if (!decodedPerm) {
        return { tokens: [], status: 'out_of_date', cookieVersion: version };
      }
      orderedIndices = decodedPerm;
    }
  }

  while (reader.bitsRead < reader.totalBits) {
    const padBit = reader.readBit();
    if (padBit !== 0) {
      return { tokens: [], status: 'out_of_date', cookieVersion: version };
    }
  }

  return {
    tokens: orderedIndices.map((idx) => CATALOG_TOKENS[idx]),
    status: 'ok',
    cookieVersion: FAVORITES_COOKIE_VERSION,
  };
}

function readCookieRaw(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

export function loadFavoritesFromCookie(): LoadedFavoritesResult {
  const empty: LoadedFavoritesResult = {
    state: { tokens: [] },
    status: 'empty',
    cookieVersion: null,
  };
  const raw = readCookieRaw(FAVORITES_COOKIE_NAME);
  if (!raw) return empty;

  const decoded = decodeFavoritesCookie(raw);
  return {
    state: { tokens: decoded.tokens },
    status: decoded.status,
    cookieVersion: decoded.cookieVersion,
  };
}

function isInEmbeddedFrame(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function saveFavoritesToCookie(state: FavoritesState): void {
  if (typeof document === 'undefined') return;

  const isHttps =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  const secureAttr = isHttps ? '; Secure' : '';
  const embedded = isInEmbeddedFrame();
  const tokens = sanitizeFavoriteTokens(state.tokens);

  if (tokens.length === 0) {
    const expired = 'Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = `${FAVORITES_COOKIE_NAME}=; Path=/; ${expired}; SameSite=Lax${secureAttr}`;
    if (isHttps) {
      document.cookie = `${FAVORITES_COOKIE_NAME}=; Path=/; ${expired}; SameSite=None; Secure`;
      document.cookie = `${FAVORITES_COOKIE_NAME}=; Path=/; ${expired}; SameSite=None; Secure; Partitioned`;
    }
    return;
  }

  const encoded = encodeFavoritesCookieValue(tokens);
  const expiresUtc = new Date(Date.now() + ONE_YEAR_SECONDS * 1000).toUTCString();
  const lifetime = `Max-Age=${ONE_YEAR_SECONDS}; Expires=${expiresUtc}`;

  if (embedded && isHttps) {
    document.cookie = `${FAVORITES_COOKIE_NAME}=${encoded}; Path=/; ${lifetime}; SameSite=None; Secure; Partitioned`;
    if (readCookieRaw(FAVORITES_COOKIE_NAME) === encoded) return;

    document.cookie = `${FAVORITES_COOKIE_NAME}=${encoded}; Path=/; ${lifetime}; SameSite=None; Secure`;
    if (readCookieRaw(FAVORITES_COOKIE_NAME) === encoded) return;
  }

  document.cookie = `${FAVORITES_COOKIE_NAME}=${encoded}; Path=/; ${lifetime}; SameSite=Lax${secureAttr}`;
}
