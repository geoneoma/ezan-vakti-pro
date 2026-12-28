const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Ensures the Android release APK is signed with debug keystore when no
 * custom release keystore env vars are supplied (so GitHub Actions produces
 * a directly installable personal-use APK).
 */
function withReleaseSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    const releaseBlockPattern = /(release\s*\{[\s\S]*?signingConfig\s+)signingConfigs\.debug/;
    if (!releaseBlockPattern.test(contents)) {
      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{)/,
        `$1\n            signingConfig signingConfigs.debug`
      );
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = withReleaseSigning;
