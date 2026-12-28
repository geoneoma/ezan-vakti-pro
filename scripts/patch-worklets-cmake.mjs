import fs from 'node:fs';
import path from 'node:path';

const patches = [
  {
    label: 'expo-modules-core/android/cmake/worklets.cmake',
    filePath: path.join(
      process.cwd(),
      'node_modules',
      'expo-modules-core',
      'android',
      'cmake',
      'worklets.cmake'
    ),
    anchor: 'use_expo_pch(expo-modules-worklets)',
    snippet: `use_expo_pch(expo-modules-worklets)

target_compile_definitions(
  expo-modules-worklets
  PRIVATE
  "WORKLETS_STABLE_API_TARGET=\\"0.15.0\\""
)`,
  },
  {
    label: 'react-native-gesture-handler/android/src/main/jni/CMakeLists.txt',
    filePath: path.join(
      process.cwd(),
      'node_modules',
      'react-native-gesture-handler',
      'android',
      'src',
      'main',
      'jni',
      'CMakeLists.txt'
    ),
    anchor: 'target_compile_definitions(${PACKAGE_NAME} PRIVATE RNGH_USE_WORKLETS=1)',
    snippet: `target_compile_definitions(\${PACKAGE_NAME} PRIVATE RNGH_USE_WORKLETS=1)
  target_compile_definitions(\${PACKAGE_NAME} PRIVATE "WORKLETS_STABLE_API_TARGET=\\"0.15.0\\"")`,
  },
];

for (const patch of patches) {
  if (!fs.existsSync(patch.filePath)) {
    console.log(`[patch-worklets-cmake] ${patch.label} not found, skipping.`);
    continue;
  }

  const content = fs.readFileSync(patch.filePath, 'utf8');
  if (content.includes('WORKLETS_STABLE_API_TARGET')) {
    console.log(`[patch-worklets-cmake] ${patch.label} already patched.`);
    continue;
  }

  if (!content.includes(patch.anchor)) {
    console.error(`[patch-worklets-cmake] Anchor not found in ${patch.label}.`);
    process.exit(1);
  }

  fs.writeFileSync(patch.filePath, content.replace(patch.anchor, patch.snippet), 'utf8');
  console.log(`[patch-worklets-cmake] Patched ${patch.label} successfully.`);
}
