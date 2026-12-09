"use strict";
// Validación del módulo de cerchas frente a soluciones de referencia (método de los nudos,
// compatibilidad en casos hiperestáticos y trabajos virtuales para desplazamientos).
// Se carga solo al abrir cerchas.html?validar y usa el solver real de la página. Funciona sin internet.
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
  lastResults=null;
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
 }
 window.alert=realAlert;
 loadExampleTruss(); // Deja la página con el ejemplo por defecto.

 const passed=results.filter(r=>!r.error&&r.checks.every(k=>k.ok)).length;
 window.validacionCerchas={passed,total:results.length,results};
 const f=v=>typeof v==="string"?v:Math.abs(v)<1e-9?"0":Math.abs(v)<1e-3?v.toExponential(4):v.toFixed(4);
 const esc=s=>String(s).replace(/[&<>]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch]));
 const panel=document.createElement("section");
 panel.id="validacionCerchas";
 panel.style.cssText="position:fixed;inset:16px;z-index:1000;overflow:auto;background:#fff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:16px 20px;font-size:13px;color:#0f172a";
 const ok=passed===results.length;
 panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="margin:0">Validación del módulo de cerchas</h2><button id="cerrarValidacion" style="padding:6px 12px;cursor:pointer">Cerrar</button></div>'+
  '<p style="font-size:15px;font-weight:700;color:'+(ok?'#15803d':'#dc2626')+'">'+passed+' / '+results.length+' casos correctos</p>'+
  '<p style="color:#64748b">E = '+E+' GPa, A = '+A+' m² (EA = '+EA+' kN) salvo indicación. Tolerancia: 0,1 % relativo. Axil positivo = tracción; reacciones y desplazamientos positivos en +x / +y.</p>'+
  results.map(r=>{
   const good=!r.error&&r.checks.every(k=>k.ok);
   return '<details'+(good?'':' open')+' style="margin:6px 0"><summary style="cursor:pointer;font-weight:600;color:'+(good?'#15803d':'#dc2626')+'">'+(good?'✓ ':'✗ ')+esc(r.n)+'</summary>'+
    (r.error?'<p style="color:#dc2626">'+esc(r.error)+'</p>':
    '<table style="margin:6px 0 10px 18px;border-collapse:collapse"><tr><th style="text-align:left;padding:2px 10px">Magnitud</th><th style="text-align:right;padding:2px 10px">Programa</th><th style="text-align:right;padding:2px 10px">Referencia</th><th></th></tr>'+
    r.checks.map(k=>'<tr><td style="padding:2px 10px">'+esc(k.what)+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+esc(f(k.got))+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+esc(f(k.exp))+'</td><td style="color:'+(k.ok?'#15803d':'#dc2626')+'">'+(k.ok?'✓':'✗')+'</td></tr>').join('')+'</table>')+
    '</details>';
  }).join('');
 document.body.appendChild(panel);
 document.getElementById("cerrarValidacion").addEventListener("click",()=>panel.remove());
})();
