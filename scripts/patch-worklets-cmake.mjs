import fs from 'node:fs';
import path from 'node:path';

const targetPath = path.join(
  process.cwd(),
  'node_modules',
  'expo-modules-core',
  'android',
  'cmake',
  'worklets.cmake'
);

if (!fs.existsSync(targetPath)) {
  console.log('[patch-worklets-cmake] worklets.cmake not found, skipping.');
  process.exit(0);
}

const content = fs.readFileSync(targetPath, 'utf8');

if (content.includes('WORKLETS_STABLE_API_TARGET')) {
  console.log('[patch-worklets-cmake] Already patched.');
  process.exit(0);
}

const anchor = 'use_expo_pch(expo-modules-worklets)';
if (!content.includes(anchor)) {
  console.error('[patch-worklets-cmake] Could not find anchor line in worklets.cmake.');
  process.exit(1);
}

const snippet = `${anchor}

target_compile_definitions(
  expo-modules-worklets
  PRIVATE
  "WORKLETS_STABLE_API_TARGET=\\"0.15.0\\""
)`;

const updated = content.replace(anchor, snippet);
fs.writeFileSync(targetPath, updated, 'utf8');
console.log('[patch-worklets-cmake] Patched worklets.cmake successfully.');
