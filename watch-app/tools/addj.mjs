import fs from 'fs';import g1 from '../src/common/data-g1.js';import g2 from '../src/common/data-g2.js';import x1 from '../src/common/data-x1.js';import x2 from '../src/common/data-x2.js';import x3a from '../src/common/data-x3a.js';import x3b from '../src/common/data-x3b.js';import kb from '../src/common/data-kb.js';import w1 from '../src/common/data-wen1.js';import w2 from '../src/common/data-wen2.js'
function splitSents(paras){const s0=paras.join('').replace(/\|/g,'');const out=[];let cur='';for(let i=0;i<s0.length;i++){const ch=s0.charAt(i);if(ch==='\n'||ch===' '){continue}cur+=ch;if('。！？；'.indexOf(ch)>=0){out.push(cur);cur=''}}if(cur.trim())out.push(cur);return out}
const all=[].concat(g1,g2,x1,x2,x3a,x3b,kb,w1,w2)
const path=new URL('../src/common/j-src.json',import.meta.url)
let db=fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):{}
const inp=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
let ok=true
for(const [id,arr] of Object.entries(inp)){const p=all.find(x=>x.id===id);if(!p){console.log('NO POEM',id);ok=false;continue}const n=splitSents(p.o).length;if(arr.length!==n){console.log('LEN MISMATCH',id,'need',n,'got',arr.length);ok=false}db[id]=arr}
fs.writeFileSync(path,JSON.stringify(db))
console.log('saved',Object.keys(db).length,'poems')
process.exit(ok?0:1)
