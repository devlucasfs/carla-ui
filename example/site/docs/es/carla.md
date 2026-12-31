# Introducción {#introduction}

Carla te da el control de C sin sus partes escondidas: la disposición de tus datos, las llamadas al sistema y lo que se ejecuta al compilar están todos escritos en el código.

Es un lenguaje de sistemas multiparadigma con su propio backend, Morgana. No hay LLVM que instalar, ni libc que enlazar, ni runtime que arrancar: un hello world es un binario estático de unos 14 KiB.

- **Explícito.** Sin conversiones implícitas y sin memoria reservada a escondidas en el núcleo del lenguaje.
- **Una palabra, un significado**, sea cual sea el contexto.
- **Tuplas en lugar de structs**, con el comportamiento agregado por `extend`.
- **Reflexión al compilar.** Los nombres, tamaños y notas de un tipo se vuelven valores comunes en tu programa.
- **El mismo código para una PC y para un chip.** `constexpr` elige el bloque que cada objetivo necesita.

Carla está en alpha: espera cambios que rompen código, y lee las [limitaciones conocidas](carla/known-limitations) antes de un proyecto serio.

## Del código al programa

Cada paso es una herramienta aparte con un solo trabajo, y puedes mirar lo que va de una a la siguiente:

| Paso | Quién lo hace | Qué hace |
| --- | --- | --- |
| 1 | [Norn](carla/macros) | Repite y elige código: todo lo que empieza con `@define`, `@for`, `@if` y `@match`. Solo ve tokens, nunca tipos |
| 2 | El compilador de Carla | Lee los tipos, los revisa, elige los bloques de [constexpr](carla/constexpr) con Runa, y escribe Morgana |
| 3 | [Morgana](morgana/introduction) | Optimiza y escribe el ensamblador del objetivo |
| 4 | [Sake](sake/overview) | Llama al ensamblador y al enlazador, con los comandos de un archivo que puedes leer |

Un error dice cuál se detuvo: `Norn:` es el primer paso, `Carla FAIL` con una línea de tu archivo es el segundo, y `Comptime error` es el tercero o el cuarto.

## Lo que no tiene

Saber lo que no está ahorra una búsqueda. Cada una de estas es a propósito:

- **Sin recolector de basura.** La memoria que pides con `alloc` es tuya hasta que llamas a `dump`. [Defer](carla/defer) mantiene los dos juntos.
- **Sin excepciones.** Un error es un valor que la función devuelve, y un [panic](carla/panic) es solo para lo que no puede seguir.
- **Sin closures y sin funciones sin nombre.** La dirección de una función no lleva datos consigo, así que da los datos como argumento.
- **Sin herencia.** Las [extensiones](carla/extend) agregan funciones a un tipo, y los [concepts](carla/concepts) dicen qué puede hacer un tipo.
- **Sin variables fuera de las funciones.** Lo que muchas funciones necesitan va de una a otra como puntero, así que una firma muestra todo lo que la función puede cambiar.

## References
- Primeros pasos|carla/getting-started
- Código fuente|https://github.com/devlucasfs/carla

# Primeros pasos {#getting-started}

De nada a un binario nativo en cuatro comandos, y el proyecto solo tiene archivos que puedes leer.

Instala Carla con este comando, en Linux. Compila todo desde el código fuente hacia `~/.carla`, y te dice si falta una herramienta:

```shell
bash <(curl -fsSL https://raw.githubusercontent.com/devlucasfs/carla/main/install.sh)
```

En Windows, usa el [instalador](https://github.com/devlucasfs/carla-windows-installer/releases).

## Tu primer proyecto

Tres comandos te llevan de una carpeta vacía a un binario nativo:

```shell | run
mkdir hello && cd hello
carla init      # creates src/main.crl, target.eva, Sake and core/constexpr.lua
carla build     # the result goes to target/
```

Un programa completo:

```carla file:src/main.crl
const io := @import("stdio");

@_start
int main = fn() {
    let language := "Carla";
    io.printf("Hello, World in %!\n", language);
    0
}
```

```output
Hello, World in Carla!
```

`@_start` trae el punto de entrada que llama a `main`. La última expresión, `0`, es el código de salida.

## Cómo leer los ejemplos

Para ser cortos, los demás ejemplos omiten los imports de `basic` y `stdio` (como `io`) y la función `main`: las líneas después de `-- in main` van dentro de `main`. El botón **Copiar** de esos ejemplos te da el programa completo, listo para compilar.

## Qué hace cada línea

| Línea | Significado |
| --- | --- |
| `const io := @import("stdio");` | Trae la biblioteca `stdio` y la llama `io`. El nombre lo eliges tú |
| `@_start` | Escribe el punto de entrada de este objetivo. Va solo una vez, en el archivo principal |
| `int main = fn() { ... }` | Una función sin parámetros que da un `int` |
| `let language := "Carla";` | Una variable, cuyo tipo viene del valor |
| `io.printf("... %!\n", language);` | Cada `%` es el siguiente argumento, sea cual sea su tipo: no hay `%d` ni `%s` en los que equivocarse |
| `0` | La última expresión, sin un `;`, es lo que la función devuelve |

## El código de salida

Lo que devuelve `main` es el código de salida del programa, que lee un shell o un script. Por costumbre, 0 significa que todo salió bien:

```carla
int check = fn(int found) { if found == 3 { 0 } else { 2 } }

-- in main
io.println("checking");
return check(2);
```

```output
checking
[exit 2]
```

`main` siempre da un `int`. Un `void main` es solo para las placas, donde no hay nadie que lo lea.

## Los archivos de un proyecto

| Archivo | Qué es |
| --- | --- |
| `src/main.crl` | Tu programa. Los demás archivos van a su lado, con [imports](carla/imports) |
| `target.eva` | El archivo principal, los [objetivos](carla/targets) y las [salidas](carla/build) |
| `core/constexpr.lua` | Los nombres que [constexpr](carla/constexpr) conoce, como `Linux` |
| `Sake` | Los comandos de la compilación. La mayoría de los proyectos nunca lo cambia |
| `target/` | Lo que produce la compilación. Se puede borrar sin problema |

El programa está en `target/<target>/native-bin/bin`, como `target/x86_64-linux/native-bin/bin`.

`carla init` escribe estos archivos en la carpeta donde estás, así que ejecútalo en una nueva: en una carpeta que ya tiene un proyecto escribiría encima de sus archivos.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# Variables y constantes {#variables-and-constants}

`:=` deduce el tipo y `const` desaparece al compilar, así que el código corto no te cuesta nada al ejecutarse.

```carla
const limit := 4 * 1024;      -- compile-time constant

-- in main
let a := 5;                   -- inferred type
int b = 6;                    -- explicit type
int c;                        -- declared now, assigned later
c = a + b;
c += 1;
c++;
io.printf("% %\n", c, limit);
```

```output
13 4096
```

Una constante no tiene dirección: cada uso de ella es el valor mismo, así que también puede ser el tamaño de un array (`.[int; limit]`).

Una constante también puede decir su tipo, `const limit: uint8 = 200;`, y vivir dentro de una función. Solo las constantes son globales: un programa no tiene variables fuera de sus funciones.

`let` y `var` declaran la misma variable. La diferencia entre ellos solo se nota en un [binding](carla/if), y a los dos se les puede asignar de nuevo. A un parámetro no: cópialo a una variable para cambiarlo.

## Sin conversiones implícitas

Un literal se adapta al tipo con el que se usa. Todo lo demás necesita `as`, así que un recorte siempre es visible en el código:

```carla
-- in main
let big := 300;
let small := big as ubyte;
io.printf("%\n", small);
```

```output
44
```

## Dónde existe un nombre

Una variable existe desde su línea hasta el final del bloque donde está. Un bloque es cualquier cosa entre llaves: el cuerpo de un `if`, de un bucle, o un par de llaves solas, que puedes usar para que un nombre dure poco.

```carla
-- in main
let total := 1;
{
    let extra := total + 1;       -- only exists in here
    total += extra;
}
io.printf("%\n", total);
```

```output
3
```

Un bloque interior ve los nombres del exterior, y no puede declarar uno de ellos otra vez con `let`. En muchos lenguajes la segunda `x` escondería la primera, y un cambio que querías para una iría a la otra:

```carla | fails
-- in main
let x := 1;
if x == 1 { let x := 2; io.printf("%\n", x); }
```

```output
x is already known
```

Cuando sí quieres el mismo nombre para otro valor, como con un segundo `err`, está [var en un binding](carla/if).

## Qué puede ser una constante

El valor de un `const` se tiene que conocer al compilar: un literal, o un cálculo entre literales y otras constantes.

```carla
const width := 4;
const height := width * 2 + 1;
const ratio := 3.5;
const debug := true;
const limit: uint8 = 200;

-- in main
io.printf("% % % %\n", height, ratio, debug, limit);
const area := width * height;       -- in a function, only for this function
io.printf("%\n", area);
```

```output
9 3.5 1 200
36
```

Un tipo en la constante es una promesa que se revisa ahí mismo, y no donde alguien la usa:

```carla | fails
const limit: uint8 = 300;

-- in main
io.printf("%\n", limit);
```

```output
the value 300 doesn't fit in `uint8` (compile-time overflow)
```

## Qué se revisa

Una asignación tiene que tener el tipo de la variable. El error dice los dos tipos:

```carla | fails
-- in main
let count := 5;
count = 2.5;
```

```output
can't assign a `float64` to `count`, which is a `int` (no implicit conversion; use `as`)
```

Y una operación entre dos variables también: un `int` más un `int32` es un error, aunque los dos sean enteros. Elige el tipo del resultado con `as`:

```carla
-- in main
let total := 5;
let part := 2 as int32;
io.printf("%\n", total + part as int);
```

```output
7
```

## Footer
Agrupa expresiones con `.( )`. `as` lee un tipo completo, así que escribe `.(x as int) * 2`: sin el grupo, `int *` se leería como un tipo de puntero.

# Literales y texto {#literals}

Lo que escribes es lo que obtienes: un número conserva todos sus dígitos hasta que tiene un tipo, y dos textos lado a lado son un solo texto, unido al compilar.

```carla
const name := "Carla";

-- in main
io.printf("% % % %\n", 255, 0xFF, 0o377, 0b1111_1111);
io.printf("% % %\n", 1e3, .5, 1.5e-3);
io.println("Hello, " name "!" " One text, no call.");
io.println("tab:\there, quote: \", backslash: \\, byte: \x41");
```

```output
255 255 255 255
1000.0 0.5 0.0015
Hello, Carla! One text, no call.
tab:	here, quote: ", backslash: \, byte: A
```

| Literal | Tipo |
| --- | --- |
| `12`, `0xFF`, `0o17`, `0b1010_0101` | `int`, o el tipo con el que se usa. `_` separa los dígitos de los que tienen prefijo |
| Un número que no cabe en 64 bits | El entero ancho más pequeño que lo contiene |
| `1.5`, `.5`, `1e3`, `1.5e-3` | `float64`, o el tipo con el que se usa |
| `true`, `false` | `bool` |
| `"text"` | `c_strz` |
| `nil`, `nullptr` | La dirección 0, un `generic_ptr` que se compara con cualquier puntero |

Los escapes son `\n`, `\r`, `\t`, `\0`, `\\`, `\"` y `\xNN`. No hay un literal para un carácter: `"a"[0]` es uno.

## Comentarios

`--` empieza un comentario que llega hasta el final de la línea. Pegado a un nombre y seguido de `;`, es el decremento:

```carla
-- in main
let x := 5;  -- a comment
x--;         -- a decrement, and a comment
io.printf("%\n", x);
```

```output
4
```

## Un texto son sus bytes y un cero

Un `c_strz` es la dirección del primer byte, y el texto termina en el primer byte que es 0, como en C. Los bytes son UTF-8, así que un acento ocupa dos de ellos. Un índice da un byte, que `printf` escribe como un número:

```carla
-- in main
let name := "Olá";
let size := 0;
while name[size] != 0 { size++; }
io.printf("% bytes, the first one is %\n", size, name[0]);
```

```output
4 bytes, the first one is 79
```

Para tener el tamaño sin contarlo, y para buscar, cortar y comparar, conviértelo en una [string](stdlib/strings).

`==` entre dos `c_strz` compara las **direcciones**, y no las letras. Dos literales iguales del mismo programa son la misma dirección, así que puede parecer que funciona hasta que uno de ellos viene de un archivo:

```carla
..@import("strings");
..@import("text");

-- in main
let letters := .[byte; 2] { 98, 0 };        -- "b", made by hand
let made := &letters as c_strz;
io.printf("% %\n", made == "b", made.to_string()::equals("b"::to_string()));
```

```output
0 1
```

## Textos largos

No hay un literal de muchas líneas. Los textos lado a lado son uno, y pueden estar en líneas distintas del archivo:

```carla
-- in main
io.print("usage: tool [options]\n"
         "  -v   says what it does\n"
         "  -h   shows this\n");
```

```output
usage: tool [options]
  -v   says what it does
  -h   shows this
```

## Cuándo recibe su tipo un número

Un literal toma el tipo del lugar a donde va, y uno que no cabe ahí es un error, nunca un recorte. En dos lugares un entero de hasta 64 bits ya es un `int`, y necesita su `as`:

| Lugar | ¿Basta `5` solo? |
| --- | --- |
| `const size: uint8 = 5;` | Sí |
| Una asignación: `size = 5;`, `size += 5;` | Sí |
| Una operación con una variable: `size + 5`, `size == 5` | Sí |
| Un argumento: `f(5)` | Sí |
| Una declaración de un float o de más de 64 bits: `float x = 2.5;`, `int128 y = 5;` | Sí |
| Una declaración de otro entero | No: `let size := 5 as uint8;` |
| Lo que da una función | No: `return 5 as uint8;` |

```carla
uint8 half_of = fn(uint8 n) { return n / 2; }
uint8 first = fn() { return 5 as uint8; }

-- in main
let size := first();
size += 5;
io.printf("% %\n", size, half_of(200));

let precise := 123456789012345678901234567890;      -- too big for 64 bits
io.printf("% is an %\n", precise, @typename(precise));
```

```output
10 100
123456789012345678901234567890 is an int128
```

# Operadores {#operators}

Son los de C, sin las sorpresas: una comparación es un `bool`, los operadores de bits atan más fuerte que ella, y una cadena como `a < b < c` es un error y no un bug.

```carla
-- in main
let a := 17;
let b := 5;
io.printf("% % % % %\n", a + b, a - b, a * b, a / b, a % b);
io.printf("% % % % %\n", a & b, a | b, a ^ b, a << 2, a >> 2);
io.printf("% % %\n", a > b && b > 0, a < b || b == 5, !true);
io.printf("%\n", .(a + b) * 2);
```

```output
22 12 85 3 2
1 21 20 68 4
1 1 0
44
```

De los que atan menos a los que atan más:

| Operadores | Uso |
| --- | --- |
| `\|\|` | O; el lado derecho solo se ejecuta cuando hace falta |
| `&&` | Y; lo mismo |
| `==` `!=` `<` `<=` `>` `>=` | Comparaciones, que dan un `bool` y no se pueden encadenar |
| `\|` | O de bits |
| `^` | O exclusivo de bits. `x ^ -1` invierte todos los bits: no existe `~` |
| `&` | Y de bits |
| `<<` `>>` | Desplazamientos; `>>` conserva el signo de un número con signo |
| `+` `-` | Suma y resta |
| `*` `/` `%` | Producto, división y residuo. Entre enteros la división recorta |
| `as` | Conversión a un tipo |
| `-x` `!x` `&x` `&&x` | Negativo, no, dirección, dirección de un temporal |
| `x.*` `x->0` `x[i]` `x.f()` `x::f()` | Acceso |

## Asignación

`=`, `+=`, `-=`, `*=`, `/=`, `%=`, `&=`, `|=`, `^=`, `<<=`, `>>=`, `++` y `--` son instrucciones y no valores, así que un `=` nunca se esconde dentro de una condición.

Una función se puede llamar solo por lo que hace. Si devuelve algo que nadie usa, el compilador da una advertencia, y `_ =` dice que es a propósito:

```carla
int save = fn(c_strz name) { io.printf("saved %\n", name); 0 }

-- in main
_ = save("notes");
defer _ = save("the end");
```

```output
saved notes
saved the end
```

`syscall!`, `atomic!` y los builtins, como `@setfield`, no dan advertencia.

```carla
-- in main
let flags := 0b0001;
flags |= 0b0100;
flags <<= 1;
flags++;
io.printf("%\n", flags);
```

```output
11
```

## Los enteros dan la vuelta

Un entero que pasa su límite vuelve por el otro extremo, en todos los objetivos y en todos los niveles de optimización. No es un error y no es indefinido, como lo es en C para los que tienen signo:

```carla
-- in main
let a := 255 as uint8;
let b := 127 as int8;
let c := 0 as uint8;
a += 1; b += 1; c -= 1;
io.printf("% % %\n", a, b, c);
```

```output
0 -128 255
```

Cuando el límite importa, compara antes de la suma, o hazla en un tipo más grande y mira el resultado.

## División

Entre enteros el resultado pierde su parte decimal, así que va hacia cero, y el residuo tiene el signo del primer número. `>>` es distinto con uno negativo: va hacia abajo.

```carla
-- in main
let n := -7;
io.printf("% % %\n", n / 2, n % 2, n >> 1);
io.printf("% %\n", 7 / 2, 7.0 / 2.0);
```

```output
-3 -1 -4
3 3.5
```

Para saber si un número es impar, compara con cero, `n % 2 != 0`: con `== 1` los negativos quedan fuera.

Un entero dividido entre cero detiene el programa: el procesador se niega, y no hay mensaje. Con literales no compila. Un float sigue IEEE 754 y continúa:

```carla
-- in main
let zero := 0.0;
io.printf("% %\n", 1.0 / zero, zero / zero);
```

```output
inf nan
```

## Floats e igualdad

Un float guarda el número más cercano que cabe en él, así que dos cálculos que dan lo mismo en papel pueden no ser iguales. Compara la distancia:

```carla
..@import("math");

-- in main
let sum := 0.1 + 0.2;
io.printf("% %\n", sum, sum == 0.3);
let far := sum - 0.3;
io.printf("%\n", far < 0.000001 && far > -0.000001);
```

```output
0.30000000000000004 0
1
```

## Solo se ejecuta lo necesario

El lado derecho de `&&` y `||` se ejecuta solo cuando el izquierdo no decidió. Es una garantía, así que una revisión puede proteger lo que viene después, como en `p != nil && p.* > 0`:

```carla
bool say = fn(c_strz name, bool answer) { io.printf("% ", name); answer }

-- in main
if say("a", false) && say("b", true) { io.print("never "); }
if say("c", true) || say("d", true) { io.println("done"); }
```

```output
a c done
```

## Una comparación no se puede encadenar

En C, `0 < a < 3` compara un 0 o un 1 con 3, y siempre es verdadero. Aquí no compila:

```carla | fails
-- in main
let a := 1;
if 0 < a < 3 { io.println("between"); }
```

```output
comparison operators can't be chained (use `a < b && b < c`)
```

## Footer
`.( )` agrupa. Los paréntesis comunes son solo para llamadas y parámetros, así que un grupo nunca se confunde con uno.

# Tipos {#types}

El ancho de un número es parte de su nombre, de 8 a 2048 bits, así que el mismo código significa lo mismo en todas las máquinas.

| Tipos | Significado |
| --- | --- |
| `int`, `uint` | Entero con el tamaño de palabra del objetivo |
| `int8` `byte` `ibyte`, `uint8` `ubyte` `char` | 8 bits |
| `int16` `short` `ishort`, `uint16` `ushort` | 16 bits |
| `int32` `word` `iword`, `uint32` `uword` | 32 bits |
| `int64` `long` `ilong`, `uint64` `ulong` | 64 bits |
| `int128` a `int2048`, `uint128` a `uint2048` | Enteros anchos, donde el objetivo los tiene |
| `float16` `half`, `float32` `float`, `float64` `double` | Punto flotante IEEE 754 |
| `float128` a `float1024` | Punto flotante con 34, 71, 147 y 300 dígitos |
| `bool` | `true` / `false` |
| `T*`, `generic_ptr`, `fn_ref` | Puntero con tipo, puntero sin tipo, dirección de función |
| `c_strz` | Texto terminado en cero, el tipo de `"..."` |
| `string`, `heap_string` | Tamaño y puntero, de `basic` |

```carla
-- in main
let third := 1.0 / 3.0;
let small := third as float;
io.printf("% % %\n", third, small, .(third * 10.0) as int);
```

```output
0.3333333333333333 0.33333334 3
```

Los floats se imprimen con los menos dígitos que devuelven el mismo número.

## Los límites

| Tipo | Desde | Hasta |
| --- | --- | --- |
| `int8` | -128 | 127 |
| `uint8` | 0 | 255 |
| `int16` | -32768 | 32767 |
| `uint16` | 0 | 65535 |
| `int32` | -2147483648 | 2147483647 |
| `uint32` | 0 | 4294967295 |
| `int64` | -9223372036854775808 | 9223372036854775807 |
| `uint64` | 0 | 18446744073709551615 |
| `float32` | Enteros exactos hasta 16777216 | Unos 7 dígitos |
| `float64` | Enteros exactos hasta 9007199254740992 | Unos 16 dígitos |

`int` tiene 64 bits en una PC y en un teléfono, 32 en el ESP32 y en el STM32, y 16 en el Arduino Uno. Para un número que tiene que ser igual en todos, como uno de un archivo o de la red, escribe el tamaño: `int32`, `uint8`.

`byte` tiene signo. Para los bytes de un archivo, `uint8` o `char` es lo que quieres cuando uno de ellos puede pasar de 127.

## Qué hace cada conversión

`as` nunca falla al ejecutarse el programa. Vale la pena saber qué da:

| De | A | Resultado |
| --- | --- | --- |
| Entero | Uno más pequeño | Conserva los bits bajos: `300 as uint8` es 44 |
| Entero | Uno más grande | El mismo número. Uno negativo sigue negativo, si el tipo nuevo tiene signo |
| Con signo | Sin signo del mismo tamaño | Los mismos bits: -1 es el número más grande |
| Float | Entero | Recorta la parte decimal, hacia cero |
| Entero | Float | El más cercano que cabe |
| `bool` | Entero | 0 o 1 |
| Puntero | `int`, `uint`, o uno de 64 bits | La dirección, y de vuelta |

```carla
-- in main
let minus := -1;
let price := -3.99;
let yes := true;
let high := 200 as uint8;
io.printf("% %\n", minus as uint8, minus as ulong);
io.printf("% % %\n", price as int, yes as int, high as int8);
io.printf("%\n", 9007199254740993 as float64);
```

```output
255 18446744073709551615
-3 1 -56
9007199254740992.0
```

Un literal es distinto: el compilador conoce su valor, así que uno que no cabe es un error y no un recorte.

```carla | fails
-- in main
io.printf("%\n", -1 as uint8);
```

```output
the value -1 doesn't fit in `uint8` (compile-time overflow)
```

De un número a un `bool`, compara y no conviertas: escribe `n != 0`. `n as bool` conserva el número como está, y un `bool` que tiene un 5 dentro es verdadero en un `if` y distinto de `true` en un `==`.

# Nombres de tipos {#using}

`using` le da un nombre a un tipo, y el nombre es un tipo propio: un `Id` no se guarda por accidente en un `Price`.

```carla
using Id = int;
using Point = |int, int|;

Id next_id = fn(Id last) { .(last as int + 1) as Id }

-- in main
let id := next_id(41 as Id);
let p := Point { 3, 4 };
io.printf("% %, % bytes\n", @typename(id), id as int, @sizeof(Point));
io.printf("%\n", sizeof(int32));
```

```output
Id 42, 16 bytes
4
```

Ir de un tipo a su otro nombre necesita `as`, que no cuesta nada cuando los dos tienen la misma disposición. `sizeof(T)` es la forma corta de `@sizeof`.

## Tipos dentro de tipos

Un `using` dentro de `extend` pertenece al tipo, y se lee con un punto:

```carla
using Buffer = |generic_ptr, uint|;
extend Buffer { using Size = uint16; }

-- in main
Buffer.Size n = 512 as Buffer.Size;
io.printf("%\n", n as int);
```

```output
512
```

`ns_using` hace lo mismo que `using`.

## Dónde te protege el nombre

Una variable, una asignación y un `return` piden el nombre exacto, y solo `as` va de uno al otro:

```carla | fails
using Id = int;
using Price = int;

-- in main
let id := 4 as Id;
Price price = id;
```

```output
You defined price as a Price but was found Id
```

Los argumentos de una llamada todavía no se revisan con el mismo cuidado: un `Id` entra en una función que recibe un `Price`. Es una de las [limitaciones conocidas](carla/known-limitations).

## El número conserva sus operadores

Un nombre de un número hace todo lo que hace el número, y el resultado conserva el nombre:

```carla
using Meters = float64;
using Seconds = float64;

float64 speed = fn(Meters distance, Seconds time) { distance as float64 / time as float64 }

-- in main
let far := 100.0 as Meters;
far += 50.0;
far = far * 2.0;
io.printf("% %, % a second\n", far as float64, @typename(far), speed(far, 20.0 as Seconds));
```

```output
300.0 Meters, 15.0 a second
```

## El orden en el archivo

Las funciones se pueden usar antes de estar escritas, y los tipos no: un `using` va arriba de la primera función que lo menciona. Cuando dos archivos necesitan los mismos tipos, ponlos en un tercero que los dos [importan](carla/imports).

# Números anchos {#wide-numbers}

Los enteros de hasta 2048 bits son números comunes en Carla. En C traerías una biblioteca como GMP y renunciarías a los operadores.

```carla
-- in main
let big := .(1 as uint256) << 200;
int1024 debt = -5;
float128 third = .(1 as float128) / 3;
io.printf("%\n%\n%\n", big + 1, debt * 1000000007, third);
```

```output
1606938044258990275541962092341162602522202993782792835301377
-5000000035
0.3333333333333333333333333333333333
```

Cada objetivo tiene su propio límite: x86_64 y LLVM llegan a 2048 bits, AVR y Xtensa a 64. Un tipo que el objetivo no tiene es un error de compilación, nunca un resultado equivocado.

## Un ejemplo que los necesita

El factorial de 20 es el último que cabe en 64 bits. Con `uint256` llega hasta el de 57, y el código no cambia:

```carla
uint256 factorial = fn(int n) {
    let all := 1 as uint256;
    for let i : 2..n + 1 { all *= i as uint256; }
    all
}

-- in main
io.printf("%\n", factorial(20));
io.printf("%\n", factorial(50));
```

```output
2432902008176640000
30414093201713378043612608166064768844377641568960512000000000000
```

## Bajar a un tamaño común

`as` conserva los bits bajos, como en cualquier otro entero. Para obtener otra parte, desplaza antes:

```carla
-- in main
let big := .(5 as uint128) << 100;
io.printf("% %\n", big as ulong, .(big >> 100) as int);
io.printf("% bytes\n", @sizeof(int2048));
```

```output
0 5
256 bytes
```

Dan la vuelta en su propio límite, se pasan a funciones y se devuelven desde ellas, viven en tuplas y arrays, y se imprimen con todos los dígitos. Solo una función de C no puede recibir uno.

## Footer
Los enteros son código nativo (cadenas de `adc`, `mul`, copias con SSE2). Los floats anchos son funciones de la biblioteca `wide`, y mucho más lentos que `float64`. Un programa que no usa estos números no los carga.

# Funciones {#functions}

Una función es una declaración como cualquier otra, cuyo valor es un `fn`. Aprendes una forma y sirve en el nivel superior, dentro de `extend` y dentro de un namespace.

```carla
int implicit = fn(int x) { x + 1 }            -- last expression, no `;`
int explicit = fn(int x) { return x + 2; }    -- keyword, always with `;`
int one_line = fn(int x) -> x + 3;            -- single expression

-- in main
io.printf("% % %\n", implicit(1), explicit(1), one_line(1));
```

```output
2 3 4
```

Los parámetros del mismo tipo pueden compartirlo, `fn(int w, h)`. Usa `return` para salir antes:

```carla
int clamp = fn(int x) {
    if x > 100 : return 100;
    if x < 0 : return 0;
    x
}

-- in main
io.printf("% % %\n", clamp(500), clamp(-3), clamp(42));
```

```output
100 0 42
```

## Varios valores

Una función devuelve varios valores como una tupla. Sin punteros de salida y sin una struct hecha solo para el retorno:

```carla
|int, bool| find = fn(int x) {
    if x > 2 { return x * 2, true; }
    0, false
}

-- in main
if let value, ok := find(4); ok { io.printf("%\n", value); }
```

```output
8
```

## Nada

Una función `void` termina sola. `return;` sale de ella antes de eso, y `_` es la forma implícita: lo último de un bloque, sin `;`.

```carla
void countdown = fn(int n) {
    if n < 0 { io.println("negative"); return; }
    if n == 0 { io.println("liftoff"); _ }
    io.printf("%\n", n);
    countdown(n - 1);
}

-- in main
countdown(2);
countdown(-1);
```

```output
2
1
liftoff
negative
```

`void f = fn() -> _;` es una función que no hace nada.

## Los parámetros

Un parámetro es un nombre para el valor que llegó, y no se le puede asignar. Para cambiarlo, cópialo a una variable:

```carla
int count_digits = fn(int n) {
    let left := n;
    let digits := 1;
    while left >= 10 { left /= 10; digits++; }
    digits
}

-- in main
io.printf("% %\n", count_digits(7), count_digits(12345));
```

```output
1 5
```

Los números, tuplas y punteros van por valor: la función recibe su propia copia, y lo que le hace no se ve afuera. Para cambiar algo de quien llamó, recibe un puntero. El `&` en la llamada se lo muestra a quien lee:

```carla
void add_to = fn(int* total, int n) { total.* += n; }

-- in main
let total := 10;
add_to(&total, 5);
io.printf("%\n", total);
```

```output
15
```

Un nombre que empieza con `_` dice que el parámetro no se usa, como en `fn(int _unused)`.

## El final de una función

La última expresión sin un `;` es el valor. Con un `if` o un `switch` al final, es el valor de la rama que se ejecutó. Un `;` ahí la vuelve una instrucción, y el valor se pierde.

Toda salida debería dar un valor. Cuando una no lo da, la función da **cero**, sin un error:

```carla
int price_of = fn(int size) {
    if size > 1 { return 7; }
    io.println("nobody returned here");
}

-- in main
io.printf("%\n", price_of(1));
```

```output
nobody returned here
0
```

En cambio, un valor del tipo equivocado no compila:

```carla | fails
int answer = fn() { "42" }

-- in main
io.printf("%\n", answer());
```

```output
You can't return a c_strz, because the expected type is int
```

## Llamarse a sí misma

Una función puede llamarse a sí misma, y puede llamar a una que está escrita después. Cada llamada tiene sus propias variables:

```carla
int power = fn(int base, int times) {
    if times == 0 : return 1;
    let half_way := power(base, times / 2);
    if times % 2 == 0 { half_way * half_way } else { half_way * half_way * base }
}

-- in main
io.printf("% %\n", power(2, 10), power(3, 5));
```

```output
1024 243
```

## References
- Pasar una función a otra|carla/fn-ref
- Usar una función de C|carla/unfold

# If y else {#if}

Un `if` puede ser una instrucción, un valor o un binding con una condición, así que un resultado y su revisión quedan juntos.

```carla
c_strz size_of = fn(int x) {
    if x > 100 { "big" } else if x > 10 { "medium" } else { "small" }
}

-- in main
io.println(size_of(50));
```

```output
medium
```

Las condiciones deben ser `bool`: escribe `x != 0`, no `x`. Es una clase de bugs de C que aquí no compila.

## Sin un bloque

`:` reemplaza las llaves cuando el cuerpo es una sola instrucción. En el `else` es opcional:

```carla
-- in main
let x := 5;
if x > 9 : io.println("huge"); else : io.println("not huge");
if x == 1 : io.println("one"); else if x == 5 : io.println("five"); else : io.println("other");
```

```output
not huge
five
```

## Como un valor

Un `if` con un `else` es una expresión, y puede ir en cualquier lugar donde puede ir una. Solo se ejecuta la rama elegida.

```carla
int sign = fn(int n) { return if n < 0 : -1 else if n == 0 : 0 else 1; }

-- in main
let age := 17;
let kind := if age >= 18 : "adult" else "minor";
io.printf("% %\n", kind, sign(-9));

let total := 100 + if age > 12 { let extra := age * 2; extra } else { 0 };
io.printf("% %\n", total, .(if age > 12 : 1 else 2) + 10);
```

```output
minor -1
134 11
```

Las dos ramas necesitan un valor del mismo tipo. Un literal toma el tipo de la otra rama, y `nullptr` el tipo del otro puntero. El valor de un `else` en línea sigue hasta donde puede, así que agrupa el `if` con `.( )` para usarlo en medio de un cálculo.

## Con un binding

`let` mantiene los nombres dentro del `if`; `var` los deja en el ámbito que lo rodea; `_` ignora un valor.

```carla
|int, c_strz| parse = fn(int x) {
    if x < 0 { return -1, "negative number"; }
    x, nullptr
}

-- in main
if let value, err := parse(-4); err != nullptr { io.println(err); }

if var n, _ := parse(8); false {}
io.printf("%\n", n);
```

```output
negative number
8
```

## El mismo nombre otra vez

Un `var` puede tomar el nombre de cualquier otra variable de la función, también con otro tipo. Nombres como `err` no necesitan un número al final.

```carla
using File = |int|;
extend File { void close = fn(self) { io.printf("closed %\n", self->0.*); } }

|File, c_strz| open = fn(int id) { return File { id }, "ok"; }
|int, bool| size_of = fn(File* f) { return f->0.* * 100, true; }

void work = fn() unsafe! {
    if var file, err := open(1); false {}
    defer file.close();
    if var size, err := size_of(&file); false {}      -- `err` was a `c_strz`, now it's a `bool`
    io.printf("% %\n", size, err);

    if var file, err := open(2); false {}             -- the first file is closed here
    defer file.close();
    io.println(err);
}

-- in main
work();
```

```output
100 1
closed 1
ok
closed 2
```

- **Es otra variable.** Un puntero a la anterior sigue apuntando a la anterior, y en un bloque interior la anterior vuelve al final del bloque.
- **Los `defer`s de la anterior** que están en el mismo bloque se ejecutan justo después de que la nueva tiene su valor, y solo una vez. En un `while var` o un `for var` esperan el final del bloque.
- **Da una advertencia,** que dice el tipo de antes y el de después. `unsafe!;` al inicio de un archivo la apaga en ese archivo, y `fn() unsafe! { ... }` en una función. No apaga nada más.

Un `let` nunca toma un nombre que está en uso.

## Junto con nopanic!

`unsafe!`, [nopanic!](carla/panic) y [volatile!](carla/volatile) van después de los parámetros, en cualquier orden y cada uno una vez:

```carla
|int, bool| half_of = fn(int x) { if x < 0 { panic!("negative"); } x / 2, true }
|int, c_strz| read = fn(int x) { x, "ok" }

int safe_half = fn(int n) nopanic! unsafe! {
    if var value, err := read(n); false {}
    if var value, err := half_of(value); false {}     -- no warning
    value
}

-- in main
io.printf("% %\n", safe_half(8), safe_half(-8));
```

```output
4 0
```

`nopanic!` detiene el panic, así que la segunda llamada da cero. `unsafe!` solo apaga la advertencia: el código que se genera es el mismo.

## Solo un bool

Un número, un puntero o un texto no es una condición. El error dice qué escribir:

```carla | fails
-- in main
let left := 3;
if left { io.println("some"); }
```

```output
must be `bool`, found `int` (compare explicitly, e.g. `x != 0`)
```

Los paréntesis alrededor de una condición no hacen falta, y para agrupar una parte de ella usa `.( )`:

```carla
-- in main
let age := 30;
let member := false;
let invited := true;
if age >= 18 && .(member || invited) { io.println("come in"); }
```

```output
come in
```

## Salir antes

Un `if` con un `return` para cada cosa que puede salir mal mantiene el resto de la función sin escalones hacia la derecha:

```carla
c_strz check = fn(int age, bool has_ticket) {
    if age < 0 : return "that isn't an age";
    if age < 18 : return "too young";
    if !has_ticket : return "no ticket";
    "welcome"
}

-- in main
io.println(check(-1, true));
io.println(check(20, false));
io.println(check(20, true));
```

```output
that isn't an age
no ticket
welcome
```

## Footer
`if var ...; false {}` es la forma usual de abrir una tupla en el ámbito actual.

# Switch {#switch}

Los cases nunca caen en el siguiente, una rama puede aceptar varios valores, y `where` agrega una guarda: el `break` olvidado de C no puede pasar.

```carla
c_strz describe = fn(int status) {
    switch status {
        case 200: "ok"
        case 301, 302: "redirect"
        case let code where code >= 500: "server error"
        default: "unknown"
    }
}

-- in main
io.println(describe(200));
io.println(describe(302));
io.println(describe(503));
io.println(describe(404));
```

```output
ok
redirect
server error
unknown
```

| Forma | Acepta |
| --- | --- |
| `case 1:` | Un valor. Un literal toma el tipo de lo que está en el `switch`, como un `char` |
| `case 1, 2, 3:` | Cualquiera de los valores |
| `case 1, 2 where cond:` | Uno de los valores, si la guarda también es verdadera |
| `case let x:` | Cualquier cosa, con el valor ligado a `x` |
| `case let x where cond:` | Cualquier cosa que pase la guarda |
| `default:` | Lo que quede |

## Como valor y como instrucción

Al final de una función, o después de un `return`, todo el `switch` es un valor, y cada rama es una expresión. En cualquier otro lugar cada rama es una instrucción, con su `;` o sus llaves:

```carla
-- in main
let door := 2;
switch door {
    case 1: io.println("a goat");
    case 2: {
        io.print("a ");
        io.println("car");
    }
    default: io.println("nothing");
}
```

```output
a car
```

Una rama con llaves puede tener sus propias variables, y su última expresión es el valor:

```carla
int cost = fn(int size) {
    switch size {
        case 1: 10
        case 2, 3: {
            let base := size * 8;
            base + 1
        }
        default: 0
    }
}

-- in main
io.printf("% % %\n", cost(1), cost(3), cost(9));
```

```output
10 25 0
```

## El orden cuenta

Las ramas se leen desde arriba, y gana la primera que coincide. Una guarda demasiado amplia esconde lo que viene después:

```carla
c_strz kind = fn(int n) {
    switch n {
        case let x where x > 10: "more than ten"
        case 50: "never reached"
        default: "small"
    }
}

-- in main
io.printf("% / %\n", kind(50), kind(3));
```

```output
more than ten / small
```

## Sin un default

Cuando nada coincide y no hay `default`, una instrucción no hace nada y un valor es **cero**, como una función sin un `return`. Omite el `default` solo cuando los cases son todo lo que puede llegar, como en un enum que hiciste tú:

```carla
using Light = enum { red, yellow, green };
int seconds = fn(Light now) {
    switch now {
        case .red: 30
        case .yellow: 3
        case .green: 25
    }
}

-- in main
io.printf("% %\n", seconds(.red), seconds(.green));
```

```output
30 25
```

## Qué puede ir en él

Enteros, `char`, `bool`, floats, enums y `c_strz`. Un texto se compara por su dirección, así que un `switch` sobre un `c_strz` es solo para literales de tu propio programa. Para un texto que viene de afuera, compara con [string](stdlib/strings) en un `if`.

`break` y `continue` dentro de un `switch` son del bucle que lo rodea, porque una rama termina sola:

```carla
-- in main
for let i : 0..9 {
    switch i {
        case 1: continue;
        case 4: break;
        default: io.printf("% ", i);
    }
}
io.println("end");
```

```output
0 2 3 end
```

# Enums {#enum}

Un valor que es uno de unos pocos nombres. En la máquina es un número, y en tu código no puede ser otra cosa por accidente.

```carla
using Parity = enum { none, even = 2, odd };

Parity other = fn(Parity p) {
    switch p {
        case .none: .none
        case .even: .odd
        default: .even
    }
}

-- in main
let p := Parity.even;
if other(p) == .odd { io.println("odd"); }
io.printf("% %\n", p as int, p != .none);
```

```output
odd
2 1
```

El primer nombre es 0, y uno sin número tiene el anterior más 1. `.even` toma el tipo del lugar a donde va: un argumento, un `return`, una comparación, un `case`. Donde nada dice el tipo, como en `let p := .even;`, escribe `Parity.even`.

Un número no es un `Parity`, ni al revés: `as` va de uno al otro. Es un `uint8` en la memoria si sus valores caben, y `enum[16] { ... }` pide otro tamaño.

## Funciones propias

Con [extend](carla/extend), lo que un enum sabe hacer se queda con él:

```carla
using Day = enum { monday, tuesday, friday = 4, sunday = 6 };

extend Day {
    bool is_free = fn(self) { self.* == .sunday }
    Day after = fn(self) {
        if self.* == .sunday : return .monday;
        .(self.* as int + 1) as Day
    }
}

-- in main
let day := Day.monday;
io.printf("% %\n", day.is_free(), day.after() == .tuesday);
let last := Day.sunday;
io.printf("% %\n", last.is_free(), last.after() == .monday);
```

```output
0 1
1 1
```

Los nombres están en orden, así que `<` y `>` también funcionan: `level > .low`.

## El nombre como un texto

En el programa un enum es solo su número, y eso es lo que escribe `printf`. Para tener los nombres, repite la lista una vez con [@for](carla/norn-control): `$n` es el nombre y `#$n` es su texto.

```carla
using Color = enum { red, green, blue };

c_strz name_of = fn(Color color) {
    @for n in (red, green, blue) {
        if color == Color.$n : return #$n;
    }
    "unknown"
}

-- in main
let color := Color.green;
io.printf("% %\n", color, name_of(color));
```

```output
1 green
```

## Lo que no compila

Un número no es un nombre, dos nombres no pueden tener el mismo valor, y un nombre que no está en la lista es un error en la línea donde lo escribiste:

```carla | fails
using Level = enum { low = 1, mid = 1 };

-- in main
io.println("never here");
```

```output
`mid` and `low` of this `enum` have the same value
```

## Footer
`as` no mira si el número tiene un nombre, y el hardware también puede dar uno que no tiene: un `switch` sobre él debería tener un `default`.

## References
- Registros con campos|carla/register-types

# Bucles {#loops}

Rangos para contar, `while let` para leer hasta que algo termina, y la forma de C cuando la necesitas. Todos se compilan al mismo código máquina que un bucle escrito a mano.

```carla
-- in main
for let i : 0..3 { io.printf("% ", i); }             -- range, end not included
for 0..2 { io.print("x "); }                          -- no variable
for int i = 0; i < 6; i += 2 { io.printf("% ", i); }  -- C style
for uint8 i : 1..=3 { io.printf("% ", i); }           -- end included, and a type
io.println("");
```

```output
0 1 2 x x 0 2 4 1 2 3
```

`for ;; { ... }` nunca termina solo. La forma de C también acepta un binding, con un nombre para cada valor:

```carla
|int, int| limits = fn() { 1, 5 }

-- in main
for let low, high := limits(); low < high; low++ { io.printf("% ", low); }
```

```output
1 2 3 4
```

## While

Un `while` mira su condición antes de cada vuelta, así que su cuerpo puede no ejecutarse nunca. Con un binding, la expresión se ejecuta otra vez en cada vuelta:

```carla
int next = fn(int x) { x + 1 }

-- in main
let i := 0;
while i < 3 { i++; }
while let n := next(i); n < 8 { i = n; }
io.printf("%\n", i);
```

```output
7
```

## Repeat

El cuerpo se ejecuta antes de la prueba, así que siempre se ejecuta al menos una vez. El `;` final es obligatorio.

```carla
-- in main
let i := 10;
repeat {
    io.printf("i is %\n", i);
    i++;
} while i < 3;
```

```output
i is 10
```

`break` y `continue` funcionan en todos los bucles, y todos aceptan la forma con `:`.

## Qué pasa con un rango

Los dos extremos se calculan solo una vez, antes de la primera vuelta, y el final puede ser cualquier expresión. Un rango que empieza después de su final no tiene vueltas:

```carla
int limit = fn() { io.print("asked once: "); 3 }

-- in main
for let i : 0..limit() { io.printf("% ", i); }
for let i : 5..2 { io.print("never"); }
for let i : -2..=0 { io.printf("% ", i); }
io.println("");
```

```output
asked once: 0 1 2 -2 -1 0
```

La variable del rango tiene el tipo de sus extremos, así que un `for let i : 0..count` con un count `ulong` da un `ulong`, que puede ser un índice sin un `as`. Solo existe dentro del bucle: para saber dónde se detuvo, guarda el número en una variable que declaraste antes.

```carla
-- in main
let list := .[int; 5] { 4, 8, 15, 16, 23 };
let where_ := -1;
for let i : 0..5 { if list[i] == 15 { where_ = i; break; } }
io.printf("%\n", where_);
```

```output
2
```

Solo sube y de uno en uno. Para bajar, o ir en pasos, usa la forma de C:

```carla
-- in main
for int i = 3; i > 0; i-- { io.printf("%... ", i); }
io.println("go");
```

```output
3... 2... 1... go
```

## Salir de los bucles

`break` termina el bucle donde está, y `continue` va a la siguiente vuelta; en la forma de C el paso también se ejecuta. No hay etiquetas, así que para salir de dos bucles a la vez ponlos en una función y usa `return`:

```carla
|int, int| find = fn(int wanted) {
    for let a : 1..10 {
        for let b : a..10 { if a * b == wanted : return a, b; }
    }
    0, 0
}

-- in main
if let a, b := find(42); a != 0 { io.printf("% x %\n", a, b); }
```

```output
6 x 7
```

# Bloques de valor {#value-blocks}

Una variable se puede calcular con su propio bloque. Los nombres temporales se quedan dentro de él, así que la función que lo rodea sigue siendo legible.

```carla
-- in main
let age := 20;

let next_decade := { int ->
    let tens := age / 10;
    tens * 10 + 10
};

let label := { c_strz ->
    switch age {
        case let n where n < 18: "minor"
        default: "adult"
    }
};

io.printf("% %\n", next_decade, label);
```

```output
30 adult
```

## La forma

El tipo va primero, luego `->`, luego las instrucciones, y la última expresión es el valor. Después de la llave de cierre va un `;`, porque todo es una declaración. El bloque ve las variables a su alrededor, y lo que declara termina con él.

Es bueno para un valor que necesita un bucle, que en otros lenguajes sería una variable que cambia y queda abierta a cambiar otra vez:

```carla
-- in main
let list := .[int; 4] { 3, 9, 4, 1 };

let biggest := { int ->
    let best := list[0];
    for let i : 1..4 { if list[i] > best { best = list[i]; } }
    best
};
io.printf("%\n", biggest);
```

```output
9
```

Un `return` en el bloque sale de toda la **función**, y no solo del bloque:

```carla
int price = fn(int age) {
    let discount := { int ->
        if age < 3 : return 0;              -- the price, and not the discount
        if age < 12 { 50 } else { 0 }
    };
    100 - discount
}

-- in main
io.printf("% % %\n", price(1), price(8), price(30));
```

```output
0 50 100
```

Solo va en una declaración. Para un argumento, dale un nombre antes de la llamada.

# Defer {#defer}

Escribe la limpieza junto a la reserva de memoria. `defer` ejecuta una llamada cuando la función termina, sea cual sea el `return` que se tomó, y el último se ejecuta primero.

```carla
void bye = fn(c_strz who) { io.println(who); }

-- in main
defer bye("first deferred");
defer bye("second deferred");
io.println("body");
```

```output
body
second deferred
first deferred
```

Uno más útil, con memoria:

```carla
-- in main
let text := io.sprintf("% + % = %", 2, 3, 2 + 3);
defer text.deinit();
io.println(text);
```

```output
2 + 3 = 5
```

Dentro del cuerpo de un `if` o de un bucle, se ejecuta al final de ese cuerpo.

## Cuándo se ejecuta

El valor del `return` se calcula primero, luego se ejecutan los `defer`s, y entonces la función da el valor. Así un `defer` puede liberar aquello de lo que se hizo el valor:

```carla
int say = fn(c_strz text, int n) { io.println(text); n }
int work = fn() {
    defer io.println("the defer");
    return say("the value", 3);
}

-- in main
io.printf("%\n", work());
```

```output
the value
the defer
3
```

Solo cuentan aquellos por los que pasó el programa. Un `return` arriba de un `defer` sale sin él:

```carla
void open = fn(int n) {
    defer io.println("close the door");
    if n == 0 : return;
    defer io.println("turn off the light");
    io.println("inside");
}

-- in main
open(0);
open(1);
```

```output
close the door
inside
turn off the light
close the door
```

## Qué guarda

Guarda la llamada, y no los valores: los argumentos se leen **cuando se ejecuta**. Una variable que cambió después del `defer` tiene ahí su valor nuevo:

```carla
-- in main
let step := 1;
defer io.printf("the defer sees %\n", step);
step = 2;
io.printf("now it is %\n", step);
```

```output
now it is 2
the defer sees 2
```

Eso es lo que quieres para un búfer que creció y cambió de dirección. Para guardar el valor de ahora, cópialo a una variable que nadie cambia.

## En un bucle

Se ejecuta al final de cada vuelta, así que un archivo que se abre en un bucle se cierra antes del siguiente:

```carla
void close = fn(int i) { io.printf("close %\n", i); }

-- in main
for let i : 0..3 {
    defer close(i);
    io.printf("use %\n", i);
}
```

```output
use 0
close 0
use 1
close 1
use 2
close 2
```

Un `return` desde dentro del bucle también lo ejecuta. **`break` y `continue` no, por ahora**: en la vuelta que terminan, se saltan los `defer`s del cuerpo. Donde importa, pon el cuerpo en una función, y sal de la vuelta con `return`:

```carla
void close = fn(int i) { io.printf("close %\n", i); }

void turn = fn(int i) {
    defer close(i);
    if i == 1 : return;
    io.printf("use %\n", i);
}

-- in main
for let i : 0..3 { turn(i); }
```

```output
use 0
close 0
close 1
use 2
close 2
```

## Qué puede ir después

Una llamada, o `_ = call();` cuando da un valor que no necesitas. Para más de una cosa, escribe una función o más de un `defer`. Un programa que termina por un [panic](carla/panic) no los ejecuta, a menos que haya un `nopanic!` en el camino.

# Panic {#panic}

Para lo que no puede seguir: un índice que no tiene sentido, un estado que no debería existir. `panic!` escribe la razón y el lugar, y termina el programa con el código 101. Para un error que quien llama puede manejar, [devuélvelo](stdlib/errors).

```carla
int percent = fn(int part, int all) {
    if all == 0 { panic!("percent of nothing"); }
    part * 100 / all
}

-- in main
io.printf("%\n", percent(1, 4));
io.printf("%\n", percent(1, 0));
```

```output
25
[exit 101]
```

El mensaje va a la salida de error, con el archivo, la línea y la columna:

```text
panic at src/main.crl:5:19: percent of nothing
```

## Una función que nunca entra en panic

Una función `nopanic!` siempre regresa. Si entra en panic, o lo hace cualquier cosa que llama, los `defer`s del camino se ejecutan y devuelve cero:

```carla
void closing = fn(c_strz what) { io.printf("closing %\n", what); }

int read_all = fn(int size) {
    defer closing("the file");
    if size > 100 { panic!("too big"); }
    size * 2
}

int safe_read = fn(int size) nopanic! { read_all(size) + 1 }

-- in main
io.printf("%\n", safe_read(10));
io.printf("%\n", safe_read(500));
io.println("still here");
```

```output
closing the file
21
closing the file
0
still here
```

Se hace al compilar, con una segunda versión de las funciones que pueden entrar en panic. No hay tabla que desenrollar, funciona en los microcontroladores, y un programa sin `nopanic!` no paga nada.

El cero no dice si hubo un panic o si la respuesta de verdad era 0. Cuando eso importa, devuelve `|T, bool|`, con `true` en el camino que salió bien.

## Antes del final

Una función llamada `on_panic` recibe la razón y el lugar:

```carla
void on_panic = fn(c_strz why, c_strz place) { io.printf("saving everything: %\n", why); }

-- in main
panic!("no more memory");
```

```output
saving everything: no more memory
[exit 101]
```

## En una placa

| Placa | Qué pasa |
| --- | --- |
| ESP32 | Escribe el mensaje y se reinicia |
| STM32 | Escribe el mensaje en el puerto serie y se detiene ahí |
| Arduino Uno | Se detiene ahí, con las interrupciones apagadas y sin mensaje. Usa `on_panic` para escribirlo |

## ¿Panic o error?

| Es | Usa |
| --- | --- |
| Un descuido de quien escribió el programa: un índice fuera de la lista, un estado que no puede ser | `panic!` |
| Algo que puede pasar en un buen día: un archivo que no está, un texto que no es un número | [Devuelve el error](stdlib/errors) |

Lo que el lenguaje no revisa tampoco entra en panic. Carla no ve un índice fuera de un array ni una lectura a través de un `nil`: el sistema detiene el programa, o este lee lo que no es tuyo. Revisa antes, donde el número viene de afuera:

```carla
int at = fn(int* list, int size, int i) {
    if i < 0 || i >= size { panic!("out of the list"); }
    list[i]
}

-- in main
let list := .[int; 3] { 7, 8, 9 };
io.printf("%\n", at(&list as int*, 3, 2));
io.printf("%\n", at(&list as int*, 3, 3));
```

```output
9
[exit 101]
```

La razón es cualquier `c_strz`, también uno que está en una variable.

## Footer
Un panic dentro de una biblioteca que ya se compiló no se puede detener. Una función llamada por su dirección desde un `nopanic!` también tiene que ser `nopanic!`, y el compilador lo dice.

# Tuplas {#tuples}

Carla no tiene `struct` ni `union`. Una tupla agrupa datos en el orden de la declaración, con una disposición que puedes predecir y medir.

```carla
using Person = |int, c_strz|;

Person make = fn() { 7, "Lucas" }
void birthday = fn(Person* p) { p->0.* += 1; }

-- in main
let p := make();
birthday(&p);

let q := Person { 30, "Ana" };         -- built in place

if let age, name := p; true { io.printf("% %\n", name, age); }
if let age, name := q; true { io.printf("% %\n", name, age); }
```

```output
Lucas 8
Ana 30
```

`p->0` es un puntero al miembro 0 y `p->0.*` es el miembro mismo, para leer o escribir. El tipo no necesita un nombre: `|int, bool| { 12, false }`.

## Leer y escribir los miembros

`->` necesita un puntero, así que en una variable toma su dirección antes. `p->1` es la dirección del miembro, y `p->1.*` es el miembro:

```carla
using Player = |c_strz, int, float64|;

-- in main
let ana := Player { "Ana", 10, 1.5 };
let p := &ana;
p->1.* -= 3;
p->2.* = 2.0;
io.printf("% % %\n", p->0.*, p->1.*, p->2.*);

if let name, life, _ := ana; true { io.printf("% %\n", name, life); }
```

```output
Ana 7 2.0
Ana 7
```

La segunda forma abre la tupla en variables nuevas, que son copias. Con [notas](carla/notes) los miembros tienen nombres, y `@destruct` los da todos a la vez.

Sin el puntero no compila:

```carla | fails
using Player = |c_strz, int|;

-- in main
let ana := Player { "Ana", 10 };
io.printf("%\n", ana->1.*);
```

```output
`->` needs a pointer to a tuple, found `Player`
```

## Una copia es otra

`let b := a;`, un argumento, un `return` y `p.*` copian todos los miembros. Un cambio en la copia no se ve en la primera:

```carla
using Point = |int, int|;
void try_to_move = fn(Point point) { let p := &point; p->0.* = 99; }
void move = fn(Point* p) { p->0.* = 99; }

-- in main
let a := Point { 1, 2 };
let b := a;
let first := &a;
let second := &b;
second->0.* = 5;
try_to_move(a);
io.printf("% %\n", first->0.*, second->0.*);

move(&a);
io.printf("%\n", first->0.*);

a = Point { 7, 8 };                 -- all the members at once
io.printf("% %\n", first->0.*, first->1.*);
```

```output
1 5
99
7 8
```

Solo se copian los miembros. Si uno de ellos es un puntero, las dos tuplas apuntan al mismo lugar.

## Una dentro de otra

```carla
using Point = |int, int|;
using Line = |Point, Point, c_strz|;

-- in main
let edge := Line { Point { 1, 2 }, Point { 3, 4 }, "edge" };
let p := &edge;
p->0->1.* = 8;                       -- the second member of the first one
io.printf("% % %\n", p->0->1.*, p->1->0.*, p->2.*);
```

```output
8 3 edge
```

`io.printf("%:#\n", edge)` escribe cualquier tupla con todo lo que hay dentro, que es la manera más rápida de mirar una: mira [stdio](stdlib/stdio).

## Cómo está en la memoria

Los miembros están en el orden en que los escribiste, cada uno en una dirección que su tipo puede usar, como en una struct de C. El orden cambia el tamaño:

```carla
using Loose = |byte, int, byte|;
using Tight = |int, byte, byte|;

-- in main
io.printf("% %\n", @sizeof(Loose), @sizeof(Tight));
io.printf("% %\n", @offsetof(Loose, 1), @offsetof(Loose, 2));
```

```output
24 16
8 16
```

Del miembro más grande al más pequeño, no hay huecos en medio. El compilador nunca cambia el orden por ti, así que una tupla puede ser la cabecera de un archivo o una struct de C.

## Con un solo miembro

Un `return` necesita la coma, para decir que es una tupla: `return value,;`. Al construirla con su nombre no hay nada especial: `Meters { 5 }`.

## References
- Dales nombres a los miembros|carla/notes
- Agrégale funciones|carla/extend

# Arrays {#arrays}

Un array vive donde lo declaras y tiene su tamaño en su tipo. `{::}` solo aparta el espacio, para un búfer que vas a llenar de todos modos.

```carla
-- in main
let a := .[int32; 3] { 1, 2, 3 };
a[1] = 20;

let sum := 0 as int32;
for let i : 0..3 { sum += a[i]; }

let buffer := .[ubyte; 16] {::};      -- only reserves the space
buffer[0] = 9;

io.printf("% %\n", sum, buffer[0]);
```

```output
24 9
```

## Arrays de arrays

Las llaves interiores no repiten el tipo. `.[T; N]*` es un puntero a un array:

```carla
int last = fn(.[int; 3]* list) { list.*[2] }

-- in main
let grid := .[.[int; 2]; 2] { { 1, 2 }, { 3, 4 } };
let list := .[int; 3] { 7, 8, 9 };
io.printf("% %\n", grid[1][0], last(&list));
```

```output
3 9
```

Un índice que es un literal se revisa: `list[5]` no compila. Uno que solo se conoce al ejecutar, no.

## Recorrer uno

Un array no sabe su tamaño cuando se ejecuta el programa, porque el tamaño está en el tipo. Una constante mantiene los dos juntos:

```carla
const DAYS := 4;

int total = fn(int* list, int count) {
    let sum := 0;
    for let i : 0..count { sum += list[i]; }
    sum
}

-- in main
let sales := .[int; DAYS] { 10, 0, 25, 7 };
io.printf("% in % days, % bytes\n", total(&sales as int*, DAYS), DAYS, @sizeof(sales));
```

```output
42 in 4 days, 32 bytes
```

`&sales as int*` es la manera usual de darle un array a una función: la dirección del primer elemento, y cuántos hay. Esta función sirve para cualquier tamaño, y para un pedazo de en medio: `total(&sales as int* + 1, 2)`.

## Los valores del inicio

Cada lugar necesita su valor: menos o más es un error. Para tenerlos todos iguales, o calculados, repite con [@for](carla/norn-control), y para ceros está `@zero`:

```carla
-- in main
let sevens := .[int; 5] { @for i in 0..5 sep ", " { 7 } };
let squares := .[int; 5] { @for i in 0..5 sep ", " { $i * $i } };
let empty := @zero(.[int; 3]);
io.printf("%:# %:# %:#\n", &sevens, &squares, &empty);
```

```output
{ 7, 7, 7, 7, 7 } { 0, 1, 4, 9, 16 } { 0, 0, 0 }
```

`{::}` no pone ceros: lo que hay ahí es lo que la memoria tenía antes. Escribe en un lugar antes de leerlo.

## Copias

`let b := a;` copia todos los elementos, y `a = b;` también:

```carla
-- in main
let a := .[int; 2] { 1, 2 };
let b := a;
b[0] = 9;
io.printf("% %\n", a[0], b[0]);
```

```output
1 9
```

Una función recibe un puntero, `.[int; 2]*` o `int*`, y no el array mismo.

## De tuplas y de textos

```carla
using Item = |c_strz, int|;

-- in main
let cart := .[Item; 2] { Item { "tea", 12 }, Item { "cake", 30 } };
let first := &cart as Item*;
for let i : 0..2 {
    let item := first + i;
    io.printf("% costs %\n", item->0.*, item->1.*);
}
```

```output
tea costs 12
cake costs 30
```

## Filas y columnas

```carla
const ROWS := 2;
const COLUMNS := 3;

-- in main
let grid := .[.[int; COLUMNS]; ROWS] { { 1, 2, 3 }, { 4, 5, 6 } };
grid[1][2] = 60;
for let row : 0..ROWS {
    for let column : 0..COLUMNS { io.printf("% ", grid[row][column]); }
    io.println("");
}
```

```output
1 2 3
4 5 60
```

Las filas están una después de otra en la memoria, así que recorrer las columnas en el bucle interior es la manera rápida. Para una lista que crece, usa `VEC` de [containers](stdlib/containers).

# Punteros y memoria {#pointers}

Leer a través de un puntero es `p.*`, después del nombre, así que una cadena se lee de izquierda a derecha y no de adentro hacia afuera.

```carla
-- in main
let x := 1;
let p := &x;        -- address of a variable
p.* = 10;           -- write through it
let t := &&5;       -- address of a temporary
io.printf("% %\n", x, t.*);
```

```output
10 5
```

Las sumas en un puntero cuentan elementos, como en C, y `p[i]` es `.(p + i).*`:

```carla
-- in main
let list := .[int; 4] { 1, 2, 3, 4 };
let first := &list as int*;
let last := first + 3;
io.printf("% %\n", first[1], last.*);

let nothing := nil as int*;
if nothing == nil : io.println("null");
```

```output
2 4
null
```

`generic_ptr` es un puntero sin tipo: dale uno con `as` antes de leerlo.

## El heap

`alloc(size)` da memoria en ceros y `dump(ptr)` la devuelve. En Linux son llamadas directas al sistema, sin una libc:

```carla
..@import("memory");

-- in main
let squares := alloc(32 as ulong) as int*;
defer dump(squares as byte*);

for let i : 0..4 { squares[i] = i * i; }
io.printf("% % %\n", squares[1], squares[2], squares[3]);
```

```output
1 4 9
```

## Qué es cada uno

| Forma | Resultado |
| --- | --- |
| `&x` | La dirección de la variable `x`, un `T*` |
| `&&value` | La dirección de un valor sin nombre, que se conserva hasta el final de la función |
| `p.*` | Lo que hay ahí, para leer o escribir |
| `p[i]` | El elemento `i` después de él |
| `p + n`, `p - n`, `p += n` | La dirección de `n` elementos después o antes |
| `p->n` | La dirección del miembro `n` de la tupla |
| `p as U*` | La misma dirección, vista como otro tipo |
| `p as int` | La dirección como un número |

## Cambiar lo que es de alguien más

```carla
void swap_ints = fn(int* a, int* b) {
    let old := a.*;
    a.* = b.*;
    b.* = old;
}

-- in main
let x := 1;
let y := 2;
swap_ints(&x, &y);
io.printf("% %\n", x, y);

let p := &x;
let q := &p;                         -- a pointer to a pointer
q.*.* = 50;
io.printf("%\n", x);
```

```output
2 1
50
```

## Recorrer una lista

`+=` mueve un puntero, y `!=` dice cuándo llegó al final. No hay `++` para ellos, y dos punteros no se pueden restar: para la distancia, usa sus números.

```carla
-- in main
let list := .[int; 4] { 10, 20, 30, 40 };
let now := &list as int*;
let end := now + 4;
while now != end {
    io.printf("% ", now.*);
    now += 1;
}
let start := &list as int*;
io.printf("- % items\n", .(end as int - start as int) / @sizeof(int));
```

```output
10 20 30 40 - 4 items
```

## Ver los bytes

Una conversión a `uint8*` muestra cómo se guarda un valor. En una PC el byte más bajo va primero:

```carla
-- in main
let color := 0x01020304 as uint32;
let bytes := &color as uint8*;
io.printf("% % % %\n", bytes[0], bytes[1], bytes[2], bytes[3]);
```

```output
4 3 2 1
```

## Sin un tipo

```carla | fails
-- in main
let x := 5;
let anything := &x as generic_ptr;
io.printf("%\n", anything.*);
```

```output
cannot dereference `generic_ptr`: it is an untyped pointer (cast it first, e.g. `as T*`)
```

## Espacio para muchos

El tamaño es en bytes: cuántos elementos, por el tamaño de uno. Lo que da `alloc` son puros ceros:

```carla
..@import("memory");
using Player = |c_strz, int|;

-- in main
let count := 100;
let players := alloc(.(count * @sizeof(Player)) as ulong) as Player*;
defer dump(players as byte*);

let tenth := players + 9;
tenth->0.* = "Ana";
tenth->1.* = 30;
io.printf("% % %\n", tenth->0.*, tenth->1.*, players->1.*);
```

```output
Ana 30 0
```

Cada `alloc` le pide al sistema al menos una página, 4096 bytes en Linux, así que es para pedazos grandes y no para un número. Para muchos pequeños están [arena y los asignadores](stdlib/allocators), y para listas [containers](stdlib/containers).

## Lo que el compilador no ve

Estos compilan, y son los errores que buscar cuando pasa algo extraño:

- **La dirección de una variable que terminó.** `fn() { let x := 1; &x }` da una dirección sobre la que escribe la siguiente llamada. Da el valor, o deja que quien llama traiga el lugar.
- **Leer a través de `nil`.** El programa se detiene con una señal del sistema, y sin una línea. Compara con `nil` antes.
- **Usar memoria después de `dump`**, o llamar a `dump` dos veces. Pon el `dump` en un `defer` justo después del `alloc`.
- **Pasarse del final.** Nadie revisa `p[i]`.

# Extensiones {#extend}

`extend` le da métodos a cualquier tipo, incluido `int`. Tienes la comodidad de los objetos mientras los datos siguen siendo una tupla común, sin vtable ni campo escondido.

```carla
using Person = |int, c_strz|;

extend Person {
    Person make = fn(int age, c_strz name) { age, name }
    void birthday = fn(self) { self->0.* += 1; }
    void show = fn(self) {
        if let age, name := self.*; true { io.printf("% is %\n", name, age); }
    }
}

extend int {
    int twice = fn(self) { self.* * 2 }
}

-- in main
let p := Person.make(17, "Lucas");     -- no self: called on the type
p.birthday();
p.show();
Person.show(&p);                        -- the same call, written out
Person.make(3, "Ana")::show();          -- `::` accepts a temporary
io.printf("%\n", 21::twice());
```

```output
Lucas is 18
Lucas is 18
Ana is 3
42
```

## Arrays de cualquier tamaño

`N` está disponible adentro:

```carla
extend .[int32; N] {
    int32 sum = fn(self) {
        let total := 0 as int32;
        for let i : 0 as ulong..N { total += self.*[i]; }
        total
    }
}

-- in main
let a := .[int32; 3] { 1, 2, 3 };
io.printf("%\n", a.sum());
```

```output
6
```

## Qué es self

`self` es un puntero al valor, así que `self.*` es el valor y `self->0.*` es el primer miembro de una tupla. Por eso un método puede cambiarlo. Un método llama a otro con `self.*.name()`:

```carla
using Counter = |int|;
extend Counter {
    void up = fn(self) { self->0.* += 1; }
    void up_twice = fn(self) { self.*.up(); self.*.up(); }
    Counter* and_up = fn(self) { self.*.up(); self }       -- gives itself back
}

-- in main
let counter := Counter { 0 };
counter.up_twice();
let same := counter.and_up();
same.*.up();
io.printf("%\n", same->0.*);
```

```output
4
```

Con un puntero, llega al valor antes del punto: `p.*.up()`. `p.up()` sería un método del tipo puntero, que también puede tener un `extend` propio.

## El punto y los dos dos puntos

| Forma | Para |
| --- | --- |
| `x.f()` | Una variable: el método recibe su dirección, y puede cambiarla |
| `value::f()` | Un literal, o lo que dio una función: se guarda en una variable escondida para esta llamada |
| `T.f(...)` | Una función sin `self`, que pertenece al tipo |
| `T.f(&x)` | El método, escrito como una función común |

```carla | fails
extend int { int twice = fn(self) { self.* * 2 } }

-- in main
let y := 21.twice();
```

```output
cannot take a reference to a temporary value of type `int` to use as `self` with `.`; call it with `::`
```

## Tipos que no son tuyos

`extend` acepta los tipos del lenguaje y de cualquier biblioteca. Un texto puede contar sus letras, y una lista puede sumarse:

```carla
extend c_strz {
    int count = fn(self) {
        let text := self.*;
        let n := 0;
        while text[n] != 0 { n++; }
        n
    }
}

using Node = |int, generic_ptr|;               -- a value, and the next one
extend Node {
    int total = fn(self) {
        let sum := 0;
        let now := self;
        while now != nil { sum += now->0.*; now = now->1.* as Node*; }
        sum
    }
}

-- in main
let word := "hello";
io.printf("% %\n", word.count(), "ab"::count());
let last := Node { 2, nil };
let first := Node { 1, &last as generic_ptr };
io.printf("%\n", first.total());
```

```output
5 2
3
```

Un tipo puede tener muchos `extend`, en muchos archivos, y métodos con el mismo nombre y otros parámetros. No se agrega nada al valor: `@sizeof` es el mismo con ninguno y con cincuenta.

# Concepts {#concepts}

Un concept dice qué debe poder hacer un tipo. Una función nombra un tipo con `<T: Concept>` una vez, y el concept vale en toda ella. El compilador lo revisa donde llamas a la función, así que el error es sobre tu tipo, y no sobre la línea 40 de la plantilla de alguien más.

```carla
concept Shape = T where (int) T.area() && (bool) T.fits_in(T);

using Box = |int, int, int|;
extend Shape for Box {
    int area = fn(self) { self->0.* * self->1.* }
    bool fits_in = fn(self, Box other) { let o := &other; self->0.* <= o->0.* && self->1.* <= o->1.* }
}
extend Shape for int {                        -- a square with this side
    int area = fn(self) { self.* * self.* }
    bool fits_in = fn(self, int other) { self.* <= other }
}
Box make_box = fn(int w, h) { return w, h, 0; }

T biggest = fn<T: Shape>(T a, T* b, T c) {
    let best := a;
    if b.*.area() > best.area() { best = b.*; }
    if c.area() > best.area() { best = c; }
    best
}

-- in main
let big := make_box(4, 5);
let box := biggest(make_box(2, 3), &big, make_box(1, 1));
let side := 8;
io.printf("% %\n", box.area(), biggest(3, &side, 5));
```

```output
20 8
```

Los nombres después de `where` son los métodos, con lo que devuelven entre paréntesis y lo que reciben después. El tipo puede ser de cualquier tamaño, incluida una tupla.

## Extender un concept para un tipo

`extend Shape for Box { }` es un [extend](carla/extend) que también promete algo: todo lo que `Shape` pide tiene que estar ahí, con los tipos correctos, y nada más. Un `extend Box { }` común con los mismos métodos también basta para ser un `Shape`, pero nadie lo revisa hasta la primera llamada.

```carla | fails
concept Shape = T where (int) T.area();

extend Shape for int { int size = fn(self) { self.* } }

-- in main
io.println("never here");
```

```output
`.size` isn't of `Shape`: put it in an `extend int`
```

## Más de uno

`+` une concepts, en una función, en un `extend` y en un concept propio:

```carla
concept Shape = T where (int) T.area();
concept Named = T where (c_strz) T.name();
concept Solid = Shape + Named;

using Square = |int|;
extend Shape + Named for Square {
    int area = fn(self) { self->0.* * self->0.* }
    c_strz name = fn(self) { "square" }
}
extend Shape for int { int area = fn(self) { self.* } }
Square square_of = fn(int side) { return side,; }

void show = fn<T: Solid>(T* it) { io.printf("% %\n", it.*.name(), it.*.area()); }
int both = fn<A, B>(A: Shape a, B: Shape + Named b) { a.area() + b.area() }

-- in main
let s := square_of(3);
show(&s);
io.printf("%\n", both(1, s));
```

```output
square 9
10
```

El concept también puede ir junto al parámetro, como en `both`. Dilo en uno de ellos, y vale para cada `T` de la función.

## Nada, o solo una marca

`concept Any = T where _;` no pide nada, así que todo tipo lo tiene. Un concept sin `where` es una marca, como el `Send` y el `Sync` de Rust: solo lo tiene un tipo con un `extend` para él, aunque esté vacío.

```carla | fails
concept Send = T;
extend Send for int { }

void give = fn<T: Send>(T _v) { io.println("given"); }

-- in main
give(5);
give(2.5);
```

```output
Type `float64` does not satisfy concept `Send`: there is no `extend Send for float64 {}`
```

## Qué revisa el compilador, y cuándo

En la declaración de la función revisa su cuerpo: con un `T` solo se puede usar lo que prometen los concepts. En cada llamada revisa el tipo que llegó. El error tiene el nombre de la función, el tipo y lo que falta:

```carla | fails
concept Shape = T where (int) T.area();
int double_area = fn<T: Shape>(T* shape) { shape.*.area() * 2 }

-- in main
let number := 2.5;
io.printf("%\n", double_area(&number));
```

```output
Type `float64` does not satisfy concept `Shape`: missing extended method `.area`
```

Cuenta un `extend` de cualquiera, también de una biblioteca que no escribiste, y también para un tipo del lenguaje. Así una función con concepts funciona con tipos que no existían cuando se escribió.

## Footer
`&&` va entre los métodos de un `where`, y `+` entre concepts.

## References
- Qué pasa dentro de la función|carla/generics
- Los concepts que ya existen|stdlib/concepts

# Una función para todos los tipos {#generics}

Una función con `<T: Concept>` se compila una vez, sean cuales sean los tipos que la llaman. Quien llama envía una tabla escondida con el tamaño de `T` y la dirección de sus métodos, así que diez tipos no hacen el programa diez veces más grande.

```carla
concept Any = T where _;
concept Order = T where (int) T.compare(T);
extend Order for int { int compare = fn(self, int other) { self.* - other } }

void swap_them = fn<T: Any>(T* a, T* b) { let old := a.*; a.* = b.*; b.* = old; }

int bytes_of = fn<T: Any, U: Any>(T* _a, U* _b) { @sizeof(T) + @sizeof(U) }

T most = fn<T: Order>(T* list, int count) {
    let best := list[0];
    let i := 1;
    while i < count { if list[i].compare(best) > 0 { best = list[i]; } i++; }
    best
}

-- in main
let x := 1 as int8; let y := 2 as int8;
swap_them(&x, &y);
io.printf("% %\n", x, y);

let wide := 5.0;
io.printf("%\n", bytes_of(&x, &wide));

let list := .[int; 4] { 3, 9, 4, 1 };
io.printf("%\n", most(&list as int*, 4));
```

```output
2 1
9
9
```

`T` viene de los argumentos, así que al menos un parámetro tiene que mencionarlo. Un número sin un `as` toma el tipo de los otros argumentos.

## Qué puede hacer un T

Dentro de la función nadie sabe qué tipo es `T`. Puedes copiarlo, devolverlo, guardarlo en una variable, recorrer un `T*`, pedir `@sizeof(T)`, llamar a los métodos de sus concepts y pasarlo a otra función que pide lo mismo o menos. Lo que necesita el tipo mismo es un error:

```carla | fails
concept Any = T where _;
bool less = fn<T: Any>(T a, b) { a < b }

-- in main
io.printf("%\n", less(1, 2));
```

```output
operator Lt doesn't apply to `T`: inside of the function only the methods of its concepts are known (e.g. `a.compare(b) < 0`, with `T: Ordered`)
```

Lo mismo vale para `printf` de un `T`, una conversión como `0 as T`, `@typename(T)`, y una tupla o un array con un `T` dentro. Pide un método que lo haga: `Summed` de [concepts](stdlib/concepts) tiene `zero` y `plus`.

## Qué cuesta

Una llamada a través de la tabla por cada método, uno o dos nanosegundos. No se nota al ordenar textos, y sí en un bucle que solo suma números. Donde eso importa, escribe la función para el tipo, o repítela con [@for](carla/norn-control):

```carla
@for t in (int, float64) {
    $t sum_all = fn($t* list, int count) {
        let sum := 0 as $t;
        let i := 0;
        while i < count { sum += list[i]; i++; }
        sum
    }
}

-- in main
let list := .[float64; 3] { 1.5, 2.0, 4.0 };
io.printf("%\n", sum_all(&list as float64*, 3));
```

```output
7.5
```

## La dirección

Dentro de una función que tiene el `T`, `::name<T>` es la dirección de otra. Una llamada por dirección no agrega la tabla escondida, así que envíala primero, con `@vtable(T)`:

```carla
concept Shape = T where (int) T.area();
extend Shape for int { int area = fn(self) { self.* * self.* } }

void show_area = fn<T: Shape>(T* v) { io.printf("%\n", v.*.area()); }

void later = fn<T: Shape>(T* v) {
    let f := ::show_area<T>;
    fn f(@vtable(T), v);
}

-- in main
let side := 4;
later(&side);
```

```output
16
```

La tabla dura tanto como la llamada que la trajo: no guardes su dirección.

## Listas de cualquier cosa

Con un `T*` y un índice, una función sirve para una lista de textos, de números y de tuplas:

```carla
concept Any = T where _;
using Point = |int, int|;

void put = fn<T: Any>(T* list, int at, T value) { list[at] = value; }
T last = fn<T: Any>(T* list, int count) { list[count - 1] }

-- in main
let names := .[c_strz; 2] { "Ana", "Bia" };
put(&names as c_strz*, 1, "Zoe");
io.println(names[1]);

let path := .[Point; 2] { Point { 1, 2 }, Point { 3, 4 } };
let end := last(&path as Point*, 2);
let p := &end;
io.printf("% %\n", p->0.*, p->1.*);
```

```output
Zoe
3 4
```

Todos los parámetros del mismo `T` necesitan el mismo tipo en una llamada:

```carla | fails
concept Any = T where _;
T pick = fn<T: Any>(T a, T _b) { a }

-- in main
io.printf("%\n", pick(1, "a"));
```

```output
can't call `pick`
```

## Footer
Un método no puede tener parámetros de tipo propios: escríbelo como una función. Para un tipo entero que cambia con `T`, usa una [macro](carla/macros), como hacen `VEC` y `MAP` de [containers](stdlib/containers).

## References
- Di qué tiene que hacer `T`|carla/concepts
- Direcciones de función|carla/fn-ref

# Sobrecargas {#overloads}

Las funciones pueden compartir un nombre cuando sus parámetros son distintos, así que quien llama no tiene que recordar `show_int` y `show_text`. La elección se hace al compilar.

```carla
void show = fn(c_strz text) { io.println(text); }
void show = fn(int n) { io.printf("number %\n", n); }

-- in main
show("text");
show(5);
```

```output
text
number 5
```

## Cómo se elige una

Primero va el número de argumentos, y luego sus tipos, que tienen que ser los exactos. Los métodos de un `extend` también pueden tener sobrecargas:

```carla
using Basket = |int|;
extend Basket {
    void add = fn(self) { self->0.* += 1; }
    void add = fn(self, int many) { self->0.* += many; }
    void add = fn(self, c_strz what) { io.printf("a %\n", what); self.*.add(); }
}

-- in main
let basket := Basket { 0 };
basket.add();
basket.add(5);
basket.add("cake");
let p := &basket;
io.printf("%\n", p->0.*);
```

```output
a cake
7
```

Lo que devuelve una función no cuenta: dos que solo difieren en eso son la misma función dos veces, y eso es un error.

Una función con un [concept](carla/generics) puede tener el mismo nombre que una común. Gana la común, que dice el tipo exacto:

```carla
concept Any = T where _;
void show = fn(int n) { io.printf("the number %\n", n); }
void show = fn<T: Any>(T _value) { io.println("something else"); }

-- in main
show(1);
show(true);
```

```output
the number 1
something else
```

## Cuando no puede elegir

Un literal cabe en muchos tipos. Si más de una forma lo acepta, di cuál con `as`:

```carla | fails
void show = fn(uint8 _n) { io.println("small"); }
void show = fn(int64 _n) { io.println("big"); }

-- in main
show(5);
```

```output
the call `show(int)` is ambiguous (use `as` to choose). Candidates:
```

Y cuando ninguna lo acepta, el error lista todas las que existen:

```carla | fails
void show = fn(c_strz text) { io.println(text); }
void show = fn(int n) { io.printf("%\n", n); }

-- in main
show(2.5);
```

```output
no overload of `show` accepts (float64)
```

## Footer
Escribe las formas antes de la primera función que las llama, en el mismo archivo. Una llamada que está arriba de ellas puede terminar en `Function show__ov_... not found`, que es un bug del compilador. La dirección de un nombre sobrecargado, `::show`, tampoco existe: usa una función con un nombre propio.

# Funciones variádicas {#variadics}

La función sabe cuántos argumentos recibió y, con `dyn`, el tipo de cada uno. El `va_arg` de C no sabe ninguno de los dos.

```carla
int sum = fn([]int nums) {
    if var count, list := nums; false {}
    let total := 0;
    for let i : 0 as ulong..count { total += list[i]; }
    total
}

void kinds = fn([]dyn) {
    if var count, types, values := varargs; false {}
    for let i : 0 as ulong..count { io.println(types[i]); }
}

-- in main
io.printf("% %\n", sum(1, 2, 3), sum());
kinds(1, "a", true);
```

```output
6 0
int
c_strz
bool
```

`[]T` acepta cualquier número de `T`s. `[]dyn` acepta valores de cualquier tipo, con los nombres de sus tipos. Sin un nombre, el parámetro se llama `varargs`.

## Con parámetros fijos antes

El variádico siempre es el último. Lo que va antes es obligatorio en cada llamada:

```carla
void log = fn(c_strz who, []int nums) {
    if var count, list := nums; false {}
    io.printf("%: % numbers", who, count);
    if count > 0 as ulong : io.printf(", the first is %", list[0]);
    io.println("");
}

-- in main
log("Ana");
log("Bia", 4, 5);
```

```output
Ana: 0 numbers
Bia: 2 numbers, the first is 4
```

Los argumentos se vuelven un array en la función que llama, así que `list` es un puntero a él y solo es válido hasta que la función termina. `count` es un `ulong`.

Cada argumento se revisa. Uno de otro tipo no compila:

```carla | fails
int sum = fn([]int _nums) { 0 }

-- in main
_ = sum(1, "a");
```

```output
variadic argument 2 of `sum` must be a `int`, found `c_strz`
```

`printf` es una de estas, con `[]dyn`: así sabe qué es cada `%`. Un `nil` solo no tiene tipo, así que dale uno: `nil as byte*`.

# Direcciones de función {#fn-ref}

Una función puede ser un argumento, como en C, pero la llamada lo dice: `fn f(...)` llama a una dirección y `f(...)` llama a un nombre, así que siempre sabes cuál estás leyendo.

```carla
extend int { void show = fn(self) { io.printf("int %\n", self.*); } }

void greet = fn(c_strz who, int times) { io.printf("% x%\n", who, times); }
void apply = fn(fn_ref f) { fn f("Ana", 2); }

-- in main
apply(::greet);                 -- `::name` is the address

let g := ::greet;               -- it can be in a variable
fn g("Lucas", 1);

let show := ::int.show;         -- a method takes a pointer to its value
let n := 5;
fn show(&n);
```

```output
Ana x2
Lucas x1
int 5
```

## Una lista de funciones

Como una dirección es un valor, una tabla de ellas reemplaza un `switch` largo:

```carla
void add_one = fn(int* n) { n.* += 1; }
void times_two = fn(int* n) { n.* *= 2; }

-- in main
let steps := .[fn_ref; 3] { ::add_one, ::times_two, ::times_two };
let n := 1;
for let i : 0..3 {
    let step := steps[i];
    fn step(&n);
}
io.printf("%\n", n);
```

```output
8
```

`fn` necesita el nombre de una variable después, así que saca la dirección del array o de la tupla antes de llamarla.

## Una función con sus datos

No hay closures: lo que la función necesita va con ella, en una tupla. Así un botón o un timer guarda qué hacer:

```carla
using Button = |c_strz, fn_ref, generic_ptr|;

void count_up = fn(int* clicks) { clicks.* += 1; }
void press = fn(Button* button) {
    let action := button->1.*;
    fn action(button->2.*);
}

-- in main
let clicks := 0;
let ok := Button { "Ok", ::count_up, &clicks as generic_ptr };
press(&ok);
press(&ok);
io.printf("%\n", clicks);
```

```output
2
```

Aquello a lo que apunta `generic_ptr` tiene que existir mientras alguien la pueda llamar.

## Una respuesta

Una llamada por dirección no devuelve nada. Dale el lugar de la respuesta:

```carla
void square = fn(int n, int* answer) { answer.* = n * n; }

-- in main
let f := ::square;
let answer := 0;
fn f(7, &answer);
io.printf("% %\n", answer, f == ::square);
```

```output
49 1
```

Nadie revisa estos argumentos, ni cuántos son ni sus tipos. Míralos primero cuando un programa con callbacks hace algo extraño.

## Footer
Un `fn_ref` es solo una dirección: los argumentos no se revisan y la llamada no devuelve un valor, así que escribe el resultado a través de un puntero. No hay closures ni funciones sin nombre, y un nombre sobrecargado no tiene una sola dirección. Una función con un [concept](carla/generics) da su dirección como `::name<T>`, dentro de otra que tiene el `T`.

# Declaraciones {#unfold}

Las funciones se pueden usar antes de la línea donde están escritas, porque el precompilador las declara por ti. `unfold` es esa declaración, para cuando la necesitas a mano.

```carla
unfold int is_odd = fn(int n);

int is_even = fn(int n) { if n == 0 { 1 } else { is_odd(n - 1) } }
int is_odd  = fn(int n) { if n == 0 { 0 } else { is_even(n - 1) } }

-- in main
io.printf("% %\n", is_even(10), is_odd(10));
```

```output
1 0
```

| Forma | Uso |
| --- | --- |
| `unfold T name = fn(...);` | La función viene más adelante en el mismo programa |
| `extern T name = fn(...);` | La función viene de otro programa, como una biblioteca de C |
| `export T name = fn(...) { ... }` | Conserva el nombre crudo del símbolo, para que otros puedan enlazarlo. No puede tener sobrecargas |

## Desde C y hacia C

```carla
export int triple = fn(int x) { x * 3 }   -- `long triple(long)`, for a header of C

-- in main
io.printf("%\n", triple(14));
```

```output
42
```

Un `extern` necesita su biblioteca al enlazar: `carla build -l shared:m`, o el campo `libs` del [artefacto](carla/build).

## Las tres palabras

Todas dicen que un nombre existe, y difieren en dónde está su código:

- **`unfold`**: está aquí, más abajo. El precompilador escribe uno para cada función del archivo, así que casi nunca lo vas a necesitar.
- **`extern`**: está en otro programa, que trae el enlazador. El nombre es exactamente el que escribiste, y los tipos son una promesa que nadie puede revisar: si la función de C recibe un `int` de 32 bits, escribe `int32`.
- **`export`**: está aquí, y otros pueden buscarla por este nombre.

Las que no tienen `export` reciben un nombre más largo en el binario, con los tipos de sus parámetros. Eso permite que dos de ellas tengan el mismo nombre en tu código.

| C, en Linux x86_64 | Carla |
| --- | --- |
| `char`, `unsigned char` | `int8`, `uint8` |
| `short`, `int`, `long` | `int16`, `int32`, `int64` |
| `float`, `double` | `float32`, `float64` |
| `const char *` | `c_strz` |
| `void *`, un puntero a una función | `generic_ptr`, `fn_ref` |
| `struct { int32_t a; double b; }` | `\|int32, float64\|`, con la misma disposición |

# Namespaces y símbolos {#namespaces}

Agrupa nombres sin prefijos, y dale a un símbolo un segundo nombre sin una función que lo envuelva: `set_symbol!` no cuesta ninguna llamada.

```carla
namespace math {
    int twice = fn(int x) { x * 2 }
    int four_times = fn(int x) { twice(twice(x)) }
    namespace deep { int thrice = fn(int x) { x * 3 } }
}

set_symbol! dup = math.twice;        -- another name for the same symbol
set_symbol! m = math;                -- works for namespaces too

-- in main
io.printf("% % % %\n", math.four_times(2), math.deep.thrice(2), dup(4), m.twice(5));
```

```output
8 6 8 10
```

Los tipos, las constantes y `extend` también pueden ir en un namespace. El mismo namespace se puede abrir más de una vez, y dentro de él sus nombres no necesitan el prefijo.

## Con tipos y constantes

```carla
namespace shop {
    const tax := 10;
    using Item = |c_strz, int|;
    int with_tax = fn(Item* item) { item->1.* + item->1.* * tax / 100 }
}

namespace shop {                                   -- opened again, here or in another file
    Item make = fn(c_strz name, int price) { return name, price; }
}

-- in main
let tea := shop.make("tea", 200);
io.printf("% %\n", shop.with_tax(&tea), shop.tax);
let cake := shop.Item { "cake", 5 };
let p := &cake;
io.println(p->0.*);
```

```output
220 10
cake
```

Dentro del namespace, `tax` e `Item` son nombres cortos, y afuera siempre llevan el `shop.` antes.

## ¿Un namespace o un import?

`const shapes := @import("./shapes.crl");` ya pone todo un archivo detrás de un nombre, que elige quien importa. Eso basta para casi toda biblioteca. Un `namespace` es para cuando el nombre tiene que ser el mismo para todos, o para más de un grupo en un archivo.

# Macros {#macros}

El precompilador, Norn, repite código por ti antes de que el compilador lo vea. Es la manera más corta de darles el mismo método a muchos tipos.

```carla
@define SQUARE(T) {
    extend T { T square = fn(self) { self.* * self.* } }
}

@for t in (int, int32) { SQUARE($t) }

-- in main
let x := 5;
io.printf("%\n", x.square());
```

```output
25
```

Una macro es privada de su archivo, y `our @define` u `our @match` también se la da a quien importa el archivo.

## Valores

Un valor es un literal: un número, un texto, `true`, `false` o `nil`. Para cualquier otro código usa llaves.

```carla
@define SIZE 4;
@define NAME "Carla";
@define DEBUG;                  -- it exists, without a value

const first := SIZE;
@redef SIZE 8;                  -- changes it from here on
const second := SIZE;
@undef SIZE;                    -- `SIZE` is a common name again

-- in main
io.printf("% % %\n", first, second, "I am " NAME);
```

```output
4 8 I am Carla
```

## Parámetros

Un parámetro puede decir qué acepta, así que un error aparece en la llamada y no dentro de la macro. El mismo nombre puede tener varias formas, elegidas por los argumentos.

```carla
int max_of = fn(int a, b) { if a > b { a } else { b } }

@define MAX(a) { a }
@define MAX(a, b) { max_of(a, b) }

@define GETTER(name: identifier, value: int) {
    int get_ ## name = fn() { value }      -- `##` joins two names
    c_strz name ## _text = fn() { #name }  -- `#` makes a text
}
GETTER(age, 17)

@define CONST(p: |identifier, literal|) { const p::0 := p::1; }
CONST(|answer, 42|)

@define COUNT(list: []expr) { list::len }

-- in main
io.printf("% %\n", MAX(3), MAX(3, 8));
io.printf("% % % %\n", get_age(), age_text(), answer, COUNT(1, 2, 3));
```

```output
3 8
17 age 42 3
```

| Tipo | Acepta |
| --- | --- |
| `identifier` | Un nombre |
| `literal`, `string`, `int` | Cualquier literal, un texto, un entero |
| `expr` | Una expresión |
| `type` | Un tipo |
| `block` | Un `{ ... }` |
| `token`, `tt` | Un token; un token o un grupo entero |
| `any` | Lo que venga, lo mismo que sin tipo |
| `\|a, b\|` | Una tupla de tipos: `p::0` y `p::1` son sus elementos |
| `[]kind` | Cualquier número de ellos: `list::len` los cuenta |

## Repite el texto

Un argumento va a cada lugar donde está su nombre, y no es un valor que se calculó antes. Una llamada que aparece dos veces se ejecuta dos veces:

```carla
@define DOUBLE(a) { a + a }
int ask = fn() { io.print("asked "); 4 }

-- in main
io.printf("%\n", DOUBLE(ask()));
io.printf("% %\n", 3 * DOUBLE(2), 3 * .(DOUBLE(2)));
```

```output
asked asked 8
8 12
```

La segunda línea muestra la otra trampa: `3 * 2 + 2` es 8. Pon el cuerpo de una macro que es un cálculo entre `.( )`, como en `@define DOUBLE(a) { .(a + a) }`. Y cuando una función puede hacer el trabajo, usa una función.

## Instrucciones

Una macro puede ser algunas líneas de una función. En la llamada no hay `;`:

```carla
@define CLAMP(value, low, high) {
    if value < low { value = low; }
    if value > high { value = high; }
}

-- in main
let volume := 50;
CLAMP(volume, 0, 11)
io.printf("%\n", volume);
```

```output
11
```

Una variable que la macro declara se queda en tu función, así que dos llamadas en el mismo bloque la declaran dos veces, lo que es un error. Es una razón más para la función.

## Un tipo para cada tipo

Lo que hace una macro y nada más puede hacer es escribir tipos enteros:

```carla
@define PAIR(Name: identifier, T: type) {
    using Name = |T, T|;
    extend Name { T first = fn(self) { self->0.* } }
}

PAIR(Numbers, int)
PAIR(Texts, c_strz)

-- in main
let a := Numbers { 1, 2 };
let b := Texts { "left", "right" };
io.printf("% %\n", a.first(), b.first());
```

```output
1 left
```

## Un argumento del tipo equivocado

```carla | fails
@define GETTER(name: identifier) { const name := 1; }
GETTER(5)

-- in main
io.println("never here");
```

```output
Norn: @define GETTER: argument 1 ('name') doesn't match its type
```

## Footer
Una macro se ejecuta antes de que el compilador conozca ningún tipo. Para decidir por el tipo, usa [reflexión](carla/reflection); para decidir por la máquina, usa [constexpr](carla/constexpr).

## References
- Repetir y elegir código|carla/norn-control
- Una sintaxis tuya|carla/match
- Norn|https://github.com/devlucasfs/norn

# Repetir y elegir código {#norn-control}

Una tabla de valores escrita una vez se puede volver constantes, funciones y la revisión de que coinciden. Cuando se agrega una línea a la tabla, no se olvida nada más.

```carla
@for |name, value| in (|red, 1|, |green, 2|, |blue, 4|) {
    const $name := $value;
}
@for i in 1..=3 { int square_$i = fn() { $i * $i } }

-- in main
let powers := .[int; 4] { @for i in 0..4 sep ", " { $i * $i * $i } };
io.printf("% % %\n", red | blue, square_3(), powers[3]);
```

```output
5 9 27
```

| Después de `in` | Recorre |
| --- | --- |
| `0..4`, `0..=4` | Números, sin y con el final |
| `range(0, 10, 2)` | Números con un paso |
| `(a, b, c)` | Una lista de cualquier cosa |
| `(\|a, 1\|, \|b, 2\|)` | Una lista de tuplas, con un nombre para cada elemento: `@for \|k, v\| in ...` |
| `$name` | Una lista que está en un `@define name { (a, b, c) }` |

`sep ", "` va entre las vueltas, y `$_index` es el número de la vuelta, desde 0. `@zip` recorre varias listas al mismo tiempo:

```carla
@zip name, value in (one, two), (1, 2) { const $name := $value; }

-- in main
io.printf("% %\n", one, two);
```

```output
1 2
```

## Condiciones

`@if` conserva un bloque y tira los demás. `@assert` detiene la compilación con tu mensaje.

```carla
@define WORD 8;
@define FAST;

@assert WORD ge 4, "the word is too small";

@if WORD eq 8 and FAST { const mode := "fast, 64 bits"; }
@elseif WORD eq 4      { const mode := "32 bits"; }
@else                  { const mode := "slow"; }

-- in main
io.println(mode);
```

```output
fast, 64 bits
```

Las comparaciones son `eq`, `ne`, `lt`, `le`, `gt` y `ge`, unidas por `and`, `or` y `not`. Un nombre solo es verdadero cuando está definido.

```carla | fails
@define WORD 2;
@assert WORD ge 4, "the word is too small";

-- in main
io.println("never built");
```

```output
Norn: @assert failed: the word is too small
```

## Un archivo dentro del programa

`@embed` es el texto de un archivo, así que el binario no lo necesita al ejecutarse:

```carla file:src/motto.txt | save
small and explicit
```

```carla
-- in main
io.print(@embed("./motto.txt"));
```

```output
small and explicit
```

## La lista con un nombre

Cuando la misma lista se usa en muchos lugares, escríbela una vez:

```carla
@define colors { (red, green, blue) }

@for c in $colors { const id_ ## $c := $_index; }

-- in main
io.printf("% %\n", id_red, id_blue);
@for c in $colors { io.printf("% ", #$c); }
io.println("");
```

```output
0 2
red green blue 
```

Agrega un color a la lista, y la constante y el texto vienen con él.

## Uno dentro de otro

```carla
-- in main
@for a in 1..=3 {
    @for b in 1..=3 { io.printf("% ", $a * $b); }
    io.println("");
}
```

```output
1 2 3 
2 4 6 
3 6 9 
```

El binario tiene las nueve llamadas, una después de otra, porque el precompilador las escribió. Para muchas vueltas usa un [bucle](carla/loops) del lenguaje, que es un solo pedazo de código que se repite.

Un error dentro de un `@for` apunta a la línea del `@for`, porque las líneas que creó no están en tu archivo.

# Una sintaxis tuya {#match}

`@match` cambia un patrón de tokens por una plantilla, dondequiera que aparezca. Un bloque como `unless`, o un pequeño lenguaje para tus pruebas, no tiene que esperar a que el compilador lo tenga.

```carla
@match { unless(cond:$expr) body:$block } { if !.($cond) $body }

-- in main
let ready := false;
unless(ready) { io.println("not ready"); }
```

```output
not ready
```

El primer token es el ancla y tiene que ser literal, como `unless`. `name:$kind` captura un pedazo, con los [tipos de las macros](carla/macros), y `$name` lo pone en la plantilla. `#$name` lo pone como un texto.

```carla
@match { show value:$expr; } { io.printf("% = %\n", #$value, $value); }

-- in main
let a := 2;
show a + 3;
```

```output
a + 3 = 5
```

## Pedazos que se repiten

`name..$( ... )` captura un grupo muchas veces. Después van el separador y cuántos: `*` para cualquier número, `+` para al menos uno.

```carla
@match { print_all[items..$(v:$expr),*]; } { ...$(io.println($items::v);) }
@match { numbers[items..$(v:$expr),+] }    { .[int; 3] { ..$($items::v) } }

-- in main
print_all["a", "b"];
let list := numbers[4, 5, 6];
io.printf("%\n", list[2]);
```

```output
a
b
6
```

En la plantilla, `$items::v` es el pedazo de esta vuelta. `..$( ... )` repite con el mismo separador del patrón, y `...$( ... )` sin ninguno.

Un pedazo que puede no estar es un grupo con `?`:

```carla
@match { log text:$literal $(at line:$int)?; } { io.printf("% [%]\n", $text, #$line); }

-- in main
log "saved" at 12;
log "closed";
```

```output
saved [12]
closed []
```

## ¿Vale la pena?

Quien lee tu código conoce Carla, y no conoce tu sintaxis. Una función tiene un nombre que buscar y un tipo que revisar, y el editor la sigue. Guarda `@match` para lo que una función no puede hacer: recibir un bloque, o una forma con palabras propias, como en una tabla de pruebas:

```carla
@match { expect value:$expr => wanted:$expr; } {
    if .($value) == .($wanted) { io.printf("ok    %\n", #$value); }
    else { io.printf("WRONG % gives %\n", #$value, $value); }
}

int twice = fn(int n) { n * 2 }

-- in main
expect twice(4) => 8;
expect twice(5) => 11;
```

```output
ok    twice(4)
WRONG twice(5) gives 10
```

## Footer
Un `$expr` sigue hasta el siguiente token del patrón, así que pon uno después: `unless(cond:$expr)` funciona, y `unless cond:$expr body:$block` se llevaría también el bloque.

# Notas {#notes}

Un miembro de una tupla puede llevar metadatos entre comillas invertidas. El compilador los lee, tu programa no paga por ellos, y la disposición no cambia.

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;

-- in main
io.println(@note(Person, 1, "json"));
```

```output
years
```

Las notas son pares `key:"value"` separados por espacios, como los struct tags de Go. Por convención, `id` es el nombre del miembro y `json` es su clave en JSON. Cualquier otra clave es tuya para usar.

## Nombres para los miembros

`@destruct` declara una variable para cada miembro, con el nombre de su nota `id` o de otra clave:

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;
Person make = fn() { 7, 17 as byte }

-- in main
let p := make();

@destruct(p);
io.printf("% %\n", id, age);

@destruct(p, "json");
io.printf("% %\n", user_id, years);
```

```output
7 17
7 17
```

## Los miembros mismos

Lo que da `@destruct` depende de lo que le das. De un **puntero**, cada nombre es el miembro mismo: cambiarlo cambia la tupla. De un **valor**, cada nombre es una copia.

```carla
using Player = |c_strz `id:"name"`, int `id:"life"`|;

extend Player {
    void hurt = fn(self, int by) {
        @destruct(self);                -- `self` is a pointer
        life -= by;
        if life < 0 { life = 0; }
        io.printf("% has %\n", name, life);
    }
}

-- in main
let ana := Player { "Ana", 10 };
ana.hurt(3);
ana.hurt(9);

@destruct(ana);                         -- a value: a copy
life = 99;
let p := &ana;
io.printf("% %\n", life, p->1.*);
```

```output
Ana has 7
Ana has 0
99 0
```

No cuesta nada, y los métodos de una tupla grande se vuelven tan fáciles de leer como los de una clase. `&life` es la dirección del miembro. Los nombres tienen que estar libres: un parámetro o una variable llamada `life` en la misma función sería un error.

Los miembros sin la nota se saltan, y siguen teniendo su número.

## Qué puede salir mal

Las notas se revisan al compilar. Un valor sin comillas, una clave repetida o un espacio que falta son errores en la línea del tipo, y también lo es pedir una clave que no está:

```carla | fails
using Player = |c_strz `id:"name"`|;

-- in main
io.println(@note(Player, 0, "json"));
```

```output
member 0 of `Player` has no note key `json`
```

Para preguntar antes, está `@hasnote`.

## References
- Leerlas|carla/reflection

# Reflexión de tipos {#reflection}

Pregúntale al compilador sobre un tipo y recibe un valor común. No hay una tabla de tipos en el binario, como la hay en Go o Java.

```carla
using Person = |int `id:"id"`, byte `id:"age" json:"years"`|;

-- in main
io.printf("% % %\n", @sizeof(Person), @alignof(Person), @offsetof(Person, 1));

if let name, size, align, fields := @typeinfo(Person); true {
    io.printf("%: size %, align %, % fields\n", name, size, align, fields);
}

if let type, offset, size, note := @fieldinfo(Person, 1); true {
    io.printf("% at %, % byte, %\n", type, offset, size, note);
}

if @hasnote(Person, 0, "xml") : io.println("has xml"); else : io.println("no xml");
```

```output
16 8 8
Person: size 16, align 8, 2 fields
byte at 8, 1 byte, id:"age" json:"years"
no xml
```

`T / v` significa que el builtin acepta un tipo o un valor. Los índices y las claves deben ser literales.

| Builtin | Resultado |
| --- | --- |
| `@typeof(v)` | El tipo de `v`, que sirve donde va un tipo |
| `@typename(T / v)` | El nombre del tipo |
| `@sizeof(T / v)`, `@alignof(T / v)` | Tamaño y alineación en bytes |
| `@offsetof(T / v, i)` | Posición del miembro `i` en bytes |
| `@typeinfo(T / v)` | Nombre, tamaño, alineación y número de miembros |
| `@fieldinfo(T / v, i)` | Tipo, posición, tamaño y nota de un miembro |
| `@note(T / v, i, "key")`, `@hasnote(...)` | El valor de una clave; si existe |
| `@fieldindex(T / v, "key", "value")` | Índice del miembro con esa nota |
| `@field(ptr, "key", "value")`, `@field(ptr, i)` | El miembro mismo, para leer o escribir |

## Un miembro por su nota

`@field` encuentra un miembro por su nombre en lugar de por su posición, así que agregar uno al inicio de la tupla no rompe nada:

```carla
using Person = |int `id:"id"`, byte `id:"age"`|;
Person make = fn() { 7, 17 as byte }

byte age_of = fn(Person* p) { return @field(p, "id", "age"); }
void set_age = fn(Person* p) { @field(p, "id", "age") = 30; }

-- in main
let p := make();
set_age(&p);
io.printf("%\n", age_of(&p));
```

```output
30
```

## Recorrer todos los miembros

El índice tiene que ser un literal, y [@for](carla/norn-control) escribe literales. Juntos visitan cada miembro de un tipo:

```carla
using Player = |c_strz `id:"name"`, int `id:"life"`, bool `id:"alive"`|;

-- in main
@for i in 0..3 {
    io.printf("% is a % in the byte %\n", @note(Player, $i, "id"), @typename(@fieldtype(Player, $i)), @offsetof(Player, $i));
}
```

```output
name is a c_strz in the byte 0
life is a int in the byte 8
alive is a bool in the byte 16
```

Para escribir un valor con los nombres de sus miembros no lo necesitas: `io.printf("%:#\n", player)` lo hace.

## Qué se pregunta, y qué no se guarda

Todo esto se responde al compilar, y la respuesta es un número o un texto en el programa. Por eso el tipo y el índice se tienen que conocer ahí. Un tipo que llega al ejecutar no existe en Carla: para elegir según él, usa un [enum](carla/enum) que guardas junto al valor.

## References
- Tipos y miembros como valores|carla/type-builtins

# Tipos como valores {#type-builtins}

El código para cualquier tipo necesita los tipos de sus partes. Estos builtins los dan, y sirven donde va un tipo, así que una macro que crea un contenedor o un serializador no necesita una lista de casos. Necesitan un tipo real, no el `T` de un [concept](carla/generics).

```carla
using Person = |int `id:"id"`, byte `id:"age"`|;

-- in main
let p := Person { 7, 17 };
@typeof(p) copy = p;
@fieldtype(Person, 1) age = 30 as byte;
@elemtype(int32*) n = 5 as int32;
io.printf("% % %\n", @typename(copy), @typename(age), @typename(n));

io.printf("% members\n", @fieldcount(Person));
if @hasfield(Person, "id", "age") : io.println("has an age");
io.printf("% % %\n", @kind(Person), @kind(byte*), @kind(1.5));

let empty := @zero(Person);
io.printf("%:#\n", empty);
```

```output
Person byte int32
2 members
has an age
tuple pointer float
Person {
    id: 0,
    age: 0
}
```

`@kind` mira a través de los otros nombres de un tipo y da `int`, `uint`, `float`, `bool`, `string`, `c_strz`, `tuple`, `array`, `pointer` o `void`.

## Un nombre que llega al ejecutar

`@field` necesita el nombre en el código. `@setfield` y `@getfield` aceptan cualquier `c_strz`, como uno de un formulario o de una línea de comandos, y necesitan `reflect`:

```carla
..@import("reflect");
using Person = |int `id:"id"`, byte `id:"age"`|;

-- in main
let p := Person { 7, 17 };
let name := "age";

let set  := @setfield(&p, "id", name, 30 as byte);
let miss := @setfield(&p, "id", "a" as c_strz, 30 as byte);

let age := 0 as byte;
let got := @getfield(&p, "id", name, &age);
io.printf("% % % %\n", set, miss, got, age as int);
```

```output
1 0 1 30
```

El tipo del valor también elige el miembro: el resultado es `false`, y nada cambia, cuando ningún miembro **de ese tipo** tiene el nombre. Cuando el nombre es un literal las dos cosas se revisan al compilar, y un número toma el tipo del miembro: `@setfield(&p, "id", "age", 30)`.

## Qué dan @kind y @zero

```carla
using Id = int;
using Color = enum { red, green };

-- in main
io.printf("% %, % %\n", @typename(Id), @kind(Id), @kind(Color), @kind(.[int; 2]));
io.printf("% % %\n", @zero(int), @zero(float64), @zero(bool));
let text := @zero(c_strz);
io.printf("%\n", text == nil);
```

```output
Id int, uint array
0 0.0 0
1
```

`@zero` funciona para un número, una tupla, un puntero y un array: todos sus bytes son cero.

# JSON {#json}

Una llamada serializa un tipo, y las claves ya están en el binario: el compilador recorre el tipo, así que no se descubre nada al ejecutar.

```carla
..@import("json");

using Address = |string `json:"street"`, uint16 `json:"number"`|;
using Person = |int `id:"id" json:"user_id"`, byte `id:"age"`,
                Address `json:"address"`, int `json:"-"`|;

Person make = fn() {
    7, 17 as byte, Address { "Main \"St\""::to_string(), 12 as uint16 }, 999
}

-- in main
let p := make();
let text := @json(p);
defer text.deinit();
io.println(text);

let nums := .[int32; 3] { 1, -2, 3 };
let list := @json(nums);
defer list.deinit();
io.println(list);
```

```output
{"user_id":7,"age":17,"address":{"street":"Main \"St\"","number":12}}
[1,-2,3]
```

| Carla | JSON |
| --- | --- |
| Tupla con notas `json` o `id` | Objeto; la clave es la nota `json`, o si no la `id` |
| Miembro con `json:"-"` | Se omite |
| Tupla sin esas notas, array | Array |
| Enteros de cualquier tamaño, `char` | Número, con todos los dígitos |
| Floats | Número, o `null` para un infinito o un NaN |
| `string`, `heap_string`, `c_strz` | Cadena con escapes, o `null` para un puntero nulo |

## Listas y cosas dentro de cosas

```carla
..@import("json");

using Item = |c_strz `json:"name"`, float64 `json:"price"`|;
using Order = |Item `json:"item"`, bool `json:"paid"`, c_strz `json:"note"`|;

-- in main
let orders := .[Order; 2] {
    Order { Item { "tea", 2.5 }, true, nil },
    Order { Item { "cake", 4.0 }, false, "no\nsugar" }
};
let text := @json(orders);
defer text.deinit();
io.println(text);
```

```output
[{"item":{"name":"tea","price":2.5},"paid":true,"note":null},{"item":{"name":"cake","price":4.0},"paid":false,"note":"no\nsugar"}]
```

Siempre es una línea, sin espacios. Para que alguien lo lea, `%:#` es mejor.

JSON tiene un solo tipo de número, y muchos programas lo leen como un `float64`: un entero mayor que 9007199254740992 puede perder ahí sus últimos dígitos. Si no es Carla quien lo lee, envía los grandes como textos.

## Footer
El resultado se reserva en memoria: libéralo con `.deinit()`. Dentro de una extensión, usa `@json(self)`. Los miembros que son punteros y las claves repetidas son errores de compilación.

# Leer JSON {#json-read}

Con un segundo argumento `@json` va en el otro sentido: de un texto a un valor de tu tipo, ya revisado. No recorres un árbol de nodos para descubrir que un número era una cadena.

```carla
..@import("json");

using Address = |string `json:"street"`, uint16 `json:"number"`|;
using Person = |int `json:"user_id"`, byte `id:"age"`, Address `json:"address"`|;

-- in main
let text := "{\"age\": 17, \"address\": {\"street\": \"Main St\", \"number\": 12}, \"user_id\": 7}";

if let p, ok, error, at := @json(text, Person); ok {
    let again := @json(p);
    io.println(again);
    again.deinit();
    @jsonfree(&p);
}

if let _, ok, error, at := @json("{\"age\": 300}", Person); !ok {
    io.printf("byte %: %\n", at, error);
}
```

```output
{"user_id":7,"age":17,"address":{"street":"Main St","number":12}}
byte 8: the number doesn't fit in the type
```

El texto es una `string`, una `heap_string` o un `c_strz`. El resultado es el valor, si funcionó, el error, y el byte del texto donde está el error.

- Los miembros vienen en cualquier orden. Una clave que el tipo no tiene se salta, y un miembro que el texto no tiene queda en cero, como uno que es `null`.
- Un array, o una tupla sin notas, necesita exactamente el número de valores que tiene.
- Los enteros se revisan contra el tamaño del tipo, y los floats se redondean al más cercano.
- Las cadenas se reservan en memoria. `@jsonfree(&p)` libera todas las de un valor. Después de un error no hay nada que liberar: el valor está en cero.

## Hacia un valor que ya existe

Con un puntero en lugar del tipo, llena el valor y da solo los últimos tres resultados:

```carla
..@import("json");
using Config = |int `id:"port"`, bool `id:"debug"`|;

-- in main
let config := @zero(Config);
if let ok, error, at := @json("{\"debug\": true, \"port\": 8080}", &config); ok {
    io.printf("%:#\n", config);
}
```

```output
Config {
    port: 8080,
    debug: true
}
```

Reemplaza los miembros sin liberar las cadenas anteriores, y no toca los que tienen `json:"-"`.

## Qué dice cada error

El error es un texto fijo y el byte se cuenta desde 0. Así puedes mostrarle el lugar a quien escribió el archivo:

```carla
..@import("json");
using Config = |int `id:"port"`, bool `id:"debug"`|;

void try_it = fn(c_strz text) {
    if let config, ok, error, at := @json(text, Config); ok {
        let c := &config;
        io.printf("ok, port %\n", c->0.*);
    } else { io.printf("byte %: %\n", at, error); }
}

-- in main
try_it("{");
try_it("{\"port\": \"80\"}");
try_it("{\"port\": 1.5}");
try_it("[80]");
try_it("{\"port\": 80} and more");
try_it("{\"port\": null, \"other\": [1, {}]}");
```

```output
byte 1: expected a key
byte 9: expected a number
byte 9: expected an integer
byte 0: expected {
byte 13: there is more text after the value
ok, port 0
```

Si una clave está dos veces, gana la última. Un miembro que tiene que estar no se distingue de uno que es cero, así que revísalo después de leer.

## Footer
Los floats de más de 64 bits y los punteros no se pueden leer.

# Imports {#imports}

Un módulo es un valor con un nombre que tú eliges, y lo que muestra a los demás se marca con `our`. Nada se escapa por accidente, como lo hace una macro de un header de C.

```carla
const io := @import("stdio");     -- everything under the name `io`
..@import("strings");             -- straight into this file, like a C #include

-- in main
io.println("imported");
```

```output
imported
```

Un nombre es una biblioteca de `~/.carla/libs`. Una ruta que empieza con `./` es un archivo, relativo al que lo importa.

```carla file:src/shapes.crl
const half_turn := 180;           -- only for this file
our const sides := 4;             -- also `shapes.sides` outside
our @define AREA(a, b) { a * b }  -- can be used by who imports this file
```

```carla file:src/main.crl
const io := @import("stdio");
const shapes := @import("./shapes.crl");

@_start
int main = fn() {
    io.printf("% sides, area %\n", shapes.sides, AREA(3, 5));
    0
}
```

```output
4 sides, area 15
```

- Un archivo se compila solo una vez, aunque varios lo importen. Para repetirlo en cada `..@import`, empieza el archivo con `@pragma always`.
- Dentro de una biblioteca, `@outside { ..@import("strings"); }` mantiene esos imports fuera del namespace al que se importa la biblioteca.
- Dos archivos se pueden importar entre sí con `..@import`, pero no con un nombre.

## Qué muestra un archivo

Las funciones y los tipos son visibles para quien importa su archivo. Las constantes, los nombres de imports y las macros son privados, a menos que tengan `our`:

| Forma | Efecto |
| --- | --- |
| `our const sides := 4;` | La constante va con el import |
| `our const io := @import("stdio");` | El nombre de un módulo también |
| `our ..@import("./colors.crl");` | Pasa hacia adelante lo que muestra `colors.crl` |
| `our @define`, `our @redef`, `our @match` | La macro va con el import |

Las macros también van en el otro sentido: el archivo importado empieza con todas las macros que el que importa tiene en esa línea, con `our` o no. Puede definir las suyas con los mismos nombres.

## Dónde busca

| Import | Archivo |
| --- | --- |
| `@import("text")` | `~/.carla/libs/text.crl` |
| `@import("./shapes.crl")` | Junto al archivo que tiene esta línea |
| `@import("./../libs/foo.h.crl")` | Una carpeta arriba de él: un [paquete](carla/packages) del proyecto |

Un archivo que no está es un error con la ruta completa donde se buscó:

```carla | fails
const x := @import("nothing_here");

-- in main
io.println("never here");
```

```output
can't import `nothing_here`: there is no
```

## ¿Con un nombre o directo?

| | `const io := @import("stdio");` | `..@import("strings");` |
| --- | --- | --- |
| En tu código | `io.println` | `string`, sin nada antes |
| Dos bibliotecas con el mismo nombre | Sin problema | Un error |
| `extend` de la biblioteca | Funciona en todo el archivo | Lo mismo |

Una buena regla es darle un nombre a lo que tiene funciones, como `io`, y traer directo lo que tiene sobre todo tipos y métodos, como `strings` y `text`.

Cada archivo tiene que importar lo que usa. Lo que el archivo que importaste trajo para sí mismo se queda ahí, a menos que diga `our`.

Un `@import` va al inicio de un archivo, nunca dentro de una función, y lo que no se usa no entra en el programa.

## References
- La biblioteca estándar|stdlib/overview

# Objetivos al compilar {#constexpr}

`constexpr` incluye un bloque solo cuando su condición es verdadera para el objetivo. Las otras implementaciones nunca llegan al programa, así que un archivo puede tener Linux, Windows y un microcontrolador.

```carla
c_strz platform = fn() {
    constexpr(runa: os == Linux) { return "linux"; }
    constexpr(runa: os == Windows) { return "windows"; }
    "other"
}

-- in main
io.println(platform());
```

```output
linux
```

Las condiciones son expresiones de Lua, evaluadas por Runa con las definiciones de `core/constexpr.lua`, que cada proyecto puede cambiar.

| Nombre | Contiene |
| --- | --- |
| `arch` | `x86_64`, `aarch64`, `xtensa_lx7`, `avr`, `llvm`... |
| `os` | `Linux`, `Windows`, `Darwin`, `"android"`, `NO_OS`... |
| `larch` | Con `-t llvm`, la máquina elegida por `--larch` |
| `chip` | Con `--larch` y un chip, su nombre |
| `libc` | `gnu` cuando el programa enlaza la del sistema, o si no `none` |
| `floats`, `wide`, `pretty` | 1 cuando el programa usa floats, números de más de 64 bits, o `%:#` |

También va alrededor de declaraciones, fuera de una función: `constexpr(runa: os == Linux and arch == x86_64) { ... }`.

## Constantes y tipos

Alrededor de declaraciones, cada objetivo puede tener las suyas. El resto del programa usa el nombre y no sabe cuál es:

```carla
constexpr(runa: os == Linux) {
    const newline := "one byte";
    using Handle = int32;
}
constexpr(runa: os == Windows) {
    const newline := "two bytes";
    using Handle = generic_ptr;
}

-- in main
io.printf("% %\n", newline, @sizeof(Handle));
```

```output
one byte 4
```

No hay `else`. Escribe la condición opuesta, o, en una función, pon un `return` en el bloque y lo que queda después de él.

## Las condiciones

Son de Lua: `==`, `~=` para distinto, `and`, `or`, `not`.

```carla
-- in main
constexpr(runa: os == Linux or os == Darwin) { io.println("a kind of Unix"); }
constexpr(runa: os ~= Windows) { io.println("not Windows"); }
constexpr(runa: not os == Windows) { io.println("the same"); }
```

```output
a kind of Unix
not Windows
the same
```

Dos cosas que saber, porque no dan error:

- **Sin paréntesis.** Runa todavía no los entiende en una condición: `arch == x86_64 and (os == Linux or os == Darwin)` siempre es falso. Ábrela: `arch == x86_64 and os == Linux or arch == x86_64 and os == Darwin`.
- **Un nombre que no existe es `nil`.** `os == Linus` es falso en todos los objetivos, y el bloque desaparece en silencio.

El bloque que no se elige tiene que tener sus llaves en orden, y nada más: el compilador no lee lo que hay en él, así que un error ahí solo se ve en el otro objetivo. Compila para todos de vez en cuando.

## Lo que un objetivo no tiene

Una función con `@error("why")` en lugar de su cuerpo existe solo para explicarse. Quien la llama recibe tu texto, en la línea de la llamada, y no un error extraño del enlazador:

```carla | fails
constexpr(runa: os ~= NO_OS) {
    void wifi_on = fn() @error("this machine has no radio: it is only for the ESP32");
}

-- in main
wifi_on();
```

```output
`wifi_on` can't be used here: this machine has no radio: it is only for the ESP32
```

Si nadie la llama, no hay error. Solo en un bloque, `constexpr(runa: os == Windows) { @error("why"); }` detiene la compilación de ese objetivo cuando se importa el archivo.

## References
- Agrega tus propias definiciones|runa/definitions

# Bajo nivel {#low-level}

Las llamadas al sistema y las direcciones de función son parte del lenguaje. Sin atributos del compilador y sin libc en medio.

```carla
void hello = fn() { io.println("called through a fn_ref"); }
void run = fn(fn_ref callback) { fn callback(); }

-- in main
syscall! 0x1(1, "straight from the kernel\n", 25);     -- Linux x86_64 `write`
run(::hello);                                           -- `::name` is a function's address
```

```output
straight from the kernel
called through a fn_ref
```

| Palabra | Uso |
| --- | --- |
| `syscall! 0xNN(...)` | Llamada directa al sistema, con el número de tu objetivo. Da un `int` |
| `extern T name = fn(...);` | Una función definida en otra parte, como en C |
| `export T name = fn(...) {...}` | Conserva el nombre crudo del símbolo, para que otros lo enlacen |
| `reg[...]` | Un [registro](carla/registers), un puerto de E/S o una dirección de memoria |
| `asm!("...")` | [Instrucciones del procesador](carla/asm), con tus variables en sus registros |

## Qué da una llamada

El número de la llamada y sus argumentos son los del sistema, y no los de una biblioteca de C. En Linux un resultado negativo es el error, con el signo cambiado: no hay `errno`.

```carla
-- in main
let wrote := syscall! 0x1(1, "kernel\n", 7);      -- write(1, "kernel\n", 7)
let closed := syscall! 0x3(999);                   -- close(999), that isn't open
io.printf("% %\n", wrote, closed);
```

```output
kernel
7 -9
```

-9 es `EBADF`, "bad file descriptor". La misma llamada tiene otro número en cada máquina:

| Llamada | Linux x86_64 | Linux ARM64 |
| --- | --- | --- |
| `read` | `0x0` | `0x3f` |
| `write` | `0x1` | `0x40` |
| `close` | `0x3` | `0x39` |
| `getpid` | `0x27` | `0xac` |
| `exit_group` | `0xe7` | `0x5e` |

Así que un `syscall!` va en un [constexpr](carla/constexpr), con la máquina para la que es. Para archivos, tiempo y memoria la [biblioteca estándar](stdlib/overview) ya lo hizo, en todos los sistemas.

# Registros y hardware {#registers}

Un registro de un chip se escribe como lo que es: un lugar, su ancho y sus bits. El manual del chip y tu código usan los mismos números, sin un header del fabricante en medio.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    reg[io, 0x04, 8, 5..6] = 0b1;      -- DDRB, bit 5: the LED pin is an output
    reg[io, 0x05, 8, 5..6] = 0b1;      -- PORTB, bit 5: LED on
    while true { }
}
```

Las partes son el tipo, el nombre o la dirección, el tamaño en bits y luego, siempre opcional, lo que puedes hacer con él, un carril o algunos bits.

| Lugar | Significado |
| --- | --- |
| `reg[reg, ax, 64]` | Registro general |
| `reg[sreg, ccount, 32]` | Registro especial |
| `reg[vreg, xmm0, 128]` | Registro SIMD |
| `reg[vreg, xmm0, 128, u32, 2]` | Su carril 2, visto como `uint32`s: `u8` a `u128`, `i8` a `i128`, `f16` a `f64` |
| `reg[mem, 0x2000, 32]` | Dirección mapeada en memoria |
| `reg[io, 0x25, 8]` | Puerto de E/S |
| `reg[mem, 0x2000, 32, ro]` | Solo lectura; también `wo`, solo escritura, y `rw` |
| `reg[io, 0x25, 8, 0..3]`, `0..=2` | Solo estos bits |

Un lugar entero es un valor como cualquier otro. Los bits se escriben con `=` y un literal binario, y se leen con `.*` y un `as`:

```carla
-- in main
reg[reg, r12, 64] = 0b1000;
reg[reg, r12, 64] += 2;
let all := reg[reg, r12, 64];
let some := reg[reg, r12, 64, 1..=3].* as int;
io.printf("% %\n", all, some);

reg[vreg, xmm9, 128, u32, 2] = 7;
let lane := reg[vreg, xmm9, 128, u32, 2];
io.printf("%\n", lane);
```

```output
10 5
7
```

## ¿Existe?

`reg_ok[...]` es un `bool` de la compilación que dice si el lugar es válido. `reg[...]` con uno inválido es un error de compilación.

```carla
-- in main
io.printf("% %\n", reg_ok[vreg, xmm0, 128, u32, 2], reg_ok[vreg, xmm0, 128, u32, 7]);
```

```output
1 0
```

## Footer
El compilador no aparta los registros que nombras: entre dos de tus líneas también puede usarlos. Para pines, serie, SPI e I2C con nombres, está [hal](stdlib/hal).

## References
- Registros con campos|carla/register-types
- Periféricos|carla/peripherals
- Chips y núcleos|morgana/microcontrollers

# Registros con campos {#register-types}

Los bits de un registro pueden tener nombres y tipos. Escribes una vez lo que dice el manual, y el compilador hace los desplazamientos y las máscaras, y rechaza lo que el hardware no aceptaría.

```carla
using Parity = enum { none, even = 2, odd };

using Control = reg[8] {
    0:     clock_edge,                                     -- one bit: a bool
    1..=2: size { five, six, seven, eight } = .eight,      -- what it has after a reset
    3:     stop { one, two },
    4..=5: parity Parity,
};

-- in main
let made := Control { parity: .odd, stop: .two };
io.printf("% % %\n", made as uint8, made.parity == .odd, made.clock_edge);
```

```output
62 1 0
```

Un campo es sus bits, su nombre y, si quieres, un tipo: un [enum](carla/enum), con un nombre o escrito ahí, o un entero sin signo. Sin un tipo, un bit es un `bool` y más son un número.

El tipo va en el lugar del tamaño de un [registro](carla/registers):

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status = reg[8] { 1: double_speed, 5: ro can_send, 6: w1c sent, 7: ro received };
using Control = reg[8] {
    1..=2: size { five, six, seven, eight } = .eight,
    3:     stop { one, two },
    4..=5: parity { none, even = 2, odd },
};

const UCSR0A := reg[mem, 0xC0, Status];
const UCSR0C := reg[mem, 0xC2, Control];

@_start
void main = fn() {
    UCSR0C = { size: .eight, parity: .even };       -- one write: the others go to their reset
    UCSR0C = { .., stop: .two };                    -- `..`: the others stay as they are
    UCSR0C.parity = .none;                          -- only this one
    UCSR0A.double_speed = true;
    while !UCSR0A.can_send {}
    while true {}
}
```

| Antes del nombre | Significado |
| --- | --- |
| Nada, o `rw` | Se lee y se escribe |
| `ro` | Solo se lee: escribirlo es un error |
| `wo` | Solo se escribe: leerlo es un error, y también `..`, porque nadie sabe qué había ahí |
| `w1c` | Escribir un 1 hace algo, como limpiar una bandera, y un 0 no hace nada |

## Las banderas que no limpias por accidente

Para cambiar un campo, el registro se lee, se cambia y se escribe. Si una bandera `w1c` era 1, escribirla de vuelta la limpiaría, y la perderías. Aquí una escritura que no es sobre esa bandera tiene un 0 ahí: `UCSR0A.double_speed = true;` no toca `sent`, y `UCSR0A.sent = true;` la limpia.

Un registro donde no hay que conservar nada más no se lee antes, y un bit solo es un único `sbi` o `cbi` en el Arduino Uno.

## Funciones propias

Con [extend](carla/extend), un tipo de registro tiene funciones. `self` es el registro mismo, así que lo que escriben va al hardware, con el mismo cuidado con el `w1c`:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status = reg[8] { 1: double_speed, 5: ro can_send, 6: w1c sent };
const UCSR0A := reg[mem, 0xC0, Status];

extend Status {
    void wait = fn(self) { while !self.can_send {} }
    void fast = fn(self) {
        self.double_speed = true;
        self.wait();
    }
    Status after_reset = fn() { return Status { double_speed: true }; }
}

@_start
void main = fn() {
    UCSR0A.fast();
    UCSR0A = Status.after_reset();
    while true {}
}
```

`self.* = { .., double_speed: true };` cambia muchos campos a la vez. Una función sin `self` pertenece al tipo: `Status.after_reset()`. Cualquier `Status*` funciona igual, y `&UCSR0A` da uno.

## Una copia

`let r := UCSR0A;` es otro nombre del registro: cada uso lo lee. `UCSR0A.*` es lo que tiene ahora, para mirar muchos campos con una sola lectura.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status = reg[8] { 4: ro frame_error, 5: ro can_send, 7: ro received };
const UCSR0A := reg[mem, 0xC0, Status];

@_start
void main = fn() {
    while true {
        let now := UCSR0A.*;
        if now.received && !now.frame_error {}
    }
}
```

## Pruébalo sin una placa

Un valor del tipo es solo un número, así que los desplazamientos se pueden probar en una PC antes de que llegue el hardware:

```carla
using Motor = reg[8] {
    0:     on,
    1..=3: speed uint8,
    4..=5: mode enum { off, slow, fast },
};

-- in main
let motor := Motor { on: true, speed: 5, mode: .fast };
io.printf("% % %\n", motor as uint8, motor.speed, motor.mode as int);
motor.speed = 2;
io.printf("%\n", motor as uint8);

let read := 0b101011 as Motor;                 -- what the board said
io.printf("% %\n", read.on, read.speed);
```

```output
43 5 2
37
1 5
```

## Lo que rechaza

Un valor demasiado grande para sus bits, un campo que no existe y una escritura en lo que solo se lee no compilan:

```carla | fails
using Motor = reg[8] { 1..=2: speed uint8 };

-- in main
let motor := Motor { speed: 9 };
```

```output
9 doesn't fit in the 2 bit(s) of the field `speed`
```

Un número que solo se conoce al ejecutar se recorta a los bits del campo, sin tocar los que están a su lado.

## Footer
El valor de una copia, o de `Control { ... }`, es solo un número en la memoria: ahí, `ro` y `w1c` no significan nada, a menos que pases por un puntero a él. Una función recibe la dirección, así que un registro que no es `mem` no tiene una. Una escritura con `..` o en un campo no es una sola operación: si una interrupción cambia el mismo registro, apaga las interrupciones a su alrededor.

## References
- Periféricos|carla/peripherals
- Enums|carla/enum

# Periféricos {#peripherals}

Un periférico son muchos registros a partir de una dirección. `reg` sin un tamaño dice dónde está cada uno, en bytes desde el inicio.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status  = reg[8] { 1: double_speed, 5: ro can_send, 6: w1c sent, 7: ro received };
using Control = reg[8] { 3: send, 4: receive };

using Usart = reg {
    0x0: status Status,
    0x1: control Control,
    0x4: baud uint16,
    0x6: data uint8,
};

const USART0 := reg[mem, 0xC0, Usart];

void open = fn(Usart* port, uint16 baud) {
    port.baud = baud;
    port.control = { send: true, receive: true };
}

void put = fn(Usart* port, uint8 c) {
    while !port.status.can_send {}
    port.data = c;
}

@_start
void main = fn() {
    open(USART0, 103);
    put(USART0, 65);
    while true {}
}
```

`USART0` es un `Usart*`: una función lo recibe como cualquier puntero, y sirve para todos los de ese tipo. Lo que hay detrás siempre es el hardware, así que cada lectura y cada escritura se hace, en el orden en que las escribiste.

Un registro puede ser un entero, un tipo con [campos](carla/register-types) u otro bloque, con `ro` o `wo` antes de su nombre. Muchos iguales son una lista, y `step` dice los bytes de uno al siguiente:

```carla
using Channel = reg { 0x0: control reg[32] { 0: enabled, 4: circular }, 0x4: count uint32 };
using Dma = reg { 0x0: status uint32, 0x8: channels .[Channel; 7] step 0x14 };

void start = fn(Dma* dma, uint n, uint32 count) {
    dma.channels[n].count = count;
    dma.channels[n].control.enabled = true;
}

-- in main
let dma := reg[mem, 0x40020000, Dma];      -- only its address: nothing is read here
io.printf("%\n", dma != nullptr as Dma*);
```

```output
1
```

## Funciones propias

`extend` le da funciones a un periférico, y todos los de ese tipo las tienen:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Usart = reg {
    0x0: status reg[8] { 5: ro can_send },
    0x1: control reg[8] { 3: send, 4: receive },
    0x4: baud uint16,
    0x6: data uint8,
};
const USART0 := reg[mem, 0xC0, Usart];

extend Usart {
    void open = fn(self, uint16 baud) {
        self.baud = baud;
        self.control = { send: true, receive: true };
    }
    void put = fn(self, uint8 c) {
        while !self.status.can_send {}
        self.data = c;
    }
}

@_start
void main = fn() {
    USART0.open(103);
    USART0.put(65);
    while true {}
}
```

También funciona para los tipos que escribe `carla regs`: `extend chip.USART0_REGS { ... }`.

## Una dirección que se sabe al ejecutar

La dirección de un `reg[mem, ...]` puede ser cualquier expresión. Con un bloque, da el puntero:

```carla
using Port = reg { 0x0: mode uint32, 0x14: output uint32 };

-- in main
let n := 2;
let port := reg[mem, 0x40020000 + n * 0x400, Port];     -- GPIOC of an STM32F4
io.printf("%\n", port == reg[mem, 0x40020800, Port]);
```

```output
1
```

## Desde el archivo del fabricante

No tienes que escribirlos. `carla regs` lee el archivo que describe el chip, un SVD (ARM, RISC-V, ESP32) o un ATDF (AVR), y escribe el código en Carla con los nombres del manual:

```shell
carla regs --file ATmega328P.atdf --output src/chip.crl
carla regs --file STM32F103xx.svd --only USART1,GPIOA --output src/chip.crl
```

```carla file:src/main.crl | save
const chip := @import("./chip.crl");

void open = fn() {
    chip.USART0.UBRR0 = 103;
    chip.USART0.UCSR0C = { UCSZ0: 3, UPM0: .DISABLED };
    chip.USART0.UCSR0B = { TXEN0: true };
}
```

| Opción | Qué hace |
| --- | --- |
| `--file`, `-f` | El SVD o el ATDF |
| `--only`, `-n` | Solo estos periféricos, con una coma entre ellos |
| `--output`, `-o` | Dónde escribir. Sin ella, el código va a la terminal |

## Footer
El código es tan bueno como el archivo. Muchos, como los de ST, no dicen qué banderas se limpian con una escritura: mira el manual y agrega el `w1c`. Para AVR, `carla regs` ya conoce las banderas de los ATmega clásicos.

## References
- Registros con campos|carla/register-types
- Chips y núcleos|morgana/microcontrollers

# Ensamblador en línea {#asm}

Para la instrucción que el lenguaje no tiene. `asm!` recibe el texto, y luego los operandos que dicen cuáles de tus valores entran y salen, y en qué registros. El compilador guarda y restaura a su alrededor lo que necesita el resto de tu función.

```carla
int ones = fn(ulong x) {
    asm!("popcnt {0}, {1}", out(reg) int, in(reg) x)      -- a type in `out`: it's the value
}

-- in main
let total := 40;
asm!("add {0}, {1}", inout(reg) total, in(reg) 2);
io.printf("% %\n", total, ones(0xFF00FF));
```

```output
42 16
```

`{0}` es el primer operando, `{1}` el segundo, en el orden en que los escribiste.

| Operando | Qué hace |
| --- | --- |
| `in(R) value` | El valor está en `R` cuando empieza el texto. El texto debe dejarlo como estaba: para cambiarlo está `inout` |
| `out(R) place` | Lo que el texto deja en `R` va a una variable o a `p.*` |
| `out(R) type` | Lo mismo, pero es el valor del `asm!`. Solo uno |
| `inout(R) place` | El valor entra, y lo que hay ahí al final sale |
| `clobber(R, ...)` | Otros registros que el texto cambia. No tiene número en el texto |

`R` es el nombre de un registro, como `rax`, `xmm0`, `x3`, `r24` o `a8`. Cuando cualquiera sirve, es `reg`, o `vreg` para uno de floats, y el compilador elige uno libre. Un operando es un entero de hasta 64 bits, un puntero, un `float32` o un `float64`.

## Registros con un nombre

Algunas instrucciones eligen sus registros. Nómbralos, y pon en `clobber` los que cambian y que no quieres. Si olvidas uno, el compilador puede tener algo tuyo ahí. Las banderas y la memoria siempre se toman como cambiadas.

```carla
ulong cycles = fn() {
    asm!("rdtsc",
         "shl rdx, 32",
         "or rax, rdx",
         out(rax) ulong, clobber(rdx))
}

-- in main
let before := cycles();
io.printf("%\n", cycles() > before);

let leaf := 0 as uint32;
let vendor := 0 as uint32;
asm!("cpuid", inout(eax) leaf, out(ebx) vendor, clobber(ecx, edx));
io.printf("%\n", vendor != 0);
```

```output
1
1
```

Los textos con una coma entre ellos son líneas separadas, y también los que tienen un `;` dentro de un texto.

## Tamaños

El registro en el texto tiene el tamaño del tipo: un `uint32` en `rax` se escribe `eax`. Un número después del `:` pide otro.

```carla
-- in main
let n := 0 as ulong;
asm!("mov {0:32}, 0x1234; mov {0:8}, 0xFF", out(reg) n);
io.printf("%\n", n == 0x12FF);
```

```output
1
```

| Procesador | `reg` | `vreg` |
| --- | --- | --- |
| x86_64 | `{0:8}`, `{0:16}`, `{0:32}`, `{0:64}` | `{0:128}`, `{0:256}` |
| ARM64 | `{0:32}`, `{0:64}` | `{0:32}`, `{0:64}`, `{0:128}`, `{0:v}` |
| AVR | `{0:0}`, `{0:1}`...: un byte del operando, cada uno en su registro | Ninguno |
| Xtensa | Solo `{0}`, de hasta 32 bits | Ninguno |

## Etiquetas

Usa una etiqueta que es solo un número, y `b` (antes) o `f` (después) para saltar a ella. Una etiqueta con un nombre solo puede existir una vez en el programa. En x86_64, evita `0:` y `1:` en un salto, porque `0b` y `1b` se pueden leer como números binarios.

```carla
-- in main
let sum := 0;
let turns := 100;
asm!("2: add {0}, {1}; dec {1}; jnz 2b", inout(reg) sum, inout(reg) turns);
io.printf("%\n", sum);
```

```output
5050
```

## Un texto para cada procesador

El texto es de un procesador: la sintaxis de Intel en x86_64, y lo que acepta el ensamblador en los demás. Una llave del texto se escribe dos veces, `{{`. En el Arduino Uno:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    let n := 1000 as uint16;
    asm!("swap {0:0}; com {0:1}", inout(reg) n);     -- its two bytes
    asm!("sbi 0x04, 5; sbi 0x05, 5");                -- no operands: the LED
    while true { }
}
```

Para una biblioteca que funciona en muchos, elige con [constexpr](carla/constexpr).

## Footer
Los registros de la pila y del marco (`rsp` y `rbp` en x86_64) no pueden ser operandos. Una instrucción o un registro equivocado es un error del ensamblador o de Morgana, que no muestra la línea de tu archivo.

## References
- Registros y hardware|carla/registers
- Qué hace Morgana con él|morgana/asm

# Volatile {#volatile}

Para memoria que cambia sin tu código: un registro del hardware, o una variable que escribe una interrupción. Sin `volatile!` el compilador puede leerla una vez y conservar el valor para siempre.

```carla
void wait_ready = fn(uint8* status) volatile! {
    while status.* == 0 {}                -- read again in each turn
}

int read_twice = fn(int* sensor) {
    let first := 0;
    let second := 0;
    volatile! {                            -- or only a piece of the function
        first = sensor.*;
        second = sensor.*;
    }
    first + second
}

-- in main
let status := 1 as uint8;
wait_ready(&status);
let sensor := 21;
io.printf("%\n", read_twice(&sensor));
```

```output
42
```

Cada lectura y cada escritura a través de un puntero se hace, una vez, y en el orden en que la escribiste. Una variable de la función cuenta cuando tomas su dirección con `&`.

Va después de los parámetros, y puede estar junto con [nopanic!](carla/panic): `fn() volatile! nopanic! { ... }`, y con [unsafe!](carla/if). Las funciones que llama no son volátiles, a menos que lo digan.

## ¿Lo necesito?

| Caso | Usa |
| --- | --- |
| Un registro con un tipo, como `UCSR0A.can_send` | Nada: siempre se lee y se escribe |
| `reg[mem, ...]` o `reg[io, ...]` | Nada |
| Un puntero a una dirección del hardware, como `0x40020014 as uint32*` | `volatile!` |
| Una variable que cambia una interrupción | `volatile!`, y las interrupciones apagadas alrededor de lo que tiene más de un byte en el Uno |
| Una variable de dos hilos | [Atómicos](carla/atomics) o un mutex |

Un bucle vacío que espera es donde se nota: sin `volatile!`, `while ready.* == 0 {}` puede leer una vez y no terminar nunca.

## Footer
No dice nada sobre otros hilos o núcleos: el procesador todavía puede mostrarles las escrituras en otro orden. Para eso son los [atómicos](carla/atomics).

## References
- Registros y hardware|carla/registers

# Atómicos {#atomics}

Un número que dos hilos cambian al mismo tiempo pierde cambios, porque `n += 1` es una lectura, una suma y una escritura. Un `atomic!` es una operación que nadie ve a medias.

```carla
..@import("threads");

void work = fn(int* n) {
    let i := 0;
    while i < 100000 { _ = atomic! add(n, 1); i++; }
}

-- in main
let total := 0;
let a := thread.start(::work, &total);
let b := thread.start(::work, &total);
a.join();
b.join();
io.printf("%\n", total);
```

```output
200000
```

| Operación | Qué hace |
| --- | --- |
| `atomic! load(p)` | Lee |
| `atomic! store(p, v)` | Escribe. No devuelve nada |
| `atomic! swap(p, v)` | Escribe, y da lo que había ahí |
| `atomic! add(p, v)`, `sub`, `and`, `or`, `xor` | Cambia, y da lo que había ahí **antes** |
| `atomic! cas(p, old, new)` | Escribe `new` solo si había `old`. Lo hizo cuando lo que da es igual a `old` |
| `atomic! fence()` | Pone en orden las lecturas y escrituras a su alrededor |
| `atomic! pause()` | Le dice al procesador que este bucle solo está esperando |

`p` apunta a un entero de hasta 64 bits, o a otro puntero. Donde el procesador tiene una instrucción para eso, es todo lo que hay: `lock xadd` en x86_64, `ldadd` en ARM64.

`cas` hace cualquier otra operación. Esta conserva el número más grande:

```carla
void biggest = fn(int* p, int v) {
    let was := atomic! load(p);
    while v > was {
        let now := atomic! cas(p, was, v);
        if now == was { return; }          -- it was us
        was = now;                          -- somebody else changed it: look again
    }
}

-- in main
let top := 5;
biggest(&top, 9);
biggest(&top, 7);
io.printf("%\n", top);
```

```output
9
```

## El orden de la memoria

Un procesador puede dejar que otros núcleos vean tus escrituras en otro orden. El último argumento dice cuánto de eso aceptas. Sin él obtienes `.seq_cst`, el más fuerte, que siempre es correcto:

| Orden | Promete |
| --- | --- |
| `.monotonic` | Solo este número es seguro. Para contadores que nadie espera. No en `fence` |
| `.acquire` | Lo que viene después se queda después. Para leer una bandera, o tomar un cerrojo. No en `store` |
| `.release` | Lo que viene antes se queda antes. Para escribir la bandera, o devolver el cerrojo. No en `load` |
| `.acq_rel` | Los dos. No en `load` ni `store` |
| `.seq_cst` | Los dos, y todos los hilos ven el mismo orden. El de por defecto |

```carla
..@import("threads");
using Post = |int, int|;                       -- a value, and whether it's ready

void writer = fn(Post* p) {
    p->0.* = 42;
    atomic! store(p->1, 1, .release);          -- who sees the 1 also sees the 42
}

Post empty = fn() { return 0, 0; }

-- in main
let post := empty();
let p := &post;
let t := thread.start(::writer, p);
while atomic! load(p->1, .acquire) == 0 { atomic! pause(); }
io.printf("%\n", p->0.*);
t.join();
```

```output
42
```

Un orden que no tiene sentido para la operación no compila.

## Lo que no hace

- **Dos seguidas no son una.** Entre un `load` y un `store`, otro hilo puede entrar. Usa `cas`, o un `mutex` de [threads](stdlib/threads).
- **Es para memoria, no para registros del hardware.** Un timer sigue contando entre la lectura y la escritura de un `add`. En el Arduino Uno, un bit de un puerto es seguro (`atomic! or(port, 32);`), porque eso es un único `sbi` o `cbi`. Las demás operaciones apagan las interrupciones, lo que detiene una interrupción y no el hardware.

## Qué da cada uno

Todos, menos `store`, `fence` y `pause`, dan lo que había ahí **antes**:

```carla
-- in main
let n := 10;
io.printf("% ", atomic! add(&n, 5));       -- 10, and now it is 15
io.printf("% ", atomic! swap(&n, 1));      -- 15, and now it is 1
io.printf("% ", atomic! cas(&n, 1, 9));    -- 1: it was equal, so now it is 9
io.printf("% ", atomic! cas(&n, 1, 7));    -- 9: it wasn't, so nothing changed
io.printf("%\n", atomic! load(&n));

let flags := 0b0001;
let was := atomic! or(&flags, 0b0100);     -- turns a bit on, and says if it was
io.printf("% %\n", was, flags);
```

```output
10 15 1 9 9
1 5
```

Si necesitas el valor nuevo de un `add`, suma otra vez: `atomic! add(&n, 1) + 1`. Leer `n` después es otra operación, y alguien pudo haber pasado por ahí en medio.

## Footer
En el Uno, `cas` llega a 32 bits, y en el ESP32 toda operación es de 32 bits. Cuando el resultado no importa, `atomic! add(n, 1);` solo basta.

## References
- Hilos, cerrojos y canales|stdlib/threads
- Qué hace Morgana con él|morgana/atomics

# Objetivos {#targets}

Un compilador cubre un escritorio, un teléfono y un chip con 2 KiB de RAM. Cambias una opción, no las herramientas en tu cabeza.

```shell | run
carla build                                   # this machine
carla build -t aarch64-darwin                 # macOS, from Linux too
carla build -t llvm --larch:stm32f405         # a whole firmware: .elf, .bin and .hex
carla build -t llvm --larch:riscv64-linux     # cross compiling through LLVM
carla build -t llvm --larch:armv7em+fp -o static-archive   # any Cortex-M4F, to link with your startup
```

| Objetivo | Máquina | Necesita |
| --- | --- | --- |
| `x86_64-linux` | PC | `as`, `ld` |
| `x86_64-windows` | PC | MinGW-w64 |
| `aarch64-linux` | Servidores y placas ARM64 | GNU binutils para AArch64 |
| `aarch64-android` | Teléfonos | Android NDK, o Termux en el teléfono |
| `aarch64-windows` | Windows en ARM | llvm-mingw |
| `aarch64-darwin` | Apple Silicon | clang y `ld64.lld`, o Xcode |
| `avr_atmega328p` | ATmega328P (`-M arduino`) | `avr-gcc` |
| `xtensa_lx6` | ESP32 | ESP-IDF |
| `xtensa_lx7` | ESP32-S3 (`-M esp32s3`) | ESP-IDF |
| `wasm64-web` | [Un navegador](carla/web), o Node | Nada |
| `llvm --larch:<chip>` | `stm32f103`, `stm32f205`, `stm32f405`, `esp32c3` | LLVM; ESP-IDF para el C3 |
| `llvm --larch:<core>` | Cualquier Cortex-M, cualquier RV32 | LLVM y el arranque de tu chip |

En los chips STM32 `write()` va a la USART1 y `alloc()` toma de la RAM libre, así que el hello world de esta página también se imprime ahí.

## Elige la máquina

- **Una PC o un servidor** solo necesita el objetivo. El de esta máquina es `auto`, y la compilación cruzada necesita las herramientas de la última columna de arriba.
- **Una placa con un objetivo propio** también recibe `-M`, el nombre de la placa: decide la memoria, el arranque y qué hace `write`.
- **Cualquier otro chip** pasa por LLVM, con el nombre del chip, si Carla conoce su placa, o de su núcleo. Con solo el núcleo obtienes una biblioteca que enlazar con el arranque del fabricante.

`int` cambia con la máquina, y también las bibliotecas que tienen sentido en ella. Los hilos y los archivos son de un sistema; `hal` es de una placa. Una función que no es para un objetivo lo dice [cuando la llamas](carla/constexpr).

Para compilar para muchas máquinas a la vez, ponlas en los [artefactos](carla/build) de `target.eva`.

## References
- Núcleos y chips|morgana/microcontrollers

# La web {#web}

Un programa en Carla también se ejecuta en un navegador. El backend es de Morgana, así que no hay nada que instalar: ni LLVM ni Emscripten.

```shell
carla build -t wasm64-web
```

El resultado está en `target/wasm64-web/native-bin/`:

| Archivo | Qué es |
| --- | --- |
| `index.html` | Una página con todo adentro. Ábrela con doble clic, o ponla en cualquier servidor |
| `program.wasm` | Solo el programa |
| `carla.js` | Lo que el programa le pide al navegador, para quien escribe una página propia |

`print` escribe en la página y en la consola del navegador. Con [carla-ui](https://github.com/devlucasfs/carla-ui) el programa tiene ventanas y botones, que son elementos de la página: este sitio es uno de esos programas.

## En Node

El mismo programa se ejecuta sin un navegador, con sus argumentos y su código de salida. Es bueno para las pruebas:

```shell
node target/wasm64-web/native-bin/carla.js target/wasm64-web/native-bin/program.wasm
```

## Qué cambia ahí

- **Los punteros e `int` tienen 64 bits**, como en una PC. El navegador necesita el `memory64` de WebAssembly.
- **Los archivos** se guardan en el `localStorage` de la página, que es pequeño, y en Node son los del disco.
- **No hay hilos**, y nadie puede dormir: `sleep` espera sin hacer nada, y la página se detiene con él.
- **`syscall!` y `asm!`** no existen ahí, porque no hay un sistema ni un procesador debajo.

Para lo que es solo de la web:

```carla
int cores = fn() {
    constexpr(runa: arch == "wasm64") { return 1; }
    8
}

-- in main
io.printf("%\n", cores());
```

```output
8
```

## References
- Objetivos|carla/targets
- Código para cada objetivo|carla/constexpr

# Envíalo a una placa {#upload}

`carla upload` encuentra lo que se compiló, la placa y una herramienta que tienes, y graba el programa. Cuando no puede elegir, se detiene y dice qué falta.

```shell
carla build -t avr_atmega328p -M arduino        # Arduino Uno
carla build -t xtensa_lx6                       # ESP32
carla build -t llvm --larch:stm32f103           # STM32F103
carla upload
```

| Dice que | Haz esto |
| --- | --- |
| Hay programas de más de un microcontrolador | Elige uno: `carla upload -t avr_atmega328p` |
| Hay más de un puerto serie | Elige uno: `carla upload -d /dev/ttyUSB0` |
| No puedes abrir el puerto | Agrega tu usuario al grupo de los puertos serie. El mensaje tiene el comando |
| No hay instalado ningún programa que grabe en el chip | Instala uno de los del mensaje |

`carla upload --list` muestra las herramientas de cada chip y los puertos serie.

## La herramienta

Carla no graba en el chip por sí misma: llama a un programa que sabe cómo. Los prueba en este orden, y usa el primero que está instalado:

| Chip | Herramientas |
| --- | --- |
| AVR | `avrdude` |
| ESP32 | `esptool`, `espflash` |
| STM32 | `probe-rs`, `openocd`, `pyocd`, `st-flash`, `dfu-util`, `stm32flash` |
| Cualquier otro | `probe-rs`, `openocd`, `pyocd` |

```shell
carla upload --tool openocd --programmer cmsis-dap
carla upload --programmer usbasp                # an AVR without its bootloader
```

| Opción | Uso |
| --- | --- |
| `-t`, `--target` | Cuál de `target/`, cuando hay más de uno |
| `-T`, `--tool` | Quién lo graba: uno de la tabla, `copy`, o uno de tu Sake |
| `-p`, `--programmer` | El programador: `usbasp`, `stlink`, `cmsis-dap`, `jlink`... |
| `-d`, `--device` | El puerto serie. Sin ella, el único que haya |
| `-b`, `--baudrate` | La velocidad del puerto serie |
| `-m`, `--mcu` | El chip, con el nombre que le da su fabricante |
| `-f`, `--file` | Un programa que no se compiló aquí. Necesita `-m` |
| `-l`, `--list` | Las herramientas y los puertos |

## Un chip para el que Carla no compila

`--file` graba un programa que se enlazó en otra parte. Cualquier nombre de chip sirve, si la herramienta lo conoce:

```shell
carla upload -m stm32g431cb --file firmware.elf
carla upload -m rp2040 --file firmware.elf
```

## Tu propia herramienta

Va en el [Sake](sake/overview) del proyecto, en el namespace `flash`. Con el nombre del chip se usa sola, y con cualquier otro nombre llámala con `--tool`:

```sake
flash::rp2040 {
    dependencies { }
    runner upload { `picotool load {elf} || touch {failed}` }
}
```

Carla llena `{elf}`, `{hex}`, `{bin}`, `{device}`, `{baudrate}` y `{chip}`. Conserva el `|| touch {failed}`: así Carla sabe que el comando salió mal.

## References
- Objetivos|carla/targets
- Pines, serie y lo demás|stdlib/hal

# Proyectos y paquetes {#projects}

Un proyecto son cuatro archivos legibles, y un paquete es un repositorio de Git. No hay un registro donde iniciar sesión ni nada que te obligue a organizar el resto de cierta manera.

```text
workspace/
├── src/main.crl          entry file
├── core/constexpr.lua    compile-time definitions
├── target.eva            entry file, targets, precompiler
├── Sake                  build operations
└── target/               generated files
```

| Comando | Descripción |
| --- | --- |
| `carla init` | Hace de la carpeta actual un proyecto en Carla |
| `carla build` | Compila, con [estas opciones](carla/build) |
| `carla upload` | [Envía el programa a una placa](carla/upload) |
| `carla pkg` | [Paquetes](carla/packages): `-i author@lib` instala, `-u author@lib` actualiza, `-g` usa la ruta global |
| `carla regs` | Los registros de un chip, desde el archivo de su fabricante: [periféricos](carla/peripherals) |
| `carla lsp` | El servidor de lenguaje, para los [editores](carla/editors) |
| `carla version`, `carla help` | Versión; todos los comandos con sus opciones |

## Más de un archivo

`main` en `target.eva` dice dónde empieza el programa, y el resto viene por los [imports](carla/imports): no hay una lista de archivos que mantener. Una manera usual de organizarlos:

```text
src/
├── main.crl          reads the options and calls the rest
├── game/
│   ├── board.crl     the types, and their extend
│   └── rules.crl     ..@import("./board.crl");
└── screen.crl        ..@import("./game/board.crl");
```

Un tipo que usan dos archivos va en un archivo propio, que los dos importan.

## Programas del mismo proyecto

`-m` cambia el archivo principal para una compilación, así que una carpeta de herramientas o de pruebas puede vivir junto al programa: `carla build -m tests/board.crl`. Todos van al mismo lugar en `target/`, así que copia o ejecuta uno antes de compilar el siguiente.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# Salidas de la compilación {#build}

Una compilación puede dar el programa, una biblioteca para C y uno para cada máquina que atiendes. La lista vive en `target.eva`, así que todos los que clonan el proyecto obtienen los mismos archivos.

```eva file:target.eva
@target
main: "src/main.crl"
constexpr: "core/constexpr.lua"
artifacts: [
    "auto",
    {
        target: "aarch64-linux"
        outputs: [ "static-archive", "shared-object" ]
        libs: [ "shared:m" ]
    }
]
```

Un artefacto es el nombre de un objetivo, o un mapa con estos campos:

| Campo | Significado | Por defecto |
| --- | --- | --- |
| `target` | Un [objetivo](carla/targets), o `"auto"` para esta máquina | Obligatorio |
| `outputs` | `native-bin`, `static-archive`, `shared-object` | `[ "native-bin" ]` |
| `libs` | Bibliotecas que enlazar, como `"shared:name"` o `"static:name"` | Ninguna |

Cada resultado va a su propia carpeta: `target/<target>/<output>/`.

## Opciones

Las opciones le ganan al archivo, para una compilación:

| Opción de `carla build` | Uso |
| --- | --- |
| `-t`, `--target` | Objetivo |
| `-M`, `--mcu` | Placa, como `arduino` o `esp32` |
| `-m`, `--main` | Archivo de entrada |
| `-C`, `--constexpr` | El archivo de Lua con las definiciones de `constexpr` |
| `-o`, `--output-format` | Salidas, separadas por comas |
| `-l`, `--libs` | Bibliotecas, como `shared:m,static:foo` |

Las opciones de `carla upload` están en [su página](carla/upload).

## Trucos

Un truco es una opción para todo el compilador, y no para un comando:

| Truco | Uso |
| --- | --- |
| `--platform:<name>` | Los valores por defecto de las opciones vienen de `@<name>` de `target.eva`, y no de `@target` |
| `--larch:<machine>` | La máquina de `-t llvm`: `x86_64-linux`, `riscv64-linux`, un núcleo o un chip |
| `--libc` | Con `-t llvm` en Linux, enlaza la glibc de esa máquina. Por defecto no hay libc |

## Una biblioteca para C

Con `static-archive` o `shared-object`, el proyecto da una biblioteca. Solo las funciones con [export](carla/unfold) tienen un nombre que C puede encontrar:

```carla file:src/main.crl | save
export int32 add_numbers = fn(int32 a, int32 b) { a + b }
```

```shell
carla build -o static-archive,shared-object
```

Del lado de C, escribe los mismos tipos en un header: `int32_t add_numbers(int32_t, int32_t);`.

Una biblioteca no tiene `main` ni `@_start`.

## References
- target.eva|eva/project-files
- Núcleos y chips|morgana/microcontrollers

# Publica un paquete {#packages}

Un paquete es un repositorio que tiene un header. Quien lo instala escribe una línea, y con las bibliotecas ya compiladas, ahí no se compila nada.

```shell
carla pkg -i author@lib        # into the project
carla pkg -i author@lib -g     # for all the projects
carla pkg -u author@lib        # update
```

Los archivos del repositorio:

- `include.h.crl`, en la raíz, en `lib-binaries` o en `src`, es el header: funciones `extern` y tipos. Se instala como `<repository>.h.crl`.
- `lib-binaries/`, si existe, tiene las bibliotecas listas, como `libfoo-x86_64-linux.so` y `libfoo-x86_64-windows.dll`. La de la máquina se instala como `libfoo.so`, junto con las de la misma arquitectura para los otros sistemas.
- Sin esa carpeta, Carla compila el proyecto del repositorio y toma las bibliotecas que salen, así que su `target.eva` necesita `shared-object` en `outputs`.

| | Las bibliotecas van a | El header va a | Import |
| --- | --- | --- | --- |
| En el proyecto | `./libs` | `./libs` | `@import("./../libs/foo.h.crl")`, desde `src` |
| Con `-g` | `~/.carla/shared` | `~/.carla/libs` | `@import("foo.h")` |

Luego agrega `"shared:foo"` a los `libs` del [artefacto](carla/build). Los paquetes vienen de GitHub, y `-p` elige otro proveedor.

## Antes del primero

- **El header es el paquete.** Quien lo instala lee `include.h.crl` antes que nada: empiézalo con un comentario que diga qué hace y un ejemplo pequeño.
- **Dales a tus nombres un inicio propio**, como `ui_` o `http_`. El header va directo al archivo de alguien, junto a sus nombres.
- **Solo `export` sale de una biblioteca.** Quien la enlaza no encuentra una función sin él.
- **Di los sistemas** que tienen un archivo en `lib-binaries`. Donde falta, `carla pkg` dice que el paquete no es para esa máquina.

Para la web, `<repository>-web.js` en `lib-binaries` se instala como `<repository>.js`, y entra en la página de quien usa el paquete. Una biblioteca que solo se abre después es `lib<repository>-<part>-<target>`.

# Editores {#editors}

El editor le pregunta al compilador mismo, así que un error que ves mientras escribes es el que daría `carla build`, y un tipo que se muestra es el real.

```shell
carla lsp      # started by the editor, not by you
```

Es un servidor de lenguaje: errores mientras escribes, autocompletado, información al pasar el cursor, firmas, ir a la definición, referencias, símbolos, los tipos de las variables y un formateador. Lee el texto que todavía no se guardó.

## Zed

La extensión [Carla](https://github.com/devlucasfs/carla-zed) tiene los colores de Carla, Eva y Sake y el servidor de lenguaje, en un paquete. Usa el `carla` del `PATH`, o si no el de `~/.carla/bin`. Para otro, en la configuración:

```json
{ "lsp": { "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } } } }
```

## Otros editores

Cualquier editor con LSP puede iniciar `carla lsp` para los archivos `.crl`. En una carpeta con un `target.eva` el programa empieza en su `main`; un archivo que `main` no importa se revisa solo. `constexpr` se evalúa para la máquina donde está el editor.

## El formateador

Pone en orden la indentación y los espacios, deja a lo más una línea en blanco y alinea las notas y los comentarios que están juntos. Una tupla con notas queda con un miembro por línea. En lo demás, dónde se corta una línea y las columnas que alineaste quedan como las escribiste. Mientras un corchete, un texto o una nota está abierto no cambia nada.

## Qué hace el servidor de lenguaje

Además de los errores: `rename` cambia un nombre en todos los archivos, o en ninguno si uno de los usos no se entiende; los usos del nombre bajo el cursor se resaltan; y los colores vienen de lo que es cada nombre, así que un tipo y una variable nunca se ven iguales.

# Limitaciones conocidas {#known-limitations}

Es mejor leer esto aquí que descubrirlo a medianoche. Son huecos del alpha, no decisiones de diseño.

- **Los métodos** no pueden tener parámetros de tipo. Una [función](carla/generics) sí.
- **Los arrays dentro de tuplas** se pueden medir, pero no construir. `@json(text, ptr)` puede llenar uno que está en memoria reservada.
- **`@field(&p, ...)`** solo funciona para el primer miembro. Guarda el puntero en una variable antes.
- **Los tipos de tupla escritos en línea en un builtin**, como en `@sizeof(|int, byte|)`, se parten en la coma. Dale un nombre al tipo con `using`.
- **Los bits de un registro** (`reg[mem, 0x2000, 32, 0..3]`) solo se escriben con `=` y un literal binario, y se leen con `.*`. Un tipo con [campos](carla/register-types) acepta cualquier valor.
- **Un bit a través de un puntero**, como en una función con `self`, es una lectura y una escritura, y no una instrucción. `PORTB.led = true;`, por el nombre, es un único `sbi` en el Arduino Uno.
- **`half` y `float16`**, como `short` e `int16`, son nombres distintos: ir de uno al otro necesita `as`.
- **Los archivos que se importan entre sí** tienen que hacerlo con `..@import`, no con un nombre.
- **El punto flotante** funciona en x86_64 y a través de LLVM, no en AVR ni Xtensa. `float16` necesita un procesador con F16C.
- **Los números de más de 64 bits** no pueden ser argumentos de una función de C. En Windows todavía no se han probado.
- **`nopanic!`** da cero después de un panic, sin decir que lo hubo. Devuelve `|T, bool|` cuando eso importa.
- **`atomic!` en un registro del hardware** compila, pero solo es seguro como se describe en [atómicos](carla/atomics).
- **`asm!`** solo va dentro de una función, sus operandos tienen hasta 64 bits (32 en el ESP32), y un argumento de la función no puede ser un `out`: cópialo a un `let` antes.
- **Los nombres globales comunes** como `c`, `i` o `total` pueden chocar con variables locales de la biblioteca estándar: el error apunta a un archivo de `~/.carla/libs`.

- **Los argumentos de una función común** se revisan por cómo los guarda la máquina, y no por sus nombres. Un `float64` en lugar de un `int` es un error, y un `Id` en lugar de un `Price`, un `int32` en lugar de un `int`, o hasta un texto en lugar de un `int` entran. Las asignaciones, `return` y las [sobrecargas](carla/overloads) revisan el tipo exacto.
- **`break` y `continue`** se saltan los `defer`s de la vuelta que terminan. Un `return` los ejecuta: mira [defer](carla/defer).
- **Una función que termina sin un valor** da cero, y no hay advertencia.
- **Los paréntesis en un `constexpr`** hacen falsa la condición: mira [objetivos al compilar](carla/constexpr).
- **Una función sobrecargada que se llama arriba de su declaración**, en el mismo archivo, puede terminar en `Function ... not found`. Ponla antes.

# Lee un error {#errors}

Un error del compilador muestra el lugar, y luego lo que pensó cada parte de él sobre esa línea. Solo una de estas razones es la tuya, y es la que habla de tus nombres y tus tipos.

```text
[Carla FAIL]: error: unknown pattern
 --> src/main.crl:6:5
  |
5 | int main = fn() {
6 |     io.printf("%\n", 5 / 0);
  |     ^^ token: Identifier("io")
  |
  = all parsers tried:
    └─ Every declaration starts with a type. (Unknown type: io.printf) - (By. Declaration parser)
    └─ Unknown type: io.printf - (By. Type parser)
    └─ compile-time division by zero - (By. Expressions parser)
```

Esta línea podría ser una declaración, un tipo o una expresión, y cada parser dice por qué no es una de las suyas. `Unknown type` y `Every declaration starts with a type` aparecen en casi todos los errores: sáltatelos. El último es lo que pasó.

La flecha está al inicio de la instrucción, y no en el lugar exacto, así que con una línea larga mírala toda.

## Los que aparecen más seguido

| Dice | Lo que suele ser |
| --- | --- |
| `Expected ; or , after an expression, found ...` | Falta el `;` de la línea **anterior** |
| `Unclosed block(s) detected at end of input` | Un `{`, un `(` o un `[` que nunca se cerró. El formateador del editor muestra dónde se tuerce la indentación |
| `unknown symbol: 'x'` | Un nombre escrito de otra forma, un `@import` que falta, o una constante de otro archivo sin `our` |
| `x is already known` | Un `let` con un nombre que existe en este bloque o a su alrededor |
| `mismatched types in Add: ...` | Dos tipos en una operación: pon un `as` en uno de ellos |
| `can't assign a ... to ...`, `You defined ... as a ... but was found ...` | El valor tiene otro tipo |
| `You can't return a ..., because the expected type is ...` | La última expresión, o un `return`. Un `void` ahí muchas veces es un `;` de más |
| `-> needs a pointer to a tuple` | La variable es la tupla: usa `let p := &x;` y `p->0.*` |
| `cannot take a reference to a temporary value` | Llámalo con `::` en lugar del punto |
| `has no extended function` | El método no es de este tipo, o el archivo que tiene el `extend` no se importó |
| `Syntax error: 'x' is not an allocation` | Se le asignó a un parámetro. Cópialo a un `let` |
| `Norn: ...` | Una macro, un `@for` o un `@match`, antes del compilador |

## Sin una línea

`Comptime error when build` viene de Morgana, del ensamblador o del enlazador. Los nombres son los del código generado, pero el final del mensaje ayuda:

| Dice | Lo que suele ser |
| --- | --- |
| `unknown name '...' in main` | Una variable fuera de las funciones, que Carla no tiene |
| `Was expected 1 arguments, but was received 2` | Una llamada con el número equivocado de argumentos |
| `undefined reference to ...` | Un `extern` cuya biblioteca no está en los `libs` del [artefacto](carla/build) |

Cuando nada tiene sentido, quita la mitad de la función y compila otra vez. Un error que apunta a un archivo de `~/.carla/libs` casi siempre es un nombre tuyo que es igual a uno de ahí.

## Cuando se ejecuta y se detiene

| El programa termina con | Qué fue |
| --- | --- |
| El código 101, y `panic at file:line` | Un [panic](carla/panic) |
| `Segmentation fault`, código 139 en un shell | Una lectura o una escritura a través de `nil`, o fuera de lo que es tuyo |
| `Floating point exception`, código 136 | Un entero dividido entre cero |

## References
- Lo que no está listo|carla/known-limitations
- Los editores muestran esto mientras escribes|carla/editors

# Todas las palabras del lenguaje {#words}

Todo el vocabulario cabe en una página. Si una palabra no está aquí, es el nombre de algo que escribiste tú o una biblioteca.

| Palabra | Dónde |
| --- | --- |
| `let`, `var`, `const`, `mut` | [Variables y constantes](carla/variables-and-constants); `mut self` en un método le dice a quien lee que cambia el valor |
| `fn`, `return`, `dyn`, `varargs` | [Funciones](carla/functions), [una para todos los tipos](carla/generics), [funciones variádicas](carla/variadics) |
| `if`, `else`, `switch`, `case`, `default`, `where` | [If](carla/if), [switch](carla/switch), [concepts](carla/concepts) |
| `for`, `while`, `repeat`, `break`, `continue` | [Bucles](carla/loops) |
| `defer` | [Defer](carla/defer) |
| `using`, `ns_using`, `as`, `sizeof` | [Nombres de tipos](carla/using) |
| `extend`, `self` | [Extensiones](carla/extend); `extend Concept for Type` en [concepts](carla/concepts) |
| `concept` | [Concepts](carla/concepts) |
| `namespace`, `set_symbol!` | [Namespaces y símbolos](carla/namespaces) |
| `unfold`, `extern`, `export` | [Declaraciones](carla/unfold) |
| `our` | [Imports](carla/imports) |
| `constexpr`, `runa` | [Objetivos al compilar](carla/constexpr) |
| `reg`, `reg_ok` | [Registros y hardware](carla/registers), [con campos](carla/register-types), [periféricos](carla/peripherals) |
| `ro`, `wo`, `rw`, `w1c`, `step` | Solo dentro de un `reg`: [campos](carla/register-types), [periféricos](carla/peripherals) |
| `enum` | [Enums](carla/enum) |
| `syscall!` | [Bajo nivel](carla/low-level) |
| `asm!` | [Ensamblador en línea](carla/asm) |
| `panic!`, `nopanic!` | [Panic](carla/panic) |
| `unsafe!` | [El mismo nombre otra vez](carla/if) |
| `volatile!` | [Volatile](carla/volatile) |
| `atomic!` | [Atómicos](carla/atomics) |
| `thread!` | De lo que está hecho [threads](stdlib/threads) en Linux: usa la biblioteca |
| `true`, `false`, `nil`, `nullptr`, `_` | [Literales](carla/literals); `_` ignora un valor, o no devuelve nada |

| Builtin | Dónde |
| --- | --- |
| `@import`, `@outside`, `@pragma` | [Imports](carla/imports) |
| `@_start` | [Primeros pasos](carla/getting-started) |
| `@typeof`, `@typename`, `@sizeof`, `@alignof`, `@offsetof`, `@typeinfo`, `@fieldinfo`, `@fieldindex`, `@field`, `@note`, `@hasnote` | [Reflexión de tipos](carla/reflection) |
| `@fieldtype`, `@elemtype`, `@fieldcount`, `@hasfield`, `@kind`, `@zero`, `@setfield`, `@getfield` | [Tipos como valores](carla/type-builtins) |
| `@destruct` | [Notas](carla/notes) |
| `@json`, `@jsonfree` | [JSON](carla/json), [leer JSON](carla/json-read) |
| `@define`, `@redef`, `@undef` | [Macros](carla/macros) |
| `@for`, `@zip`, `@if`, `@elseif`, `@else`, `@assert`, `@embed` | [Repetir y elegir código](carla/norn-control) |
| `@match` | [Una sintaxis tuya](carla/match) |
| `@uncert` | [errors](stdlib/errors) |
| `@error` | [Objetivos al compilar](carla/constexpr) |
| `@vtable` | [Una función para todos los tipos](carla/generics) |
