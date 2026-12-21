const tex=String.raw
const expressions={
 '8.20':tex`\dfrac{1}{2+\sqrt{3}}+\dfrac{1}{2-\sqrt{3}}`,
 '8.20.1':tex`\dfrac{1}{6+\sqrt{35}}+\dfrac{1}{6-\sqrt{35}}`,
 '8.16':tex`(\sqrt{15}-2)^2+4\sqrt{15}`,
 '8.16.1':tex`(\sqrt{11}-7)^2+14\sqrt{11}`,
 '8.29':tex`\dfrac{a^{14}\cdot(b^4)^3}{(a\cdot b)^{12}}`,
 '8.29.1':tex`\dfrac{a^{14}\cdot(b^6)^2}{(a\cdot b)^{12}}`
}
function mathHTML(src){
 return katex.renderToString(src.replaceAll('\\frac','\\dfrac'),{output:'mathml',throwOnError:true})
}
function condition(q){
 let t=q.text
 if(expressions[q.id]){
  const lead='Найдите значение выражения '
  t=lead+mathHTML(expressions[q.id])+(t.includes(' при ')?' при '+t.split(' при ')[1]:'.')
 }
 return t.replace(/√(\d+)/g,(_,n)=>mathHTML(tex`\sqrt{${n}}`)).replace(/\\\((.*?)\\\)/g,(_,s)=>mathHTML(s))
}
// Each match is a complete mathematical term in the local solution bank.
function helpHTML(s){
 const term=/(?:ab sin γ|(?:[A-Za-z]+|\d+(?:,\d+)?|√\d+|\([\d+−·]+\)|·)+)\/(?:\([\d+−·/]+\)|√\d+|[A-Za-z]+|\d+)|√(?:\d+|\([\d+]+\))/g
 const atom=x=>x.replace(/^\((.*)\)$/,'$1').replace(/^(\d+)\/(\d+)$/,'\\frac{$1}{$2}').replace(/√(\d+)/g,'\\sqrt{$1}').replaceAll('·','\\cdot ').replaceAll('−','-').replace('sin γ','\\sin\\gamma')
 let out='',i=0
 for(const m of s.matchAll(term)){
  let x=m[0],k=x.indexOf('/')
  out+=esc(s.slice(i,m.index))+mathHTML(k<0?tex`\sqrt{${atom(x.slice(1))}}`:tex`\dfrac{${atom(x.slice(0,k))}}{${atom(x.slice(k+1))}}`)
  i=m.index+x.length
 }
 return out+esc(s.slice(i))
}
