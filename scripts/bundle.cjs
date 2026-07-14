/**
 * PIMS Build & Package Bundle Script
 * 
 * Compiles the React production bundle and compresses the 'dist/' folder
 * into a 'dist.zip' file, ready to upload to Hostinger public_html.
 * 
 * Usage: node scripts/bundle.cjs
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const zipPath = path.join(rootDir, 'dist.zip');

console.log('Starting production compilation build...');

// 1. Run npm run build
exec('npm run build', { cwd: rootDir }, (err, stdout, stderr) => {
  if (err) {
    console.error('\x1b[31mCompilation failed:\x1b[0m', err.message);
    return;
  }
  console.log(stdout);
  console.log('Compilation completed successfully.');

  // Check if dist folder exists
  if (!fs.existsSync(distDir)) {
    console.error('\x1b[31mError: dist/ directory was not generated.\x1b[0m');
    return;
  }

  // Remove existing dist.zip if it exists
  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
  }

  console.log('Packaging dist/ folder into dist.zip using system tar...');

  // Use system tar command (standard on Windows 10/11 & macOS/Linux)
  // -a compresses automatically based on file extension (.zip)
  exec('tar -a -c -f dist.zip dist', { cwd: rootDir }, (zipErr, zipStdout, zipStderr) => {
    if (zipErr) {
      console.log('\x1b[33mWarning: Native tar zip packaging failed. Trying PowerShell fallback...\x1b[0m');
      
      // PowerShell fallback
      const psCommand = `powershell -Command "Compress-Archive -Path dist\\* -DestinationPath dist.zip -Force"`;
      exec(psCommand, { cwd: rootDir }, (psErr) => {
        if (psErr) {
          console.error('\x1b[31mPowerShell compression failed:\x1b[0m', psErr.message);
          console.log('Please compress the dist/ folder manually to upload it to Hostinger.');
        } else {
          console.log('\x1b[32mSuccess: dist.zip has been created in your project root folder!\x1b[0m');
        }
      });
    } else {
      console.log('\x1b[32mSuccess: dist.zip has been created in your project root folder!\x1b[0m');
    }
  });
});
