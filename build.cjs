const fs=require("fs");
let t=fs.readFileSync("index.tpl","utf8").trim();
for(const [a,b] of Object.entries({mountain:'mountain.webp',ice:'ice.webp',music:'music.mp3'}))t=t.replace('@'+a+'@',fs.readFileSync('assets/'+b).toString('base64'));
t=t.replace('@js@',()=>['forms','shaders','world'].map(f=>fs.readFileSync(f+'.js','utf8').trim()).join('\n'));
fs.writeFileSync('index.html',t);

