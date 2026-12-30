// Build: the game code and CSS go inline into index.html. Sounds, images and videos are written to assets/ next to it
// (so index.html stays small enough to upload to GitHub, which rejects single files over 25 MB).
import * as esbuild from 'esbuild';
import fs from 'fs';

await esbuild.build({
  entryPoints: ['main.js'],
  bundle: true,
  minify: !process.env.PR_NOMIN,
  format: 'iife',
  platform: 'browser',
  loader: { '.png': 'dataurl'   /* v94: built in, so the characters also show when index.html is opened from a folder */, '.jpg': 'dataurl', '.mp3': 'file', '.mp4': 'file' },
  outdir: 'dist',
  entryNames: '_game',
  assetNames: '[name]',
  write: true,
  target: 'es2020',
  define: { __DEV__: process.env.PR_DEV ? 'true' : 'false' },
  logLevel: 'warning'
});
const js = fs.readFileSync('dist/_game.js', 'utf8').replace(/<\/script>/g, '<\\/script>');
fs.unlinkSync('dist/_game.js');
const css = fs.readFileSync('style.css', 'utf8') + fs.readFileSync('ui.css', 'utf8').replace('/*INTER*/', () => fs.readFileSync('fonts/inter.woff2').toString('base64')).replace('/*VT323*/', () => fs.readFileSync('fonts/vt323.woff2').toString('base64')).replace('/*LONDRINA*/', () => fs.readFileSync('fonts/londrina900.woff2').toString('base64')).replace('/*MALI*/', () => fs.readFileSync('fonts/mali700.woff2').toString('base64'));   // ui.css: the shared look, and the typeface
let html = fs.readFileSync('template.html', 'utf8');
html = html.replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.writeFileSync('dist/index.html', html);
console.log('Built index.html (' + (html.length / 1024 / 1024).toFixed(2) + ' MB), assets next to it');
