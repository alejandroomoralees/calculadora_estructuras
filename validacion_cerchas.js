"use strict";
// Validación del módulo de cerchas frente a soluciones de referencia (método de los nudos,
// compatibilidad en casos hiperestáticos y trabajos virtuales para desplazamientos).
// Se carga solo al abrir cerchas.html?validar y usa el solver real de la página. Funciona sin internet.
// También comprueba el procedimiento paso a paso: en los casos de referencia, con todas las incógnitas que se pueden
// elegir, y aparte en los ejercicios de clase, que son los mismos ejemplos precargados de la página.
//
// Convenios: ejes x a la derecha e y hacia arriba; cargas y reacciones positivas en +x / +y;
// axil positivo = tracción; desplazamientos en mm, positivos en +x / +y.
(function(){
 const E=210,A=0.001,EA=E*1e6*A; // 210 000 kN
 const bar=(id,ni,nj,e,a)=>({id,ni,nj,E:e||E,A:a||A});
 const cases=[
  {n:"Dos barras simétricas sobre dos apoyos fijos (isostática con 4 reacciones), P = 100 kN",
   nodes:[[1,0,0],[2,8,0],[3,4,3]],bars:[bar(1,1,3),bar(2,2,3)],sup:[[1,"XY"],[2,"XY"]],loads:[[3,0,-100]],
   N:[[1,-250/3],[2,-250/3]],R:[[1,200/3,50],[2,-200/3,50]],U:[[3,0,-100*5/(2*EA*0.36)*1e3]],cls:["Isostática"]},
  {n:"Ménsula de dos barras (tirante + puntal), P = 30 kN",
   nodes:[[1,0,0],[2,0,3],[3,4,0]],bars:[bar(1,1,3),bar(2,2,3)],sup:[[1,"XY"],[2,"XY"]],loads:[[3,0,-30]],
   N:[[1,-40],[2,50]],R:[[1,40,0],[2,-40,30]],
   U:[[3,-40*4/EA*1e3,-(50*(5/3)*5+40*(4/3)*4)/EA*1e3]],cls:["Isostática"]},
  {n:"Cercha de ejemplo (6 nudos, 9 barras), método de los nudos",
   nodes:[[1,0,0],[2,4,0],[3,8,0],[4,12,0],[5,4,3],[6,8,3]],
   bars:[bar(1,1,2),bar(2,2,3),bar(3,3,4),bar(4,1,5),bar(5,5,6),bar(6,6,4),bar(7,2,5),bar(8,3,6),bar(9,2,6)],
   sup:[[1,"XY"],[4,"Y"]],loads:[[2,0,-60],[5,15,-30]],
   N:[[1,90],[2,45],[3,45],[4,-93.75],[5,-90],[6,-56.25],[7,26.25],[8,0],[9,56.25]],
   R:[[1,-15,56.25],[4,0,33.75]],cls:["Isostática"]},
  {n:"Triángulo simple, apoyo fijo + deslizante, carga en el vértice",
   nodes:[[1,0,0],[2,6,0],[3,3,4]],bars:[bar(1,1,2),bar(2,1,3),bar(3,2,3)],sup:[[1,"XY"],[2,"Y"]],loads:[[3,0,-80]],
   N:[[1,30],[2,-50],[3,-50]],R:[[1,0,40],[2,0,40]],cls:["Isostática"]},
  {n:"Tres barras concurrentes (hiperestática interna, grado 1), P = 100 kN",
   nodes:[[1,-4,3],[2,0,3],[3,4,3],[4,0,0]],bars:[bar(1,1,4),bar(2,2,4),bar(3,3,4)],
   sup:[[1,"XY"],[2,"XY"],[3,"XY"]],loads:[[4,0,-100]],
   N:[[1,0.36*100/1.432],[2,100/1.432],[3,0.36*100/1.432]],U:[[4,0,-(100/1.432)*3/EA*1e3]],cls:["Hiperestática","grado 1"]},
  {n:"Barra entre dos apoyos fijos con carga axial intermedia (grado 1)",
   nodes:[[1,0,0],[2,2,0],[3,6,0]],bars:[bar(1,1,2),bar(2,2,3)],sup:[[1,"XY"],[2,"Y"],[3,"XY"]],loads:[[2,60,0]],
   N:[[1,40],[2,-20]],R:[[1,-40,0],[3,-20,0]],U:[[2,60/(0.75*EA)*1e3,0]],cls:["Hiperestática","grado 1"]},
  {n:"Rigideces distintas: tres barras concurrentes con EA diferente",
   nodes:[[1,-4,3],[2,0,3],[3,4,3],[4,0,0]],bars:[bar(1,1,4),bar(2,2,4,210,0.002),bar(3,3,4)],
   sup:[[1,"XY"],[2,"XY"],[3,"XY"]],loads:[[4,0,-100]],
   // Compatibilidad: δ = N_c·3/(2EA) y N_s = 0,36·N_c/2 (cos²α·k_s/k_c con k_c doble); 2·0,6·N_s + N_c = 100
   N:[[1,0.18*100/1.216],[2,100/1.216],[3,0.18*100/1.216]],cls:["Hiperestática","grado 1"]},
  {n:"Cercha Warren de 3 vanos con carga en el cordón superior",
   nodes:[[1,0,0],[2,4,0],[3,8,0],[4,12,0],[5,2,3],[6,6,3],[7,10,3]],
   bars:[bar(1,1,2),bar(2,2,3),bar(3,3,4),bar(4,5,6),bar(5,6,7),bar(6,1,5),bar(7,5,2),bar(8,2,6),bar(9,6,3),bar(10,3,7),bar(11,7,4)],
   sup:[[1,"XY"],[4,"Y"]],loads:[[6,0,-120]],
   // Diagonales L = √13; sen = 3/√13. Reacciones 60 + 60; nudos resueltos a mano.
   N:[[1,40],[2,120],[3,40],[4,-80],[5,-80],[6,-20*Math.sqrt(13)],[7,20*Math.sqrt(13)],[8,-20*Math.sqrt(13)],[9,-20*Math.sqrt(13)],[10,20*Math.sqrt(13)],[11,-20*Math.sqrt(13)]],
   R:[[1,0,60],[4,0,60]],cls:["Isostática"]},
  {n:"Cuadrado con dos diagonales (hiperestática interna, grado 1), carga horizontal",
   nodes:[[1,0,0],[2,4,0],[3,4,4],[4,0,4]],bars:[bar(1,1,2),bar(2,2,3),bar(3,3,4),bar(4,4,1),bar(5,1,3),bar(6,2,4)],
   sup:[[1,"XY"],[2,"Y"]],loads:[[4,10,0]],
   // Método de las fuerzas, redundante X = axil de la diagonal 2-4 (EA iguales):
   // N0 = {0, −10, −10, 0, 10√2, 0}; n = −1/√2 en lados, +1 en diagonales;
   // X = −Σ N0·n·L / Σ n²·L = −(80/√2 + 80)/(8 + 8√2) = −5√2.
   N:[[1,5],[2,-5],[3,-5],[4,5],[5,5*Math.SQRT2],[6,-5*Math.SQRT2]],
   R:[[1,-10,-10],[2,0,10]],cls:["Hiperestática interna","grado 1"]},
  {n:"Inestable: tres reacciones paralelas (todas verticales)",
   nodes:[[1,0,0],[2,6,0],[3,3,4]],bars:[bar(1,1,2),bar(2,1,3),bar(3,2,3)],sup:[[1,"Y"],[2,"Y"],[3,"Y"]],loads:[[3,0,-80]],
   error:true},
  {n:"Inestable: barras alineadas (mecanismo infinitesimal aunque m + r = 2j)",
   nodes:[[1,0,0],[2,3,0],[3,6,0]],bars:[bar(1,1,2),bar(2,2,3)],sup:[[1,"XY"],[3,"XY"]],loads:[[2,0,-10]],
   error:true},
  {n:"Inestable: cuadrado sin diagonal (m + r < 2j)",
   nodes:[[1,0,0],[2,4,0],[3,4,4],[4,0,4]],bars:[bar(1,1,2),bar(2,2,3),bar(3,3,4),bar(4,4,1)],sup:[[1,"XY"],[2,"Y"]],loads:[[3,10,0]],
   error:true},
 ];

 const tolOk=(got,exp)=>Math.abs(got-exp)<=1e-3*Math.abs(exp)+1e-6;
 const realAlert=window.alert;window.alert=()=>{}; // Los errores esperados no deben abrir ventanas.
 const results=[];
 for(const c of cases){
  nodes=c.nodes.map(([id,x,y])=>({id,x,y}));
  bars=c.bars.map(b=>({...b}));
  supports=c.sup.map(([node,type])=>({node,type}));
  loads=c.loads.map(([node,fx,fy])=>({node,fx,fy}));
  lastResults=null;resetProcChoice();
  const res={n:c.n,checks:[]};results.push(res);
  const box=document.getElementById("errorBox");
  try{renderInputs();solveTruss()}catch(e){res.error=String(e);continue}
  const add=(what,got,exp)=>res.checks.push({what,got,exp,ok:typeof exp==="string"?got.includes(exp):tolOk(got,exp)});
  if(c.error){
   res.checks.push({what:"Detecta la inestabilidad",got:lastResults?"calcula":"error: "+box.innerText.slice(0,90),exp:"error",ok:!lastResults});
   continue;
  }
  if(!lastResults){res.error=box.innerText||"Sin resultado";continue}
  (c.N||[]).forEach(([id,v])=>add("N B"+id+" [kN]",lastResults.bars.find(b=>b.id===id).axial,v));
  (c.R||[]).forEach(([node,rx,ry])=>{const r=lastResults.reactions.find(q=>q.node===node);add("Rx N"+node+" [kN]",r.rx,rx);add("Ry N"+node+" [kN]",r.ry,ry)});
  (c.U||[]).forEach(([node,ux,uy])=>{const i=nodes.findIndex(q=>q.id===node);add("ux N"+node+" [mm]",lastResults.U[2*i]*1e3,ux);add("uy N"+node+" [mm]",lastResults.U[2*i+1]*1e3,uy)});
  (c.cls||[]).forEach(t=>add("Clasificación",lastResults.classification.label,t));
  // Equilibrio global: cargas + reacciones = 0 en x, en y y en momento respecto al origen.
  let fx=0,fy=0,m=0;const nodeById=id=>nodes.find(q=>q.id===id);
  loads.forEach(l=>{const p=nodeById(l.node);fx+=l.fx;fy+=l.fy;m+=p.x*l.fy-p.y*l.fx});
  lastResults.reactions.forEach(r=>{const p=nodeById(r.node);fx+=r.rx;fy+=r.ry;m+=p.x*r.ry-p.y*r.rx});
  add("Equilibrio ΣFx [kN]",fx,0);add("Equilibrio ΣFy [kN]",fy,0);add("Equilibrio ΣM [kN·m]",m,0);
  everyUnknown(res);
 }

 // Procedimiento a mano con cada incógnita posible: siempre los mismos esfuerzos que el cálculo matricial.
 function everyUnknown(res){
  const man=lastManual,ok=(what,good,got)=>res.checks.push({what,got:good?"sí":got||"no",exp:"sí",ok:!!good});
  if(!man||!man.ok){ok("Hay procedimiento a mano",false,man?man.reason:"no");return}
  ok("El procedimiento a mano coincide con el matricial",manualMatchesMatrix(man).ok);
  const keys=man.options.filter(o=>o.ok).map(o=>o.key),bad=keys.filter(k=>{setProcUnknown(k);return !(lastManual.ok&&lastManual.X.key===k&&manualMatchesMatrix(lastManual).ok)});
  if(keys.length)ok("Coincide con cualquiera de las "+keys.length+" incógnitas posibles",!bad.length,bad.join(", "));
  // Una incógnita que deja inestable la estructura no se acepta aunque se pida.
  const no=man.options.filter(o=>!o.ok);if(no.length){const now=lastManual.X.key;setProcUnknown(no[0].key);ok("No acepta "+no[0].key+" como incógnita",lastManual.X.key===now)}
  setProcUnknown(man.X?man.X.key:null);
 }

 // Ejercicios de clase (EA igual en todas las barras). Se cuentan aparte de los 12 casos.
 // N: [nudo i, nudo j, axil]; R: [nudo, Rx, Ry] (null: no se comprueba); u: movimiento por EA, positivo hacia abajo
 // o a la derecha en un nudo y al alejarse en dos nudos; X: incógnita del ejemplo; no: incógnitas que no se pueden elegir;
 // txt: textos que deben leerse en el procedimiento.
 const clase=[
  {id:"enero26",N:[],u:432,txt:["432/EA","se alejan","isostática"]},
  {id:"enero26b",N:[[2,3,9],[6,7,-9]],R:[[1,0,18],[4,0,18]],X:"B14",txt:["interno","X = 9 kN","era correcto"]},
  {id:"junio26",N:[[1,6,126.78],[5,2,-156.07],[1,2,-89.64],[2,6,-189.64]],R:[[1,0,-200],[2,0,300]],X:"B14",txt:["interno","X = 126.777 kN","tracción"]},
  {id:"enero24",N:[],u:900,txt:["900/EA","se alejan"]},
  {id:"enero24b",N:[[2,3,66.67]],X:"B10",txt:["X = 66.667 kN"]},
  {id:"julio24",N:[[4,5,-20]],R:[[3,-20,null]],u:193.14,X:"H3",no:["V1","V3"],txt:["externo","X = −20 kN","contrario al supuesto","hacia la izquierda","193.137/EA hacia abajo"]},
  {id:"noviembre23",N:[[1,4,-141.42],[2,3,141.42],[1,2,-100],[1,3,-100],[2,4,100],[3,4,100]],u:1448.5,X:"B4",txt:["interno","compresión","hacia abajo"]},
 ];
 const resultsClase=[];
 for(const c of clase){
  const x=typeof EXAMPLES==="undefined"?null:EXAMPLES.find(e=>e.id===c.id),res={n:x?x.name:c.id,checks:[]};resultsClase.push(res);
  if(!x){res.error="No está el ejemplo";continue}
  try{loadExample(c.id)}catch(e){res.error=String(e);continue}
  const man=lastManual;if(!lastResults||!man||!man.ok){res.error=man&&man.reason||"No hay procedimiento";continue}
  const move=manualMatchesMatrix(man).move;
  // Cada valor se comprueba dos veces: a mano y en el cálculo matricial.
  const both=(what,hand,matrix,exp)=>[["a mano",hand],["matricial",matrix]].forEach(([w,got])=>res.checks.push({what:what+", "+w,got,exp,ok:tolOk(got,exp)}));
  const yes=(what,ok)=>res.checks.push({what,got:ok?"sí":"no",exp:"sí",ok});
  c.N.forEach(([i,j,v])=>{const b=lastResults.bars.find(q=>q.ni===i&&q.nj===j||q.ni===j&&q.nj===i);both("N("+i+"-"+j+") [kN]",man.N.get(b.id),b.axial,v)});
  (c.R||[]).forEach(([n,rx,ry])=>{const q=lastResults.reactions.find(v=>v.node===n);if(rx!==null)both("Rx N"+n+" [kN]",man.R.get("H"+n)||0,q.rx,rx);if(ry!==null)both("Ry N"+n+" [kN]",man.R.get("V"+n)||0,q.ry,ry)});
  if(c.u!==undefined)both("Movimiento · EA",move.hand,move.matrix,c.u);
  if(c.X)yes("Incógnita "+c.X,man.X&&man.X.key===c.X);
  (c.no||[]).forEach(k=>yes("No deja elegir "+k,man.options.some(o=>o.key===k&&!o.ok)));
  const text=document.getElementById("procedureContent").textContent.replace(/\s+/g," ");
  c.txt.forEach(t=>yes("Se lee «"+t+"»",text.includes(t)));
  everyUnknown(res);
 }
 // Cuándo no hay procedimiento (debe decir por qué y dejar el resultado matricial) y una clasificación que el recuento no acierta.
 const otros=[
  {n:"Cuatro reacciones, todas necesarias: lo que sobra es una barra",hay:true,why:"El hiperestatismo es interno: aunque hay 4 reacciones",nodes:[[1,0,0],[2,3,0],[3,6,0],[4,0,3],[5,3,3],[6,6,3]],
   bars:[[1,2],[2,3],[4,5],[5,6],[1,4],[2,5],[3,6],[1,5],[2,4]],sup:[[1,"XY"],[2,"Y"],[3,"Y"]],loads:[[6,10,-20]]},
  {n:"Grado 2: sin procedimiento",why:"grado 2",nodes:[[1,0,0],[2,4,0],[3,8,0],[4,0,4],[5,4,4],[6,8,4]],
   bars:[[1,2],[2,3],[4,5],[5,6],[1,4],[2,5],[3,6],[1,5],[2,4],[2,6],[3,5]],sup:[[1,"XY"],[3,"Y"]],loads:[[5,0,-30]]},
  {n:"Isostática que no sale nudo a nudo (tres incógnitas en todos los nudos)",why:"nudo a nudo",nodes:[[1,0,0],[2,10,0],[3,5,9],[4,4,2],[5,7,3],[6,4.5,5]],
   bars:[[1,2],[2,3],[3,1],[4,5],[5,6],[6,4],[1,4],[2,5],[3,6]],sup:[[1,"XY"],[2,"Y"]],loads:[[3,10,-30]]},
 ];
 for(const c of otros){
  const res={n:c.n,checks:[]};resultsClase.push(res);
  nodes=c.nodes.map(([id,x,y])=>({id,x,y}));bars=c.bars.map(([i,j],k)=>bar(k+1,i,j));supports=c.sup.map(([node,type])=>({node,type}));loads=c.loads.map(([node,fx,fy])=>({node,fx,fy}));
  try{resetProcChoice();renderInputs();solveTruss()}catch(e){res.error=String(e);continue}
  const man=lastManual,yes=(what,ok)=>res.checks.push({what,got:ok?"sí":"no",exp:"sí",ok:!!ok});
  yes("Hay resultado matricial",lastResults);yes(c.hay?"Hay procedimiento":"No hay procedimiento",man&&man.ok===!!c.hay);if(c.hay)everyUnknown(res);
  yes("Se lee «"+c.why+"»",document.getElementById("procedureContent").textContent.includes(c.why));
 }
 window.alert=realAlert;
 loadExampleTruss(); // Deja la página con el ejemplo por defecto.

 const good=r=>!r.error&&r.checks.every(k=>k.ok),passed=results.filter(good).length,passedClase=resultsClase.filter(good).length;
 window.validacionCerchas={passed,total:results.length,results,procedimiento:{passed:passedClase,total:resultsClase.length,results:resultsClase}};
 const f=v=>typeof v==="string"?v:Math.abs(v)<1e-9?"0":Math.abs(v)<1e-3?v.toExponential(4):v.toFixed(4);
 const esc=s=>String(s).replace(/[&<>]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch]));
 const row=r=>{
   return '<details'+(good(r)?'':' open')+' style="margin:6px 0"><summary style="cursor:pointer;font-weight:600;color:'+(good(r)?'#15803d':'#dc2626')+'">'+(good(r)?'✓ ':'✗ ')+esc(r.n)+'</summary>'+
    (r.error?'<p style="color:#dc2626">'+esc(r.error)+'</p>':
    '<table style="margin:6px 0 10px 18px;border-collapse:collapse"><tr><th style="text-align:left;padding:2px 10px">Magnitud</th><th style="text-align:right;padding:2px 10px">Programa</th><th style="text-align:right;padding:2px 10px">Referencia</th><th></th></tr>'+
    r.checks.map(k=>'<tr><td style="padding:2px 10px">'+esc(k.what)+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+esc(f(k.got))+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+esc(f(k.exp))+'</td><td style="color:'+(k.ok?'#15803d':'#dc2626')+'">'+(k.ok?'✓':'✗')+'</td></tr>').join('')+'</table>')+
    '</details>';
 };
 const panel=document.createElement("section");
 panel.id="validacionCerchas";
 panel.style.cssText="position:fixed;inset:16px;z-index:1000;overflow:auto;background:#fff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:16px 20px;font-size:13px;color:#0f172a";
 const ok=passed===results.length;
 panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="margin:0">Validación del módulo de cerchas</h2><button id="cerrarValidacion" style="padding:6px 12px;cursor:pointer">Cerrar</button></div>'+
  '<p style="font-size:15px;font-weight:700;color:'+(ok?'#15803d':'#dc2626')+'">'+passed+' / '+results.length+' casos correctos</p>'+
  '<p style="color:#64748b">E = '+E+' GPa, A = '+A+' m² (EA = '+EA+' kN) salvo indicación. Tolerancia: 0,1 % relativo. Axil positivo = tracción; reacciones y desplazamientos positivos en +x / +y.</p>'+
  results.map(row).join('')+
  '<p style="font-size:15px;font-weight:700;margin-top:18px;color:'+(passedClase===resultsClase.length?'#15803d':'#dc2626')+'">Procedimiento paso a paso, ejercicios de clase: '+passedClase+' / '+resultsClase.length+'</p>'+resultsClase.map(row).join('');
 document.body.appendChild(panel);
 document.getElementById("cerrarValidacion").addEventListener("click",()=>panel.remove());
})();
