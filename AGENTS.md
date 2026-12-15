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
- **Notación de transiciones**: usá el formato `"leído; escrito, movimiento"` — por ejemplo: `B;F,D`.
- **Movimientos válidos del cabezal**:
  - `I` (izquierda)
  - `D` (derecha)
  - `P` (parar)

## 5. Estética, animaciones y audio
- **Regla de diseño**: evitar el look genérico de interfaz autogenerada — **nada de píldoras ni etiquetas en mayúscula por defecto, pocas tarjetas, color plano con intención**.
- **Identidad visual** (inspirada en *críptico.es* y juegos de palabras):
  - **Superficies y geometría**: fondo principal cálido **color arena** (`#F4EDE1`), **panel lateral carbón** (`#1F1E1C`) con texto **hueso** (`#F6F1E7`), bloques de color plano y esquinas casi rectas (**4 a 6 px** de radio), agrupando por espacio y bloques de color en lugar de rodear todo con tarjetas y bordes.
  - **Tipografía**: `Barlow Condensed` peso 800 muy grande para marca, casilleros y elementos clave; `DM Sans` para lectura y controles; `JetBrains Mono` para notación formal, líneas de estado compactas y **siempre** para todo nombre de estado y todo símbolo del alfabeto (incluidos globitos de Cabi, mensajes de error y textos corridos) para que el `0` de `q0` no se confunda con la letra `O`.
  - **Cinta protagonista**: casilleros cuadrados oscuros (carbón) con letra hueso (`72–96 px` en escritorio, `56 px` en móvil), casillero bajo el cabezal en **terracota** (`#D95D39`) y blancos `ƀ` atenuados.
  - **Franjas de color plano por autómata**: Máquina de Turing (`#D95D39` terracota), AFD (`#C9971C` mostaza), Autómata de Pila (`#1E7A74` verde azulado), ALA (`#2B5B8A` azul).
  - **Íconos y controles**: usar exclusivamente **íconos SVG de trazo uniforme** (prohibido usar emojis en controles), control segmentado para opciones cortas como velocidad, atajos en popover `?` y barra de transporte fija abajo en móvil pensada para el pulgar.
- **Animaciones con carácter**: flip de ficha al escribir en una celda, rebote del cabezal al moverse, ola de rebote sobre la cinta al aceptar y sacudida horizontal al rechazar — **respetando siempre `prefers-reduced-motion`** para desactivar o simplificar movimientos.
- **Mascota (Cabi)**:
  - **Nombre y diseño**: **Cabi**, el cabezal de la Máquina de Turing hecho personaje en SVG inline plano (cuerpo cuadrado carbón de esquinas casi rectas, ojos grandes color hueso que siguen la celda actual y detalle terracota, sin degradados, brillos ni imágenes externas). Reemplaza al marcador triangular sobre la celda activa y lleva un cartelito con el estado actual.
  - **Personalidad**: compañera amable y cercana en español rioplatense con voseo; **nunca se burla de los errores de quien está aprendiendo**.
  - **Expresiones**: reposo (parpadeo), leyendo, moviéndose (`I` / `D` / `P`), escribiendo, aceptó (contento con salto), rechazó (mareado) y límite de pasos (sorprendido).
  - **Accesibilidad y control**: la mascota y su globito son **siempre decorativos** (`aria-hidden="true"`), mientras que toda la información crítica vive en la línea de estado con `aria-live`. Sus globitos pueden apagarse desde el interruptor **"Cabi habla"** en el popover `?` (persistido en `localStorage`), y bajo `prefers-reduced-motion` pasa a poses estáticas sin animación continua.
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
