import {readFileSync as read, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const text = path => read(path,'utf8');
const css = text('style.css').replace(/url\('([^']+\.(?:webp|ttf))'\)/g, (_,path) => {
  const mime = path.endsWith('.webp') ? 'image/webp' : 'font/ttf';
  return "url('data:"+mime+";base64,"+read(path).toString('base64')+"')";
});
const source = ['model','engine','app','store','pwa','course'].map(file=>text(file+'.js')).join('\n');
const code = "'use strict';\nconst rawCases="+JSON.stringify(text('cases.txt').replaceAll('\r\n','\n'))+";\n"+source;
new Script(code);
if (/<\/script/i.test(code)) throw Error('Unexpected closing tag');
const licenses = ['ibm-plex-sans','playfair-display'].map(name=>text(name+'.txt')).join('\n');
const page = text('index.template')
  .replace('<!--STYLES-->',()=>'<style>'+css+'</style>')
  .replace('<!--CODE-->',()=>'<script type="text/plain" id="font-licenses">'+licenses+'</script>\n<script>\n'+code+'\n</script>');
const hash=createHash('sha256').update(page);
for(const file of ['manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable.png','sw.template'])hash.update(read(file));
const release=hash.digest('hex').slice(0,16);
const service=text('sw.template').replace('__BUILD_ID__',release);
new Script(service);
writeFileSync('sw.js',service);
writeFileSync('index.html',page.replace('__BUILD_ID__',release));
console.log('PWA',release,Buffer.byteLength(page),'bytes');
