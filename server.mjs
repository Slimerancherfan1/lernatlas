import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const nmsDir = path.resolve(__dirname, '../NMS');
const port = Number(process.env.PORT || 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function normalizeName(str) {
  return String(str || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9.]+/g, '');
}

function parseZipCentralDirectory(buf) {
  const minOffset = Math.max(0, buf.length - 65557);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minOffset; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return [];

  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const cdEnd = Math.min(buf.length, cdOffset + cdSize);

  const entries = [];
  let ptr = cdOffset;
  while (ptr + 46 <= cdEnd) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
    const compressionMethod = buf.readUInt16LE(ptr + 10);
    const compressedSize = buf.readUInt32LE(ptr + 20);
    const uncompressedSize = buf.readUInt32LE(ptr + 24);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localHeaderOffset = buf.readUInt32LE(ptr + 42);
    const rawName = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');

    entries.push({
      fileName: rawName,
      baseName: path.basename(rawName),
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function extractZipEntry(buf, entry) {
  const lh = entry.localHeaderOffset;
  if (lh + 30 > buf.length || buf.readUInt32LE(lh) !== 0x04034b50) {
    throw new Error('Ungültiger ZIP-Eintrag');
  }
  const nameLen = buf.readUInt16LE(lh + 26);
  const extraLen = buf.readUInt16LE(lh + 28);
  const dataStart = lh + 30 + nameLen + extraLen;
  const compressedSlice = buf.subarray(dataStart, dataStart + entry.compressedSize);

  if (entry.compressionMethod === 0) {
    return compressedSlice;
  }
  if (entry.compressionMethod === 8) {
    return zlib.inflateRawSync(compressedSlice);
  }
  throw new Error(`Nicht unterstützte ZIP-Kompression: ${entry.compressionMethod}`);
}

function walkNmsDirectory(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, dirent.name);
    if (dirent.isDirectory()) {
      walkNmsDirectory(full, results);
    } else if (dirent.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function collectAvailablePhFiles() {
  const diskFiles = walkNmsDirectory(nmsDir);
  const items = [];

  for (const fullPath of diskFiles) {
    const ext = path.extname(fullPath).toLowerCase();
    const relPath = path.relative(nmsDir, fullPath);
    if (ext === '.zip') {
      try {
        const buf = fs.readFileSync(fullPath);
        const entries = parseZipCentralDirectory(buf);
        for (const entry of entries) {
          if (!entry.fileName.endsWith('/')) {
            items.push({
              name: entry.baseName,
              source: 'zip',
              zipPath: relPath,
              entryName: entry.fileName,
            });
          }
        }
      } catch {
        // skip unreadable zip
      }
    } else {
      items.push({
        name: path.basename(fullPath),
        source: 'disk',
        path: relPath,
      });
    }
  }
  return items;
}

function findAndReadPhFile(requestedName) {
  const cleanName = path.basename(String(requestedName || '').trim());
  if (!cleanName) return null;
  const targetNorm = normalizeName(cleanName);
  const diskFiles = walkNmsDirectory(nmsDir);

  // 1. Prefer direct unzipped files on disk
  for (const fullPath of diskFiles) {
    if (path.extname(fullPath).toLowerCase() === '.zip') continue;
    const base = path.basename(fullPath);
    if (base === cleanName || normalizeName(base) === targetNorm) {
      return { fileName: base, data: fs.readFileSync(fullPath) };
    }
  }

  // 2. Fall back to entries inside .zip archives in ../NMS
  for (const fullPath of diskFiles) {
    if (path.extname(fullPath).toLowerCase() !== '.zip') continue;
    try {
      const buf = fs.readFileSync(fullPath);
      const entries = parseZipCentralDirectory(buf);
      const match = entries.find(
        (e) =>
          !e.fileName.endsWith('/') &&
          (e.baseName === cleanName || normalizeName(e.baseName) === targetNorm)
      );
      if (match) {
        return { fileName: match.baseName, data: extractZipEntry(buf, match) };
      }
    } catch {
      // continue scanning other zips
    }
  }

  return null;
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://localhost:${port}`);
  const urlPath = parsedUrl.pathname;

  if (urlPath === '/api/ph-files') {
    const files = collectAvailablePhFiles();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ available: fs.existsSync(nmsDir), files }));
    return;
  }

  if (urlPath === '/api/ph-file') {
    const requestedName = parsedUrl.searchParams.get('name') || '';
    const resolved = findAndReadPhFile(requestedName);
    if (!resolved) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('PH-Datei lokal nicht gefunden.');
      return;
    }
    const ext = path.extname(resolved.fileName).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(resolved.fileName)}`,
    });
    res.end(resolved.data);
    return;
  }

  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`LernAtlas läuft auf http://localhost:${port}`);
});
