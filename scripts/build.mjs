import { build } from 'esbuild';
await build({entryPoints:['src/vinyl.jsx'],outfile:'dist/scene.js',bundle:true,minify:true,format:'esm',target:'es2020',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},legalComments:'linked'});
