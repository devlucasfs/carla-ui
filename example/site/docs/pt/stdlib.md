# Visão geral {#overview}

A biblioteca padrão é Carla comum: você pode abrir `~/.carla/libs` e ler tudo. Quase tudo funciona em Linux, Windows, macOS e Android, sem a biblioteca de C, e o começo de cada arquivo lista as funções dele.

| Texto e números | Conteúdo |
| --- | --- |
| [stdio](stdlib/stdio) | `print`, `println`, `printf`, `sprintf`, saída com buffer |
| [strings](stdlib/strings) | `string`, `heap_string`, `trim`, conversões |
| [text](stdlib/text) | Buscar, cortar, dividir e trocar, em todo tipo de texto |
| [regex](stdlib/regex) | Expressões regulares em tempo linear |
| [numbers](stdlib/numbers) | Os métodos dos inteiros, e a ordem dos floats |
| [math](stdlib/math) | Floats, equações, geometria, estatística, polinômios, matrizes |
| [random](stdlib/time-and-random) | Números aleatórios |

| Dados e memória | Conteúdo |
| --- | --- |
| [containers](stdlib/containers) | Vetores e mapas |
| [algo](stdlib/algo) | Ordenar e buscar |
| [memory](stdlib/memory), [mem](stdlib/mem) | `alloc`, `dump`; copiar, preencher, comparar |
| [arena, nashj](stdlib/allocators) | Memória mais rápida para muitas coisas pequenas |
| [concepts](stdlib/concepts) | `Ordered`, `Summed`, `Hashed`, `Text`, `Writer`... |
| [errors](stdlib/errors) | O tipo `error`, `err()` e `what()` |
| `json` | A metade de [@json](carla/json) que roda com o programa |

| Sistema | Conteúdo |
| --- | --- |
| [threads](stdlib/threads) | Threads, travas, canais, workers |
| [parallel, parallel_math](stdlib/parallel) | Ordenar, buscar e multiplicar matrizes em todos os núcleos |
| [files](stdlib/files) | Arquivos e pastas, com buffer |
| [clock](stdlib/time-and-random) | Tempo e espera |
| [sys](stdlib/sys) | `read`, `write` |
| [net/request, net/dns](stdlib/net) | Cliente TCP e consulta de DNS |
| [hal](stdlib/hal), [embedded](stdlib/embedded) | Pinos e barramentos das placas, e drivers para qualquer uma |

`basic` traz `strings`, e `utils` tem `bswap16` e `bswap32`. As outras (`floats`, `json_read`, `wide`, `wide_text`, `reflect`, `panic`, `entry`) são partes da linguagem que vêm sozinhas.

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
- Como funcionam os imports|carla/imports

# stdio {#stdio}

`printf` sabe o tipo de cada argumento, então não há `%d` ou `%s` para errar: `%` basta para todos.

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

| No texto | Imprime |
| --- | --- |
| `%` | O próximo argumento |
| `%:N` | O argumento `N`, a partir de 0 |
| `%:#` | O próximo argumento, de qualquer tipo, como a Carla o escreve |
| `%%` | Um sinal de porcentagem |

## Qualquer valor

`%:#` também imprime tuplas e arrays, então você não escreve uma função para olhar os seus dados. Cada membro tem a sua linha, com o nome dele quando há uma nota `id`:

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

Um array vai como `&list`. Um ponteiro para uma tupla ou um array imprime o que ele aponta, e qualquer outro ponteiro é o endereço dele, ou `nil`. Um programa que não usa `%:#` não carrega o código que os imprime.

## Texto na memória

`sprintf` dá um `heap_string`, que é seu para liberar:

```carla
-- in main
let line := io.sprintf("%-%", "stm32", 405);
defer line.deinit();
io.println(line);
```

```output
stm32-405
```

## Saída com buffer

Cada `print` é uma chamada de sistema. Um buffer junta milhares delas em uma, que é o que você quer dentro de um loop que roda muito:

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

`print`, `println` e `printf` recebem o buffer como primeiro argumento. O segundo argumento de `init` diz se ele escreve no fim de cada chamada; sem isso, `.flush()` escreve o que está esperando, e `.deinit()` escreve e libera a memória.

## Ler uma linha

`read_until(buffer, size, end)` lê a entrada padrão até um byte, e dá quantos leu:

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

`string` é um tamanho e um ponteiro, então `len()` é de graça e cortar um pedaço não copia nada.

| Função | Resultado |
| --- | --- |
| `"text"::to_string()` | Uma `string` sobre um `c_strz`, sem cópia |
| `string.init(size, ptr)`, `string.init_heap(size, ptr)` | Uma `string` sobre memória que você tem; uma `heap_string`, que a libera com `deinit` |
| `.len()` | Tamanho em bytes |
| `.as_cstr()` | O ponteiro, como `c_strz` |
| `.trim()`, `.trim_left()`, `.trim_right()` | Tira os espaços das pontas, no lugar |
| `.deinit()` | Libera uma `heap_string` |
| `strcmp_z(a, b)` | 0 quando dois `c_strz` são iguais |
| `c.is_space()` | Se um `char` é um espaço |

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

`string`, `heap_string` e `c_strz` têm os mesmos métodos, então você nunca converte um texto só para buscar nele. Onde um método recebe outro texto, ele pode ser de qualquer um dos três, ou um único byte.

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
| Olhar | `is_empty`, `at`, `first`, `last`, `equals`, `equals_ignore_case`, `compare`, `hash`, `index_of`, `last_index_of`, `contains`, `count_of`, `starts_with`, `ends_with`, `is_ascii`, `is_utf8`, `letters`, `is_integer` |
| Cortar | `view`, `substring`, `take`, `skip`, `take_last`, `skip_last`, `trimmed`, `trimmed_start`, `trimmed_end`, `before`, `after`, `without_prefix`, `without_suffix`, `split`, `lines`, `words` |
| Fazer | `copy`, `plus`, `upper`, `lower`, `reversed`, `repeated`, `replaced`, `pad_start`, `pad_end` |
| Ler | `to_int`, `to_uint`, `to_bool`, que dão `\|value, ok\|` |

Os que **cortam** dão uma `string` que olha para os mesmos bytes: não custam nada e vivem tanto quanto o texto. Os que **fazem** dão uma `heap_string`, que é sua para dar `deinit`.

## Montar um texto

`text_buf` cresce enquanto você escreve nele:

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

Expressões regulares que nenhum padrão e nenhum texto conseguem deixar lentas: o tempo cresce com o tamanho do texto, e nada mais.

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
| `regex.init(pattern)`, `.ok()` | A expressão, e se o padrão está certo |
| `.matches(text)`, `.matches_all(text)` | Se ela está em algum lugar do texto, ou é o texto inteiro |
| `.find(text)` | `\|string, bool\|` com o primeiro |
| `.group(n)`, `.has_group(n)` | O pedaço do último resultado nos parênteses `n` |
| `.find_all(text)` | Um passeio por todos: `while it.next(&found) { ... }` |
| `.count_of(text)` | Quantos há |
| `.replaced(text, with)` | Uma `heap_string`, onde `$1` é o primeiro grupo |

| No padrão | Significa |
| --- | --- |
| `a.c`, `[a-z_]`, `[^...]` | Qualquer caractere, um destes, nenhum destes |
| `a\|b`, `(a)`, `(?:a)` | Um ou outro, um grupo, um grupo que não é guardado |
| `\d` `\w` `\s`, `\D` `\W` `\S` | Dígito, palavra, espaço, e os opostos |
| `a*` `a+` `a?` `a{2,5}` | Quantos. Com um `?` depois, o mínimo possível |
| `^` `$` `\b` `\B` | Começo, fim, borda de uma palavra ou não |
| `(?i)`, `(?m)` | No começo: ignora maiúsculas, `^` e `$` em cada linha |

## Footer
O texto é UTF-8, então `.` pega uma letra inteira. Não há referências a um grupo dentro do padrão. Não use o mesmo `regex` em duas threads.

# numbers {#numbers}

Os inteiros de todos os tamanhos têm os mesmos métodos, com sinal ou não. Os floats têm `equals`, `compare`, `zero` e `plus` aqui, e o resto em [math](stdlib/math).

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
| Ordem | `min`, `max`, `clamp`, `compare`, `equals`, `abs_diff`, `lowest`, `highest` |
| Aritmética | `plus`, `zero`, `pow`, `gcd`, `lcm`, `sqrt`, `log2`, `log10`, `div_ceil`, `is_even`, `is_odd` |
| Bits | `count_ones`, `leading_zeros`, `trailing_zeros`, `rotate_left`, `rotate_right`, `swap_bytes`, `reverse_bits`, `bit`, `set_bit`, `clear_bit`, `flip_bit`, `size_bits` |
| Estouro | `add_checked`, `sub_checked`, `mul_checked` dão `\|value, ok\|`; `add_capped`, `sub_capped` param no limite |
| Texto | `to_hex`, `to_binary`, `to_base`, `digits` |
| Com sinal | `abs`, `sign`, `is_negative`, `unsigned_abs` |
| Sem sinal | `is_power_of_two`, `next_power_of_two` |
| `char`, `byte`, `uint8` | `is_digit`, `is_letter`, `upper` e outros |

# math {#math}

A matemática dos floats em Carla pura, sem a biblioteca de C: os mesmos dígitos em todos os sistemas.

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

| Tipo | O que há |
| --- | --- |
| Métodos de um float | `abs`, `sign`, `floor`, `ceil`, `round`, `trunc`, `fract`, `min`, `max`, `clamp`, `lerp`, `is_nan`, `is_infinite`, `sqrt`, `cbrt`, `root(n)`, `hypot`, `exp`, `exp2`, `ln`, `log2`, `log10`, `pow`, `powi`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `to_degrees`, `to_radians` |
| De um texto | `to_float`, que dá `\|value, ok\|` |
| Raízes | `square(x, n)`, a raiz de qualquer grau |
| Equações | `linear`, `bhaskara`, `bhaskara_complex`, `cubic`, `zero_of` |
| Geometria | `thales`, `hypotenuse`, `leg`, `heron`, `law_of_cosines`, `law_of_sines`, `angle_between`, `distance`, `slope` |
| Contagem | `factorial`, `arrangements`, `combinations`, `fibonacci`, `is_prime`, `ap_term`, `ap_sum`, `gp_term`, `gp_sum` |
| Estatística | `sum`, `mean`, `variance`, `deviation`, de um `float64*` e uma quantidade |
| Funções | `derivative_at`, `integral_of` |

`thales(a, b, c)` é o `d` de `a / b = c / d`, a regra de três.

## Polinômios

`poly` recebe os números com a maior potência primeiro. A divisão dá o quociente, o resto, e se foi possível:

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

Ele tem `add`, `sub`, `mul`, `div`, `value`, `derivative`, `integral`, `scaled`, `power` e `roots`.

## Matrizes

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

Ela tem `identity`, `add`, `sub`, `mul`, `scaled`, `transposed`, `det`, `inverse` e `solve`. Para as grandes, [par_mul](stdlib/parallel) usa todos os núcleos.

## Footer
Os erros são do último ou dos dois últimos dígitos. Os ângulos são em radianos, e depois de um milhão de voltas `sin` e os outros perdem dígitos.

# containers {#containers}

Vetores e mapas de qualquer tipo. Cada um é uma macro que cria o tipo com os métodos dele, então escreva-a fora das funções.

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

`get` dá `\|value, ok\|`. `swap_remove` coloca o último item no buraco, então não move os outros.

## Footer
A chave de um mapa precisa de `hash` e `equals`. Os números e os textos têm os dois, de `numbers` e `text`; para um tipo seu, [estenda-o](carla/extend). Os textos dentro de um mapa não são copiados: precisam viver tanto quanto ele.

# algo {#algo}

Ordene e busque em qualquer lista: um ponteiro para o primeiro item, e quantos há.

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

| O tipo precisa de | Funções |
| --- | --- |
| `Ordered`: `compare` e `equals` | `sort`, `sort_items`, `is_sorted`, `search`, `search_items`, `min_of`, `max_of` |
| `Equal`: `equals` | `place_of`, `has_item`, `count_items` |
| `Summed`: `zero` e `plus` | `sum_of` |
| Nada | `reverse_items` |

Os números têm todos eles, e os textos, com [text](stdlib/text), todos menos `Summed`. `search` precisa de uma lista ordenada. `sort_items` mantém a ordem dos itens que são iguais; `sort` não, mas não usa outra memória. `place_of` dá a quantidade quando o item não está lá.

## Um tipo seu

Dê a ele o [concept](stdlib/concepts), e as mesmas funções servem:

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
- O mesmo com todos os núcleos|stdlib/parallel

# memory {#memory}

Duas funções, uma para cada direção, e você vê as duas no código. Não há um alocador rodando por trás do seu programa.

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

A memória vem zerada. O que está por trás de `alloc` depende do alvo: `mmap` no Linux, `VirtualAlloc` no Windows, a RAM livre de um STM32, a heap do ESP-IDF em um ESP32.

# mem {#mem}

Copie, preencha, compare e busque em blocos de bytes, 64 por vez onde o processador consegue.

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

| Função | O que faz |
| --- | --- |
| `memcpy`, `memmove` | Copia; `memmove` quando os dois lugares se sobrepõem |
| `memset`, `memzero` | Preenche; o valor é um `int`, um `byte`, um `char` ou um `uint8` |
| `memcmp`, `memeq` | Compara: qual vem primeiro, ou só se são iguais |
| `memchr`, `mem_find` | Procura um byte, ou um pedaço |
| `strlen` | O tamanho de qualquer texto |
| `copy_items`, `move_items`, `fill_items`, `swap` | O mesmo, contando itens no lugar de bytes |

# Alocadores {#allocators}

`alloc` pede memória ao sistema a cada vez. Um programa que cria milhares de coisas pequenas fica muito mais rápido com um destes, e tem menos para liberar.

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
| `arena` | Muitas coisas que terminam ao mesmo tempo | `init`, `take`, `reset`, `deinit` |
| `pool` | Muitas coisas de um só tamanho | `init(size)`, `take`, `give`, `deinit` |
| `nashj` | Tamanhos de todo tipo em uma região com limite | Abaixo |

## nashj

*Nashj* (tecelagem) dá identificadores no lugar de endereços. Isso permite que ele mova os blocos para fechar os espaços entre eles, e te diga quando um identificador já foi liberado. Ele não tem cabeçalho antes de cada bloco.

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

`room` é o que ainda está livre no fim da região, `capacity` o tamanho dela, e `reset` libera tudo de uma vez.

## Footer
Nenhum deles pode ser usado por duas threads ao mesmo tempo sem um `mutex`.

# concepts {#concepts}

As perguntas que as bibliotecas fazem sobre um tipo, prontas para as suas funções. Um tipo seu responde sim assim que tem os métodos.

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

| Concept | Pede |
| --- | --- |
| `Equal` | `equals` |
| `Ordered` | `equals` e `compare`, que dá menos que 0, 0 ou mais que 0 |
| `Hashed` | `equals` e `hash` |
| `Summed` | `zero` e `plus` |
| `Any`, `Bytes` | Nada; `data` e `size`. Eles estão em [mem](stdlib/mem) |
| `Bounded` | `lowest`, `highest` |
| `Number`, `Signed`, `Integer`, `Unsigned` | Os métodos de [numbers](stdlib/numbers) |
| `Text`, `Printable` | `data` e `size`; `to_string` |
| `Reader`, `Writer` | `read`; `write` |

`numbers` os dá aos inteiros, e `Equal`, `Ordered` e `Summed` aos floats, que têm os outros em `math`. `text` os dá aos textos. Para um tipo seu, `extend Ordered for Point { }` confere que nada falta: veja [concepts](carla/concepts).

# errors {#errors}

Um erro é um valor que você devolve ao lado do resultado. Quem chama o vê no tipo, e não há exceções para desenrolar.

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

`e.what()` é o texto do erro, uma `string`. Em uma função que devolve um valor ou um erro, `@uncert(T)` é a forma curta de `|T, error|`:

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

As duas chamadas de que todo o resto é feito, com os mesmos nomes em todos os sistemas. Use-as quando você já tem o descritor e não quer um buffer.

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

`read(fd, buffer, size)` dá o número de bytes, 0 no fim e um número negativo para um erro. Em um microcontrolador, `write` vai para a porta serial.

# net {#net}

Um cliente TCP e uma consulta de DNS em umas 200 linhas que você consegue ler. Basta para falar com um servidor da sua rede sem trazer uma biblioteca.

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

| Função | Uso |
| --- | --- |
| `http_client.init()` | Abre o socket |
| `.connect(host, port)` | O host é um endereço, ou um nome para consultar (`c_strz` ou `string`). Dá `\|int, error\|`, e o número é negativo quando ninguém responde |
| `.send(text)` | Envia uma `string`. Dá `\|int, error\|`. |
| `buffer.read_http(&client)` | Lê para um `.[byte; N]`. Dá `\|int, error\|`, com o número de bytes |
| `.deinit()` | Fecha o socket |
| `resolve_ipv4(name)` de `net/dns` | O endereço de um nome, ou 0 |

## Footer
É só para Linux em x86_64, e não tem TLS. Para um servidor, veja o [carla-http](https://github.com/devlucasfs/carla-http).


# threads {#threads}

Faça mais de uma coisa por vez, em Linux, Windows, macOS, Android e no ESP32, com o mesmo código.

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
| `thread` | `start(::f, pointer)`, `ok`, `join` para esperar o fim dela, `detach` para esquecê-la |
| `parallel(count, ::f, pointer)` | Chama `f(pointer, from, to)` em cada núcleo até que tudo de `0..count` esteja feito |
| `parallel_of(count, ::f<T>, @vtable(T), pointer)` | O mesmo, para uma `f` com um [concept](carla/generics) |
| `workers` | Threads que ficam e pegam tarefas: `init(n)`, `run(::f, pointer)`, `wait`, `deinit` |
| `mutex` | Uma por vez: `lock`, `try_lock`, `unlock` |
| `rwlock` | Muitas leem ou uma escreve: `read`, `done_reading`, `write`, `done_writing` |
| `semaphore` | No máximo `n` dentro: `init(n)`, `take`, `try_take`, `give` |
| `signal` | Dorme até algo mudar: `wait(&mutex)`, `wait_ms`, `one`, `all` |
| `countdown` | Espera muitas coisas: `add(n)`, `done`, `wait` |
| `once` | `run(::f)` só a chama na primeira vez |
| `CHANNEL(Name, T)` | Uma fila de itens entre threads: `init(room)`, `send`, `receive`, `try_receive`, `size`, `close`, `deinit` |
| `cores()`, `thread_id()`, `thread_yield()` | Quantos núcleos, qual thread é esta, deixar outra trabalhar |

## Dividir sem corrida

O que duas threads usam, quando uma delas muda, vai em um [atomic!](carla/atomics) ou atrás de um `mutex`:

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

## Mandar valores

Um canal costuma ser mais fácil que uma trava: um lado faz, o outro usa. `receive` espera, e o `ok` dele é falso quando o canal está fechado e vazio.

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
Não copie nem mova uma trava enquanto uma thread a usa: dê o endereço dela. O que uma thread recebe precisa viver até a thread terminar. Quando `main` retorna, todas terminam. O Arduino Uno e o STM32 não têm threads, só `atomic!`.

## References
- Atômicos e a ordem da memória|carla/atomics
- Ordenar e buscar com todos os núcleos|stdlib/parallel

# parallel {#parallel}

O que [algo](stdlib/algo) faz, em todos os núcleos. As respostas são as mesmas que com uma thread, também nas somas de floats, que não mudam com o número de núcleos.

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

| Função | Com uma thread | Ganho medido |
| --- | --- | --- |
| `par_sort` | `sort` | 4x com 4 milhões de números |
| `par_sort_items` | `sort_items` | 4x com 2 milhões de pares |
| `par_min_of`, `par_max_of` | `min_of`, `max_of` | 3,5x com 32 MB |
| `par_sum_of` | `sum_of` | 4,5x com 32 MB |
| `par_count_items`, `par_place_of` | `count_items`, `place_of` | 3x com 32 MB |
| `par_mul(a, b)` de `parallel_math` | `a.mul(b)` | 5x com matrizes de 800 x 800 |

Medido em um Ryzen 5 4600G, com 6 núcleos e 12 threads. As que só leem a lista uma vez acabam tão rápidas quanto a memória, e mais núcleos não mudam isso. Os concepts que cada uma pede são os mesmos de [algo](stdlib/algo).

Começar as threads leva cerca de um quarto de milissegundo, então listas pequenas vão sozinhas para a versão de uma thread: menos de 40 mil itens nas ordenações, e 12 MB nas outras.

## Footer
As ordenações usam memória para outra lista igual à que recebem. Para qualquer outra coisa, há `parallel` em [threads](stdlib/threads).

# files {#files}

Leia, escreva e mova arquivos e pastas, com as mesmas chamadas em todos os sistemas.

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

| Tipo | O que há |
| --- | --- |
| Arquivos inteiros | `read_file(name)` dá `\|heap_string, bool\|`; `write_file(name, text)` |
| Nomes | `file_exists`, `remove_file`, `rename_file(from, to)`, `make_folder`, `remove_folder` |
| `file` | `open(name, mode)`, `ok`, `read`, `write`, `seek`, `seek_end`, `position`, `size`, `read_rest`, `close` |
| Modos | Um [enum](carla/enum), `file_mode`: `.read`, `.write` (do zero), `.append`, `.update`. Os nomes `FILE_READ`, `FILE_WRITE`... ainda funcionam |
| `reader` | `init(file)`, `read_line`, `read_byte`, `read`, `deinit` |
| `writer` | `init(file)`, `write`, `write_line`, `write_byte`, `flush`, `deinit` |

`reader` e `writer` mantêm um pedaço do arquivo na memória, então muitas leituras pequenas não viram muitas chamadas de sistema. `file.stdin()` e `file.stdout()` também funcionam com eles.

# Tempo e aleatório {#time-and-random}

Medir, esperar e jogar dados.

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
| `clock.now()` | Um começo, com `elapsed_ns`, `elapsed_us`, `elapsed_ms` e `lap` |
| `sleep_ms(ms)`, `sleep_ns(ns)` | Espera sem usar o processador |
| `unix_seconds()`, `unix_ns()` | O tempo desde 1970 |

| `random` | Resultado |
| --- | --- |
| `random.init(seed)` | Os dados |
| `.next()`, `.below(n)`, `.between(a, b)`, `.coin()` | 64 bits, 0 a `n` - 1, `a` a `b`, verdadeiro ou falso |
| `shuffle(&dice, list, count)` | Embaralha uma lista |

## Footer
`random` é rápido e se repete de propósito: não o use para senhas ou chaves.

# hal {#hal}

Um só jeito de usar os pinos e barramentos do Arduino Uno, do ESP32 e do STM32F103 ("blue pill"). O mesmo programa compila para os três.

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
| `i2c` | `init(sda, scl, khz)`, `found`, `write`, `read`, `set`, `get`, com endereços de 7 bits |
| `ticker` | `init(ms)`, `due`: algo a cada tantos ms, sem parar o resto |
| `button` | `init(pin)`, `pressed`: ligado ao terra, sem os repiques |
| Tempo | `millis`, `micros`, `delay_ms`, `delay_us` |

`LED`, `SDA` e `SCL` são os de cada placa, e `ANALOG_MAX` é o maior valor de `analog`. Um pino que você já conhece quando escreve o programa é mais rápido pelo nome, como em `pins.d13.high()`: `d0` a `d13` e `a0` a `a5` no Uno, `io2` no ESP32, `pc13` no STM32. É uma instrução.

```shell
carla build -t avr_atmega328p -M arduino
carla build -t xtensa_lx7 -M esp32
carla build -t llvm --larch:stm32f103
```

## Footer
Testado em um Uno e em um ESP32 de verdade. O STM32 foi testado em um emulador.

## References
- Escreva um driver para qualquer placa|stdlib/embedded
- Registradores na mão|carla/registers

# embedded {#embedded}

Escreva um driver uma vez e use-o com qualquer HAL: a da Carla, uma sua, ou duas no mesmo chip. O driver diz de quais métodos precisa, e nada mais.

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
| `Output`, `Input`, `Pin` | `high()`, `low()`; `read() -> bool`; os dois |
| `Wire` | Os de `Pin`, onde `high` só solta o fio |
| `Pwm`, `Analog` | `pwm(uint8)`; `analog() -> int` |
| `Clock` | `micros() -> uint32`, `delay_us(int)` |
| `Serial` | `put(uint8)`, `ready() -> bool`, `get() -> uint8` |
| `SpiBus` | `begin()`, `end()`, `write(byte*, int)`, `exchange(byte*, int)` |
| `I2cBus` | `write(uint8, byte*, int) -> bool`, `read(uint8, byte*, int) -> bool` |

Os tipos de [hal](stdlib/hal) têm todos eles, e `chip_clock` é o relógio dela. O driver é compilado uma vez, e recebe os métodos de cada pino e barramento em uma [tabela escondida](carla/generics): dois barramentos não ocupam o dobro da flash.

Estas funcionam com qualquer HAL:

| Função | Uso |
| --- | --- |
| `say`, `say_line`, `hear_line` | Texto em qualquer `Serial` |
| `wait_ms` | Espera, com qualquer `Clock` |
| `i2c_found`, `i2c_set`, `i2c_get` | Os dispositivos de um `I2cBus` e os registradores deles |
| `wire_write`, `wire_read` | Um I2C feito de dois `Wire`s e um `Clock` |
| `pin_swap` | Um byte de SPI com três pinos quaisquer |
| `debounce`, `every` | Um botão sem repiques; algo a cada tantos us |
