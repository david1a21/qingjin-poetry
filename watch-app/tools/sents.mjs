import g1 from '../src/common/data-g1.js';import g2 from '../src/common/data-g2.js';import x1 from '../src/common/data-x1.js';import x2 from '../src/common/data-x2.js';import x3a from '../src/common/data-x3a.js';import x3b from '../src/common/data-x3b.js';import kb from '../src/common/data-kb.js';import w1 from '../src/common/data-wen1.js';import w2 from '../src/common/data-wen2.js'
const all=[].concat(g1,g2,x1,x2,x3a,x3b,kb,w1,w2)
export function splitSents(paras){const s=paras.join('').replace(/\|/g,'');const out=[];let cur='';for(let i=0;i<s.length;i++){const ch=s.charAt(i);if(ch==='\n'||ch===' '){continue}cur+=ch;if('。！？；'.indexOf(ch)>=0){out.push(cur);cur=''}}if(cur.trim())out.push(cur);return out}
const args=process.argv.slice(2)
for(const id of args){const p=all.find(x=>x.id===id);const ss=splitSents(p.o);console.log('\n### '+id+' ('+ss.length+')');ss.forEach((s,i)=>console.log((i+1)+'. '+s))}
