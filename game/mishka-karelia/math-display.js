/* UROCK: presentation-only typesetting of the approved plain-text bank.
 * Native MathML is rendered offline without CDN, eval or rewriting bank data.
 * The original expression is retained in aria-label/data-source. */
(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag=(n,v,attrs='')=>'<'+n+attrs+'>'+v+'</'+n+'>';
const mn=s=>tag('mn',esc(s)),mi=(s,normal=false)=>tag('mi',esc(s),normal?' mathvariant="normal"':''),mo=s=>tag('mo',esc(s));
const mrow=v=>tag('mrow',v);
const SUP=Object.freeze({'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'−','ⁿ':'n','ˣ':'x','ᵏ':'k','ᵗ':'t','ᵃ':'a','ᵇ':'b'});
const SUB=Object.freeze({'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','ₐ':'a','ₑ':'e','ₓ':'x','ₙ':'n','ₖ':'k','₊':'+','₋':'−'});
const supRE=/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣᵏᵗᵃᵇ]+$/u,subRE=/^[₀₁₂₃₄₅₆₇₈₉ₐₑₓₙₖ₊₋]+$/u;
const functions=/^(?:sin|cos|tg|ctg|log|ln)$/;
const numRE=/^\d+(?:,\d+)?$/;
const relations=new Set(['=','<','>','≤','≥','≠','≈','⇒','→','∈','∪','∥','⟂']);
const barriers=new Set(['+','−','-','±',...relations,',',';',':','…']);
const matches=/S[цк]|P\(ничья\)|(?:sin|cos|ctg|tg|log|ln)|\d+(?:,\d+)?|[A-Z]{2,}|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣᵏᵗᵃᵇ]+|[₀₁₂₃₄₅₆₇₈₉ₐₑₓₙₖ₊₋]+|[^\s]/gu;
const isAtom=t=>!!t&&!barriers.has(t)&&!['/','·','×','*','^','_',')',']','|','‖','°','′'].includes(t);
const node=(html,inner=null,group=false)=>({html,inner,group});
const tokenNode=t=>node(numRE.test(t)?mn(t):/^[A-Za-zα-ωΑ-Ωλπ]+$/u.test(t)?mi(t,functions.test(t)):mo(t));
function scriptText(str,map){
 const plain=Array.from(str,ch=>map[ch]??ch).join('');
 return mrow((plain.match(/\d+|[^\d]/gu)||[]).map(s=>/^\d+$/.test(s)?mn(s):/[a-z]/i.test(s)?mi(s):mo(s)).join(''));
}
function content(a){return a?.group?a.inner:a?.html??mrow('')}
function product(parts){
 // A slash binds a full preceding product and the following juxtaposed
 // denominator. Explicit grouping, plus/minus and relations delimit it.
 let left=[];
 for(let i=0;i<parts.length;i++){
  const p=parts[i];
  if(p.op!=='/'||!left.length){left.push(p);continue}
  let right=[];
  while(i+1<parts.length&&!parts[i+1].op){right.push(parts[++i]);}
  if(!right.length){left.push(p);continue}
  const join=a=>a.length===1?content(a[0]):mrow(a.map(e=>e.html).join(''));
  left=[node(tag('mfrac',join(left)+join(right)))];
 }
 return mrow(left.map(e=>e.html).join(''));
}
function renderExpression(source){
 const tokens=source.match(matches)||[];let k=0;
 function row(stop=[]){
  let out=[],part=[];
  const flush=()=>{if(part.length){out.push(product(part));part=[]}};
  while(k<tokens.length&&!stop.includes(tokens[k])){
   let t=tokens[k];
   if(barriers.has(t)||t===')'||t===']'){flush();out.push(mo(t));k++;continue}
   if(['/','·','×','*'].includes(t)){part.push({html:mo(t),op:t});k++;continue}
   // Unmatched pipes are represented literally, rather than inventing bounds.
   if(t==='|'||t==='‖'){part.push(primary());continue}
   const at=k;part.push(unit());if(k===at)k++;
  }
  flush();return mrow(out.join(''));
 }
 function primary(){
  const t=tokens[k++];
  if(t===undefined)return node(mrow(''));
  if(t==='('||t==='['||t==='|'||t==='‖'){
   let stops=t==='('||t==='['?[')',']']:[t],body=row(stops),end=stops.includes(tokens[k])?tokens[k++]:null;
   return node(mrow(mo(t)+body+(end?mo(end):'')),body,t==='('&&end===')');
  }
  if(t==='√'||t==='∛'||t==='∜'){
   let rad=isAtom(tokens[k])||['|','‖'].includes(tokens[k])?unit():node(mrow(''));
   return node(t==='√'?tag('msqrt',content(rad)):tag('mroot',content(rad)+mn(t==='∛'?'3':'4')));
  }
  if(t==='Sц'||t==='Sк')return node(tag('msub',mi('S')+mi(t[1],true)));
  if(t==='P(ничья)')return node(mrow(mi('P')+mo('(')+tag('mtext','ничья')+mo(')')));
  if(functions.test(t)){
   let name=scripts(node(mi(t,true)));
   // Group the function argument in the denominator of e.g. 25/cos²x.
   // Its argument is kept juxtaposed (no added parentheses).
   const args=[];
   if(isAtom(tokens[k])&&!functions.test(tokens[k])&&!supRE.test(tokens[k])&&!subRE.test(tokens[k])){
    const start=tokens[k];args.push(unit());
    if(numRE.test(start)&&/^[α-ωΑ-Ωa-z]$/u.test(tokens[k]||''))args.push(unit());
   }
   return node(mrow(name.html+args.map(e=>e.html).join('')));
  }
  if(supRE.test(t)||subRE.test(t))return node(mo(t));
  return tokenNode(t);
 }
 function scripts(base){
  let sub=null,sup=null;
  while(k<tokens.length){
   const t=tokens[k];
   if(supRE.test(t)){k++;sup=scriptText(t,SUP);continue}
   if(subRE.test(t)){k++;sub=scriptText(t,SUB);continue}
   if(t==='^'||t==='_'){
    k++;
    if(k>=tokens.length){base=node(mrow(base.html+mo(t)));break}
    const v=content(primary());
    if(t==='^')sup=v;else sub=v;continue
   }
   if(t==='′'||t==='°'){
    k++;
    if(t==='′')base=node(mrow(base.html+mo(t)));
    else base=node(mrow(base.html+mo(t)));
    continue
   }
   break
  }
  if(sub&&sup)return node(tag('msubsup',base.html+sub+sup));
  if(sub)return node(tag('msub',base.html+sub));
  if(sup)return node(tag('msup',base.html+sup));
  return base;
 }
 function unit(){return scripts(primary())}
 return row();
}
// The source bank separates prose from formulae with Russian words. Preserve
// all such text and punctuation, including decimal commas and interval ends.
const runRE=/(?:S[цк]|P\(ничья\)|[A-Za-z0-9α-ωΑ-Ω⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣᵏᵗᵃᵇ₀₁₂₃₄₅₆₇₈₉ₐₑₓₙₖ₊₋√∛∜∞°′=<>≤≥≠≈+−\-±·×*\/^_()[\]{}|‖∈∪∥⟂⇒→…;:, ])+/gu;
function formatFormula(s){
 return '<span class="formula-inline">'+tag('math',renderExpression(s),' xmlns="http://www.w3.org/1998/Math/MathML" display="inline" displaystyle="true" class="urock-math" aria-label="'+esc(s)+'" data-source="'+esc(s)+'"')+'</span>';
}
function mathChunk(chunk){
 const original=chunk.trim();
 if(!original||!/[A-Za-zα-ωΑ-Ω0-9√∛∜∞]/u.test(original)||!/[A-Za-zα-ωΑ-Ω√∛∜∞⁰¹²³⁴⁵⁶⁷⁸⁹ⁿˣᵏ₀-₉=<>≤≥≠≈+−±·×*\/^_()[\]|‖∈∪∥⟂⇒→°′]/u.test(original))return esc(chunk);
 const left=chunk.match(/^[\s,:;]+/)?.[0]||'',right=chunk.match(/[\s,:;]+$/)?.[0]||'';
 const s=chunk.slice(left.length,chunk.length-right.length);
 if(!s)return esc(chunk);
 try{
  // Break long chains at logical separators, not inside roots or fractions.
  // This keeps mathematical notation legible on a phone, without clipping.
  let parts=[],depth=0,from=0;
  for(let i=0;i<s.length;i++){
   const ch=s[i];
   if(ch==='('||ch==='[')depth++;
   if(ch===')'||ch===']')depth=Math.max(0,depth-1);
   if(depth===0&&((ch===','||ch===';')&&s[i+1]===' '||ch==='⇒'||ch==='='&&s.length>42&&i-from>15)){
    const end=ch==='='||ch==='⇒'?i:i+1;
    const piece=s.slice(from,end);
    if(piece.trim())parts.push(formatFormula(piece.trimEnd())+esc(piece.slice(piece.trimEnd().length)));
    if(ch==='='||ch==='⇒')parts.push(formatFormula(ch)+'<wbr>');
    else parts.push('<wbr>');
    from=i+1;
    while(s[from]===' '){parts.push(' ');from++;}
   }
  }
  if(from<s.length)parts.push(formatFormula(s.slice(from)));
  return esc(left)+parts.join('')+esc(right);
 }catch(e){return esc(chunk)}
}
function formatMath(text){let out='',last=0;for(const m of String(text??'').matchAll(runRE)){out+=esc(String(text??'').slice(last,m.index))+mathChunk(m[0]);last=m.index+m[0].length}return out+esc(String(text??'').slice(last))}
root.KareliaMath={format:formatMath,expression:renderExpression};
if(typeof module!=='undefined'&&module.exports)module.exports=root.KareliaMath;
})(typeof window!=='undefined'?window:globalThis);
