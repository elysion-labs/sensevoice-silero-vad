import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

import yazl from 'yazl';

const root = fileURLToPath(new URL('../', import.meta.url));
const models = ['sensevoice', 'silero-vad'];

async function sha256(filePath) {
  const hash = createHash('sha256');

  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk);
  }

  return hash.digest('hex');
}

async function pack(name, license) {
  const modelDirectory = join(root, 'models', name);
  const files = JSON.parse(await readFile(join(modelDirectory, 'checksums.json'), 'utf8'));
  for (const [filename, expected] of Object.entries(files)) {
    const filePath = join(modelDirectory, filename);
    const file = await stat(filePath);

    if (!file.isFile() || file.size !== expected.size) {
      throw new Error(`${filename} 大小不符，预期 ${expected.size} 字节，实际 ${file.size} 字节`);
    }

    const digest = await sha256(filePath);
    if (digest !== expected.sha256) {
      throw new Error(`${filename} 的 SHA-256 不符，实际为 ${digest}`);
    }

    console.log(`已校验 ${filename} (${file.size} 字节) ${digest}`);
  }

  const { version } = JSON.parse(await readFile(join(modelDirectory, 'package.json'), 'utf8'));
  const outputDirectory = join(root, 'dist');
  const archiveName = `${name}-v${version}.zip`;
  const output = join(outputDirectory, archiveName);
  const temporary = join(outputDirectory, `.${randomUUID()}.zip`);
  const zip = new yazl.ZipFile();
  const entryOptions = { mtime: new Date('2024-07-17T00:00:00Z'), mode: 0o100644 };

  await mkdir(outputDirectory, { recursive: true });
  zip.on('error', error => zip.outputStream.destroy(error));

  try {
    for (const filename of Object.keys(files)) {
      zip.addFile(join(modelDirectory, filename), filename, entryOptions);
    }
    zip.addBuffer(Buffer.from(license), 'LICENSE', entryOptions);

    const write = pipeline(zip.outputStream, createWriteStream(temporary, { flags: 'wx' }));
    zip.end();
    await write;

    const archive = await stat(temporary);
    const digest = await sha256(temporary);
    await writeFile(`${temporary}.sha256`, `${digest}  ${archiveName}\n`);
    await rename(temporary, output);
    await rename(`${temporary}.sha256`, `${output}.sha256`);

    console.log(`已生成 dist/${name}-v${version}.zip (${archive.size} 字节)`);
    console.log(`ZIP SHA-256 ${digest}`);
  } finally {
    await rm(temporary, { force: true });
    await rm(`${temporary}.sha256`, { force: true });
  }
}

try {
  const args = process.argv.slice(2);
  const [target] = args;
  if (args.length > 1 || (target !== undefined && !models.includes(target))) {
    throw new Error('用法：node scripts/pack.mjs [sensevoice | silero-vad]');
  }

  const license = await readFile(join(root, 'LICENSE'), 'utf8');
  const sileroSection = /^Silero VAD \(silero_vad\.onnx\)\r?$/m.exec(license);
  if (!sileroSection) {
    throw new Error('LICENSE 缺少 Silero VAD 分节');
  }

  const licenses = {
    sensevoice: license.slice(0, sileroSection.index),
    'silero-vad': license.slice(sileroSection.index),
  };
  for (const name of target ? [target] : models) {
    await pack(name, licenses[name]);
  }
} catch (error) {
  console.error(`打包失败：${error.message}`);
  process.exitCode = 1;
}
