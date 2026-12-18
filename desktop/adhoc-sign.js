// Запускается при сборке, когда программа уже упакована. Без платного сертификата Apple программа для Mac не подписана,
// а Mac на Apple Silicon не запускает такие совсем. Подпись «для себя» это исправляет.
const { execFileSync } = require('child_process');
const path = require('path');
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'darwin') return;
  const app = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.app');
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
};
