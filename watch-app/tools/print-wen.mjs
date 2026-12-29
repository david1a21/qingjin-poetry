import w1 from '../src/common/data-wen1.js';import w2 from '../src/common/data-wen2.js'
import { splitSentences } from '../src/common/poem.js'
const all=[].concat(w1,w2)
for(const p of all){const ss=splitSentences(p.o);console.log('### '+p.id+' ('+ss.length+')');ss.forEach((s,i)=>console.log((i+1)+'. '+s))}
