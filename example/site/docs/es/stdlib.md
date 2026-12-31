# Visión general {#overview}

La biblioteca estándar es Carla común: puedes abrir `~/.carla/libs` y leerla toda. Casi todo funciona en Linux, Windows, macOS y Android, sin la biblioteca de C, y el inicio de cada archivo lista sus funciones.

| Texto y números | Contenido |
| --- | --- |
| [stdio](stdlib/stdio) | `print`, `println`, `printf`, `sprintf`, salida con búfer |
| [strings](stdlib/strings) | `string`, `heap_string`, `trim`, conversiones |
| [text](stdlib/text) | Buscar, cortar, dividir y reemplazar, en todo tipo de texto |
| [regex](stdlib/regex) | Expresiones regulares en tiempo lineal |
| [numbers](stdlib/numbers) | Los métodos de los enteros, y el orden de los floats |
| [math](stdlib/math) | Floats, ecuaciones, geometría, estadística, polinomios, matrices |
| [random](stdlib/time-and-random) | Números aleatorios |

| Datos y memoria | Contenido |
| --- | --- |
| [containers](stdlib/containers) | Vectores y mapas |
| [algo](stdlib/algo) | Ordenar y buscar |
| [memory](stdlib/memory), [mem](stdlib/mem) | `alloc`, `dump`; copiar, llenar, comparar |
| [arena, nashj](stdlib/allocators) | Memoria más rápida para muchas cosas pequeñas |
| [concepts](stdlib/concepts) | `Ordered`, `Summed`, `Hashed`, `Text`, `Writer`... |
| [errors](stdlib/errors) | El tipo `error`, `err()` y `what()` |
| `json` | La mitad de [@json](carla/json) que se ejecuta con el programa |

| Sistema | Contenido |
| --- | --- |
| [threads](stdlib/threads) | Hilos, cerrojos, canales, workers |
| [parallel, parallel_math](stdlib/parallel) | Ordenar, buscar y multiplicar matrices en todos los núcleos |
| [files](stdlib/files) | Archivos y carpetas, con búfer |
| [clock](stdlib/time-and-random) | Tiempo y espera |
| [sys](stdlib/sys) | `read`, `write` |
| [net/request, net/dns](stdlib/net) | Cliente TCP y consulta de DNS |
| [hal](stdlib/hal), [embedded](stdlib/embedded) | Pines y buses de las placas, y drivers para cualquiera |

`basic` trae `strings`, y `utils` tiene `bswap16` y `bswap32`. Las demás (`floats`, `json_read`, `wide`, `wide_text`, `reflect`, `panic`, `entry`) son partes del lenguaje que vienen solas.

```carla
..@import("strings");

-- in main
let name := "  Carla  "::to_string();
_ = name.trim();
io.println(name);
io.printf("% letters\n", name.len());
```

```output
Carla
5 letters
```

## References
- Cómo funcionan los imports|carla/imports

# stdio {#stdio}

`printf` sabe el tipo de cada argumento, así que no hay `%d` ni `%s` en los que equivocarse: `%` basta para todos.

```carla
-- in main
io.printf("% is % years old, %\n", "Ana", 30, true);
io.printf("%:1 before %:0\n", "second", "first");
io.printf("100%%\n");
```

```output
Ana is 30 years old, 1
first before second
100%
```

| En el texto | Imprime |
| --- | --- |
| `%` | El siguiente argumento |
| `%:N` | El argumento `N`, desde 0 |
| `%:#` | El siguiente argumento, de cualquier tipo, como lo escribe Carla |
| `%%` | Un signo de porcentaje |

## Cualquier valor

`%:#` también imprime tuplas y arrays, así que no escribes una función para mirar tus datos. Cada miembro tiene su línea, con su nombre cuando tiene una nota `id`:

```carla
using Address = |string `id:"street"`, uint16 `id:"number"`|;
using Person = |int `id:"id"`, c_strz `id:"name"`, byte, Address `id:"address"`|;

-- in main
let p := Person { 7, "Lucas", 17, Address { "Main St"::to_string(), 12 } };
io.printf("%:#\n", p);

let list := .[int; 3] { 1, 2, 3 };
io.printf("%:# %:#\n", &list, "text");
```

```output
Person {
    id: 7,
    name: "Lucas",
    17,
    address: Address {
        street: "Main St",
        number: 12
    }
}
{ 1, 2, 3 } "text"
```

Un array va como `&list`. Un puntero a una tupla o a un array imprime a lo que apunta, y cualquier otro puntero es su dirección, o `nil`. Un programa que no usa `%:#` no carga el código que los imprime.

## Texto en memoria

`sprintf` da un `heap_string`, que es tuyo para liberar:

```carla
-- in main
let line := io.sprintf("%-%", "stm32", 405);
defer line.deinit();
io.println(line);
```

```output
stm32-405
```

## Salida con búfer

Cada `print` es una llamada al sistema. Un búfer junta miles de ellas en una, que es lo que quieres dentro de un bucle muy usado:

```carla
-- in main
let out := io.out_buff.init(4096 as ulong, false);
defer out.deinit();
for let i : 0..5 { io.print(out, i); io.print(out, " "); }
io.println(out, "");
```

```output
0 1 2 3 4
```

`print`, `println` y `printf` reciben el búfer como primer argumento. El segundo argumento de `init` es si escribe al final de cada llamada; sin eso, `.flush()` escribe lo que está esperando, y `.deinit()` lo escribe y libera la memoria.

## Leer una línea

`read_until(buffer, size, end)` lee la entrada estándar hasta un byte, y da cuántos leyó:

```carla
-- in main
let line := .[byte; 128] {::};
let count := io.read_until(&line as byte*, 128 as ulong, "\n"[0] as byte);
io.printf("% bytes\n", count);
```

```output
0 bytes
```

# strings {#strings}

`string` es un tamaño y un puntero, así que `len()` es gratis y cortar un pedazo no copia nada.

| Función | Resultado |
| --- | --- |
| `"text"::to_string()` | Una `string` sobre un `c_strz`, sin copia |
| `string.init(size, ptr)`, `string.init_heap(size, ptr)` | Una `string` sobre memoria que ya tienes; una `heap_string`, que la libera con `deinit` |
| `.len()` | Tamaño en bytes |
| `.as_cstr()` | El puntero, como `c_strz` |
| `.trim()`, `.trim_left()`, `.trim_right()` | Quita los espacios de los extremos, en su lugar |
| `.deinit()` | Libera una `heap_string` |
| `strcmp_z(a, b)` | 0 cuando dos `c_strz` son iguales |
| `c.is_space()` | Si un `char` es un espacio |

```carla
-- in main
let s := "metal  "::to_string();
_ = s.trim_right();
io.println(s);
io.printf("%\n", s.len());
if strcmp_z("a", "a") == 0 : io.println("equal");
```

```output
metal
5
equal
```

# text {#text}

`string`, `heap_string` y `c_strz` tienen los mismos métodos, así que nunca conviertes un texto solo para buscar en él. Donde un método recibe otro texto, puede ser de cualquiera de los tres, o un solo byte.

```carla
..@import("text");

-- in main
let line := "  name = Carla ";
io.printf("[%] [%]\n", line.before("=")::trimmed(), line.after("=")::trimmed());

let path := "src/compiler/main.crl";
io.println(path.after("/"));
io.printf("% %\n", path.ends_with(".crl"), path.index_of("main"));

let parts := path.split("/");
let part := ""::view();
while parts.next(&part) { io.printf("[%] ", part); }
io.println("");

let loud := path.replaced("/", " > ");
defer loud.deinit();
io.println(loud);
```

```output
[name] [Carla]
compiler/main.crl
1 13
[src] [compiler] [main.crl] 
src > compiler > main.crl
```

| Tipo | Métodos |
| --- | --- |
| Mirar | `is_empty`, `at`, `first`, `last`, `equals`, `equals_ignore_case`, `compare`, `hash`, `index_of`, `last_index_of`, `contains`, `count_of`, `starts_with`, `ends_with`, `is_ascii`, `is_utf8`, `letters`, `is_integer` |
| Cortar | `view`, `substring`, `take`, `skip`, `take_last`, `skip_last`, `trimmed`, `trimmed_start`, `trimmed_end`, `before`, `after`, `without_prefix`, `without_suffix`, `split`, `lines`, `words` |
| Crear | `copy`, `plus`, `upper`, `lower`, `reversed`, `repeated`, `replaced`, `pad_start`, `pad_end` |
| Leer | `to_int`, `to_uint`, `to_bool`, que dan `\|value, ok\|` |

Los que **cortan** dan una `string` que mira los mismos bytes: no cuestan nada y viven tanto como el texto. Los que **crean** dan una `heap_string`, a la que tú le haces `deinit`.

## Armar un texto

`text_buf` crece mientras escribes en él:

```carla
..@import("text");

-- in main
let out := text_buf.init();
defer out.deinit();
let i := 1;
while i <= 3 {
    out.push("item ");
    out.push(i);
    out.push(", ");
    i++;
}
io.println(out.view()::without_suffix(", "));
```

```output
item 1, item 2, item 3
```

# regex {#regex}

Expresiones regulares que ningún patrón ni ningún texto puede volver lentas: el tiempo crece con el tamaño del texto, y nada más.

```carla
..@import("regex");

-- in main
let date := regex.init("(\\d+)-(\\d+)");
defer date.deinit();

if let found, ok := date.find("due 12-25, or 12-31"); ok {
    io.printf("% has day %\n", found, date.group(2));
}
io.printf("%\n", date.count_of("due 12-25, or 12-31"));

let turned := date.replaced("due 12-25", "$2/$1");
defer turned.deinit();
io.println(turned);
```

```output
12-25 has day 25
2
due 25/12
```

| Método | Resultado |
| --- | --- |
| `regex.init(pattern)`, `.ok()` | La expresión, y si el patrón es correcto |
| `.matches(text)`, `.matches_all(text)` | Si está en alguna parte del texto, o es el texto entero |
| `.find(text)` | `\|string, bool\|` con el primero |
| `.group(n)`, `.has_group(n)` | El pedazo del último resultado en los paréntesis `n` |
| `.find_all(text)` | Un recorrido por todos: `while it.next(&found) { ... }` |
| `.count_of(text)` | Cuántos hay |
| `.replaced(text, with)` | Una `heap_string`, donde `$1` es el primer grupo |

| En el patrón | Significa |
| --- | --- |
| `a.c`, `[a-z_]`, `[^...]` | Cualquier carácter, uno de estos, ninguno de estos |
| `a\|b`, `(a)`, `(?:a)` | Uno u otro, un grupo, un grupo que no se guarda |
| `\d` `\w` `\s`, `\D` `\W` `\S` | Dígito, palabra, espacio, y los opuestos |
| `a*` `a+` `a?` `a{2,5}` | Cuántos. Con un `?` después, los menos posibles |
| `^` `$` `\b` `\B` | Inicio, fin, borde de una palabra o no |
| `(?i)`, `(?m)` | Al inicio: ignora mayúsculas, `^` y `$` en cada línea |

## Footer
El texto es UTF-8, así que `.` toma una letra entera. No hay referencias a un grupo dentro del patrón. No uses el mismo `regex` en dos hilos.

# numbers {#numbers}

Los enteros de todos los tamaños tienen los mismos métodos, con signo o sin él. Los floats tienen `equals`, `compare`, `zero` y `plus` aquí, y el resto en [math](stdlib/math).

```carla
..@import("numbers");

-- in main
let n := 48;
io.printf("% % %\n", n.gcd(36), n.pow(2), n.clamp(0, 10));
io.printf("% % %\n", n.count_ones(), n.is_even(), n.sqrt());

let small := 250 as uint8;
if let _, ok := small.add_checked(10 as uint8); !ok { io.println("doesn't fit"); }
io.printf("%\n", small.add_capped(10 as uint8));

let bits := small.to_binary();                   -- all the digits of the type
defer bits.deinit();
io.println(bits);
```

```output
12 2304 10
2 1 6
doesn't fit
255
11111010
```

| Tipo | Métodos |
| --- | --- |
| Orden | `min`, `max`, `clamp`, `compare`, `equals`, `abs_diff`, `lowest`, `highest` |
| Aritmética | `plus`, `zero`, `pow`, `gcd`, `lcm`, `sqrt`, `log2`, `log10`, `div_ceil`, `is_even`, `is_odd` |
| Bits | `count_ones`, `leading_zeros`, `trailing_zeros`, `rotate_left`, `rotate_right`, `swap_bytes`, `reverse_bits`, `bit`, `set_bit`, `clear_bit`, `flip_bit`, `size_bits` |
| Desbordamiento | `add_checked`, `sub_checked`, `mul_checked` dan `\|value, ok\|`; `add_capped`, `sub_capped` se detienen en el límite |
| Texto | `to_hex`, `to_binary`, `to_base`, `digits` |
| Con signo | `abs`, `sign`, `is_negative`, `unsigned_abs` |
| Sin signo | `is_power_of_two`, `next_power_of_two` |
| `char`, `byte`, `uint8` | `is_digit`, `is_letter`, `upper` y otros |

# math {#math}

Las matemáticas de los floats en Carla pura, sin la biblioteca de C: los mismos dígitos en todos los sistemas.

```carla
..@import("math");

-- in main
let x := 2.0;
io.printf("% %\n", x.sqrt(), x.pow(10.0));
io.printf("% %\n", square(81.0, 4), thales(2.0, 3.0, 8.0));

if let a, b, count := bhaskara(1.0, -5.0, 6.0); count == 2 { io.printf("% %\n", a, b); }
io.printf("% %\n", hypotenuse(3.0, 4.0), combinations(5, 2));
```

```output
1.4142135623730951 1024.0
3.0 12.0
2.0 3.0
5.0 10
```

| Tipo | Qué hay |
| --- | --- |
| Métodos de un float | `abs`, `sign`, `floor`, `ceil`, `round`, `trunc`, `fract`, `min`, `max`, `clamp`, `lerp`, `is_nan`, `is_infinite`, `sqrt`, `cbrt`, `root(n)`, `hypot`, `exp`, `exp2`, `ln`, `log2`, `log10`, `pow`, `powi`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `to_degrees`, `to_radians` |
| De un texto | `to_float`, que da `\|value, ok\|` |
| Raíces | `square(x, n)`, la raíz de cualquier grado |
| Ecuaciones | `linear`, `bhaskara`, `bhaskara_complex`, `cubic`, `zero_of` |
| Geometría | `thales`, `hypotenuse`, `leg`, `heron`, `law_of_cosines`, `law_of_sines`, `angle_between`, `distance`, `slope` |
| Conteo | `factorial`, `arrangements`, `combinations`, `fibonacci`, `is_prime`, `ap_term`, `ap_sum`, `gp_term`, `gp_sum` |
| Estadística | `sum`, `mean`, `variance`, `deviation`, de un `float64*` y una cantidad |
| Funciones | `derivative_at`, `integral_of` |

`thales(a, b, c)` es la `d` de `a / b = c / d`, la regla de tres.

## Polinomios

`poly` recibe los números con la potencia más alta primero. La división da el cociente, el residuo, y si fue posible:

```carla
..@import("math");

-- in main
let a := .[float64; 3] { 1.0, 1.0, -6.0 };          -- x² + x - 6
let b := .[float64; 2] { 1.0, -2.0 };               -- x - 2
let p := poly.init(&a as float64*, 3 as ulong);
let q := poly.init(&b as float64*, 2 as ulong);

if let whole, rest, ok := div_pol(p, q); ok {
    io.printf("% %\n", whole.value(10.0), rest.value(10.0));     -- x + 3, and nothing left
    whole.deinit();
    rest.deinit();
}
io.printf("%\n", p.value(2.0));
p.deinit();
q.deinit();
```

```output
13.0 0.0
0.0
```

Tiene `add`, `sub`, `mul`, `div`, `value`, `derivative`, `integral`, `scaled`, `power` y `roots`.

## Matrices

```carla
..@import("math");

-- in main
let items := .[float64; 4] { 2.0, 1.0, 1.0, 3.0 };
let m := matrix.init(&items as float64*, 2 as ulong, 2 as ulong);
defer m.deinit();
io.printf("%\n", m.det());

let twice := m.mul(m);
defer twice.deinit();
io.printf("% %\n", twice.at(0 as ulong, 0 as ulong), twice.at(1 as ulong, 1 as ulong));
```

```output
5.0
5.0 10.0
```

Tiene `identity`, `add`, `sub`, `mul`, `scaled`, `transposed`, `det`, `inverse` y `solve`. Para las grandes, [par_mul](stdlib/parallel) usa todos los núcleos.

## Footer
Los errores son del último dígito o de los dos últimos. Los ángulos están en radianes, y después de un millón de vueltas `sin` y los demás pierden dígitos.

# containers {#containers}

Vectores y mapas de cualquier tipo. Cada uno es una macro que crea el tipo con sus métodos, así que escríbela fuera de las funciones.

```carla
..@import("containers");
..@import("text");

VEC(Ints, int)
MAP(Ages, string, int)

-- in main
let v := Ints.init();
defer v.deinit();
v.push(5);
v.push(7);
v.insert(0 as ulong, 3);
io.printf("% items, the last is %\n", v.size(), v.pop());

let ages := Ages.init();
defer ages.deinit();
ages.set("ana"::view(), 30);
ages.set("lucas"::view(), 17);
if let age, ok := ages.get("ana"::view()); ok { io.printf("ana is %\n", age); }
io.printf("%\n", ages.has("bia"::view()));

let i := 0 as ulong;
let total := 0;
while ages.next(&i) { total += ages.value(i); i++; }
io.printf("%\n", total);
```

```output
3 items, the last is 7
ana is 30
0
47
```

| Tipo | Métodos |
| --- | --- |
| `VEC(Name, T)` | `init`, `deinit`, `size`, `is_empty`, `items`, `clear`, `reserve`, `push`, `push_all`, `pop`, `at`, `set`, `insert`, `remove`, `swap_remove` |
| `MAP(Name, K, V)` | `init`, `deinit`, `size`, `clear`, `has`, `get`, `set`, `slot`, `remove`, `next`, `key`, `value` |

`get` da `\|value, ok\|`. `swap_remove` pone el último elemento en el hueco, así que no mueve los demás.

## Footer
La clave de un mapa necesita `hash` y `equals`. Los números y los textos los tienen, de `numbers` y `text`; para un tipo tuyo, [extiéndelo](carla/extend). Los textos dentro de un mapa no se copian: tienen que vivir tanto como él.

# algo {#algo}

Ordena y busca en cualquier lista: un puntero al primer elemento, y cuántos hay.

```carla
..@import("algo");

-- in main
let list := .[int; 6] { 5, 2, 9, 2, 7, 1 };
let first := &list as int*;
let count := 6 as ulong;

sort(first, count);
io.printf("% % %\n", list[0], list[1], list[5]);
if let place, ok := search(first, count, 7); ok { io.printf("7 is in %\n", place); }
io.printf("% % %\n", sum_of(first, count), max_of(first, count), count_items(first, count, 2));
```

```output
1 2 9
7 is in 4
26 9 2
```

| El tipo necesita | Funciones |
| --- | --- |
| `Ordered`: `compare` y `equals` | `sort`, `sort_items`, `is_sorted`, `search`, `search_items`, `min_of`, `max_of` |
| `Equal`: `equals` | `place_of`, `has_item`, `count_items` |
| `Summed`: `zero` y `plus` | `sum_of` |
| Nada | `reverse_items` |

Los números los tienen todos, y los textos, con [text](stdlib/text), todos menos `Summed`. `search` necesita una lista ordenada. `sort_items` conserva el orden de los elementos iguales; `sort` no, pero no usa otra memoria. `place_of` da la cantidad cuando el elemento no está.

## Un tipo tuyo

Dale el [concept](stdlib/concepts), y las mismas funciones sirven:

```carla
..@import("algo");

using Person = |int, c_strz|;
extend Ordered for Person {
    bool equals = fn(self, Person other) { let o := &other; self->0.* == o->0.* }
    int compare = fn(self, Person other) { let o := &other; self->0.* - o->0.* }
}
extend Person { c_strz name = fn(self) { self->1.* } }
Person person = fn(int age, c_strz name) { return age, name; }

-- in main
let people := alloc(3 * @sizeof(Person)) as Person*;
people[0] = person(31, "Ana"); people[1] = person(17, "Lucas"); people[2] = person(25, "Bia");

sort_items(people, 3 as ulong);
io.printf("% % %\n", people[0].name(), people[1].name(), people[2].name());
```

```output
Lucas Bia Ana
```

## References
- Lo mismo con todos los núcleos|stdlib/parallel

# memory {#memory}

Dos funciones, una por sentido, y ves las dos en el código. No hay un asignador corriendo detrás de tu programa.

```carla
..@import("memory");

-- in main
let bytes := alloc(16 as ulong);
defer dump(bytes);
bytes[0] = 65 as byte;
bytes[1] = 66 as byte;
io.println(bytes as c_strz);
```

```output
AB
```

La memoria viene en ceros. Lo que hay detrás de `alloc` depende del objetivo: `mmap` en Linux, `VirtualAlloc` en Windows, la RAM libre de un STM32, el heap de ESP-IDF en un ESP32.

# mem {#mem}

Copia, llena, compara y busca en bloques de bytes, de 64 en 64 donde el procesador puede.

```carla
..@import("mem");

-- in main
let a := .[int; 4] { 1, 2, 3, 4 };
let b := .[int; 4] { 0, 0, 0, 0 };
memcpy(&b, &a, 32 as ulong);
io.printf("% %\n", b[3], memeq(&a, &b, 32 as ulong));

let name := .[byte; 16] {::};
let size := memcpy(&name, "Carla");          -- a text knows its size
io.printf("% %\n", &name as c_strz, size);
```

```output
4 1
Carla 5
```

| Función | Qué hace |
| --- | --- |
| `memcpy`, `memmove` | Copia; `memmove` cuando los dos lugares se enciman |
| `memset`, `memzero` | Llena; el valor es un `int`, un `byte`, un `char` o un `uint8` |
| `memcmp`, `memeq` | Compara: cuál va primero, o solo si son iguales |
| `memchr`, `mem_find` | Busca un byte, o un pedazo |
| `strlen` | El tamaño de cualquier texto |
| `copy_items`, `move_items`, `fill_items`, `swap` | Lo mismo, contando elementos en lugar de bytes |

# Asignadores {#allocators}

`alloc` le pide memoria al sistema cada vez. Un programa que crea miles de cosas pequeñas es mucho más rápido con uno de estos, y tiene menos que liberar.

```carla
..@import("arena");

-- in main
let a := arena.init();                    -- things that end together
defer a.deinit();
let p := a.take(100 as ulong) as int*;
p[0] = 7;
io.printf("%\n", p[0]);
a.reset();                                -- all of them are gone, the memory stays

let nodes := pool.init(48 as ulong);      -- things of one size, that come and go
defer nodes.deinit();
let n := nodes.take();
nodes.give(n);
```

```output
7
```

| Tipo | Para | Métodos |
| --- | --- | --- |
| `arena` | Muchas cosas que terminan al mismo tiempo | `init`, `take`, `reset`, `deinit` |
| `pool` | Muchas cosas de un solo tamaño | `init(size)`, `take`, `give`, `deinit` |
| `nashj` | Tamaños de todo tipo en una región con límite | Abajo |

## nashj

*Nashj* (tejido) da identificadores en lugar de direcciones. Eso le permite mover los bloques para cerrar los huecos entre ellos, y decirte cuando un identificador ya se liberó. No tiene cabecera antes de cada bloque.

```carla
..@import("nashj");

-- in main
let n := nashj.start(4096 as ulong);      -- how many bytes it can hold
let a := n.alloc(1000 as ulong);
let b := n.alloc(1000 as ulong);
let text := b.*.raw();
text[0] = 65 as byte;

n.dump(a);
io.printf("%\n", a.*.is_freed());
_ = n.coalesce();                         -- closes the gap: `b` moves
let now := b.*.raw();                     -- so ask for the address again
io.printf("%\n", now[0]);
n.destroy();
```

```output
1
65
```

`room` es lo que todavía está libre al final de la región, `capacity` su tamaño, y `reset` libera todo de una vez.

## Footer
Ninguno de ellos se puede usar desde dos hilos al mismo tiempo sin un `mutex`.

# concepts {#concepts}

Las preguntas que las bibliotecas hacen sobre un tipo, listas para tus funciones. Un tipo tuyo responde que sí en cuanto tiene los métodos.

```carla
..@import("concepts");
..@import("numbers");

T biggest = fn<T: Ordered>(T a, b) { if a.compare(b) > 0 { return a; } b }

T total = fn<T: Summed>(T* list, int count) {
    let sum := T.zero();
    let i := 0;
    while i < count { sum = sum.plus(list[i]); i++; }
    sum
}

-- in main
io.printf("% %\n", biggest(3, 8), biggest(2.5, 1.5));
let list := .[float64; 3] { 1.5, 2.0, 4.0 };
io.printf("%\n", total(&list as float64*, 3));
```

```output
8 2.5
7.5
```

| Concept | Pide |
| --- | --- |
| `Equal` | `equals` |
| `Ordered` | `equals` y `compare`, que da menos que 0, 0 o más que 0 |
| `Hashed` | `equals` y `hash` |
| `Summed` | `zero` y `plus` |
| `Any`, `Bytes` | Nada; `data` y `size`. Están en [mem](stdlib/mem) |
| `Bounded` | `lowest`, `highest` |
| `Number`, `Signed`, `Integer`, `Unsigned` | Los métodos de [numbers](stdlib/numbers) |
| `Text`, `Printable` | `data` y `size`; `to_string` |
| `Reader`, `Writer` | `read`; `write` |

`numbers` se los da a los enteros, y `Equal`, `Ordered` y `Summed` a los floats, que tienen los demás en `math`. `text` se los da a los textos. Para un tipo tuyo, `extend Ordered for Point { }` revisa que no falte nada: mira [concepts](carla/concepts).

# errors {#errors}

Un error es un valor que devuelves junto al resultado. Quien llama lo ve en el tipo, y no hay excepciones que desenrollar.

```carla
..@import("errors");

|int, error| divide = fn(int a, int b) {
    if b == 0 { return 0, "division by zero"::err(); }
    a / b, nullptr
}

-- in main
if let r, e := divide(10, 2); e == nullptr { io.printf("%\n", r); }
if let r, e := divide(1, 0); e != nullptr { io.println(e.what()); }
```

```output
5
division by zero
```

`e.what()` es el texto del error, una `string`. En una función que devuelve un valor o un error, `@uncert(T)` es la forma corta de `|T, error|`:

```carla
..@import("errors");

@uncert(int) halve = fn(int x) {
    if x % 2 != 0 { return 0, "odd number"::err(); }
    x / 2, nullptr
}

-- in main
if let v, e := halve(8); e == nullptr { io.printf("%\n", v); }
if let _, e := halve(7); e != nullptr { io.println(e.what()); }
```

```output
4
odd number
```

# sys {#sys}

Las dos llamadas de las que está hecho todo lo demás, con los mismos nombres en todos los sistemas. Úsalas cuando ya tienes el descriptor y no quieres un búfer.

```carla
..@import("sys");

-- in main
write(1, "to the terminal\n", 16);
let buffer := .[byte; 64] {::};
let count := read(0, &buffer as byte*, 64);      -- 0 is the standard input
io.printf("% bytes\n", count);
```

```output
to the terminal
0 bytes
```

`read(fd, buffer, size)` da el número de bytes, 0 al final y un número negativo para un error. En un microcontrolador, `write` va al puerto serie.

# net {#net}

Un cliente TCP y una consulta de DNS en unas 200 líneas que puedes leer. Basta para hablar con un servidor de tu red sin traer una biblioteca.

```carla
const net := @import("net/request");

-- in main
let client := net.http_client.init();
defer client.deinit();

let local := 0x0100007F as uint32;                 -- 127.0.0.1, in the order of the network
if let code, _ := client.connect(local, 1 as uint16); code < 0 { io.println("no server there"); }
```

```output
no server there
```

| Función | Uso |
| --- | --- |
| `http_client.init()` | Abre el socket |
| `.connect(host, port)` | El host es una dirección, o un nombre que consultar (`c_strz` o `string`). Da `\|int, error\|`, y el número es negativo cuando nadie responde |
| `.send(text)` | Envía una `string`. Da `\|int, error\|`. |
| `buffer.read_http(&client)` | Lee hacia un `.[byte; N]`. Da `\|int, error\|`, con el número de bytes |
| `.deinit()` | Cierra el socket |
| `resolve_ipv4(name)` de `net/dns` | La dirección de un nombre, o 0 |

## Footer
Es solo para Linux en x86_64, y no tiene TLS. Para un servidor, mira [carla-http](https://github.com/devlucasfs/carla-http).


# threads {#threads}

Haz más de una cosa a la vez, en Linux, Windows, macOS, Android y el ESP32, con el mismo código.

```carla
..@import("threads");

using Job = |int*, int|;                      -- the items, and the sum

void part = fn(Job* j, int from, int to) {
    let v := j->0.*;
    let sum := 0;
    let i := from;
    while i < to { sum += v[i]; i++; }
    _ = atomic! add(j->1, sum);                -- all of them change this one
}
Job job_of = fn(int* items) { return items, 0; }

void hello = fn(c_strz who) { io.printf("from %\n", who); }

-- in main
let items := alloc(80000 as ulong) as int*;
let i := 0;
while i < 10000 { items[i] = i; i++; }

let job := job_of(items);
let all := &job;
parallel(10000, ::part, all);                 -- pieces of 0..10000, in all the cores
io.printf("%\n", all->1.*);

let t := thread.start(::hello, "a thread");   -- or one thread, with any pointer
t.join();
```

```output
49995000
from a thread
```

| Tipo | Para |
| --- | --- |
| `thread` | `start(::f, pointer)`, `ok`, `join` para esperar su final, `detach` para olvidarlo |
| `parallel(count, ::f, pointer)` | Llama a `f(pointer, from, to)` en cada núcleo hasta que todo `0..count` esté hecho |
| `parallel_of(count, ::f<T>, @vtable(T), pointer)` | Lo mismo, para una `f` con un [concept](carla/generics) |
| `workers` | Hilos que se quedan y toman tareas: `init(n)`, `run(::f, pointer)`, `wait`, `deinit` |
| `mutex` | Uno a la vez: `lock`, `try_lock`, `unlock` |
| `rwlock` | Muchos leen o uno escribe: `read`, `done_reading`, `write`, `done_writing` |
| `semaphore` | A lo más `n` dentro: `init(n)`, `take`, `try_take`, `give` |
| `signal` | Duerme hasta que algo cambia: `wait(&mutex)`, `wait_ms`, `one`, `all` |
| `countdown` | Espera muchas cosas: `add(n)`, `done`, `wait` |
| `once` | `run(::f)` la llama solo la primera vez |
| `CHANNEL(Name, T)` | Una fila de elementos entre hilos: `init(room)`, `send`, `receive`, `try_receive`, `size`, `close`, `deinit` |
| `cores()`, `thread_id()`, `thread_yield()` | Cuántos núcleos, qué hilo es este, dejar trabajar a otro |

## Compartir sin carreras

Lo que usan dos hilos, cuando uno de ellos lo cambia, va en un [atomic!](carla/atomics) o detrás de un `mutex`:

```carla
..@import("threads");

using Account = |mutex, int, int|;
Account new_account = fn() { return mutex.init(), 0, 0; }

void deposits = fn(Account* a) {
    let door := a->0;
    let i := 0;
    while i < 1000 {
        door.*.lock();
        a->1.* += 10;                          -- the two change together
        a->2.* += 1;
        door.*.unlock();
        i++;
    }
}

-- in main
let account := new_account();
let p := &account;
let a := thread.start(::deposits, p);
let b := thread.start(::deposits, p);
a.join();
b.join();
io.printf("% in % deposits\n", p->1.*, p->2.*);
```

```output
20000 in 2000 deposits
```

## Enviar valores

Un canal suele ser más fácil que un cerrojo: un lado crea, el otro usa. `receive` espera, y su `ok` es falso cuando el canal está cerrado y vacío.

```carla
..@import("threads");

CHANNEL(Numbers, int)

void makes = fn(Numbers* c) {
    let i := 1;
    while i <= 100 { _ = c.*.send(i); i++; }
    c.*.close();
}

-- in main
let line := Numbers.init(8 as uint);           -- room for 8: then who sends waits
let t := thread.start(::makes, &line);
let sum := 0;
let going := true;
while going {
    if let n, ok := line.receive(); ok { sum += n; } else { going = false; }
}
t.join();
line.deinit();
io.printf("%\n", sum);
```

```output
5050
```

## Footer
No copies ni muevas un cerrojo mientras un hilo lo usa: da su dirección. Lo que recibe un hilo tiene que vivir hasta que el hilo termine. Cuando `main` retorna, todos terminan. El Arduino Uno y el STM32 no tienen hilos, solo `atomic!`.

## References
- Atómicos y el orden de la memoria|carla/atomics
- Ordenar y buscar con todos los núcleos|stdlib/parallel

# parallel {#parallel}

Lo que hace [algo](stdlib/algo), en todos los núcleos. Las respuestas son las mismas que con un hilo, también en las sumas de floats, que no cambian con el número de núcleos.

```carla
..@import("parallel");
..@import("random");

-- in main
let count := 200000 as ulong;
let list := alloc(count * 8) as int*;
let dice := random.init(7 as uint64);
let i := 0 as ulong;
while i < count { list[i] = dice.between(0, 1000000); i++; }

par_sort(list, count);
io.printf("%\n", is_sorted(list, count));
```

```output
1
```

| Función | Con un hilo | Ganancia medida |
| --- | --- | --- |
| `par_sort` | `sort` | 4x con 4 millones de números |
| `par_sort_items` | `sort_items` | 4x con 2 millones de pares |
| `par_min_of`, `par_max_of` | `min_of`, `max_of` | 3.5x con 32 MB |
| `par_sum_of` | `sum_of` | 4.5x con 32 MB |
| `par_count_items`, `par_place_of` | `count_items`, `place_of` | 3x con 32 MB |
| `par_mul(a, b)` de `parallel_math` | `a.mul(b)` | 5x con matrices de 800 x 800 |

Medido en un Ryzen 5 4600G, con 6 núcleos y 12 hilos. Las que solo leen la lista una vez terminan tan rápido como la memoria, y más núcleos no cambian eso. Los concepts que pide cada una son los mismos que en [algo](stdlib/algo).

Iniciar los hilos tarda cerca de un cuarto de milisegundo, así que las listas pequeñas van solas a la versión de un hilo: menos de 40 mil elementos en los ordenamientos, y 12 MB en las demás.

## Footer
Los ordenamientos usan memoria para otra lista como la que reciben. Para cualquier otra cosa, está `parallel` en [threads](stdlib/threads).

# files {#files}

Lee, escribe y mueve archivos y carpetas, con las mismas llamadas en todos los sistemas.

```carla
..@import("files");
..@import("text");

-- in main
if !write_file("notes.txt", "one\ntwo\nthree\n") { io.println("can't write"); }

if let all, ok := read_file("notes.txt"); ok {
    io.printf("% bytes\n", all.size());
    all.deinit();
}

let f := file.open("notes.txt", .read);
if f.ok() {
    let r := reader.init(f);
    let line := ""::view();
    while r.read_line(&line) { io.println(line); }
    r.deinit();
    f.close();
}
io.printf("% %\n", remove_file("notes.txt"), file_exists("notes.txt"));
```

```output
14 bytes
one
two
three
1 0
```

| Tipo | Qué hay |
| --- | --- |
| Archivos enteros | `read_file(name)` da `\|heap_string, bool\|`; `write_file(name, text)` |
| Nombres | `file_exists`, `remove_file`, `rename_file(from, to)`, `make_folder`, `remove_folder` |
| `file` | `open(name, mode)`, `ok`, `read`, `write`, `seek`, `seek_end`, `position`, `size`, `read_rest`, `close` |
| Modos | Un [enum](carla/enum), `file_mode`: `.read`, `.write` (desde cero), `.append`, `.update`. Los nombres `FILE_READ`, `FILE_WRITE`... todavía funcionan |
| `reader` | `init(file)`, `read_line`, `read_byte`, `read`, `deinit` |
| `writer` | `init(file)`, `write`, `write_line`, `write_byte`, `flush`, `deinit` |

`reader` y `writer` conservan un pedazo del archivo en memoria, así que muchas lecturas pequeñas no se vuelven muchas llamadas al sistema. `file.stdin()` y `file.stdout()` también funcionan con ellos.

# Tiempo y azar {#time-and-random}

Medir, esperar y tirar los dados.

```carla
..@import("clock");
..@import("random");

-- in main
let start := clock.now();
sleep_ms(20);
io.printf("%\n", start.elapsed_ms() >= 20);

let dice := random.init(42 as uint64);          -- the same seed, the same numbers
let roll := dice.between(1, 6);
io.printf("%\n", roll >= 1 && roll <= 6);
```

```output
1
1
```

| `clock` | Resultado |
| --- | --- |
| `clock.now()` | Un inicio, con `elapsed_ns`, `elapsed_us`, `elapsed_ms` y `lap` |
| `sleep_ms(ms)`, `sleep_ns(ns)` | Espera sin usar el procesador |
| `unix_seconds()`, `unix_ns()` | El tiempo desde 1970 |

| `random` | Resultado |
| --- | --- |
| `random.init(seed)` | Los dados |
| `.next()`, `.below(n)`, `.between(a, b)`, `.coin()` | 64 bits, 0 a `n` - 1, `a` a `b`, verdadero o falso |
| `shuffle(&dice, list, count)` | Mezcla una lista |

## Footer
`random` es rápido y se repite a propósito: no lo uses para contraseñas ni claves.

# hal {#hal}

Una sola manera de usar los pines y buses del Arduino Uno, el ESP32 y el STM32F103 ("blue pill"). El mismo programa compila para los tres.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
..@import("hal");

@_start
int main = fn() {
    hal_start();                               -- first of all: the clock and the time
    let led := gpio.init(LED);
    led.output();
    let serial := uart.init(115200 as uint32);

    while true {
        led.toggle();
        serial.print("time ");
        serial.println(millis());
        delay_ms(500 as uint32);
    }
    0
}
```

| Tipo | Métodos |
| --- | --- |
| `gpio` | `init(pin)`, `output`, `input`, `input_pullup`, `high`, `low`, `write`, `toggle`, `read`, `pulse(us)`, `start_pwm`, `pwm(0..255)`, `start_analog`, `analog` |
| `uart` | `init(baud)`, `print`, `println`, `put`, `write`, `flush`, `ready`, `get`, `read_line` |
| `spi` | `init(select, hz)`, `begin`, `end`, `swap`, `write`, `exchange` |
| `i2c` | `init(sda, scl, khz)`, `found`, `write`, `read`, `set`, `get`, con direcciones de 7 bits |
| `ticker` | `init(ms)`, `due`: algo cada tantos ms, sin detener el resto |
| `button` | `init(pin)`, `pressed`: conectado a tierra, sin los rebotes |
| Tiempo | `millis`, `micros`, `delay_ms`, `delay_us` |

`LED`, `SDA` y `SCL` son los de cada placa, y `ANALOG_MAX` es el valor más grande de `analog`. Un pin que ya conoces al escribir el programa es más rápido por su nombre, como en `pins.d13.high()`: `d0` a `d13` y `a0` a `a5` en el Uno, `io2` en el ESP32, `pc13` en el STM32. Es una instrucción.

```shell
carla build -t avr_atmega328p -M arduino
carla build -t xtensa_lx7 -M esp32
carla build -t llvm --larch:stm32f103
```

## Footer
Probado en un Uno y en un ESP32 de verdad. El STM32 se probó en un emulador.

## References
- Escribe un driver para cualquier placa|stdlib/embedded
- Registros a mano|carla/registers

# embedded {#embedded}

Escribe un driver una vez y úsalo con cualquier HAL: la de Carla, una tuya, o dos en el mismo chip. El driver dice qué métodos necesita, y nada más.

```carla
..@import("embedded");

void blink = fn<P: Output, C: Clock>(P* led, C* clock) {
    led.*.high();
    clock.*.delay_us(10);
    led.*.low();
}

-- a HAL of yours is a type with the methods. Here, one that only writes on the screen
const out := @import("stdio");
using FakePin = |int|;
extend FakePin {
    void high = fn(self) { out.printf("pin % on\n", self->0.*); }
    void low = fn(self) { out.printf("pin % off\n", self->0.*); }
}
using FakeClock = |uint32|;
extend FakeClock {
    uint32 micros = fn(self) { self->0.* }
    void delay_us = fn(self, int us) { self->0.* += us as uint32; }
}
FakePin make_pin = fn(int n) { return n,; }
FakeClock make_clock = fn() { return 0 as uint32,; }

-- in main
let led := make_pin(13);
let clock := make_clock();
blink(&led, &clock);
io.printf("% us\n", clock.micros());
```

```output
pin 13 on
pin 13 off
10 us
```

| Concept | Métodos |
| --- | --- |
| `Output`, `Input`, `Pin` | `high()`, `low()`; `read() -> bool`; los dos |
| `Wire` | Los de `Pin`, donde `high` solo suelta el cable |
| `Pwm`, `Analog` | `pwm(uint8)`; `analog() -> int` |
| `Clock` | `micros() -> uint32`, `delay_us(int)` |
| `Serial` | `put(uint8)`, `ready() -> bool`, `get() -> uint8` |
| `SpiBus` | `begin()`, `end()`, `write(byte*, int)`, `exchange(byte*, int)` |
| `I2cBus` | `write(uint8, byte*, int) -> bool`, `read(uint8, byte*, int) -> bool` |

Los tipos de [hal](stdlib/hal) los tienen todos, y `chip_clock` es su reloj. El driver se compila una vez, y recibe los métodos de cada pin y bus en una [tabla escondida](carla/generics): dos buses no ocupan el doble de flash.

Estas funcionan con cualquier HAL:

| Función | Uso |
| --- | --- |
| `say`, `say_line`, `hear_line` | Texto en cualquier `Serial` |
| `wait_ms` | Espera, con cualquier `Clock` |
| `i2c_found`, `i2c_set`, `i2c_get` | Los dispositivos de un `I2cBus` y sus registros |
| `wire_write`, `wire_read` | Un I2C hecho de dos `Wire`s y un `Clock` |
| `pin_swap` | Un byte de SPI con tres pines cualesquiera |
| `debounce`, `every` | Un botón sin rebotes; algo cada tantos us |
