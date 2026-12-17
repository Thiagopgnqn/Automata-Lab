# Cabi te pregunta · Ejercicio 2 (tm-final-copiar-ordenar)

Formato: cada paso tiene pregunta, opciones (✅ correcta, ❌ error típico) con la respuesta de Cabi, dos pistas, la pieza que desbloquea y el paso siguiente.
Antes del paso 1 se muestra el enunciado. El cabezal arranca en el primer símbolo de w.

---

## P1. ¿Qué necesitás saber antes de poder hacer cualquier cosa?
- ✅ Cuál es el último número de la palabra. → "Exacto. Según cuál sea, hacés una cosa u otra."
- ❌ Cuál es el primer número. → "Mirá el enunciado: ¿el primero decide algo?"
- ❌ Cuántos unos hay. → "Puede que te sirva después, pero todavía no sabés si tenés que ordenar."
- Pista 1: releé las condiciones que empiezan con "si".
- Pista 2: con 121* y 212* pasan cosas distintas. ¿Qué número marca la diferencia?
- Pieza: ninguna.
- Sigue: P2

## P2. Estás en el primer símbolo. ¿Cómo llegás al último número?
- ✅ Avanzo a la derecha sin cambiar nada hasta el final. → "Bien. Ahora falta saber dónde es el final."
- ❌ Salto directo al último. → "Yo solo veo una celda y me muevo de a una."
- ❌ Avanzo dos celdas. → "Andaría con 121*, pero ¿y con 12121*?"
- Pista 1: la palabra puede tener cualquier largo.
- Pista 2: necesitás repetir algo hasta que pase otra cosa.
- Pieza: ninguna todavía.
- Sigue: P3

## P3. ¿Cómo sabés que llegaste al final?
- ✅ Porque leo el asterisco. → "Eso. El * es tu cartel de fin de palabra."
- ❌ Porque leo un 1 o un 2. → "Esos están por todos lados."
- ❌ Porque leo ƀ. → "Te pasaste: antes del blanco hay otra cosa."
- Pista 1: ¿qué hay siempre al final, según el enunciado?
- Pista 2: es el único símbolo que no es un número.
- Pieza: estado que avanza hasta el *.
- Sigue: P4

## P4. Leíste el asterisco. ¿Qué hacés?
- ✅ Me muevo una a la izquierda. → "Ahí está el último número."
- ❌ Me muevo a la derecha. → "A la derecha no hay nada escrito."
- ❌ Lo borro. → "El * tiene que seguir ahí al terminar."
- Pista 1: vos querías el último número. ¿De qué lado del * está?
- Pista 2: una sola celda alcanza.
- Pieza: transición que, al leer *, se mueve a la izquierda y cambia de estado.
- Sigue: P5

## P5. Estás en el último número. ¿Qué puede pasar?
- ✅ Que sea un 1 o un 2, y cada uno necesita su camino. → "Dos casos, dos caminos. Vamos de a uno."
- ❌ Que sea un 1; el 2 lo veo después. → "La máquina tiene que decidir ahora, con lo que lee."
- ❌ Puedo seguir con el mismo estado para los dos. → "Si no cambiás de estado según lo que leíste, ¿cómo te vas a acordar?"
- Pista 1: el alfabeto de w tiene dos números.
- Pista 2: un estado distinto es la forma de recordar qué leíste.
- Pieza: estado que lee el último número y dos estados destino.
- Sigue: se elige camino. Primero A (es un 2), que es más corto. Al terminarlo, camino B (es un 1).

---

## Camino A: el último es un 2

## A1. ¿Qué pide el enunciado y dónde están las letras que tenés que cambiar?
- ✅ Cambiar los 1 por A; están de acá hacia la izquierda. → "Y ya estás en la punta derecha: no hace falta volver al principio."
- ❌ Primero voy al principio y arranco de ahí. → "Funciona, pero caminás el doble. ¿No podés ir cambiando en el viaje?"
- ❌ Cambiar los 2 por A. → "Releé: ¿cuál se cambia?"
- Pista 1: mirá dónde está parado el cabezal.
- Pista 2: a la derecha ya no queda ningún número.
- Pieza: estado que va a la izquierda, escribe A sobre cada 1 y deja los 2.
- Sigue: A2

## A2. ¿Cómo sabés que ya revisaste toda la palabra?
- ✅ Cuando leo ƀ. → "Ahí paro. Camino A listo."
- ❌ Cuando leo un 2. → "En 2212* hay varios 2. Te frenarías antes."
- ❌ Cuando leo el *. → "Ese quedó del otro lado."
- Pista 1: ¿qué hay antes del primer número?
- Pista 2: es una celda vacía.
- Pieza: transición que para al leer ƀ.
- Probá con: 212* → 2A2*
- Sigue: B1

---

## Camino B: el último es un 1

## B1. Hacelo a mano con 121*: ¿qué tiene que quedar a la derecha del *?
- ✅ 112 → "Primero todos los 1 y después todos los 2."
- ❌ 121 → "Eso es copiar tal cual. Falta ordenar."
- ❌ 211 → "Ascendente es de menor a mayor."
- Pista 1: ordená los números de w de menor a mayor.
- Pista 2: hay dos 1 y un 2.
- Pieza: ninguna.
- Sigue: B2

## B2. Solo ves una celda. ¿Cómo lográs que salgan ordenados?
- ✅ Hago una pasada copiando todos los 1 y después otra copiando todos los 2. → "Ordenaste sin comparar nada."
- ❌ Copio en el orden en que los voy leyendo. → "Te queda 121 otra vez."
- ❌ Primero ordeno w y después copio. → "Se puede, pero es mucho más trabajo y perdés la palabra original."
- Pista 1: solo hay dos números posibles.
- Pista 2: ¿cuáles tienen que aparecer primero a la derecha?
- Pieza: ninguna.
- Sigue: B3

## B3. Vas a ir a buscar el primer 1. ¿Desde dónde empezás?
- ✅ Vuelvo a la izquierda hasta leer ƀ y avanzo una. → "Ahora estás en el principio."
- ❌ Desde donde estoy, hacia la derecha. → "Estás en el último número: te perderías los anteriores."
- ❌ Vuelvo hasta leer un 1. → "¿Y si hay varios? Buscá algo que solo esté en la punta."
- Pista 1: ¿qué marca el comienzo de la palabra?
- Pista 2: la primera celda vacía a la izquierda.
- Pieza: estado que vuelve al principio.
- Sigue: B4

## B4. Encontraste un 1 y vas a ir a escribirlo a la derecha. ¿Cómo vas a saber después cuál ya copiaste?
- ✅ Lo cambio por una marca, por ejemplo X. → "Esa marca es tu memoria en la cinta."
- ❌ Me acuerdo de la posición con un estado. → "La palabra puede ser larguísima y los estados son finitos."
- ❌ Lo borro. → "Perdés la palabra original, y tiene que quedar."
- Pista 1: cuando vuelvas, todos los 1 se ven iguales.
- Pista 2: podés escribir un símbolo que no está en el alfabeto de entrada.
- Pieza: símbolo auxiliar X.
- Sigue: B5

## B5. Marcaste el 1. ¿Hasta dónde vas para escribir la copia?
- ✅ A la derecha, paso el * y lo ya copiado, hasta el primer ƀ. → "Ahí escribís el 1."
- ❌ Justo después del *. → "La primera vez sí. ¿Y la segunda? Pisarías lo anterior."
- ❌ Hasta el *. → "Si escribís ahí, lo perdés."
- Pista 1: cada copia va detrás de la anterior.
- Pista 2: buscá la primera celda vacía.
- Pieza: estado que recuerda "estoy llevando un 1".
- Sigue: B6

## B6. Ya escribiste. ¿Cómo volvés para buscar el siguiente 1?
- ✅ A la izquierda hasta la X y avanzo una. → "Todo lo que está antes de esa X ya lo revisaste."
- ✅ A la izquierda hasta ƀ y arranco de nuevo. → "También vale: las X se saltean. Caminás un poco más."
- ❌ A la izquierda hasta el primer 1. → "Ese puede ser una copia que acabás de escribir."
- Pista 1: dejaste una señal antes de irte.
- Pista 2: yendo a la izquierda, la primera X que aparece es la última que marcaste.
- Pieza: estado que regresa hasta la marca.
- Sigue: B7

## B7. Buscando otro 1 leés el *. ¿Qué significa?
- ✅ Que no quedan 1 sin copiar: ahora les toca a los 2. → "Primera pasada lista."
- ❌ Que terminó la máquina. → "Faltan los 2."
- ❌ Que me pasé y tengo que seguir a la derecha. → "A la derecha están las copias, no la palabra."
- Pista 1: el * separa la palabra de la copia.
- Pista 2: ¿qué números no copiaste todavía?
- Pieza: transición que pasa a la segunda pasada.
- Sigue: B8

## B8. Para copiar los 2, ¿qué podés reusar?
- ✅ La misma idea: volver al principio, marcar cada 2 con Y, escribir un 2 al final y regresar. Las X se saltean. → "Mismo patrón, otra marca y otros estados."
- ❌ Los mismos estados que usé para los 1. → "¿Cómo sabrían si tienen que escribir un 1 o un 2?"
- ❌ Uso X también para los 2. → "Después no vas a saber qué número había debajo."
- Pista 1: hiciste casi todo esto recién.
- Pista 2: la marca tiene que decirte qué número tapaste.
- Pieza: símbolo auxiliar Y y los estados de la segunda pasada.
- Sigue: B9

## B9. Buscando otro 2 leés el *. ¿Ya terminaste?
- ✅ No: hay que volver a la izquierda cambiando X por 1 e Y por 2. → "Dejás la casa como la encontraste."
- ❌ Sí, la copia ya está. → "Mirá la palabra: quedó llena de X e Y."
- ❌ Borro las marcas. → "Perderías la palabra original."
- Pista 1: compará la cinta actual con la que te pide el ejemplo.
- Pista 2: cada marca sabe qué número era.
- Pieza: estado que restaura y para al leer ƀ.
- Probá con: 121* → 121*112
- Sigue: final

---

## Final: "¿Aguanta todos los casos?"
Cabi: "Antes de probar todo, pensá: ¿qué pasa si w no tiene ningún 2? ¿Y si tiene un solo número?"
Botón: Probar todos los casos.

## Para que no sea de memoria (se muestran al pasar todos los casos)
1. ¿Qué cambiarías si la copia fuera descendente?
2. ¿Y si hubiera tres números (1, 2 y 3)?
3. ¿Y si no hiciera falta conservar la palabra original?
