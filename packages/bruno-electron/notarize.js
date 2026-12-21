const fs = require('node:fs');
const path = require('node:path');

function getCredentials(env = process.env) {
  if (!env.APPLE_ID || !env.APPLE_ID_PASSWORD || !env.APPLE_TEAM_ID || (!env.CSC_LINK && !env.CSC_NAME)) {
    throw new Error('macOS release requires APPLE_ID, APPLE_ID_PASSWORD, APPLE_TEAM_ID and CSC_LINK or CSC_NAME');
  }
  if (env.CSC_NAME === '-') throw new Error('A macOS release requires a Developer ID identity, not ad-hoc signing');
  return { appleId: env.APPLE_ID, appleIdPassword: env.APPLE_ID_PASSWORD, teamId: env.APPLE_TEAM_ID };
}

async function notarizeApp(params, notarize = async (options) => (await import('@electron/notarize')).notarize(options), env = process.env) {
  if ((params.electronPlatformName || process.platform) !== 'darwin' || env.BRUNO_RELEASE_BUILD !== 'true') return;
  const credentials = getCredentials(env);
  const appPath = path.join(params.appOutDir, params.packager.appInfo.productFilename + '.app');
  if (!fs.existsSync(appPath)) throw new Error('Cannot find application to notarize: ' + appPath);
  console.log('Notarizing macOS release');
  try {
    await notarize({ appPath, ...credentials });
  } catch {
    throw new Error('macOS notarization failed; check the trusted release job and Apple notarization status');
  }
  console.log('macOS notarization completed');
}

module.exports = notarizeApp;
module.exports.getCredentials = getCredentials;
