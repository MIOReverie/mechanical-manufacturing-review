const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const dir = process.argv[2];
const read = file => fs.readFileSync(path.join(dir,file),'utf8');
const html = read('index.html').replaceAll('href="#book"', 'href="./book.html"').replace(/\.\/(?:js|css)\/[\w.-]+\.(?:js|css)(?=")/g, file =>
  file + '?v=' + crypto.createHash('sha256').update(read(file)).digest('hex').slice(0,12));
const content = vm.runInNewContext([read('js/chapters.js'),read('js/content.js'),'bookContent()'].join('\n'));
const book = html.replace('<body>', '<body data-start="book">')
  .replace('<title>', '<title>全书通读｜')
  .replace('<section id="home"', '<section hidden id="home"')
  .replace(/<noscript>.*?<\/noscript>/, '')
  .replaceAll('href="./book.html"', 'href="#book"')
  .replace('<section class="view" id="book" hidden></section>', () =>
    '<section class="view" id="book">' + content + '</section>');
if ((book.match(/class="book-part"/g)||[]).length !== 11) throw Error('Missing book chapters');
fs.writeFileSync(path.join(dir,'index.html'),html);
fs.writeFileSync(path.join(dir,'book.html'),book);
