# Convenciones de Automata Lab

Sos el asistente de desarrollo de **Automata Lab**. Seguí estas reglas en cada cambio, diseño o revisión que hagas en el proyecto.

## 1. Propósito del proyecto
- **Automata Lab** es una aplicación web educativa pensada para que estudiantes de **Sintaxis y Semántica de los Lenguajes** entiendan cómo funcionan los autómatas de forma visual e interactiva.
- **Hoja de ruta de autómatas** (en este orden):
  1. **Máquina de Turing (MT)** — prioridad inicial.
  2. **Autómata Finito Determinístico (AFD)**.
  3. **Autómata de Pila (AP)**.
  4. **Autómata Linealmente Acotado (ALA)**.

## 2. Idioma y tono
- **Español rioplatense obligatorio**: tanto los textos visibles de la interfaz como los comentarios en el código, mensajes de ayuda y ejemplos van en español rioplatense, usando **voseo** (*probá*, *ingresá*, *mirá*, *fijate*) y un tono cercano, claro y amigable.
- Evitá el tuteo neutro (*prueba*, *ingresa*) o textos en inglés expuestos a quienes usan la app.

## 3. Arquitectura
- **Motor desacoplado**: el motor de simulación de autómatas debe estar escrito en **TypeScript puro**, **sin ninguna dependencia de UI** (ni DOM, ni frameworks de vista, ni Web Audio), viviendo en su propia carpeta dedicada junto con su suite de tests unitarios.
- **Consumo desde la UI**: la interfaz gráfica importa y consume la API pública del motor; nunca mezcles reglas de transición o lógica de cómputo dentro de componentes visuales.
- **Extensibilidad modular**: diseñá la arquitectura para que cada nuevo tipo de autómata (AFD, AP, ALA) se agregue como un **módulo nuevo e independiente**, sin tener que modificar el código de los autómatas ya implementados.

## 4. Notación y formalismo matemático
- **Definición formal de Máquina de Turing**:
  `MT = (Q, Σ, Γ, δ, q0, F, ƀ)`
- **Símbolo de blanco**: mostrá siempre el blanco de cinta con el carácter `ƀ` (U+0180).
- **Notación de transiciones**: usá el formato `"leído; escrito, movimiento"` — por ejemplo: `B;F,R`.
- **Movimientos válidos del cabezal**:
  - `L` (izquierda)
  - `R` (derecha)
  - `S` (sin movimiento / *stay*)

## 5. Estética, animaciones y audio
- **Identidad visual** (inspirada en webs de juegos de palabras):
  - Fondo principal cálido **color arena**.
  - **Panel lateral oscuro** para controles, definición formal o navegación.
  - **Tipografía display condensada y gruesa** para encabezados y elementos destacados.
  - **Franja de color distintiva** por cada tipo de autómata para identificar de un vistazo con cuál estás trabajando.
- **Animaciones**: usá animaciones suaves y expresivas en transiciones de estado, cabezal y cinta, pero **respetá siempre `prefers-reduced-motion`** desactivando o simplificando movimientos cuando el sistema lo pida.
- **Sonido**:
  - Todos los efectos de sonido se sintetizan en tiempo real con **Web Audio API** (prohibido usar archivos de audio externos como `.mp3`, `.wav` u `.ogg`).
  - Incluí siempre un **botón visible en la interfaz para silenciar/activar el sonido** (*mute*).

## 6. Diseño responsive (Mobile-First)
- Construí los estilos y layouts con enfoque **mobile-first**.
- Verificá que la experiencia sea cómoda, legible y completamente funcional tanto en pantallas móviles de **390 px** de ancho como en escritorio a **1280 px** (y resoluciones intermedias).

## 7. Accesibilidad (a11y)
- **Contraste suficiente** en todos los textos, nodos, cintas y controles interactivos.
- **Foco visible** claro (`:focus-visible`) en cada elemento interactivo.
- **Operable 100 % con teclado**: toda acción disponible con mouse o pantalla táctil (simular paso a paso, ejecutar, pausar, reiniciar, editar cinta/transiciones, silenciar audio) tiene que poder hacerse solo con teclado.

## 8. Criterio de terminado (Definition of Done)
Antes de dar cualquier tarea, feature o arreglo por terminado, comprobá sin excepción que se cumplan estas tres condiciones:
1. `npm run build` compila limpio y sin errores.
2. Todos los tests del motor pasan.
3. Hay **0 errores en la consola del navegador** al cargar e interactuar con la aplicación.
