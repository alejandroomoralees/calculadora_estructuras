# Calculadora de estructuras

Aplicación web para análisis de estructuras planas. El menú principal ofrece tres módulos: **Cerchas**, **Vigas** y **Pórticos**.

## Autoría

**Autor del proyecto: Alejandro Morales.** El código inicial de cerchas fue creado por un compañero de clase y se incorporó con su autorización para atribuir el proyecto a Alejandro, modificarlo y ampliarlo.

## Abrir la aplicación

Abre [index.html](index.html) en un navegador moderno. No requiere instalación ni dependencias externas.

- **Cerchas:** [cerchas.html](cerchas.html), la calculadora existente de método matricial 2D.
- **Vigas:** [vigas.html](vigas.html), módulo inicial inspirado en el flujo de DSNWinbeam.
- **Pórticos:** [porticos.html](porticos.html), pórticos planos con tirantes: diagramas, deformada y resolución a mano por áreas de momentos.

## Módulo de vigas

Introduce longitud, módulo E, inercia, apoyos y cargas. Permite cargas puntuales, momentos y cargas distribuidas uniformes o lineales. Informa reacciones, equilibrio, cortante, momento flector, giro y flecha.

El solver usa elementos de viga Euler–Bernoulli y rigidez directa, con subdivisiones de cálculo y nodos adicionales en posiciones de cargas y apoyos. Es una primera versión funcional; todavía no replica todas las opciones de DSNWinbeam ni se ha validado para diseño profesional. La referencia consultada describe el método de rigidez directa y los resultados de equilibrio y diagramas del programa: [FAQ de DSNWinbeam](https://dsnwinbeam.weebly.com/faq.html).

### Procedimiento paso a paso

El desplegable del final repite el cálculo como se haría a mano. Las isostáticas salen por equilibrio. Las hiperestáticas siguen el método de clase: superposición con los giros tabulados del formulario, con los dibujos de V y M de cada caso y de su suma. Si una carga no tiene giro o flecha en la lista de clase (triangular, parcial, momento dentro del vano), ese paso se calcula con una integral y se avisa.

### Validación

Abre `vigas.html?validar` (por ejemplo, añadiendo `?validar` a la dirección en el navegador) para ejecutar 20 casos con solución analítica conocida —biapoyadas, voladizos, biempotradas, empotrada–apoyada, continuas y momentos concentrados— contra el solver real. El informe muestra cada reacción, flector, cortante, flecha y giro frente al valor teórico (tolerancia 0,1 %). Aparte, comprueba el procedimiento a mano en 5 ejercicios de clase. Los casos están en [validacion_vigas.js](validacion_vigas.js).

## Módulo de pórticos

Introduce nudos, barras, apoyos y cargas, o carga uno de los 15 ejemplos de exámenes y baterías (en los que dependen del DNI se elige la última cifra, U).

- **Barras:** rígidas o tirantes. La rigidez se da en función de EI, con EI y EA, o con E, I y A.
- **Apoyos:** empotrado, articulado, rodillo de movimiento horizontal o vertical, y guía.
- **Cargas:** fuerzas y momentos en nudos, y cargas puntuales o uniformes en barras, verticales o perpendiculares a la barra.
- **Resultados:** clasificación, reacciones, diagramas de axil, cortante y flector, deformada, esfuerzos en los extremos, momentos máximos y movimientos de los nudos.

El solver usa rigidez directa con barras de Euler–Bernoulli. Las barras rígidas son inextensibles, como en clase, salvo que se marque «Incluir el EA de las barras rígidas»; los tirantes siempre se alargan. El convenio de signos está en la propia página.

### Procedimiento a mano

Debajo de los resultados, un desplegable resuelve el mismo pórtico paso a paso: elegir la incógnita, separar en estados, reacciones y diagramas de M, movimientos por áreas de momentos, compatibilidad y leyes finales. Se calcula aparte del método matricial y se compara con él; si no coinciden, la página avisa.

Está disponible para una única cadena de barras (A–B–C–D), con un tirante como máximo, grado de hiperestatismo 0, 1 o 2 y sin incluir el EA de las barras rígidas. En los demás casos se muestra solo el resultado matricial.

### Validación

Abre `porticos.html?validar` para ejecutar 61 casos: los exámenes y baterías con sus soluciones, casos con solución analítica, estructuras inestables y datos incorrectos. También comprueba el procedimiento a mano. Los casos están en [validacion_porticos.js](validacion_porticos.js).

## Módulo de cerchas

Calcula cerchas planas, isostáticas o hiperestáticas, y muestra esfuerzos, reacciones y desplazamientos de los nudos. Junto a la cercha de ejemplo hay cinco ejercicios de examen precargados; en dos de ellos, también la versión con una barra más.

### Procedimiento a mano

Debajo de los resultados, un desplegable resuelve la misma cercha paso a paso:

1. Clasificar: grado = barras + reacciones − 2·nudos, y si el hiperestatismo es interno o externo.
2. Elegir la incógnita X, una barra o una reacción. Se puede cambiar; las que dejarían inestable la cercha aparecen desactivadas.
3. Estado I (cargas) y estado II (X = 1): reacciones, barras de esfuerzo nulo y nudo a nudo, siempre con 2 incógnitas como máximo.
4. Tabla con N_I·N_II·L y N_II²·L, ecuación de compatibilidad, X y suma N = N_I + X·N_II.
5. Comprobación con el cálculo matricial. Si no coinciden, la página avisa.

También calcula el movimiento vertical u horizontal de un nudo, o el relativo entre dos, con un estado auxiliar de carga unitaria: u = Σ(N·N_aux·L)/EA. El resultado se da como coeficiente/EA y con su sentido. Si las barras no tienen todas el mismo EA, se toma como referencia el de la primera.

La tracción es positiva. Si la cercha es hiperestática de grado 2 o más, o no se puede resolver nudo a nudo, se indica el motivo y se muestra solo el resultado matricial.

### Validación

Abre `cerchas.html?validar` para ejecutar 12 casos de referencia: cerchas isostáticas resueltas por el método de los nudos (incluida la del ejemplo y una Warren), casos hiperestáticos resueltos por compatibilidad, desplazamientos por trabajos virtuales, clasificación (grado GH = m + r − 2j) y detección de estructuras inestables. En los que tienen solución se comprueba también el procedimiento a mano, con cada incógnita posible.

Aparte se comprueban 10 casos del procedimiento: los ejercicios de examen con sus soluciones, una cercha con una clasificación poco habitual y dos que no tienen procedimiento. Los casos están en [validacion_cerchas.js](validacion_cerchas.js).

## Uso sin conexión

Toda la aplicación funciona abriendo los archivos HTML desde el disco, sin internet: no usa CDN, fuentes web ni peticiones de red. Los únicos enlaces externos son referencias bibliográficas del texto.

## Hoja de ruta

1. Contrastar los resultados del módulo de vigas con casos analíticos y referencias independientes.
2. Separar interfaz, modelo, solver y gráficos en módulos.
3. Incorporar más opciones de apoyos, tipos de sección y edición de cargas.
4. Añadir guardado e importación/exportación de modelos.

## Alcance

La calculadora actual es educativa y de apoyo al cálculo. Sus resultados deben contrastarse con casos de referencia y criterio profesional antes de usarse para decisiones de diseño estructural.
