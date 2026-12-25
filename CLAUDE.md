# Calculadora de estructuras

Web educativa para preparar un examen de Cálculo de Estructuras. Responde y escribe siempre en español (textos, comentarios y commits).

## Reglas

- HTML, CSS y JavaScript puros: sin dependencias, compilación ni peticiones de red. Todo debe funcionar abriendo el archivo desde el disco.
- Cada módulo es una página con su JavaScript dentro (`vigas.html`, `cerchas.html`, `porticos.html`) y sus casos en `validacion_*.js`. `estilo.css` se carga después del `<style>` de la página y es común a todas. `porticos.html` sigue el estilo, los textos y la organización de `vigas.html`.
- No cambies el comportamiento de vigas ni de cerchas al trabajar en pórticos.
- Trabaja en una rama, nunca directamente en `main`.
- Si un caso de validación no cuadra, no cambies el valor esperado ni la tolerancia: busca la causa y, si el dato parece mal, enseña el cálculo.

## Validar

Abre cada página con `?validar` en un navegador real (con Playwright vale `file://…/porticos.html?validar`). El resultado queda también en `window.validacionVigas`, `validacionCerchas` y `validacionPorticos` (`passed`, `total`, `results`).

| Página | Debe dar |
|---|---|
| `vigas.html?validar` | 20/20, y procedimiento de clase 5/5 |
| `cerchas.html?validar` | 12/12 |
| `porticos.html?validar` | 61/61 |

En `validacion_porticos.js`, los valores esperados escritos como número son exactos (0,1 %); los escritos como texto (`"7.411"`) están redondeados y admiten además media unidad de su última cifra.

Si cambias la apariencia, mira también la página en móvil (320 y 390 px, con pantalla táctil). Mide el desborde contra `documentElement.clientWidth`: `innerWidth` crece con él y no lo detecta.

## Signos en pórticos

- Coordenadas: x →, y ↑, en metros. Fuerzas en kN, momentos en kN·m.
- Fx, u y reacción H: positivas →. Fy, v y cargas verticales: positivas ↓. Reacción V: positiva ↑.
- Momentos aplicados, momentos de reacción y giros: positivos en sentido horario.
- N positivo: tracción. V: mismo signo que en vigas (hace girar la rebanada en sentido horario).
- M positivo: tracciona la cara inferior en dinteles y la interior en pilares. Un diagrama de M se dibuja en el lado traccionado.
- Carga perpendicular a una barra: positiva hacia esa misma cara (la página muestra la flecha).
- El orden de los nudos de una barra (i, j) no cambia ningún signo.

En vigas, la carga positiva también va hacia abajo; en cerchas, Fy y uy son positivas hacia arriba.

## Solver de pórticos

`analyze(modelo)` no toca la página: recibe los datos y devuelve los resultados o `{error}`. Cada barra devuelve `at(x)` (N, V, M) y `disp(x)` (u, v de la elástica exacta), que usan los diagramas. Las barras rígidas son inextensibles por defecto, como en clase, y esa condición se impone exactamente eliminando movimientos. No la sustituyas por un EA enorme: se pierden cifras. Los tirantes siempre se alargan.

## Dibujo y ejemplos en pórticos

Cada dibujo se compone como lista de trazos (`sketch`), se ajusta hasta que cabe (`compose`) y se pinta (`paint`). `ordinate` decide el lado de cada diagrama: M en la cara traccionada; N y V positivos en la cara opuesta a la de referencia (hacia arriba en dinteles). Los ejemplos están en `EXAMPLES`; `U` es la última cifra del DNI.

## Procedimiento manual en vigas

El profesor no usa en vigas áreas de momentos, integrales ni carga unitaria: usa superposición con los giros tabulados del formulario. Las áreas de momentos son solo para pórticos.

- `manSolve` escribe el paso a paso. Las isostáticas salen por equilibrio; las hiperestáticas, con `manSuperpose`, en ocho pasos: voladizos, momentos incógnita, casos biapoyados, ecuación de giros, despejar, reacciones, leyes V y M, giros y flechas.
- Incógnitas: el momento en cada empotramiento (giro = 0) y en cada apoyo interior (giro por la izquierda = giro por la derecha), positivos si traccionan arriba. En la tabla de resultados, en cambio, el momento de reacción es positivo horario. Los giros se guardan como EI·θ, positivos horarios.
- Giros tabulados: uniforme en todo el vano, puntual y momento en un extremo. Flechas de voladizo: qL⁴/(8EI) y PL³/(3EI), marcadas «no está en el formulario, hay que saberla». No añadas otras a la lista.
- Una carga fuera de esa lista (triangular, parcial, momento dentro del vano, puntual a mitad del voladizo) se calcula con una integral, y ese paso debe avisar de que no sigue el método de clase.
- `manualMatchesMatrix` compara reacciones, esfuerzos, giros en los apoyos y flechas en las puntas. No tomes nada del cálculo matricial para rellenar el procedimiento.
- Los dibujos (`drawProcedure`) se pintan al abrir el desplegable, porque cerrado miden cero.
- `validacion_vigas.js` comprueba el procedimiento en los 20 casos y, aparte, en 5 ejercicios de clase (`window.validacionVigas.procedimiento`).

## Procedimiento manual en pórticos

El paso a paso usa áreas de momentos, el método del profesor en pórticos. No uses integrales ni carga unitaria: el estado II es la incógnita X, con todo expresado como factor de X.

- `manualSolve(modelo)` calcula aparte de `analyze`, solo con equilibrio y áreas. Devuelve `{ok:true,…}` o `{ok:false,reason}`. No tomes de `analyze` ningún resultado para rellenarlo: dejaría de ser una comprobación.
- Solo hay procedimiento para una cadena de barras, con un tirante como máximo, grado 0, 1 o 2 y sin «incluir EA». En lo demás se muestra el motivo.
- `manualMatchesMatrix` compara reacciones, tirante, esfuerzos y movimientos. Si algo no coincide, se avisa en rojo y el procedimiento se sigue mostrando.
- Todos los casos de `validacion_porticos.js` comprueban el procedimiento, salvo los que llevan `sinProc` con el motivo esperado.
- `procedureHTML` escribe los siete pasos. Sus dibujos se pintan al abrir el desplegable (`drawProcedure`), porque cerrado mide cero.
