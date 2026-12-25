"use strict";
// Validación del módulo de pórticos frente a exámenes resueltos y soluciones analíticas (Euler–Bernoulli).
// Se carga solo al abrir porticos.html?validar y usa el solver real de la página (solve, nodes, bars, supports, loads, last).
// Funciona sin internet: no descarga nada.
//
// Convenios comprobados (con signo):
//  · Fx, u y reacción H positivas hacia la derecha; Fy, v y cargas verticales positivas hacia abajo; reacción V positiva hacia arriba.
//  · Momentos aplicados, momentos de reacción y giros positivos en sentido horario.
//  · M flector positivo = tracciona la cara inferior del dintel o la interior del pilar. N positivo = tracción.
//
// Tolerancia: 0,1 % del valor esperado. Los valores escritos como texto ("7.411") están redondeados y admiten además
// media unidad de su última cifra; los escritos como número (768) son exactos y no admiten ese margen.
(function(){
 // --- Forma corta de escribir los casos ---
 const N=o=>Object.entries(o).map(([id,[x,y]])=>({id,x,y}));
 const chain=(s,EI)=>[...s].slice(1).map((c,k)=>({type:"Rigid",i:s[k],j:c,v:EI||1}));
 const tie=(i,j,EA)=>({type:"Tie",i,j,v:EA});
 const node=(n,fx,fy,m)=>({type:"Node",node:n,fx:fx||0,fy:fy||0,m:m||0});
 const uni=(b,v,dir)=>({type:"Uniform",bar:b,v,dir:dir||"V"});
 const pt=(b,a,v,dir)=>({type:"Point",bar:b,a,v,dir:dir||"V"});
 const E26={A:[0,0],B:[0,4],C:[4,4],D:[4,0]},E23={A:[0,0],B:[0,4],C:[3,4]},E9={A:[0,0],B:[0,3],C:[4,3],D:[4,0]};
 const s5=Math.sqrt(5);
 // Comprobaciones de cada caso ("con"):
 //  R: {nudo:{H,V,M}}   T: axil de la barra i-j   M: {barra:[M en i, M en j]}   Mmax: {barra:[valor, distancia a i]}
 //  dAt: {barra:[distancia, u, v]} en puntos interiores   side: {barra:[distancia, lado del dibujo de M]}
 //  Mat: {barra:[distancia, valor]}   Nb: {barra:[N en i, N en j]}   u, v, th: movimientos (mm y mrad, o coeficiente/EI)   gh: grado
 //  proc: procedimiento manual. X: {incógnita: valor}   st: {estado:{movimiento: valor·EI}}   area: {estado:[[A_M, x, y del c.d.g.]…]}   txt: textos que deben leerse
 //  sinProc: motivo por el que no hay procedimiento manual. Sin él, en todos los casos debe existir y coincidir con el matricial.
 // ex: [ejemplo precargado, U] en lugar de los datos, para comprobar los ejemplos de la página.
 // mode: "k" en función de EI (EI = 1), "EI" en kN·m², "E" a partir de E, I y A.
 const cases=[
  {n:"1a. Enero 2026 isostático (U = 2), solo q = 36 en BC",nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"RollerH"},loads:[uni("BC",36)],con:{u:{D:768},gh:0,proc:{X:{},st:{"I.1":{u_D:768}},area:{"I.1":[[192,2,4]]}}}},
  {n:"1b. Enero 2026 isostático (U = 2), solo 12 → en B",nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"RollerH"},loads:[node("B",12)],con:{u:{D:640},gh:0}},
  {n:"1c. Enero 2026 isostático (U = 2), solo 12 → en D",nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"RollerH"},loads:[node("D",12)],con:{u:{D:1280},gh:0}},
  {n:"2. Enero 2026 hiperestático (U = 2), q = 36 en BC y 12 → en B",nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"Pin"},loads:[uni("BC",36),node("B",12)],
   con:{R:{A:{H:1.2,V:60},D:{H:-13.2,V:84}},M:{BC:[-4.8,-52.8]},Mmax:{BC:[45.2,"1.667"]},gh:1,proc:{X:{H_D:-13.2},txt:["192·4 = 768 →","192·2 = 384 ↑","½·4·48 = 96","96·2.667 = 256 →","1.333; 4","768 + 640 + 106.667·X = 0","HD = 13.2 kN ←","−4.8 + 60·x − 18·x²","45.2 a 1.667 m de B"],st:{"I.1":{u_D:768},"I.2":{u_D:640},"II.1":{u_D:1280/12}},area:{"I.2":[[96,0,"2.667"],[96,"1.333",4]],"II.1":[[8,0,"2.667"],[16,2,4],[8,4,"2.667"]]}}}},
  {n:"3a. Enero 2023, solo q = 20 en BC",nodes:E23,bars:chain("ABC"),sup:{A:"Pin",C:"RollerH"},loads:[uni("BC",20)],con:{u:{C:90},th:{A:22.5},gh:0,proc:{X:{},st:{"I.1":{u_C:90,θ_A:22.5}}}}},
  {n:"3b. Enero 2023, solo 5 → en B",nodes:E23,bars:chain("ABC"),sup:{A:"Pin",C:"RollerH"},loads:[node("B",5)],con:{u:{C:"186.67"},th:{A:60},gh:0}},
  {n:"3c. Enero 2023 con C articulado y ambas cargas",nodes:E23,bars:chain("ABC"),sup:{A:"Pin",C:"Pin"},loads:[uni("BC",20),node("B",5)],
   con:{R:{A:{V:"33.214"},C:{H:"-7.411",V:"26.786"}},M:{AB:[0,"-9.643"]},gh:1,proc:{X:{H_C:"-7.411"},st:{"I.1":{u_C:90},"I.2":{u_C:"186.67"}}}}},
  {n:"4. Enero 2025 (U = 0), q = 30 en BC y 10 → en D",nodes:{A:[0,2],B:[0,5],C:[4,5],D:[4,0]},bars:chain("ABCD"),sup:{A:"Fixed",D:"RollerH"},loads:[uni("BC",30),node("D",10)],
   con:{R:{D:{V:"43.558"},A:{V:"76.442",H:-10}},M:{AB:["-45.769","-15.769"],CD:[50,0]},Mmax:{BC:["81.59"]},side:{AB:[0,"izquierda"],BC:[2.5,"abajo"],CD:[0,"izquierda"]},u:{D:"1258.4"},gh:1,proc:{X:{V_D:"43.558"}}}},
  {n:"5. Junio 2026 (U = 0), 10 → en B y 10 → en D",nodes:{A:[0,1],B:[0,4],C:[5,4],D:[5,0]},bars:chain("ABCD"),sup:{A:"Fixed",D:"RollerH"},loads:[node("B",10),node("D",10)],
   con:{R:{D:{V:"-5.571"},A:{V:"5.571",H:-20}},M:{AB:["-47.857","12.143"],CD:[40,0]},u:{D:"645.83"},gh:1,proc:{X:{V_D:"-5.571"}}}},
  {n:"6a. Enero 2024 sin tirante, 20 → en B y 50 ↓ en BC",nodes:E23,bars:chain("ABC"),sup:{A:"Fixed"},loads:[node("B",20),pt("BC",1.5,50)],
   con:{u:{C:"1026.67"},v:{C:"1520.6"},M:{AB:[-155,-75]},side:{AB:[0,"izquierda"],BC:[0,"arriba"]},gh:0,proc:{X:{},area:{"I.1":[[160,0,"1.333"]],"I.2":[[300,0,2],[56.25,.5,4]]}}}},
  {n:"6b. Enero 2024 con tirante vertical en C",mode:"EI",nodes:{...E23,F:[3,7]},bars:[...chain("ABC",300000),tie("C","F",150000)],sup:{A:"Fixed",F:"Pin"},loads:[node("B",20),pt("BC",1.5,50)],
   con:{T:{CF:"29.816"},M:{AB:["-65.55","14.45"]},Mat:{BC:[1.5,"44.72"]},u:{C:"1.037"},v:{C:"0.596"},gh:1,proc:{X:{T:"29.816"},txt:["160·3 = 480 ↓","12·3 = 36·X ↑","480 + 1040.625 − 45·X = 6·X","T = 29.816 kN de tracción","uC = 311.078/EI = 1.037 mm →","−80","14.449 → 44.724"],st:{"I.1":{v_C:160*3},"I.2":{v_C:"1040.6"}}}}},
  {n:"7. Julio 2024 con tirante A–D, q = 15 en BC y 20 → en B",mode:"EI",nodes:{A:[0,0],B:[0,3],C:[5,3],D:[5,0]},bars:[...chain("ABCD",100000),tie("A","D",400000)],sup:{A:"Pin",D:"RollerH"},loads:[uni("BC",15),node("B",20)],
   con:{T:{AD:"17.10"},R:{A:{V:25.5},D:{V:49.5}},M:{BC:["8.70","-51.30"]},u:{D:"0.214"},gh:1,proc:{X:{T:"17.10"}}}},
  {n:"8. Julio 2023 con tirante A–C, 10 ↓ en AB",mode:"EI",nodes:{A:[0,4],B:[3,4],C:[3,0]},bars:[...chain("ABC",20000),tie("A","C",40000)],sup:{A:"Pin",C:"RollerV"},loads:[pt("AB",1.5,10)],
   con:{T:{AC:"6.117"},v:{C:"0.956"},Mat:{AB:[1.5,"7.66"]},M:{BC:["0.32",0]},gh:1,proc:{X:{T:"6.117"}}}},
  {n:"9a. Biarticulado sin tirante, 1 → en C",nodes:E9,bars:chain("ABCD"),sup:{A:"Pin",D:"Pin"},loads:[node("C",1)],con:{u:{C:7.5},R:{D:{H:-.5}},M:{BC:[1.5,-1.5]},gh:1}},
  {n:"9b. Biarticulado con tirante diagonal A–C, 100 → en C",mode:"EI",nodes:E9,bars:[...chain("ABCD",10000),tie("A","C",500000)],sup:{A:"Pin",D:"Pin"},loads:[node("C",100)],con:{T:{AC:"122.45"},u:{C:"1.531"},gh:2,proc:{X:{T:"122.45",H_D:"-1.021"}}}},
  {n:"10. Batería 1, q = 5 en BC",nodes:{A:[0,0],B:[0,4],C:[2,4]},bars:chain("ABC"),sup:{A:"Pin",C:"RollerH"},loads:[uni("BC",5)],con:{th:{A:"1.667"},u:{C:"6.667"},gh:0}},
  {n:"11. Batería 3, tirante A–C y q = 10 en BC",mode:"EI",nodes:E9,bars:[...chain("ABCD",10000),tie("A","C",500000)],sup:{A:"Pin",D:"RollerH"},loads:[uni("BC",10)],
   con:{T:{AC:"4.727"},R:{A:{V:20},D:{V:20}},M:{BC:["-11.34",0]},Mmax:{BC:["14.73"]},th:{A:"-0.548"},u:{D:"5.79"},gh:1,proc:{X:{T:"4.727"}}}},
  {n:"12. Diciembre 2023, barra inclinada con guía (grado 2)",nodes:{A:[0,0],B:[0,4],C:[3,6]},bars:chain("ABC"),sup:{A:"Fixed",C:"Guide"},loads:[uni("BC",10)],
   con:{R:{A:{V:"36.06"},C:{H:"-10.07"}},M:{AB:["17.36","-22.91"],BC:["-22.91","11.04"]},gh:2,proc:{X:{H_C:"-10.07",M_C:"-11.04"},txt:["q⊥ = 8.321","MC = 11.038 kN·m ↺","17.361 ↻"]}}},
  // --- Estructuras inestables: deben detectarse ---
  {n:"Inestable: pórtico sobre dos rodillos horizontales",nodes:E26,bars:chain("ABCD"),sup:{A:"RollerH",D:"RollerH"},loads:[uni("BC",36)],error:/inestable.*horizontal/i},
  {n:"Inestable: tres reacciones que concurren en A (grado 0, pero gira)",nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"RollerV"},loads:[uni("BC",36)],error:/inestable.*girar alrededor del nudo A/i},
  {n:"Inestable: nudo unido solo a un tirante y sin apoyo",mode:"EI",nodes:{...E23,F:[6,4]},bars:[...chain("ABC",1000),tie("C","F",1000)],sup:{A:"Fixed"},loads:[node("F",0,5)],error:/inestable.*\bF\b.*vertical/i},
  // --- Datos incompletos: mensaje claro en lugar de un resultado ---
  {n:"Datos: falta el valor de una carga",nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"Pin"},loads:[uni("BC",NaN)],error:/falta.*carga/i},
  {n:"Datos: nudo sin ninguna barra",nodes:{...E26,F:[9,9]},bars:chain("ABCD"),sup:{A:"Pin",D:"Pin"},loads:[uni("BC",36)],error:/nudo F.*barra/i},
  // --- Comprobaciones adicionales con solución analítica ---
  {n:"Ménsula inclinada 3-4-5 con carga perpendicular q = 10 (qL²/2, qL⁴/8EI)",nodes:{A:[0,0],B:[4,3]},bars:chain("AB"),sup:{A:"Fixed"},loads:[uni("AB",10,"N")],
   con:{R:{A:{H:-30,V:40,M:-125}},M:{AB:[-125,0]},Nb:{AB:[0,0]},u:{B:10*625/8*.6},v:{B:10*625/8*.8},th:{B:10*125/6},gh:0}},
  {n:"La misma ménsula con los nudos en orden inverso",nodes:{A:[0,0],B:[4,3]},bars:chain("BA"),sup:{A:"Fixed"},loads:[uni("BA",10,"N")],
   con:{R:{A:{H:-30,V:40,M:-125}},M:{BA:[0,-125]},u:{B:10*625/8*.6},v:{B:10*625/8*.8},gh:0}},
  {n:"Viga inclinada biapoyada, q = 10 vertical por metro de barra (qL²cosα/8)",nodes:{A:[0,0],B:[4,2]},bars:chain("AB"),sup:{A:"Pin",B:"RollerH"},loads:[uni("AB",10)],
   con:{R:{A:{H:0,V:10*s5},B:{V:10*s5}},Mmax:{AB:[10*20*(2/s5)/8,s5]},Nb:{AB:[-10,10]},gh:0}},
  {n:"Pilar biapoyado, P = 10 perpendicular a 1 m de A (Pab/L)",nodes:{A:[0,0],B:[0,4]},bars:chain("AB"),sup:{A:"Pin",B:"RollerV"},loads:[pt("AB",1,10,"N")],
   con:{R:{A:{H:-7.5},B:{H:-2.5}},Mmax:{AB:[7.5,1]},gh:0}},
  {n:"Viga empotrada–guía, q = 12 (qL²/3, qL²/6, qL⁴/24EI)",nodes:{A:[0,0],B:[3,0]},bars:chain("AB"),sup:{A:"Fixed",B:"Guide"},loads:[uni("AB",12)],
   con:{R:{A:{V:36,M:-36}},M:{AB:[-36,18]},v:{B:12*81/24},gh:2,sinProc:/inextensibles/}},
  {n:"Viga biapoyada, momento 12 horario en un nudo central",nodes:{A:[0,0],B:[3,0],C:[6,0]},bars:chain("ABC"),sup:{A:"Pin",C:"RollerH"},loads:[node("B",0,0,12)],
   con:{R:{A:{V:-2},C:{V:2}},M:{AB:[0,-6],BC:[6,0]},v:{B:0},gh:0}},
  {n:"Rigidez a partir de E, I y A: ménsula con EA incluido (PL³/3EI, PL/EA)",mode:"E",axial:true,nodes:{A:[0,0],B:[6,0]},bars:[{type:"Rigid",i:"A",j:"B",E:210,I:8000,A:50}],sup:{A:"Fixed"},loads:[node("B",100,10)],
   con:{u:{B:100*6/(210e6*50e-4)*1e3},v:{B:10*216/(3*16800)*1e3},Nb:{AB:[100,100]},gh:0,sinProc:/EA/}},
  {n:"EA incluido y muy grande: coincide con barras inextensibles (caso 2)",axial:true,EA:1e7,nodes:E26,bars:chain("ABCD"),sup:{A:"Pin",D:"Pin"},loads:[uni("BC",36),node("B",12)],
   con:{R:{A:{H:1.2,V:60},D:{H:-13.2,V:84}},M:{BC:[-4.8,-52.8]},gh:1,sinProc:/EA/}},
  {n:"Axil indeterminado con barras inextensibles: reparto con EA iguales y aviso",nodes:{A:[0,0],B:[2,0],C:[6,0]},bars:chain("ABC"),sup:{A:"Pin",C:"Pin"},loads:[node("B",60)],
   con:{T:{AB:40,BC:-20},R:{A:{H:-40},C:{H:-20}},note:/inextensibles/i,gh:1,sinProc:/inextensibles/}},
  {n:"Deformada: flecha en el centro de una viga biapoyada (5qL⁴/384EI)",nodes:{A:[0,0],B:[6,0]},bars:chain("AB"),sup:{A:"Pin",B:"RollerH"},loads:[uni("AB",10)],
   con:{dAt:{AB:[3,0,5*10*6**4/384]},th:{A:10*216/24},side:{AB:[3,"abajo"]},gh:0}},
  {n:"Deformada: flecha bajo una carga descentrada (Pa²b²/3EIL)",nodes:{A:[0,0],B:[6,0]},bars:chain("BA"),sup:{A:"Pin",B:"RollerH"},loads:[pt("BA",4,20)],
   con:{dAt:{BA:[4,0,20*4*16/(3*6)]},side:{BA:[4,"abajo"]},gh:0}},
  // --- Ejemplos precargados: deben dar los resultados de los exámenes ---
  {n:"Ejemplo «Enero 2026, isostático» (U = 2): suma de los tres estados",ex:["ene26i",2],con:{u:{D:768+640+1280},gh:0}},
  {n:"Ejemplo «Enero 2026, hiperestático» (U = 2)",ex:["ene26h",2],con:{R:{A:{H:1.2,V:60},D:{H:-13.2,V:84}},Mmax:{BC:[45.2,"1.667"]},gh:1}},
  {n:"Ejemplo «Enero 2026, hiperestático» (U = 0): todo dividido por 1,2",ex:["ene26h",0],con:{R:{A:{H:1,V:50},D:{H:-11,V:70}},M:{BC:[-4,-44]},gh:1}},
  {n:"Ejemplo «Junio 2026» (U = 0)",ex:["jun26",0],con:{R:{D:{V:"-5.571"},A:{V:"5.571",H:-20}},M:{AB:["-47.857","12.143"]},u:{D:"645.83"},gh:1}},
  {n:"Ejemplo «Junio 2026» (U = 5): P = 15, todo por 1,5",ex:["jun26",5],con:{R:{A:{H:-30}},M:{CD:[60,0]},u:{D:"968.75"},gh:1}},
  {n:"Ejemplo «Enero 2025» (U = 0)",ex:["ene25",0],con:{R:{D:{V:"43.558"},A:{V:"76.442",H:-10}},M:{AB:["-45.769","-15.769"]},Mmax:{BC:["81.59"]},u:{D:"1258.4"},gh:1}},
  {n:"Ejemplo «Enero 2025» (U = 5): q = 45 y P = 15, todo por 1,5",ex:["ene25",5],con:{R:{A:{H:-15}},M:{CD:[75,0]},u:{D:"1887.6"},gh:1}},
  {n:"Ejemplo «Julio 2024»",ex:["jul24"],con:{T:{AD:"17.10"},M:{BC:["8.70","-51.30"]},u:{D:"0.214"},gh:1}},
  {n:"Ejemplo «Enero 2024, sin tirante»",ex:["ene24"],con:{u:{C:"1026.67"},v:{C:"1520.6"},gh:0}},
  {n:"Ejemplo «Enero 2024, con tirante»",ex:["ene24t"],con:{T:{CF:"29.816"},u:{C:"1.037"},v:{C:"0.596"},gh:1}},
  {n:"Ejemplo «Diciembre 2023»",ex:["dic23"],con:{R:{A:{V:"36.06"},C:{H:"-10.07"}},M:{AB:["17.36","-22.91"]},gh:2}},
  {n:"Ejemplo «Julio 2023»",ex:["jul23"],con:{T:{AC:"6.117"},v:{C:"0.956"},gh:1}},
  {n:"Ejemplo «Enero 2023, isostático»: suma de los dos estados",ex:["ene23i"],con:{u:{C:"276.67"},th:{A:82.5},gh:0}},
  {n:"Ejemplo «Enero 2023, hiperestático»",ex:["ene23h"],con:{R:{A:{V:"33.214"},C:{H:"-7.411"}},M:{AB:[0,"-9.643"]},gh:1}},
  {n:"Ejemplo «Batería 1»",ex:["bat1"],con:{th:{A:"1.667"},u:{C:"6.667"},gh:0}},
  {n:"Ejemplo «Batería 3»",ex:["bat3"],con:{T:{AC:"4.727"},M:{BC:["-11.34",0]},u:{D:"5.79"},gh:1}},
  {n:"Ejemplo «Biarticulado sin tirante»",ex:["biart"],con:{u:{C:7.5},R:{D:{H:-.5}},gh:1}},
  {n:"Ejemplo «Biarticulado con tirante diagonal»",ex:["biartt"],con:{T:{AC:"122.45"},u:{C:"1.531"},gh:2}},
  {n:"Pórtico biempotrado, 20 → en B (GH = 3; h = 4, L = 6)",nodes:{A:[0,0],B:[0,4],C:[6,4],D:[6,0]},bars:chain("ABCD"),sup:{A:"Fixed",D:"Fixed"},loads:[node("B",20)],
   // Fórmula clásica con k = h/L: M_B = (P·h/2)·3k/(6k+1), M_A = −(P·h/2)·(3k+1)/(6k+1).
   con:{M:{AB:[-40*3/5,40*2/5],CD:[-40*2/5,40*3/5]},R:{A:{H:-10},D:{H:-10}},gh:3,sinProc:/grado 3/}},
  // --- Procedimiento manual: otras cadenas y casos en los que no lo hay ---
  {n:"Procedimiento: ménsula con carga uniforme (área ⅓·b·h, c.d.g. a L/4)",nodes:{A:[0,0],B:[4,0]},bars:chain("AB"),sup:{A:"Fixed"},loads:[uni("AB",6)],
   con:{v:{B:6*256/8},th:{B:6*64/6},gh:0,proc:{X:{},area:{"I.1":[[64,1,0]]}}}},
  {n:"Procedimiento: distinta inercia (dintel con 2·EI), q = 36 en BC",nodes:E26,bars:[{type:"Rigid",i:"A",j:"B",v:1},{type:"Rigid",i:"B",j:"C",v:2},{type:"Rigid",i:"C",j:"D",v:1}],sup:{A:"Pin",D:"RollerH"},loads:[uni("BC",36)],
   con:{u:{D:384},gh:0,proc:{X:{},st:{"I.1":{u_D:384}}}}},
  {n:"Procedimiento: empotramiento al final de la cadena",nodes:{A:[0,4],B:[4,4],C:[4,0]},bars:chain("ABC"),sup:{A:"RollerH",C:"Fixed"},loads:[uni("AB",12)],
   // V_A por compatibilidad: v_A = 0 con M(x) = V·x − 6x² en AB y 4V − 96 en BC ⇒ V·(64/3 + 64) = 384 + 1536.
   con:{R:{A:{V:1920/(64+64/3)}},gh:1,proc:{X:{V_A:22.5}}}},
  {n:"Procedimiento: barra articulada sujeta con un tirante (isostática)",mode:"EI",nodes:{A:[0,0],B:[4,0],F:[0,3]},bars:[...chain("AB",10000),tie("B","F",50000)],sup:{A:"Pin",F:"Pin"},loads:[uni("AB",12)],
   // T·0,6 = 24; el extremo baja T·L/(EA·0,6) = 40·5/(50000·0,6) m.
   con:{T:{BF:40},v:{B:40*5/(50000*.6)*1e3},gh:0,proc:{X:{}}}},
  {n:"Procedimiento: viga continua de dos vanos (R central = 10qL/8)",nodes:{A:[0,0],B:[4,0],C:[8,0]},bars:chain("ABC"),sup:{A:"Pin",B:"RollerH",C:"RollerH"},loads:[uni("AB",8),uni("BC",8)],
   con:{R:{B:{V:40}},M:{AB:[0,-16]},gh:1,proc:{X:{V_B:40}}}},
  {n:"Procedimiento: no hay si las barras no forman una única cadena",nodes:{A:[0,0],B:[0,4],C:[3,4],D:[0,8]},bars:[...chain("ABC"),{type:"Rigid",i:"B",j:"D",v:1}],sup:{A:"Fixed"},loads:[node("D",5)],con:{gh:0,sinProc:/cadena/}},
  {n:"Procedimiento: no hay con dos tirantes",mode:"EI",nodes:{...E9},bars:[...chain("ABCD",10000),tie("A","C",500000),tie("B","D",500000)],sup:{A:"Pin",D:"RollerH"},loads:[uni("BC",10)],con:{gh:2,sinProc:/tirantes/}},
  {n:"Procedimiento: si no coincide con el matricial, avisa y no se oculta",ex:["ene26h",2],trampa:true,con:{gh:1}},
 ];

 const parse=e=>typeof e==="string"?{v:Number(e),half:.5*10**-((e.split(".")[1]||"").length)}:{v:e,half:0};
 const tolOk=(got,e)=>{const {v,half}=parse(e);return Math.abs(got-v)<=Math.max(1e-3*Math.abs(v),half)*(1+1e-9)+1e-6};
 const results=[];
 for(const c of cases){
  if(!c.ex){
  const mode=c.mode||"k";
  setStiffness(mode,!!c.axial);
  nodes=N(c.nodes);
  bars=c.bars.map((b,k)=>{
   const o={...newBar(b.type,b.i,b.j),id:k+1},EA=c.EA||1e6;
   if(mode==="E")Object.assign(o,{E:b.E,I:b.I,A:b.A});
   else if(mode==="EI")Object.assign(o,b.type==="Tie"?{EA:b.v}:{EI:b.v,EA});
   else Object.assign(o,b.type==="Tie"?{ka:b.v}:{k:b.v,ka:EA});
   return o});
  const barOf=s=>bars.find(b=>b.i===s[0]&&b.j===s[1]);
  supports=Object.entries(c.sup).map(([n,type],k)=>({id:k+1,node:n,type}));
  loads=c.loads.map((l,k)=>({...newLoad(l.type),...l,...(l.bar?{bar:barOf(l.bar).id}:{}),id:k+1}));
  }
  last=null;
  const res={n:c.n,checks:[]};results.push(res);
  try{if(c.ex)loadExample(...c.ex);else{renderInputs();solve()}}catch(e){res.error=String(e);continue}
  const msg=$("errorBox").textContent;
  if(c.error){res.checks.push({what:"Mensaje de error",got:last?"calcula":msg,exp:"error",ok:!last&&c.error.test(msg)});continue}
  if(!last){res.error=msg||"Sin resultado";continue}
  const add=(what,got,exp)=>res.checks.push({what,got,exp,ok:tolOk(got,exp)});
  const k=c.con,bar=s=>last.bars.find(b=>b.i===s[0]&&b.j===s[1]),nd=n=>last.nodes.find(q=>q.id===n),coef=last.mode==="k",f=coef?1:1e3;
  const each=(o,fn)=>Object.entries(o||{}).forEach(([a,b])=>fn(a,b));
  each(k.R,(n,r)=>each(r,(comp,v)=>add(comp+" en "+n+(comp==="M"?" [kN·m]":" [kN]"),last.reactions.find(q=>q.node===n)[comp],v)));
  each(k.T,(b,v)=>add("N "+b+" [kN]",bar(b).Ni,v));
  each(k.Nb,(b,v)=>{add("N "+b+" en "+b[0]+" [kN]",bar(b).Ni,v[0]);add("N "+b+" en "+b[1]+" [kN]",bar(b).Nj,v[1])});
  each(k.M,(b,v)=>{add("M "+b+" en "+b[0]+" [kN·m]",bar(b).Mi,v[0]);add("M "+b+" en "+b[1]+" [kN·m]",bar(b).Mj,v[1])});
  each(k.Mmax,(b,v)=>{add("M máx. en "+b+" [kN·m]",bar(b).Mpos.v,v[0]);if(v.length>1)add("Posición de M máx. desde "+b[0]+" [m]",bar(b).Mpos.x,v[1])});
  each(k.Mat,(b,v)=>add("M "+b+" a "+v[0]+" m de "+b[0]+" [kN·m]",bar(b).at(v[0]).M,v[1]));
  each(k.u,(n,v)=>add("u en "+n+(coef?" [/EI]":" [mm]"),nd(n).u*f,v));
  each(k.v,(n,v)=>add("v en "+n+(coef?" [/EI]":" [mm]"),nd(n).v*f,v));
  each(k.th,(n,v)=>add("θ en "+n+(coef?" [/EI]":" [mrad]"),nd(n).th*f,v));
  each(k.dAt,(b,v)=>{const d=bar(b).disp(v[0]);add("u de "+b+" a "+v[0]+" m de "+b[0]+(coef?" [/EI]":" [mm]"),d.u*f,v[1]);add("v de "+b+" a "+v[0]+" m de "+b[0]+(coef?" [/EI]":" [mm]"),d.v*f,v[2])});
  each(k.side,(b,v)=>{const r=bar(b),d=ordinate(r,"M",r.at(v[0]).M),got=Math.abs(d.x)>Math.abs(d.y)?(d.x>0?"derecha":"izquierda"):(d.y>0?"abajo":"arriba");res.checks.push({what:"M de "+b+" a "+v[0]+" m de "+b[0]+": lado del dibujo",got,exp:v[1],ok:got===v[1]})});
  // La ley de M, integrada dos veces desde el nudo i, debe llegar al movimiento del nudo j (teoremas de Mohr).
  const top=Math.max(1e-12,...last.bars.flatMap(r=>[0,.25,.5,.75,1].map(t=>{const d=r.disp(r.L*t);return Math.hypot(d.u,d.v)})));
  add("Cierre de la deformada en las barras (relativo)",Math.max(...last.bars.map(r=>{const d=r.disp(r.L),j=nd(r.j);return Math.hypot(d.u-j.u,d.v-j.v)/top})),0);
  // Procedimiento manual: calculado aparte del solver, debe dar lo mismo.
  if(c.trampa){ // se altera una reacción matricial en 0,01 kN: debe avisar en rojo al principio y en el paso 7, con el procedimiento a la vista
   last.reactions[0].H+=.01;renderProcedure();const box=$("procedureContent"),warn=[...box.querySelectorAll("p .equilibrium-residual.error")].filter(e=>/el procedimiento manual no coincide/.test(e.textContent)&&getComputedStyle(e).display!=="none"),test=(what,ok)=>res.checks.push({what,got:ok?"sí":"no",exp:"sí",ok});
   test("Avisa al principio y en la comprobación",warn.length===2&&box.firstElementChild.contains(warn[0]));test("No dice que está verificado",!/Verificado/.test(box.textContent));test("Indica qué cifra difiere",/H en A1\.21\.21/.test(box.textContent));test("No oculta el procedimiento",/5\. Ecuación de compatibilidad/.test(box.textContent));
   last.reactions[0].H-=.01;renderProcedure()}
  const man=last.manual,p=k.proc||{};
  if(k.sinProc)res.checks.push({what:"Procedimiento manual",got:man.ok?"lo hay":man.reason,exp:"no lo hay",ok:!man.ok&&k.sinProc.test(man.reason)&&/no hay procedimiento manual/i.test($("procedureContent").textContent)});
  else if(!man.ok)res.checks.push({what:"Procedimiento manual",got:man.reason,exp:"lo hay",ok:false});
  else{
   const cmp=manualMatchesMatrix(man);res.checks.push({what:"Procedimiento manual: coincide con el matricial",got:cmp.ok?"coincide":"difiere",exp:"coincide",ok:cmp.ok&&/coinciden con las del cálculo matricial/.test($("procedureContent").textContent)});
   if(p.X){res.checks.push({what:"Incógnitas elegidas",got:man.X.map(x=>x.id).join(", ")||"ninguna",exp:Object.keys(p.X).join(", ")||"ninguna",ok:man.X.map(x=>x.id).join()===Object.keys(p.X).join()});each(p.X,(id,v)=>add("Incógnita "+id,(man.X.find(x=>x.id===id)||{}).value,v))}
   if(p.txt){const text=$("procedureContent").textContent.replace(/\s+/g," ");p.txt.forEach(t=>res.checks.push({what:"Se lee en el procedimiento",got:text.includes(t)?t:"no aparece",exp:t,ok:text.includes(t)}))}
   each(p.st,(name,o)=>each(o,(mv,v)=>add("Estado "+name+": EI·"+mv,man.stateMove(name,mv),v)));
   each(p.area,(name,l)=>{const a=man.states.find(q=>q.name===name).areas;add("Estado "+name+": número de áreas",a.length,l.length);l.forEach((v,i)=>{if(a[i]){add("Estado "+name+": A"+(i+1)+" [kN·m²]",a[i].A,v[0]);add("Estado "+name+": x del c.d.g. de A"+(i+1)+" [m]",a[i].G.x,v[1]);add("Estado "+name+": y del c.d.g. de A"+(i+1)+" [m]",a[i].G.y,v[2])}})});
  }
  add("Grado de hiperestatismo",last.gh,k.gh);
  if(k.note)res.checks.push({what:"Aviso en pantalla",got:last.notes.join(" ")||"—",exp:"aviso",ok:k.note.test(last.notes.join(" "))});
  add("Residuo ΣFx [kN]",last.residual.Fx,0);add("Residuo ΣFy [kN]",last.residual.Fy,0);add("Residuo ΣM [kN·m]",last.residual.M,0);
  add("Residuo máx. en nudos [kN, kN·m]",last.residual.joints,0);
 }
 example(); // Deja la página con el ejemplo por defecto.

 const passed=results.filter(r=>!r.error&&r.checks.every(k=>k.ok)).length;
 window.validacionPorticos={passed,total:results.length,results};
 const num=v=>Math.abs(v)<1e-9?"0":Math.abs(v)<1e-3?v.toExponential(4):v.toFixed(4);
 const f=v=>typeof v==="string"?v:num(v);
 const esc=s=>String(s).replace(/[&<>]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch]));
 const panel=document.createElement("section");
 panel.className="card";panel.id="validacionPorticos";
 panel.style.cssText="position:fixed;inset:16px;z-index:1000;overflow:auto;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:16px 20px;font-size:13px";
 const ok=passed===results.length;
 panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="margin:0">Validación del módulo de pórticos</h2><button class="btn" id="cerrarValidacion">Cerrar</button></div>'+
  '<p style="font-size:15px;font-weight:700;color:'+(ok?'#15803d':'#dc2626')+'">'+passed+' / '+results.length+' casos correctos</p>'+
  '<p class="hint">Tolerancia: 0,1 % relativo, o media unidad de la última cifra en los valores de referencia redondeados. H, u positivas →; V positiva ↑; v positiva ↓; momentos de reacción y giros positivos en sentido horario; M flector positivo con tracción en la cara inferior del dintel o interior del pilar; N positivo de tracción. «/EI» indica un coeficiente dividido por EI.</p>'+
  results.map(r=>{
   const good=!r.error&&r.checks.every(k=>k.ok);
   return '<details'+(good?'':' open')+' style="margin:6px 0"><summary style="cursor:pointer;font-weight:600;color:'+(good?'#15803d':'#dc2626')+'">'+(good?'✓ ':'✗ ')+esc(r.n)+'</summary>'+
    (r.error?'<p style="color:#dc2626">'+esc(r.error)+'</p>':
    '<div style="overflow-x:auto"><table style="margin:6px 0 10px 18px;border-collapse:collapse"><tr><th style="text-align:left;padding:2px 10px">Magnitud</th><th style="text-align:right;padding:2px 10px">Programa</th><th style="text-align:right;padding:2px 10px">Referencia</th><th></th></tr>'+
    r.checks.map(k=>'<tr><td style="padding:2px 10px">'+esc(k.what)+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+esc(f(k.got))+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+esc(f(k.exp))+'</td><td style="color:'+(k.ok?'#15803d':'#dc2626')+'">'+(k.ok?'✓':'✗')+'</td></tr>').join('')+'</table></div>')+
    '</details>';
  }).join('');
 document.body.appendChild(panel);
 document.getElementById("cerrarValidacion").addEventListener("click",()=>panel.remove());
})();
