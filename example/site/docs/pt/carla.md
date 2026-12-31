# Introdução {#introduction}

A Carla te dá o controle do C sem as partes escondidas dele: o layout dos seus dados, as chamadas ao sistema e o que roda na compilação estão todos escritos no código.

É uma linguagem de sistemas multiparadigma com backend próprio, a Morgana. Não há LLVM para instalar, libc para linkar nem runtime para começar: um hello world é um binário estático de uns 14 KiB.

- **Explícita.** Sem conversões implícitas e sem alocações escondidas no núcleo da linguagem.
- **Uma palavra, um significado**, em qualquer contexto.
- **Tuplas no lugar de structs**, com o comportamento adicionado por `extend`.
- **Reflexão na compilação.** Nomes, tamanhos e notas de um tipo viram valores comuns no seu programa.
- **O mesmo código para um PC e para um chip.** `constexpr` escolhe o bloco de que cada alvo precisa.

A Carla está em alpha: espere mudanças que quebram código, e leia as [limitações conhecidas](carla/known-limitations) antes de um projeto sério.

## Do código ao programa

Cada passo é uma ferramenta separada com um só trabalho, e você pode olhar o que vai de um para o outro:

| Passo | Quem faz | O que faz |
| --- | --- | --- |
| 1 | [Norn](carla/macros) | Repete e escolhe código: tudo o que começa com `@define`, `@for`, `@if` e `@match`. Só vê tokens, nunca tipos |
| 2 | O compilador da Carla | Lê os tipos, confere, escolhe os blocos de [constexpr](carla/constexpr) com a Runa, e escreve Morgana |
| 3 | [Morgana](morgana/introduction) | Otimiza e escreve o assembly do alvo |
| 4 | [Sake](sake/overview) | Chama o assembler e o linker, com os comandos de um arquivo que você consegue ler |

Um erro diz qual deles parou: `Norn:` é o primeiro passo, `Carla FAIL` com uma linha do seu arquivo é o segundo, e `Comptime error` é o terceiro ou o quarto.

## O que ela não tem

Saber o que não existe poupa uma busca. Cada um destes é de propósito:

- **Sem coletor de lixo.** A memória que você pede com `alloc` é sua até você chamar `dump`. [Defer](carla/defer) mantém os dois juntos.
- **Sem exceções.** Um erro é um valor que a função devolve, e um [panic](carla/panic) é só para o que não pode continuar.
- **Sem closures e sem funções sem nome.** O endereço de uma função não carrega dados, então passe os dados como argumento.
- **Sem herança.** [Extensões](carla/extend) adicionam funções a um tipo, e [concepts](carla/concepts) dizem o que um tipo sabe fazer.
- **Sem variáveis fora das funções.** O que muitas funções precisam vai de uma para a outra como ponteiro, então uma assinatura mostra tudo o que a função pode mudar.

## References
- Primeiros passos|carla/getting-started
- Código-fonte|https://github.com/devlucasfs/carla

# Primeiros passos {#getting-started}

Do nada a um binário nativo em quatro comandos, e o projeto só tem arquivos que você consegue ler.

Instale a Carla com este comando, no Linux. Ele compila tudo a partir do código-fonte para `~/.carla`, e te diz se falta uma ferramenta:

```shell
bash <(curl -fsSL https://raw.githubusercontent.com/devlucasfs/carla/main/install.sh)
```

No Windows, use o [instalador](https://github.com/devlucasfs/carla-windows-installer/releases).

## O seu primeiro projeto

Três comandos levam você de uma pasta vazia a um binário nativo:

```shell | run
mkdir hello && cd hello
carla init      # creates src/main.crl, target.eva, Sake and core/constexpr.lua
carla build     # the result goes to target/
```

Um programa completo:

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

`@_start` traz o ponto de entrada que chama `main`. A última expressão, `0`, é o código de saída.

## Como ler os exemplos

Para ficarem curtos, os outros exemplos deixam de fora os imports de `basic` e `stdio` (como `io`) e a função `main`: as linhas depois de `-- in main` vão dentro de `main`. O botão **Copiar** desses exemplos te dá o programa inteiro, pronto para compilar.

## O que cada linha faz

| Linha | Significado |
| --- | --- |
| `const io := @import("stdio");` | Traz a biblioteca `stdio` e a chama de `io`. O nome é escolha sua |
| `@_start` | Escreve o ponto de entrada deste alvo. Vai só uma vez, no arquivo principal |
| `int main = fn() { ... }` | Uma função sem parâmetros que dá um `int` |
| `let language := "Carla";` | Uma variável, cujo tipo vem do valor |
| `io.printf("... %!\n", language);` | Cada `%` é o próximo argumento, seja qual for o tipo: não há `%d` ou `%s` para errar |
| `0` | A última expressão, sem `;`, é o que a função devolve |

## O código de saída

O que `main` devolve é o código de saída do programa, que um shell ou um script lê. Por costume, 0 quer dizer que tudo deu certo:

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

`main` sempre dá um `int`. Um `void main` é só para as placas, onde não há ninguém para lê-lo.

## Os arquivos de um projeto

| Arquivo | O que é |
| --- | --- |
| `src/main.crl` | O seu programa. Outros arquivos vão ao lado dele, com [imports](carla/imports) |
| `target.eva` | O arquivo principal, os [alvos](carla/targets) e as [saídas](carla/build) |
| `core/constexpr.lua` | Os nomes que [constexpr](carla/constexpr) conhece, como `Linux` |
| `Sake` | Os comandos do build. A maioria dos projetos nunca mexe nele |
| `target/` | O que o build faz. Pode apagar sem medo |

O programa fica em `target/<target>/native-bin/bin`, como `target/x86_64-linux/native-bin/bin`.

`carla init` escreve estes arquivos na pasta onde você está, então rode em uma nova: em uma pasta que já tem um projeto, ele escreveria por cima dos arquivos.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# Variáveis e constantes {#variables-and-constants}

`:=` deduz o tipo e `const` desaparece na compilação, então código curto não te custa nada quando o programa roda.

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

Uma constante não tem endereço: cada uso dela é o próprio valor, então ela também pode ser o tamanho de um array (`.[int; limit]`).

Uma constante também pode dizer o tipo, `const limit: uint8 = 200;`, e viver dentro de uma função. Só constantes são globais: um programa não tem variáveis fora das funções.

`let` e `var` declaram a mesma variável. A diferença entre eles só aparece em um [binding](carla/if), e os dois podem receber outro valor. Um parâmetro não pode: copie-o para uma variável para mudá-lo.

## Sem conversões implícitas

Um literal se adapta ao tipo com que é usado. Qualquer outra coisa precisa de `as`, então um corte está sempre visível no código:

```carla
-- in main
let big := 300;
let small := big as ubyte;
io.printf("%\n", small);
```

```output
44
```

## Onde um nome existe

Uma variável existe da linha dela até o fim do bloco onde está. Um bloco é qualquer coisa entre chaves: o corpo de um `if`, de um loop, ou um par de chaves sozinho, que você pode usar para um nome durar pouco.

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

Um bloco de dentro vê os nomes do de fora, e não pode declarar um deles de novo com `let`. Em muitas linguagens o segundo `x` esconderia o primeiro, e uma mudança que você queria em um iria para o outro:

```carla | fails
-- in main
let x := 1;
if x == 1 { let x := 2; io.printf("%\n", x); }
```

```output
x is already known
```

Quando você quer mesmo o mesmo nome para outro valor, como em um segundo `err`, há o [var em um binding](carla/if).

## O que uma constante pode ser

O valor de um `const` precisa ser conhecido na compilação: um literal, ou uma conta entre literais e outras constantes.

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

Um tipo na constante é uma promessa conferida ali mesmo, e não onde alguém a usa:

```carla | fails
const limit: uint8 = 300;

-- in main
io.printf("%\n", limit);
```

```output
the value 300 doesn't fit in `uint8` (compile-time overflow)
```

## O que é conferido

Uma atribuição precisa ter o tipo da variável. O erro diz os dois tipos:

```carla | fails
-- in main
let count := 5;
count = 2.5;
```

```output
can't assign a `float64` to `count`, which is a `int` (no implicit conversion; use `as`)
```

E uma operação entre duas variáveis também: um `int` mais um `int32` é um erro, mesmo que os dois sejam inteiros. Escolha o tipo do resultado com `as`:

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
Agrupe expressões com `.( )`. `as` lê um tipo inteiro, então escreva `.(x as int) * 2`: sem o grupo, `int *` seria lido como um tipo de ponteiro.

# Literais e texto {#literals}

O que você escreve é o que você tem: um número guarda todos os dígitos até ter um tipo, e dois textos lado a lado são um texto só, juntado na compilação.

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
| `12`, `0xFF`, `0o17`, `0b1010_0101` | `int`, ou o tipo com que é usado. `_` separa os dígitos dos que têm prefixo |
| Um número que não cabe em 64 bits | O menor inteiro largo que o guarda |
| `1.5`, `.5`, `1e3`, `1.5e-3` | `float64`, ou o tipo com que é usado |
| `true`, `false` | `bool` |
| `"text"` | `c_strz` |
| `nil`, `nullptr` | O endereço 0, um `generic_ptr` que se compara com qualquer ponteiro |

Os escapes são `\n`, `\r`, `\t`, `\0`, `\\`, `\"` e `\xNN`. Não há literal para um caractere: `"a"[0]` é um.

## Comentários

`--` começa um comentário que vai até o fim da linha. Colado a um nome e seguido de `;`, é o decremento:

```carla
-- in main
let x := 5;  -- a comment
x--;         -- a decrement, and a comment
io.printf("%\n", x);
```

```output
4
```

## Um texto são os bytes dele e um zero

Um `c_strz` é o endereço do primeiro byte, e o texto termina no primeiro byte que é 0, como em C. Os bytes são UTF-8, então um acento ocupa dois deles. Um índice dá um byte, que `printf` escreve como número:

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

Para ter o tamanho sem contar, e para buscar, cortar e comparar, transforme-o em uma [string](stdlib/strings).

`==` entre dois `c_strz` compara os **endereços**, e não as letras. Dois literais iguais do mesmo programa são o mesmo endereço, então pode parecer que funciona até um deles vir de um arquivo:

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

## Textos longos

Não há um literal de muitas linhas. Textos lado a lado são um só, e podem estar em linhas diferentes do arquivo:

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

## Quando um número ganha o tipo

Um literal pega o tipo do lugar para onde vai, e um que não cabe ali é um erro, nunca um corte. Em dois lugares um inteiro de até 64 bits já é um `int`, e precisa do `as`:

| Lugar | `5` sozinho basta? |
| --- | --- |
| `const size: uint8 = 5;` | Sim |
| Uma atribuição: `size = 5;`, `size += 5;` | Sim |
| Uma operação com uma variável: `size + 5`, `size == 5` | Sim |
| Um argumento: `f(5)` | Sim |
| Uma declaração de um float ou de mais de 64 bits: `float x = 2.5;`, `int128 y = 5;` | Sim |
| Uma declaração de outro inteiro | Não: `let size := 5 as uint8;` |
| O que uma função dá | Não: `return 5 as uint8;` |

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

São os do C, sem as surpresas: uma comparação é um `bool`, os operadores de bits ligam mais forte que ela, e uma cadeia como `a < b < c` é um erro, e não um bug.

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

Dos que ligam menos aos que ligam mais:

| Operadores | Uso |
| --- | --- |
| `\|\|` | Ou; o lado direito só roda quando é preciso |
| `&&` | E; o mesmo |
| `==` `!=` `<` `<=` `>` `>=` | Comparações, que dão um `bool` e não podem ser encadeadas |
| `\|` | Ou de bits |
| `^` | Ou exclusivo de bits. `x ^ -1` inverte todos os bits: não existe `~` |
| `&` | E de bits |
| `<<` `>>` | Deslocamentos; `>>` mantém o sinal de um número com sinal |
| `+` `-` | Soma e subtração |
| `*` `/` `%` | Produto, divisão e resto. Entre inteiros a divisão corta |
| `as` | Conversão para um tipo |
| `-x` `!x` `&x` `&&x` | Negativo, não, endereço, endereço de um temporário |
| `x.*` `x->0` `x[i]` `x.f()` `x::f()` | Acesso |

## Atribuição

`=`, `+=`, `-=`, `*=`, `/=`, `%=`, `&=`, `|=`, `^=`, `<<=`, `>>=`, `++` e `--` são comandos, e não valores, então um `=` nunca se esconde dentro de uma condição.

Uma função pode ser chamada só pelo que faz. Se ela devolve algo que ninguém usa, o compilador dá um aviso, e `_ =` diz que é de propósito:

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

`syscall!`, `atomic!` e os builtins, como `@setfield`, não dão aviso.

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

## Inteiros dão a volta

Um inteiro que passa do limite volta pela outra ponta, em todo alvo e em todo nível de otimização. Não é um erro e não é indefinido, como é em C para os que têm sinal:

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

Quando o limite importa, compare antes da soma, ou faça a conta em um tipo maior e olhe o resultado.

## Divisão

Entre inteiros o resultado perde a parte decimal, então vai em direção a zero, e o resto tem o sinal do primeiro número. `>>` é diferente com um negativo: ele vai para baixo.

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

Para saber se um número é ímpar, compare com zero, `n % 2 != 0`: com `== 1` os negativos ficam de fora.

Um inteiro dividido por zero para o programa: o processador recusa, e não há mensagem. Com literais, não compila. Um float segue o IEEE 754 e continua:

```carla
-- in main
let zero := 0.0;
io.printf("% %\n", 1.0 / zero, zero / zero);
```

```output
inf nan
```

## Floats e igualdade

Um float guarda o número mais próximo que cabe nele, então duas contas que dão o mesmo no papel podem não ser iguais. Compare a distância:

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

## Só roda o que é preciso

O lado direito de `&&` e `||` só roda quando o esquerdo não decidiu. É uma garantia, então uma verificação pode proteger o que vem depois dela, como em `p != nil && p.* > 0`:

```carla
bool say = fn(c_strz name, bool answer) { io.printf("% ", name); answer }

-- in main
if say("a", false) && say("b", true) { io.print("never "); }
if say("c", true) || say("d", true) { io.println("done"); }
```

```output
a c done
```

## Uma comparação não pode ser encadeada

Em C, `0 < a < 3` compara um 0 ou um 1 com 3, e é sempre verdade. Aqui não compila:

```carla | fails
-- in main
let a := 1;
if 0 < a < 3 { io.println("between"); }
```

```output
comparison operators can't be chained (use `a < b && b < c`)
```

## Footer
`.( )` agrupa. Parênteses comuns são só para chamadas e parâmetros, então um grupo nunca é confundido com um.

# Tipos {#types}

A largura de um número faz parte do nome, de 8 a 2048 bits, então o mesmo código significa a mesma coisa em toda máquina.

| Tipos | Significado |
| --- | --- |
| `int`, `uint` | Inteiro com o tamanho da palavra do alvo |
| `int8` `byte` `ibyte`, `uint8` `ubyte` `char` | 8 bits |
| `int16` `short` `ishort`, `uint16` `ushort` | 16 bits |
| `int32` `word` `iword`, `uint32` `uword` | 32 bits |
| `int64` `long` `ilong`, `uint64` `ulong` | 64 bits |
| `int128` a `int2048`, `uint128` a `uint2048` | Inteiros largos, onde o alvo os tem |
| `float16` `half`, `float32` `float`, `float64` `double` | Ponto flutuante IEEE 754 |
| `float128` a `float1024` | Ponto flutuante com 34, 71, 147 e 300 dígitos |
| `bool` | `true` / `false` |
| `T*`, `generic_ptr`, `fn_ref` | Ponteiro com tipo, ponteiro sem tipo, endereço de função |
| `c_strz` | Texto terminado em zero, o tipo de `"..."` |
| `string`, `heap_string` | Tamanho e ponteiro, de `basic` |

```carla
-- in main
let third := 1.0 / 3.0;
let small := third as float;
io.printf("% % %\n", third, small, .(third * 10.0) as int);
```

```output
0.3333333333333333 0.33333334 3
```

Floats são impressos com o menor número de dígitos que devolve o mesmo número.

## Os limites

| Tipo | De | Até |
| --- | --- | --- |
| `int8` | -128 | 127 |
| `uint8` | 0 | 255 |
| `int16` | -32768 | 32767 |
| `uint16` | 0 | 65535 |
| `int32` | -2147483648 | 2147483647 |
| `uint32` | 0 | 4294967295 |
| `int64` | -9223372036854775808 | 9223372036854775807 |
| `uint64` | 0 | 18446744073709551615 |
| `float32` | Inteiros exatos até 16777216 | Cerca de 7 dígitos |
| `float64` | Inteiros exatos até 9007199254740992 | Cerca de 16 dígitos |

`int` tem 64 bits em um PC e em um celular, 32 no ESP32 e no STM32, e 16 no Arduino Uno. Para um número que precisa ser igual em todos, como um de um arquivo ou da rede, escreva o tamanho: `int32`, `uint8`.

`byte` tem sinal. Para os bytes de um arquivo, `uint8` ou `char` é o que você quer quando um deles pode passar de 127.

## O que cada conversão faz

`as` nunca falha quando o programa roda. Vale saber o que ele dá:

| De | Para | Resultado |
| --- | --- | --- |
| Inteiro | Um menor | Mantém os bits de baixo: `300 as uint8` é 44 |
| Inteiro | Um maior | O mesmo número. Um negativo continua negativo, se o tipo novo tem sinal |
| Com sinal | Sem sinal do mesmo tamanho | Os mesmos bits: -1 é o maior número |
| Float | Inteiro | Corta a parte decimal, em direção a zero |
| Inteiro | Float | O mais próximo que cabe |
| `bool` | Inteiro | 0 ou 1 |
| Ponteiro | `int`, `uint`, ou um de 64 bits | O endereço, e de volta |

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

Um literal é diferente: o compilador sabe o valor dele, então um que não cabe é um erro, e não um corte.

```carla | fails
-- in main
io.printf("%\n", -1 as uint8);
```

```output
the value -1 doesn't fit in `uint8` (compile-time overflow)
```

De um número para um `bool`, compare e não converta: escreva `n != 0`. `n as bool` mantém o número como está, e um `bool` que tem um 5 dentro é verdadeiro em um `if` e diferente de `true` em um `==`.

# Nomes de tipos {#using}

`using` dá um nome a um tipo, e o nome é um tipo próprio: um `Id` não é guardado por acidente em um `Price`.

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

Ir de um tipo para o outro nome dele precisa de `as`, que não custa nada quando os dois têm o mesmo layout. `sizeof(T)` é a forma curta de `@sizeof`.

## Tipos dentro de tipos

Um `using` dentro de `extend` pertence ao tipo, e é lido com um ponto:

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

`ns_using` faz o mesmo que `using`.

## Onde o nome te protege

Uma variável, uma atribuição e um `return` pedem o nome exato, e só `as` vai de um para o outro:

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

Os argumentos de uma chamada ainda não são conferidos com o mesmo cuidado: um `Id` entra em uma função que recebe um `Price`. É uma das [limitações conhecidas](carla/known-limitations).

## O número mantém os operadores

Um nome de um número faz tudo o que o número faz, e o resultado mantém o nome:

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

## A ordem no arquivo

Funções podem ser usadas antes de serem escritas, e tipos não: um `using` vai acima da primeira função que o menciona. Quando dois arquivos precisam dos mesmos tipos, coloque-os em um terceiro que os dois [importam](carla/imports).

# Números largos {#wide-numbers}

Inteiros de até 2048 bits são números comuns na Carla. Em C você traria uma biblioteca como a GMP e abriria mão dos operadores.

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

Cada alvo tem o próprio limite: x86_64 e LLVM vão até 2048 bits, AVR e Xtensa até 64. Um tipo que o alvo não tem é um erro de compilação, nunca um resultado errado.

## Um exemplo que precisa deles

O fatorial de 20 é o último que cabe em 64 bits. Com `uint256` vai até o de 57, e o código não muda:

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

## Descer para um tamanho comum

`as` mantém os bits de baixo, como em qualquer outro inteiro. Para pegar outra parte, desloque antes:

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

Eles dão a volta no próprio limite, são passados para funções e devolvidos por elas, vivem em tuplas e arrays, e são impressos com todos os dígitos. Só uma função de C não pode receber um.

## Footer
Os inteiros são código nativo (cadeias de `adc`, `mul`, cópias com SSE2). Os floats largos são funções da biblioteca `wide`, e muito mais lentos que `float64`. Um programa que não usa esses números não os carrega.

# Funções {#functions}

Uma função é uma declaração como qualquer outra, cujo valor é um `fn`. Você aprende uma forma e ela serve no nível de cima, dentro de `extend` e dentro de um namespace.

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

Parâmetros do mesmo tipo podem dividi-lo, `fn(int w, h)`. Use `return` para sair cedo:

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

## Vários valores

Uma função devolve vários valores como uma tupla. Sem ponteiros de saída e sem uma struct feita só para o retorno:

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

Uma função `void` termina sozinha. `return;` sai dela antes disso, e `_` é a forma implícita: a última coisa de um bloco, sem `;`.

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

`void f = fn() -> _;` é uma função que não faz nada.

## Os parâmetros

Um parâmetro é um nome para o valor que veio, e não pode ser atribuído. Para mudá-lo, copie-o para uma variável:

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

Números, tuplas e ponteiros vão por valor: a função recebe a própria cópia, e o que faz com ela não é visto fora. Para mudar algo de quem chamou, receba um ponteiro. O `&` na chamada mostra isso a quem lê:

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

Um nome que começa com `_` diz que o parâmetro não é usado, como em `fn(int _unused)`.

## O fim de uma função

A última expressão sem `;` é o valor. Com um `if` ou um `switch` no fim, é o valor do ramo que rodou. Um `;` ali faz dela um comando, e o valor se perde.

Toda saída deveria dar um valor. Quando uma delas não dá, a função dá **zero**, sem um erro:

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

Já um valor do tipo errado não compila:

```carla | fails
int answer = fn() { "42" }

-- in main
io.printf("%\n", answer());
```

```output
You can't return a c_strz, because the expected type is int
```

## Chamar a si mesma

Uma função pode chamar a si mesma, e pode chamar uma que está escrita depois dela. Cada chamada tem as próprias variáveis:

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
- Passar uma função para outra|carla/fn-ref
- Usar uma função de C|carla/unfold

# If e else {#if}

Um `if` pode ser um comando, um valor ou um binding com uma condição, então um resultado e a verificação dele ficam juntos.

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

Condições precisam ser `bool`: escreva `x != 0`, e não `x`. É uma classe de bugs do C que aqui não compila.

## Sem um bloco

`:` substitui as chaves quando o corpo é um único comando. No `else` ele é opcional:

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

## Como um valor

Um `if` com um `else` é uma expressão, e pode ir em qualquer lugar onde uma pode. Só o ramo escolhido roda.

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

Os dois ramos precisam de um valor do mesmo tipo. Um literal pega o tipo do outro ramo, e `nullptr` o tipo do outro ponteiro. O valor de um `else` em linha vai até onde pode, então agrupe o `if` com `.( )` para usá-lo no meio de uma conta.

## Com um binding

`let` mantém os nomes dentro do `if`; `var` os deixa no escopo em volta; `_` ignora um valor.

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

## O mesmo nome de novo

Um `var` pode pegar o nome de qualquer outra variável da função, também com outro tipo. Nomes como `err` não precisam de um número no fim.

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

- **É outra variável.** Um ponteiro para a antiga ainda aponta para a antiga, e em um bloco de dentro a antiga volta no fim do bloco.
- **Os `defer`s da antiga** que estão no mesmo bloco rodam logo depois que a nova tem o valor, e só uma vez. Em um `while var` ou um `for var` eles esperam o fim do bloco.
- **Dá um aviso,** que diz o tipo de antes e o de depois. `unsafe!;` no topo de um arquivo o desliga naquele arquivo, e `fn() unsafe! { ... }` em uma função. Não desliga mais nada.

Um `let` nunca pega um nome que está em uso.

## Junto com nopanic!

`unsafe!`, [nopanic!](carla/panic) e [volatile!](carla/volatile) vão depois dos parâmetros, em qualquer ordem e cada um uma vez:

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

`nopanic!` para o panic, então a segunda chamada dá zero. `unsafe!` só desliga o aviso: o código gerado é o mesmo.

## Só um bool

Um número, um ponteiro ou um texto não é uma condição. O erro diz o que escrever:

```carla | fails
-- in main
let left := 3;
if left { io.println("some"); }
```

```output
must be `bool`, found `int` (compare explicitly, e.g. `x != 0`)
```

Os parênteses em volta de uma condição não são necessários, e para agrupar uma parte dela use `.( )`:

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

## Sair cedo

Um `if` com um `return` para cada coisa que pode dar errado mantém o resto da função sem degraus para a direita:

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
`if var ...; false {}` é o jeito usual de abrir uma tupla no escopo atual.

# Switch {#switch}

Os cases nunca caem no seguinte, um ramo pode aceitar vários valores, e `where` adiciona uma guarda: o `break` esquecido do C não pode acontecer.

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

| Forma | Aceita |
| --- | --- |
| `case 1:` | Um valor. Um literal pega o tipo do que está no `switch`, como um `char` |
| `case 1, 2, 3:` | Qualquer um dos valores |
| `case 1, 2 where cond:` | Um dos valores, se a guarda também for verdadeira |
| `case let x:` | Qualquer coisa, com o valor ligado a `x` |
| `case let x where cond:` | Qualquer coisa que passe na guarda |
| `default:` | O que sobrar |

## Como valor e como comando

No fim de uma função, ou depois de um `return`, o `switch` inteiro é um valor, e cada ramo é uma expressão. Em qualquer outro lugar cada ramo é um comando, com o `;` ou as chaves dele:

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

Um ramo com chaves pode ter as próprias variáveis, e a última expressão dele é o valor:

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

## A ordem conta

Os ramos são lidos de cima para baixo, e o primeiro que serve ganha. Uma guarda larga demais esconde o que vem depois dela:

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

## Sem um default

Quando nada serve e não há `default`, um comando não faz nada e um valor é **zero**, como uma função sem um `return`. Deixe o `default` de fora só quando os cases são tudo o que pode vir, como em um enum que você fez:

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

## O que pode ir nele

Inteiros, `char`, `bool`, floats, enums e `c_strz`. Um texto é comparado pelo endereço, então um `switch` sobre um `c_strz` é só para literais do seu próprio programa. Para um texto que vem de fora, compare com [string](stdlib/strings) em um `if`.

`break` e `continue` dentro de um `switch` são do loop em volta dele, porque um ramo termina sozinho:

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

Um valor que é um entre poucos nomes. Na máquina ele é um número, e no seu código não pode ser outra coisa por acidente.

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

O primeiro nome é 0, e um sem número tem o anterior mais 1. `.even` pega o tipo do lugar para onde vai: um argumento, um `return`, uma comparação, um `case`. Onde nada diz o tipo, como em `let p := .even;`, escreva `Parity.even`.

Um número não é um `Parity`, nem o contrário: `as` vai de um para o outro. Ele é um `uint8` na memória se os valores couberem, e `enum[16] { ... }` pede outro tamanho.

## Funções próprias

Com [extend](carla/extend), o que um enum sabe fazer fica com ele:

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

Os nomes estão em ordem, então `<` e `>` também funcionam: `level > .low`.

## O nome como um texto

No programa um enum é só o número dele, e é isso que `printf` escreve. Para ter os nomes, repita a lista uma vez com [@for](carla/norn-control): `$n` é o nome e `#$n` é o texto dele.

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

## O que não compila

Um número não é um nome, dois nomes não podem ter o mesmo valor, e um nome que não está na lista é um erro na linha onde você o escreveu:

```carla | fails
using Level = enum { low = 1, mid = 1 };

-- in main
io.println("never here");
```

```output
`mid` and `low` of this `enum` have the same value
```

## Footer
`as` não olha se o número tem um nome, e o hardware também pode dar um que não tem nenhum: um `switch` sobre ele deveria ter um `default`.

## References
- Registradores com campos|carla/register-types

# Loops {#loops}

Intervalos para contar, `while let` para ler até algo acabar, e a forma do C quando você precisa dela. Todos viram o mesmo código de máquina que um loop escrito à mão.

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

`for ;; { ... }` nunca termina sozinho. A forma do C também aceita um binding, com um nome para cada valor:

```carla
|int, int| limits = fn() { 1, 5 }

-- in main
for let low, high := limits(); low < high; low++ { io.printf("% ", low); }
```

```output
1 2 3 4
```

## While

Um `while` olha a condição antes de cada volta, então o corpo pode nunca rodar. Com um binding, a expressão roda de novo a cada volta:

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

O corpo roda antes do teste, então sempre roda pelo menos uma vez. O `;` final é obrigatório.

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

`break` e `continue` funcionam em todo loop, e todos aceitam a forma com `:`.

## O que acontece com um intervalo

As duas pontas são calculadas só uma vez, antes da primeira volta, e o fim pode ser qualquer expressão. Um intervalo que começa depois do fim não tem voltas:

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

A variável do intervalo tem o tipo das pontas, então um `for let i : 0..count` com um count `ulong` dá um `ulong`, que pode ser um índice sem um `as`. Ela só existe dentro do loop: para saber onde ele parou, guarde o número em uma variável que você declarou antes.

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

Ele só vai para cima e de um em um. Para descer, ou ir em passos, use a forma do C:

```carla
-- in main
for int i = 3; i > 0; i-- { io.printf("%... ", i); }
io.println("go");
```

```output
3... 2... 1... go
```

## Sair dos loops

`break` termina o loop onde está, e `continue` vai para a próxima volta; na forma do C o passo ainda roda. Não há labels, então para sair de dois loops de uma vez coloque-os em uma função e use `return`:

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

# Blocos de valor {#value-blocks}

Uma variável pode ser calculada pelo próprio bloco dela. Os nomes temporários ficam dentro dele, então a função em volta continua legível.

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

## A forma

O tipo vem primeiro, depois `->`, depois os comandos, e a última expressão é o valor. Depois da chave que fecha vai um `;`, porque o todo é uma declaração. O bloco vê as variáveis em volta, e o que ele declara termina com ele.

É bom para um valor que precisa de um loop, que em outras linguagens seria uma variável que muda e fica aberta para mudar de novo:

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

Um `return` no bloco sai da **função** inteira, e não só do bloco:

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

Ele só vai em uma declaração. Para um argumento, dê um nome a ele antes da chamada.

# Defer {#defer}

Escreva a limpeza ao lado da alocação. `defer` roda uma chamada quando a função termina, seja qual for o `return`, e o último roda primeiro.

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

Um mais útil, com memória:

```carla
-- in main
let text := io.sprintf("% + % = %", 2, 3, 2 + 3);
defer text.deinit();
io.println(text);
```

```output
2 + 3 = 5
```

Dentro do corpo de um `if` ou de um loop, ele roda no fim daquele corpo.

## Quando ele roda

O valor do `return` é calculado primeiro, depois os `defer`s rodam, e então a função dá o valor. Assim um `defer` pode liberar aquilo de que o valor foi feito:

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

Só contam aqueles por onde o programa passou. Um `return` acima de um `defer` sai sem ele:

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

## O que ele guarda

Ele guarda a chamada, e não os valores: os argumentos são lidos **quando ele roda**. Uma variável que mudou depois do `defer` tem ali o valor novo:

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

É o que você quer para um buffer que cresceu e mudou de endereço. Para guardar o valor de agora, copie-o para uma variável que ninguém muda.

## Em um loop

Ele roda no fim de cada volta, então um arquivo aberto em um loop é fechado antes do próximo:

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

Um `return` de dentro do loop também o roda. **`break` e `continue` não, por enquanto**: na volta que eles terminam, os `defer`s do corpo são pulados. Onde isso importa, coloque o corpo em uma função, e saia da volta com `return`:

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

## O que pode ir depois dele

Uma chamada, ou `_ = call();` quando ela dá um valor de que você não precisa. Para mais de uma coisa, escreva uma função ou mais de um `defer`. Um programa que termina por um [panic](carla/panic) não os roda, a menos que haja um `nopanic!` no caminho.

# Panic {#panic}

Para o que não pode continuar: um índice que não faz sentido, um estado que não deveria existir. `panic!` escreve o motivo e o lugar, e termina o programa com o código 101. Para um erro que quem chama consegue tratar, [devolva-o](stdlib/errors).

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

A mensagem vai para a saída de erro, com o arquivo, a linha e a coluna:

```text
panic at src/main.crl:5:19: percent of nothing
```

## Uma função que nunca entra em panic

Uma função `nopanic!` sempre volta. Se ela entra em panic, ou qualquer coisa que ela chama, os `defer`s do caminho rodam e ela devolve zero:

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

Isso é feito na compilação, com uma segunda versão das funções que podem entrar em panic. Não há tabela para desenrolar, funciona nos microcontroladores, e um programa sem `nopanic!` não paga nada.

O zero não diz se houve um panic ou se a resposta era mesmo 0. Quando isso importa, devolva `|T, bool|`, com `true` no caminho que deu certo.

## Antes do fim

Uma função chamada `on_panic` recebe o motivo e o lugar:

```carla
void on_panic = fn(c_strz why, c_strz place) { io.printf("saving everything: %\n", why); }

-- in main
panic!("no more memory");
```

```output
saving everything: no more memory
[exit 101]
```

## Em uma placa

| Placa | O que acontece |
| --- | --- |
| ESP32 | Escreve a mensagem e reinicia |
| STM32 | Escreve a mensagem na porta serial e para ali |
| Arduino Uno | Para ali, com as interrupções desligadas e sem mensagem. Use `on_panic` para escrevê-la |

## Panic ou erro?

| É | Use |
| --- | --- |
| Um engano de quem escreveu o programa: um índice fora da lista, um estado que não pode existir | `panic!` |
| Algo que pode acontecer em um dia bom: um arquivo que não está lá, um texto que não é um número | [Devolva o erro](stdlib/errors) |

O que a linguagem não confere também não entra em panic. Um índice fora de um array e uma leitura por um `nil` não são vistos pela Carla: o sistema para o programa, ou ele lê o que não é seu. Confira antes, onde o número vem de fora:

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

O motivo é qualquer `c_strz`, também um que está em uma variável.

## Footer
Um panic dentro de uma biblioteca que já foi compilada não pode ser parado. Uma função chamada pelo endereço a partir de um `nopanic!` também precisa ser `nopanic!`, e o compilador diz isso.

# Tuplas {#tuples}

A Carla não tem `struct` nem `union`. Uma tupla agrupa dados na ordem da declaração, com um layout que você consegue prever e medir.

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

`p->0` é um ponteiro para o membro 0 e `p->0.*` é o próprio membro, para ler ou escrever. O tipo não precisa de um nome: `|int, bool| { 12, false }`.

## Ler e escrever os membros

`->` precisa de um ponteiro, então em uma variável pegue o endereço dela antes. `p->1` é o endereço do membro, e `p->1.*` é o membro:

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

A segunda forma abre a tupla em variáveis novas, que são cópias. Com [notas](carla/notes) os membros têm nomes, e `@destruct` dá todos de uma vez.

Sem o ponteiro, não compila:

```carla | fails
using Player = |c_strz, int|;

-- in main
let ana := Player { "Ana", 10 };
io.printf("%\n", ana->1.*);
```

```output
`->` needs a pointer to a tuple, found `Player`
```

## Uma cópia é outra

`let b := a;`, um argumento, um `return` e `p.*` copiam todos os membros. Uma mudança na cópia não é vista na primeira:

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

Só os membros são copiados. Se um deles é um ponteiro, as duas tuplas apontam para o mesmo lugar.

## Uma dentro da outra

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

`io.printf("%:#\n", edge)` escreve qualquer tupla com tudo o que há dentro, e é o jeito mais rápido de olhar uma: veja [stdio](stdlib/stdio).

## Como ela fica na memória

Os membros estão na ordem em que você escreveu, cada um em um endereço que o tipo dele pode usar, como em uma struct de C. A ordem muda o tamanho:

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

Do maior membro para o menor, não há buracos no meio. O compilador nunca muda a ordem por você, então uma tupla pode ser o cabeçalho de um arquivo ou uma struct de C.

## Com um só membro

Um `return` precisa da vírgula, para dizer que é uma tupla: `return value,;`. Ao montá-la com o nome dela, não há nada de especial: `Meters { 5 }`.

## References
- Dê nomes aos membros|carla/notes
- Adicione funções a ela|carla/extend

# Arrays {#arrays}

Um array vive onde você o declara e tem o tamanho no tipo. `{::}` só reserva o espaço, para um buffer que você vai preencher de qualquer forma.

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

As chaves de dentro não repetem o tipo. `.[T; N]*` é um ponteiro para um array:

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

Um índice que é um literal é conferido: `list[5]` não compila. Um que só é conhecido quando o programa roda, não.

## Percorrer um

Um array não sabe o tamanho dele quando o programa roda, porque o tamanho está no tipo. Uma constante mantém os dois juntos:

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

`&sales as int*` é o jeito usual de dar um array a uma função: o endereço do primeiro item, e quantos há. Esta função serve para qualquer tamanho, e para um pedaço no meio: `total(&sales as int* + 1, 2)`.

## Os valores do começo

Cada lugar precisa do valor dele: menos ou mais é um erro. Para ter todos iguais, ou calculados, repita com [@for](carla/norn-control), e para zeros há `@zero`:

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

`{::}` não coloca zeros: o que está lá é o que a memória tinha antes. Escreva em um lugar antes de lê-lo.

## Cópias

`let b := a;` copia todos os itens, e `a = b;` também:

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

Uma função recebe um ponteiro, `.[int; 2]*` ou `int*`, e não o próprio array.

## De tuplas e de textos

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

## Linhas e colunas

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

As linhas ficam uma depois da outra na memória, então percorrer as colunas no loop de dentro é o jeito rápido. Para uma lista que cresce, use `VEC` de [containers](stdlib/containers).

# Ponteiros e memória {#pointers}

Ler por um ponteiro é `p.*`, depois do nome, então uma cadeia se lê da esquerda para a direita, e não de dentro para fora.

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

Somas em um ponteiro contam elementos, como em C, e `p[i]` é `.(p + i).*`:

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

`generic_ptr` é um ponteiro sem tipo: dê um a ele com `as` antes de ler.

## A heap

`alloc(size)` dá memória zerada e `dump(ptr)` a devolve. No Linux são chamadas de sistema diretas, sem uma libc:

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

## O que cada um é

| Forma | Resultado |
| --- | --- |
| `&x` | O endereço da variável `x`, um `T*` |
| `&&value` | O endereço de um valor sem nome, mantido até o fim da função |
| `p.*` | O que está lá, para ler ou escrever |
| `p[i]` | O item `i` depois dele |
| `p + n`, `p - n`, `p += n` | O endereço de `n` itens depois ou antes |
| `p->n` | O endereço do membro `n` da tupla |
| `p as U*` | O mesmo endereço, visto como outro tipo |
| `p as int` | O endereço como um número |

## Mudar o que é de outro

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

## Andar por uma lista

`+=` move um ponteiro, e `!=` diz quando ele chegou ao fim. Não há `++` para eles, e dois ponteiros não podem ser subtraídos: para a distância, use os números deles.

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

## Ver os bytes

Uma conversão para `uint8*` mostra como um valor é guardado. Em um PC o byte mais baixo vem primeiro:

```carla
-- in main
let color := 0x01020304 as uint32;
let bytes := &color as uint8*;
io.printf("% % % %\n", bytes[0], bytes[1], bytes[2], bytes[3]);
```

```output
4 3 2 1
```

## Sem um tipo

```carla | fails
-- in main
let x := 5;
let anything := &x as generic_ptr;
io.printf("%\n", anything.*);
```

```output
cannot dereference `generic_ptr`: it is an untyped pointer (cast it first, e.g. `as T*`)
```

## Espaço para muitos

O tamanho é em bytes: quantos itens, vezes o tamanho de um. O que `alloc` dá é tudo zero:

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

Cada `alloc` pede ao sistema pelo menos uma página, 4096 bytes no Linux, então ele é para pedaços grandes, e não para um número. Para muitos pequenos há [arena e os alocadores](stdlib/allocators), e para listas [containers](stdlib/containers).

## O que o compilador não vê

Estes compilam, e são os enganos para procurar quando algo estranho acontece:

- **O endereço de uma variável que acabou.** `fn() { let x := 1; &x }` dá um endereço sobre o qual a próxima chamada escreve. Dê o valor, ou deixe quem chama trazer o lugar.
- **Ler por um `nil`.** O programa para com um sinal do sistema, e sem uma linha. Compare com `nil` antes.
- **Usar a memória depois do `dump`**, ou chamar `dump` duas vezes. Coloque o `dump` em um `defer` logo depois do `alloc`.
- **Passar do fim.** Ninguém confere `p[i]`.

# Extensões {#extend}

`extend` dá métodos a qualquer tipo, inclusive `int`. Você tem o conforto dos objetos enquanto os dados continuam uma tupla comum, sem vtable e sem campo escondido.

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

## Arrays de qualquer tamanho

`N` está disponível dentro:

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

## O que é self

`self` é um ponteiro para o valor, então `self.*` é o valor e `self->0.*` é o primeiro membro de uma tupla. É por isso que um método pode mudá-lo. Um método chama outro com `self.*.name()`:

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

Com um ponteiro, chegue ao valor antes do ponto: `p.*.up()`. `p.up()` seria um método do tipo ponteiro, que também pode ter um `extend` próprio.

## O ponto e os dois dois-pontos

| Forma | Para |
| --- | --- |
| `x.f()` | Uma variável: o método recebe o endereço dela, e pode mudá-la |
| `value::f()` | Um literal, ou o que uma função deu: ele é guardado em uma variável escondida para esta chamada |
| `T.f(...)` | Uma função sem `self`, que pertence ao tipo |
| `T.f(&x)` | O método, escrito como uma função comum |

```carla | fails
extend int { int twice = fn(self) { self.* * 2 } }

-- in main
let y := 21.twice();
```

```output
cannot take a reference to a temporary value of type `int` to use as `self` with `.`; call it with `::`
```

## Tipos que não são seus

`extend` aceita os tipos da linguagem e de qualquer biblioteca. Um texto pode contar as letras dele, e uma lista pode somar a si mesma:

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

Um tipo pode ter muitos `extend`, em muitos arquivos, e métodos com o mesmo nome e outros parâmetros. Nada é adicionado ao valor: `@sizeof` é o mesmo com nenhum e com cinquenta.

# Concepts {#concepts}

Um concept diz o que um tipo precisa saber fazer. Uma função dá nome a um tipo com `<T: Concept>` uma vez, e o concept vale nela inteira. O compilador confere onde você chama a função, então o erro é sobre o seu tipo, e não sobre a linha 40 do template de outra pessoa.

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

Os nomes depois de `where` são os métodos, com o que devolvem entre parênteses e o que recebem depois. O tipo pode ser de qualquer tamanho, inclusive uma tupla.

## Estender um concept para um tipo

`extend Shape for Box { }` é um [extend](carla/extend) que também promete algo: tudo o que `Shape` pede precisa estar lá, com os tipos certos, e nada mais. Um `extend Box { }` comum com os mesmos métodos também basta para ser um `Shape`, mas ninguém confere até a primeira chamada.

```carla | fails
concept Shape = T where (int) T.area();

extend Shape for int { int size = fn(self) { self.* } }

-- in main
io.println("never here");
```

```output
`.size` isn't of `Shape`: put it in an `extend int`
```

## Mais de um

`+` junta concepts, em uma função, em um `extend` e em um concept próprio:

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

O concept também pode ir ao lado do parâmetro, como em `both`. Diga em um deles, e vale para todo `T` da função.

## Nada, ou só uma marca

`concept Any = T where _;` não pede nada, então todo tipo o tem. Um concept sem `where` é uma marca, como o `Send` e o `Sync` do Rust: só um tipo com um `extend` para ele o tem, mesmo que vazio.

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

## O que o compilador confere, e quando

Na declaração da função ele confere o corpo dela: só o que os concepts prometem pode ser usado com um `T`. Em cada chamada ele confere o tipo que veio. O erro tem o nome da função, o tipo e o que falta:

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

Vale um `extend` de qualquer pessoa, também de uma biblioteca que você não escreveu, e também para um tipo da linguagem. Então uma função com concepts funciona com tipos que não existiam quando ela foi escrita.

## Footer
`&&` vai entre os métodos de um `where`, e `+` entre concepts.

## References
- O que acontece dentro da função|carla/generics
- Os concepts que já existem|stdlib/concepts

# Uma função para todo tipo {#generics}

Uma função com `<T: Concept>` é compilada uma vez, sejam quais forem os tipos que a chamam. Quem chama manda uma tabela escondida com o tamanho de `T` e o endereço dos métodos dele, então dez tipos não deixam o programa dez vezes maior.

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

`T` vem dos argumentos, então pelo menos um parâmetro precisa mencioná-lo. Um número sem um `as` pega o tipo dos outros argumentos.

## O que um T pode fazer

Dentro da função ninguém sabe que tipo é `T`. Você pode copiá-lo, devolvê-lo, guardá-lo em uma variável, andar por um `T*`, pedir `@sizeof(T)`, chamar os métodos dos concepts dele e passá-lo para outra função que peça o mesmo ou menos. O que precisa do próprio tipo é um erro:

```carla | fails
concept Any = T where _;
bool less = fn<T: Any>(T a, b) { a < b }

-- in main
io.printf("%\n", less(1, 2));
```

```output
operator Lt doesn't apply to `T`: inside of the function only the methods of its concepts are known (e.g. `a.compare(b) < 0`, with `T: Ordered`)
```

O mesmo vale para `printf` de um `T`, uma conversão como `0 as T`, `@typename(T)`, e uma tupla ou um array com um `T` dentro. Peça um método que faça isso: `Summed` de [concepts](stdlib/concepts) tem `zero` e `plus`.

## O que custa

Uma chamada pela tabela para cada método, um ou dois nanossegundos. Não aparece em uma ordenação de textos, e aparece em um loop que só soma números. Onde isso importa, escreva a função para o tipo, ou repita-a com [@for](carla/norn-control):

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

## O endereço

Dentro de uma função que tem o `T`, `::name<T>` é o endereço de outra. Uma chamada por endereço não adiciona a tabela escondida, então mande-a primeiro, com `@vtable(T)`:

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

A tabela dura tanto quanto a chamada que a trouxe: não guarde o endereço dela.

## Listas de qualquer coisa

Com um `T*` e um índice, uma função serve para uma lista de textos, de números e de tuplas:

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

Todos os parâmetros do mesmo `T` precisam do mesmo tipo em uma chamada:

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
Um método não pode ter parâmetros de tipo próprios: escreva-o como função. Para um tipo inteiro que muda com `T`, use uma [macro](carla/macros), como fazem `VEC` e `MAP` de [containers](stdlib/containers).

## References
- Diga o que `T` precisa fazer|carla/concepts
- Endereços de função|carla/fn-ref

# Sobrecargas {#overloads}

Funções podem dividir um nome quando os parâmetros são diferentes, então quem chama não precisa lembrar de `show_int` e `show_text`. A escolha é feita na compilação.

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

## Como uma é escolhida

Primeiro vem o número de argumentos, e depois os tipos deles, que precisam ser exatos. Métodos de um `extend` também podem ter sobrecargas:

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

O que uma função devolve não conta: duas que só diferem nisso são a mesma função duas vezes, e isso é um erro.

Uma função com um [concept](carla/generics) pode ter o mesmo nome que uma comum. A comum, que diz o tipo exato, ganha:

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

## Quando não dá para escolher

Um literal cabe em muitos tipos. Se mais de uma forma o aceita, diga qual com `as`:

```carla | fails
void show = fn(uint8 _n) { io.println("small"); }
void show = fn(int64 _n) { io.println("big"); }

-- in main
show(5);
```

```output
the call `show(int)` is ambiguous (use `as` to choose). Candidates:
```

E quando nenhuma aceita, o erro lista todas as que existem:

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
Escreva as formas antes da primeira função que as chama, no mesmo arquivo. Uma chamada que está acima delas pode terminar em `Function show__ov_... not found`, que é um bug do compilador. O endereço de um nome sobrecarregado, `::show`, também não existe: use uma função com um nome próprio.

# Funções variádicas {#variadics}

A função sabe quantos argumentos recebeu e, com `dyn`, o tipo de cada um. O `va_arg` do C não sabe nenhum dos dois.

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

`[]T` aceita qualquer número de `T`s. `[]dyn` aceita valores de qualquer tipo, com os nomes dos tipos. Sem um nome, o parâmetro se chama `varargs`.

## Com parâmetros fixos antes

O variádico é sempre o último. O que vem antes dele é obrigatório em toda chamada:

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

Os argumentos viram um array na função que chama, então `list` é um ponteiro para ele e só vale até a função terminar. `count` é um `ulong`.

Cada argumento é conferido. Um de outro tipo não compila:

```carla | fails
int sum = fn([]int _nums) { 0 }

-- in main
_ = sum(1, "a");
```

```output
variadic argument 2 of `sum` must be a `int`, found `c_strz`
```

`printf` é uma destas, com `[]dyn`: é assim que ela sabe o que cada `%` é. Um `nil` sozinho não tem tipo, então dê um a ele: `nil as byte*`.

# Endereços de função {#fn-ref}

Uma função pode ser um argumento, como em C, mas a chamada diz isso: `fn f(...)` chama um endereço e `f(...)` chama um nome, então você sempre sabe qual está lendo.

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

## Uma lista de funções

Como um endereço é um valor, uma tabela deles substitui um `switch` longo:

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

`fn` precisa do nome de uma variável depois dele, então tire o endereço do array ou da tupla antes de chamá-lo.

## Uma função com os dados dela

Não há closures: o que a função precisa vai com ela, em uma tupla. É assim que um botão ou um timer guarda o que fazer:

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

O que `generic_ptr` aponta precisa existir enquanto alguém puder chamá-la.

## Uma resposta

Uma chamada por endereço não devolve nada. Dê a ela o lugar da resposta:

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

Ninguém confere esses argumentos, nem quantos são nem os tipos. Olhe para eles primeiro quando um programa com callbacks fizer algo estranho.

## Footer
Um `fn_ref` é só um endereço: os argumentos não são conferidos e a chamada não devolve um valor, então escreva o resultado por um ponteiro. Não há closures nem funções sem nome, e um nome sobrecarregado não tem um endereço único. Uma função com um [concept](carla/generics) dá o endereço dela como `::name<T>`, dentro de outra que tem o `T`.

# Declarações {#unfold}

Funções podem ser usadas antes da linha onde são escritas, porque o pré-compilador as declara por você. `unfold` é essa declaração, para quando você precisa dela na mão.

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
| `unfold T name = fn(...);` | A função vem mais tarde no mesmo programa |
| `extern T name = fn(...);` | A função vem de outro programa, como uma biblioteca de C |
| `export T name = fn(...) { ... }` | Mantém o nome cru do símbolo, para que outros possam linkar. Não pode ter sobrecargas |

## De C e para C

```carla
export int triple = fn(int x) { x * 3 }   -- `long triple(long)`, for a header of C

-- in main
io.printf("%\n", triple(14));
```

```output
42
```

Um `extern` precisa da biblioteca dele na hora de linkar: `carla build -l shared:m`, ou o campo `libs` do [artefato](carla/build).

## As três palavras

Todas dizem que um nome existe, e diferem em onde está o código dele:

- **`unfold`**: está aqui, mais abaixo. O pré-compilador escreve um para cada função do arquivo, então você quase nunca vai precisar.
- **`extern`**: está em outro programa, que o linker traz. O nome é exatamente o que você escreveu, e os tipos são uma promessa que ninguém consegue conferir: se a função de C recebe um `int` de 32 bits, escreva `int32`.
- **`export`**: está aqui, e outros podem procurá-la por este nome.

As que não têm `export` ganham um nome mais longo no binário, com os tipos dos parâmetros. É isso que permite que duas delas tenham o mesmo nome no seu código.

| C, no Linux x86_64 | Carla |
| --- | --- |
| `char`, `unsigned char` | `int8`, `uint8` |
| `short`, `int`, `long` | `int16`, `int32`, `int64` |
| `float`, `double` | `float32`, `float64` |
| `const char *` | `c_strz` |
| `void *`, um ponteiro para uma função | `generic_ptr`, `fn_ref` |
| `struct { int32_t a; double b; }` | `\|int32, float64\|`, com o mesmo layout |

# Namespaces e símbolos {#namespaces}

Agrupe nomes sem prefixos, e dê a um símbolo um segundo nome sem uma função em volta: `set_symbol!` não custa nenhuma chamada.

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

Tipos, constantes e `extend` também podem ir em um namespace. O mesmo namespace pode ser aberto mais de uma vez, e dentro dele os nomes dele não precisam do prefixo.

## Com tipos e constantes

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

Dentro do namespace, `tax` e `Item` são nomes curtos, e fora eles sempre têm o `shop.` antes.

## Um namespace ou um import?

`const shapes := @import("./shapes.crl");` já coloca um arquivo inteiro atrás de um nome, que quem importa escolhe. Isso basta para quase toda biblioteca. Um `namespace` é para quando o nome precisa ser o mesmo para todos, ou para mais de um grupo em um arquivo.

# Macros {#macros}

O pré-compilador, Norn, repete código por você antes de o compilador ver. É o jeito mais curto de dar o mesmo método a muitos tipos.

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

Uma macro é privada do arquivo dela, e `our @define` ou `our @match` também a dá para quem importa o arquivo.

## Valores

Um valor é um literal: um número, um texto, `true`, `false` ou `nil`. Para qualquer outro código use chaves.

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

## Parâmetros

Um parâmetro pode dizer o que aceita, então um engano aparece na chamada e não dentro da macro. O mesmo nome pode ter várias formas, escolhidas pelos argumentos.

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

| Tipo | Aceita |
| --- | --- |
| `identifier` | Um nome |
| `literal`, `string`, `int` | Qualquer literal, um texto, um inteiro |
| `expr` | Uma expressão |
| `type` | Um tipo |
| `block` | Um `{ ... }` |
| `token`, `tt` | Um token; um token ou um grupo inteiro |
| `any` | O que vier, o mesmo que sem tipo |
| `\|a, b\|` | Uma tupla de tipos: `p::0` e `p::1` são os itens dela |
| `[]kind` | Qualquer número deles: `list::len` conta quantos |

## Ela repete o texto

Um argumento vai para cada lugar onde está o nome dele, e não é um valor calculado antes. Uma chamada que aparece duas vezes roda duas vezes:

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

A segunda linha mostra a outra armadilha: `3 * 2 + 2` é 8. Coloque o corpo de uma macro que é uma conta entre `.( )`, como em `@define DOUBLE(a) { .(a + a) }`. E quando uma função consegue fazer o trabalho, use uma função.

## Comandos

Uma macro pode ser algumas linhas de uma função. Na chamada não há `;`:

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

Uma variável que a macro declara fica na sua função, então duas chamadas no mesmo bloco a declaram duas vezes, o que é um erro. É mais um motivo para a função.

## Um tipo para cada tipo

O que uma macro faz e nada mais consegue é escrever tipos inteiros:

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

## Um argumento do tipo errado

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
Uma macro roda antes de o compilador conhecer qualquer tipo. Para decidir pelo tipo, use [reflexão](carla/reflection); para decidir pela máquina, use [constexpr](carla/constexpr).

## References
- Repetir e escolher código|carla/norn-control
- Uma sintaxe sua|carla/match
- Norn|https://github.com/devlucasfs/norn

# Repetir e escolher código {#norn-control}

Uma tabela de valores escrita uma vez pode virar constantes, funções e a verificação de que concordam. Quando uma linha é adicionada à tabela, nada mais é esquecido.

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

| Depois de `in` | Percorre |
| --- | --- |
| `0..4`, `0..=4` | Números, sem e com o fim |
| `range(0, 10, 2)` | Números com um passo |
| `(a, b, c)` | Uma lista de qualquer coisa |
| `(\|a, 1\|, \|b, 2\|)` | Uma lista de tuplas, com um nome para cada item: `@for \|k, v\| in ...` |
| `$name` | Uma lista que está em um `@define name { (a, b, c) }` |

`sep ", "` vai entre as voltas, e `$_index` é o número da volta, a partir de 0. `@zip` percorre várias listas ao mesmo tempo:

```carla
@zip name, value in (one, two), (1, 2) { const $name := $value; }

-- in main
io.printf("% %\n", one, two);
```

```output
1 2
```

## Condições

`@if` mantém um bloco e joga os outros fora. `@assert` para o build com a sua mensagem.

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

As comparações são `eq`, `ne`, `lt`, `le`, `gt` e `ge`, unidas por `and`, `or` e `not`. Um nome sozinho é verdadeiro quando está definido.

```carla | fails
@define WORD 2;
@assert WORD ge 4, "the word is too small";

-- in main
io.println("never built");
```

```output
Norn: @assert failed: the word is too small
```

## Um arquivo dentro do programa

`@embed` é o texto de um arquivo, então o binário não precisa dele quando roda:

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

## A lista com um nome

Quando a mesma lista é usada em muitos lugares, escreva-a uma vez:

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

Adicione uma cor à lista, e a constante e o texto vêm com ela.

## Um dentro do outro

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

O binário tem as nove chamadas, uma depois da outra, porque o pré-compilador as escreveu. Para muitas voltas use um [loop](carla/loops) da linguagem, que é um só pedaço de código que se repete.

Um erro dentro de um `@for` aponta para a linha do `@for`, porque as linhas que ele fez não estão no seu arquivo.

# Uma sintaxe sua {#match}

`@match` troca um padrão de tokens por um modelo, onde quer que apareça. Um bloco como `unless`, ou uma linguagem pequena para os seus testes, não precisa esperar o compilador ter isso.

```carla
@match { unless(cond:$expr) body:$block } { if !.($cond) $body }

-- in main
let ready := false;
unless(ready) { io.println("not ready"); }
```

```output
not ready
```

O primeiro token é a âncora e precisa ser literal, como `unless`. `name:$kind` captura um pedaço, com os [tipos das macros](carla/macros), e `$name` o coloca no modelo. `#$name` o coloca como texto.

```carla
@match { show value:$expr; } { io.printf("% = %\n", #$value, $value); }

-- in main
let a := 2;
show a + 3;
```

```output
a + 3 = 5
```

## Pedaços que se repetem

`name..$( ... )` captura um grupo muitas vezes. Depois dele vêm o separador e quantos: `*` para qualquer número, `+` para pelo menos um.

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

No modelo, `$items::v` é o pedaço desta volta. `..$( ... )` repete com o mesmo separador do padrão, e `...$( ... )` sem nenhum.

Um pedaço que pode não estar lá é um grupo com `?`:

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

## Vale a pena?

Quem lê o seu código conhece Carla, e não conhece a sua sintaxe. Uma função tem um nome para procurar e um tipo para conferir, e o editor a segue. Guarde `@match` para o que uma função não consegue: receber um bloco, ou uma forma com palavras próprias, como em uma tabela de testes:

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
Um `$expr` vai até o próximo token do padrão, então coloque um depois dele: `unless(cond:$expr)` funciona, e `unless cond:$expr body:$block` pegaria o bloco também.

# Notas {#notes}

Um membro de uma tupla pode carregar metadados entre crases. O compilador os lê, o seu programa não paga por eles, e o layout não muda.

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;

-- in main
io.println(@note(Person, 1, "json"));
```

```output
years
```

Notas são pares `key:"value"` separados por espaços, como as tags de struct do Go. Por convenção, `id` é o nome do membro e `json` é a chave dele em JSON. Qualquer outra chave é sua para usar.

## Nomes para os membros

`@destruct` declara uma variável para cada membro, com o nome da nota `id` ou de outra chave:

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

## Os próprios membros

O que `@destruct` dá depende do que você dá a ele. De um **ponteiro**, cada nome é o próprio membro: mudá-lo muda a tupla. De um **valor**, cada nome é uma cópia.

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

Não custa nada, e os métodos de uma tupla grande ficam tão fáceis de ler quanto os de uma classe. `&life` é o endereço do membro. Os nomes precisam estar livres: um parâmetro ou uma variável chamada `life` na mesma função seria um erro.

Membros sem a nota são pulados, e ainda têm o número deles.

## O que pode dar errado

As notas são conferidas na compilação. Um valor sem aspas, uma chave repetida ou um espaço que falta são erros na linha do tipo, e pedir uma chave que não está lá também:

```carla | fails
using Player = |c_strz `id:"name"`|;

-- in main
io.println(@note(Player, 0, "json"));
```

```output
member 0 of `Player` has no note key `json`
```

Para perguntar antes, há `@hasnote`.

## References
- Leia as notas|carla/reflection

# Reflexão de tipos {#reflection}

Pergunte ao compilador sobre um tipo e receba um valor comum. Não há tabela de tipos no binário, como há em Go ou Java.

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

`T / v` quer dizer que o builtin aceita um tipo ou um valor. Índices e chaves precisam ser literais.

| Builtin | Resultado |
| --- | --- |
| `@typeof(v)` | O tipo de `v`, que serve onde vai um tipo |
| `@typename(T / v)` | O nome do tipo |
| `@sizeof(T / v)`, `@alignof(T / v)` | Tamanho e alinhamento em bytes |
| `@offsetof(T / v, i)` | Posição do membro `i` em bytes |
| `@typeinfo(T / v)` | Nome, tamanho, alinhamento e número de membros |
| `@fieldinfo(T / v, i)` | Tipo, posição, tamanho e nota de um membro |
| `@note(T / v, i, "key")`, `@hasnote(...)` | O valor de uma chave; se ela existe |
| `@fieldindex(T / v, "key", "value")` | Índice do membro com essa nota |
| `@field(ptr, "key", "value")`, `@field(ptr, i)` | O próprio membro, para ler ou escrever |

## Um membro pela nota dele

`@field` encontra um membro pelo nome no lugar da posição, então adicionar um no começo da tupla não quebra nada:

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

## Percorrer todos os membros

O índice precisa ser um literal, e [@for](carla/norn-control) escreve literais. Juntos eles visitam cada membro de um tipo:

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

Para escrever um valor com os nomes dos membros você não precisa disso: `io.printf("%:#\n", player)` faz.

## O que é perguntado, e o que não é guardado

Tudo isto é respondido na compilação, e a resposta é um número ou um texto no programa. É por isso que o tipo e o índice precisam ser conhecidos ali. Um tipo que chega quando o programa roda não existe na Carla: para escolher por ele, use um [enum](carla/enum) que você guarda ao lado do valor.

## References
- Tipos e membros como valores|carla/type-builtins

# Tipos como valores {#type-builtins}

Código para qualquer tipo precisa dos tipos das partes dele. Estes builtins os dão, e servem onde vai um tipo, então uma macro que faz um contêiner ou um serializador não precisa de uma lista de casos. Eles precisam de um tipo de verdade, e não do `T` de um [concept](carla/generics).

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

`@kind` olha através dos outros nomes de um tipo e dá `int`, `uint`, `float`, `bool`, `string`, `c_strz`, `tuple`, `array`, `pointer` ou `void`.

## Um nome que chega quando o programa roda

`@field` precisa do nome no código. `@setfield` e `@getfield` aceitam qualquer `c_strz`, como um de um formulário ou de uma linha de comando, e precisam de `reflect`:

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

O tipo do valor também escolhe o membro: o resultado é `false`, e nada muda, quando nenhum membro **daquele tipo** tem o nome. Quando o nome é um literal, as duas coisas são conferidas na compilação, e um número pega o tipo do membro: `@setfield(&p, "id", "age", 30)`.

## O que @kind e @zero dão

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

`@zero` funciona para um número, uma tupla, um ponteiro e um array: todos os bytes são zero.

# JSON {#json}

Uma chamada serializa um tipo, e as chaves já estão no binário: o compilador percorre o tipo, então nada é descoberto quando o programa roda.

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
| Tupla com notas `json` ou `id` | Objeto; a chave é a nota `json`, ou então a `id` |
| Membro com `json:"-"` | Fica de fora |
| Tupla sem essas notas, array | Array |
| Inteiros de qualquer tamanho, `char` | Número, com todos os dígitos |
| Floats | Número, ou `null` para um infinito ou um NaN |
| `string`, `heap_string`, `c_strz` | String com escapes, ou `null` para um ponteiro nulo |

## Listas e coisas dentro de coisas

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

É sempre uma linha, sem espaços. Para alguém ler, `%:#` é melhor.

O JSON só tem um tipo de número, e muitos programas o leem como um `float64`: um inteiro acima de 9007199254740992 pode perder os últimos dígitos lá. Se não é a Carla que lê, mande os grandes como textos.

## Footer
O resultado é alocado: libere-o com `.deinit()`. Dentro de uma extensão, use `@json(self)`. Membros que são ponteiros e chaves repetidas são erros de compilação.

# Ler JSON {#json-read}

Com um segundo argumento, `@json` vai no outro sentido: de um texto para um valor do seu tipo, já conferido. Você não anda por uma árvore de nós para descobrir que um número era uma string.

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

O texto é uma `string`, uma `heap_string` ou um `c_strz`. O resultado é o valor, se deu certo, o erro, e o byte do texto onde está o erro.

- Os membros vêm em qualquer ordem. Uma chave que o tipo não tem é pulada, e um membro que o texto não tem fica em zero, como um que é `null`.
- Um array, ou uma tupla sem notas, precisa exatamente do número de valores que tem.
- Inteiros são conferidos com o tamanho do tipo, e floats são arredondados para o mais próximo.
- As strings são alocadas. `@jsonfree(&p)` libera todas as de um valor. Depois de um erro não há nada para liberar: o valor está em zero.

## Para um valor que já existe

Com um ponteiro no lugar do tipo, ele preenche o valor e dá só os três últimos resultados:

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

Ele troca os membros sem liberar as strings antigas, e não toca nos que têm `json:"-"`.

## O que cada erro diz

O erro é um texto fixo e o byte é contado a partir de 0. Assim você pode mostrar o lugar a quem escreveu o arquivo:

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

Se uma chave está lá duas vezes, a última ganha. Não dá para distinguir um membro que falta de um que é zero, então confira depois de ler.

## Footer
Floats de mais de 64 bits e ponteiros não podem ser lidos.

# Imports {#imports}

Um módulo é um valor com um nome que você escolhe, e o que ele mostra aos outros é marcado com `our`. Nada vaza por acidente, como faz uma macro de um header de C.

```carla
const io := @import("stdio");     -- everything under the name `io`
..@import("strings");             -- straight into this file, like a C #include

-- in main
io.println("imported");
```

```output
imported
```

Um nome é uma biblioteca de `~/.carla/libs`. Um caminho que começa com `./` é um arquivo, relativo ao que o importa.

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

- Um arquivo é compilado só uma vez, mesmo que vários o importem. Para repeti-lo a cada `..@import`, comece o arquivo com `@pragma always`.
- Dentro de uma biblioteca, `@outside { ..@import("strings"); }` mantém esses imports fora do namespace para onde a biblioteca é importada.
- Dois arquivos podem se importar com `..@import`, mas não com um nome.

## O que um arquivo mostra

Funções e tipos são visíveis para quem importa o arquivo deles. Constantes, nomes de imports e macros são privados, a menos que tenham `our`:

| Forma | Efeito |
| --- | --- |
| `our const sides := 4;` | A constante vai com o import |
| `our const io := @import("stdio");` | O nome de um módulo também |
| `our ..@import("./colors.crl");` | Passa adiante o que `colors.crl` mostra |
| `our @define`, `our @redef`, `our @match` | A macro vai com o import |

Macros também vão no outro sentido: o arquivo importado começa com todas as macros que o que importa tem naquela linha, com `our` ou não. Ele pode definir as próprias com os mesmos nomes.

## Onde ele procura

| Import | Arquivo |
| --- | --- |
| `@import("text")` | `~/.carla/libs/text.crl` |
| `@import("./shapes.crl")` | Ao lado do arquivo que tem esta linha |
| `@import("./../libs/foo.h.crl")` | Uma pasta acima dele: um [pacote](carla/packages) do projeto |

Um arquivo que não está lá é um erro com o caminho inteiro onde ele foi procurado:

```carla | fails
const x := @import("nothing_here");

-- in main
io.println("never here");
```

```output
can't import `nothing_here`: there is no
```

## Com um nome ou direto?

| | `const io := @import("stdio");` | `..@import("strings");` |
| --- | --- | --- |
| No seu código | `io.println` | `string`, sem nada antes |
| Duas bibliotecas com o mesmo nome | Sem problema | Um erro |
| `extend` da biblioteca | Funciona no arquivo inteiro | O mesmo |

Uma boa regra é dar um nome ao que tem funções, como `io`, e trazer direto o que tem mais tipos e métodos, como `strings` e `text`.

Cada arquivo precisa importar o que usa. O que o arquivo que você importou trouxe para ele mesmo fica lá, a menos que diga `our`.

Um `@import` vai no topo de um arquivo, nunca dentro de uma função, e o que não é usado não entra no programa.

## References
- A biblioteca padrão|stdlib/overview

# Alvos na compilação {#constexpr}

`constexpr` inclui um bloco só quando a condição dele é verdadeira para o alvo. As outras implementações nunca chegam ao programa, então um arquivo pode ter Linux, Windows e um microcontrolador.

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

As condições são expressões de Lua, avaliadas pela Runa com as definições de `core/constexpr.lua`, que cada projeto pode mudar.

| Nome | Guarda |
| --- | --- |
| `arch` | `x86_64`, `aarch64`, `xtensa_lx7`, `avr`, `llvm`... |
| `os` | `Linux`, `Windows`, `Darwin`, `"android"`, `NO_OS`... |
| `larch` | Com `-t llvm`, a máquina escolhida por `--larch` |
| `chip` | Com `--larch` e um chip, o nome dele |
| `libc` | `gnu` quando o programa linka a do sistema, ou então `none` |
| `floats`, `wide`, `pretty` | 1 quando o programa usa floats, números de mais de 64 bits, ou `%:#` |

Ele também vai em volta de declarações, fora de uma função: `constexpr(runa: os == Linux and arch == x86_64) { ... }`.

## Constantes e tipos

Em volta de declarações, cada alvo pode ter as próprias. O resto do programa usa o nome e não sabe qual é:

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

Não há `else`. Escreva a condição oposta, ou, em uma função, coloque um `return` no bloco e o que sobrar depois dele.

## As condições

São do Lua: `==`, `~=` para diferente, `and`, `or`, `not`.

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

Duas coisas para saber, porque não dão erro:

- **Sem parênteses.** A Runa ainda não os entende em uma condição: `arch == x86_64 and (os == Linux or os == Darwin)` é sempre falso. Abra: `arch == x86_64 and os == Linux or arch == x86_64 and os == Darwin`.
- **Um nome que não existe é `nil`.** `os == Linus` é falso em todos os alvos, e o bloco desaparece em silêncio.

O bloco que não é escolhido precisa ter as chaves em ordem, e nada mais: o compilador não lê o que há nele, então um erro ali só aparece no outro alvo. Compile para todos de vez em quando.

## O que um alvo não tem

Uma função com `@error("why")` no lugar do corpo existe só para se explicar. Quem a chama recebe o seu texto, na linha da chamada, e não um erro estranho do linker:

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

Se ninguém a chama, não há erro. Sozinho em um bloco, `constexpr(runa: os == Windows) { @error("why"); }` para o build daquele alvo quando o arquivo é importado.

## References
- Adicione as suas próprias definições|runa/definitions

# Baixo nível {#low-level}

Chamadas de sistema e endereços de função fazem parte da linguagem. Sem atributo do compilador e sem libc no meio.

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

| Palavra | Uso |
| --- | --- |
| `syscall! 0xNN(...)` | Chamada de sistema direta, com o número do seu alvo. Dá um `int` |
| `extern T name = fn(...);` | Uma função definida em outro lugar, como em C |
| `export T name = fn(...) {...}` | Mantém o nome cru do símbolo, para outros linkarem |
| `reg[...]` | Um [registrador](carla/registers), uma porta de E/S ou um endereço de memória |
| `asm!("...")` | [Instruções do processador](carla/asm), com as suas variáveis nos registradores dele |

## O que uma chamada dá

O número da chamada e os argumentos são os do sistema, e não os de uma biblioteca de C. No Linux, um resultado negativo é o erro, com o sinal trocado: não há `errno`.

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

-9 é `EBADF`, "bad file descriptor". A mesma chamada tem outro número em cada máquina:

| Chamada | Linux x86_64 | Linux ARM64 |
| --- | --- | --- |
| `read` | `0x0` | `0x3f` |
| `write` | `0x1` | `0x40` |
| `close` | `0x3` | `0x39` |
| `getpid` | `0x27` | `0xac` |
| `exit_group` | `0xe7` | `0x5e` |

Então um `syscall!` vai em um [constexpr](carla/constexpr), com a máquina para a qual ele é. Para arquivos, tempo e memória, a [biblioteca padrão](stdlib/overview) já fez isso, em todos os sistemas.

# Registradores e hardware {#registers}

Um registrador de um chip é escrito como o que ele é: um lugar, a largura e os bits. O manual do chip e o seu código usam os mesmos números, sem um header do fabricante no meio.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    reg[io, 0x04, 8, 5..6] = 0b1;      -- DDRB, bit 5: the LED pin is an output
    reg[io, 0x05, 8, 5..6] = 0b1;      -- PORTB, bit 5: LED on
    while true { }
}
```

As partes são o tipo, o nome ou o endereço, o tamanho em bits e depois, sempre opcional, o que você pode fazer com ele, uma faixa ou alguns bits.

| Lugar | Significado |
| --- | --- |
| `reg[reg, ax, 64]` | Registrador geral |
| `reg[sreg, ccount, 32]` | Registrador especial |
| `reg[vreg, xmm0, 128]` | Registrador SIMD |
| `reg[vreg, xmm0, 128, u32, 2]` | A faixa 2 dele, vista como `uint32`s: `u8` a `u128`, `i8` a `i128`, `f16` a `f64` |
| `reg[mem, 0x2000, 32]` | Endereço mapeado na memória |
| `reg[io, 0x25, 8]` | Porta de E/S |
| `reg[mem, 0x2000, 32, ro]` | Só leitura; também `wo`, só escrita, e `rw` |
| `reg[io, 0x25, 8, 0..3]`, `0..=2` | Só estes bits |

Um lugar inteiro é um valor como qualquer outro. Bits são escritos com `=` e um literal binário, e lidos com `.*` e um `as`:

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

## Ele existe?

`reg_ok[...]` é um `bool` da compilação que diz se o lugar é válido. `reg[...]` com um inválido é um erro de compilação.

```carla
-- in main
io.printf("% %\n", reg_ok[vreg, xmm0, 128, u32, 2], reg_ok[vreg, xmm0, 128, u32, 7]);
```

```output
1 0
```

## Footer
O compilador não reserva os registradores que você nomeia: entre duas das suas linhas ele também pode usá-los. Para pinos, serial, SPI e I2C com nomes, há [hal](stdlib/hal).

## References
- Registradores com campos|carla/register-types
- Periféricos|carla/peripherals
- Chips e núcleos|morgana/microcontrollers

# Registradores com campos {#register-types}

Os bits de um registrador podem ter nomes e tipos. Você escreve uma vez o que o manual diz, e o compilador faz os deslocamentos e as máscaras, e recusa o que o hardware não aceitaria.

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

Um campo são os bits dele, o nome e, se você quiser, um tipo: um [enum](carla/enum), com nome ou escrito ali, ou um inteiro sem sinal. Sem um tipo, um bit é um `bool` e mais de um são um número.

O tipo vai no lugar do tamanho de um [registrador](carla/registers):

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

| Antes do nome | Significado |
| --- | --- |
| Nada, ou `rw` | Lido e escrito |
| `ro` | Só lido: escrevê-lo é um erro |
| `wo` | Só escrito: lê-lo é um erro, e `..` também, porque ninguém sabe o que havia lá |
| `w1c` | Escrever um 1 faz algo, como limpar uma flag, e um 0 não faz nada |

## As flags que você não limpa por acidente

Para mudar um campo, o registrador é lido, mudado e escrito. Se uma flag `w1c` era 1, escrevê-la de volta a limparia, e você a perderia. Aqui, uma escrita que não é sobre aquela flag tem um 0 ali: `UCSR0A.double_speed = true;` não toca em `sent`, e `UCSR0A.sent = true;` a limpa.

Um registrador onde nada mais precisa ser mantido não é lido antes, e um bit sozinho é um único `sbi` ou `cbi` no Arduino Uno.

## Funções próprias

Com [extend](carla/extend), um tipo de registrador tem funções. `self` é o próprio registrador, então o que elas escrevem vai para o hardware, com o mesmo cuidado com o `w1c`:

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

`self.* = { .., double_speed: true };` muda muitos campos de uma vez. Uma função sem `self` pertence ao tipo: `Status.after_reset()`. Qualquer `Status*` funciona do mesmo jeito, e `&UCSR0A` dá um.

## Uma cópia

`let r := UCSR0A;` é outro nome do registrador: cada uso o lê. `UCSR0A.*` é o que ele tem agora, para olhar muitos campos com uma só leitura.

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

## Teste sem uma placa

Um valor do tipo é só um número, então os deslocamentos podem ser testados em um PC antes de o hardware chegar:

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

## O que ele recusa

Um valor grande demais para os bits, um campo que não existe e uma escrita no que é só leitura não compilam:

```carla | fails
using Motor = reg[8] { 1..=2: speed uint8 };

-- in main
let motor := Motor { speed: 9 };
```

```output
9 doesn't fit in the 2 bit(s) of the field `speed`
```

Um número que só é conhecido quando o programa roda é cortado para os bits do campo, sem tocar nos que estão ao lado.

## Footer
O valor de uma cópia, ou de `Control { ... }`, é só um número na memória: ali, `ro` e `w1c` não significam nada, a menos que você passe por um ponteiro para ele. Uma função recebe o endereço, então um registrador que não é `mem` não tem um. Uma escrita com `..` ou em um campo não é uma operação só: se uma interrupção muda o mesmo registrador, desligue as interrupções em volta.

## References
- Periféricos|carla/peripherals
- Enums|carla/enum

# Periféricos {#peripherals}

Um periférico são muitos registradores a partir de um endereço. `reg` sem um tamanho diz onde cada um está, em bytes a partir do começo.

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

`USART0` é um `Usart*`: uma função o recebe como qualquer ponteiro, e serve para todos os daquele tipo. O que está atrás dele é sempre o hardware, então cada leitura e cada escrita é feita, na ordem em que você escreveu.

Um registrador pode ser um inteiro, um tipo com [campos](carla/register-types) ou outro bloco, com `ro` ou `wo` antes do nome. Muitos iguais são uma lista, e `step` diz os bytes de um até o próximo:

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

## Funções próprias

`extend` dá funções a um periférico, e todos os daquele tipo as têm:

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

Também funciona para os tipos que `carla regs` escreve: `extend chip.USART0_REGS { ... }`.

## Um endereço que só se sabe rodando

O endereço de um `reg[mem, ...]` pode ser qualquer expressão. Com um bloco, ele dá o ponteiro:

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

## A partir do arquivo do fabricante

Você não precisa escrevê-los. `carla regs` lê o arquivo que descreve o chip, um SVD (ARM, RISC-V, ESP32) ou um ATDF (AVR), e escreve o código em Carla com os nomes do manual:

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

| Flag | O que faz |
| --- | --- |
| `--file`, `-f` | O SVD ou o ATDF |
| `--only`, `-n` | Só estes periféricos, com uma vírgula entre eles |
| `--output`, `-o` | Onde escrever. Sem isso, o código vai para o terminal |

## Footer
O código é tão bom quanto o arquivo. Muitos, como os da ST, não dizem quais flags são limpas por uma escrita: olhe o manual e adicione o `w1c`. Para AVR, `carla regs` já conhece as flags dos ATmega clássicos.

## References
- Registradores com campos|carla/register-types
- Chips e núcleos|morgana/microcontrollers

# Assembly em linha {#asm}

Para a instrução que a linguagem não tem. `asm!` recebe o texto, e depois os operandos que dizem quais dos seus valores entram e saem, e em quais registradores. O compilador salva e restaura em volta dele o que o resto da sua função precisa.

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

`{0}` é o primeiro operando, `{1}` o segundo, na ordem em que você os escreveu.

| Operando | O que faz |
| --- | --- |
| `in(R) value` | O valor está em `R` quando o texto começa. O texto precisa deixá-lo como estava: para mudá-lo há `inout` |
| `out(R) place` | O que o texto deixa em `R` vai para uma variável ou para `p.*` |
| `out(R) type` | O mesmo, mas é o valor do `asm!`. Só um |
| `inout(R) place` | O valor entra, e o que está lá no fim sai |
| `clobber(R, ...)` | Outros registradores que o texto muda. Não tem número no texto |

`R` é o nome de um registrador, como `rax`, `xmm0`, `x3`, `r24` ou `a8`. Quando qualquer um serve, é `reg`, ou `vreg` para um de floats, e o compilador escolhe um livre. Um operando é um inteiro de até 64 bits, um ponteiro, um `float32` ou um `float64`.

## Registradores com nome

Algumas instruções escolhem os registradores. Dê o nome deles, e coloque em `clobber` os que mudam e que você não quer. Se você esquecer um, o compilador pode ter algo seu ali. As flags e a memória são sempre tratadas como mudadas.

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

Textos com uma vírgula entre eles são linhas separadas, e os que têm um `;` dentro de um texto também.

## Tamanhos

O registrador no texto tem o tamanho do tipo: um `uint32` em `rax` é escrito `eax`. Um número depois do `:` pede outro.

```carla
-- in main
let n := 0 as ulong;
asm!("mov {0:32}, 0x1234; mov {0:8}, 0xFF", out(reg) n);
io.printf("%\n", n == 0x12FF);
```

```output
1
```

| Processador | `reg` | `vreg` |
| --- | --- | --- |
| x86_64 | `{0:8}`, `{0:16}`, `{0:32}`, `{0:64}` | `{0:128}`, `{0:256}` |
| ARM64 | `{0:32}`, `{0:64}` | `{0:32}`, `{0:64}`, `{0:128}`, `{0:v}` |
| AVR | `{0:0}`, `{0:1}`...: um byte do operando, cada um no registrador dele | Nenhum |
| Xtensa | Só `{0}`, de até 32 bits | Nenhum |

## Labels

Use um label que é só um número, e `b` (antes) ou `f` (depois) para saltar para ele. Um label com nome só pode existir uma vez no programa. Em x86_64, evite `0:` e `1:` em um salto, porque `0b` e `1b` podem ser lidos como números binários.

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

## Um texto para cada processador

O texto é de um processador: a sintaxe da Intel em x86_64, e o que o assembler aceita nos outros. Uma chave do texto é escrita duas vezes, `{{`. No Arduino Uno:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    let n := 1000 as uint16;
    asm!("swap {0:0}; com {0:1}", inout(reg) n);     -- its two bytes
    asm!("sbi 0x04, 5; sbi 0x05, 5");                -- no operands: the LED
    while true { }
}
```

Para uma biblioteca que funciona em muitos, escolha com [constexpr](carla/constexpr).

## Footer
Os registradores da pilha e do frame (`rsp` e `rbp` em x86_64) não podem ser operandos. Uma instrução ou um registrador errado é um erro do assembler ou da Morgana, que não mostra a linha do seu arquivo.

## References
- Registradores e hardware|carla/registers
- O que a Morgana faz com isso|morgana/asm

# Volatile {#volatile}

Para memória que muda sem o seu código: um registrador do hardware, ou uma variável que uma interrupção escreve. Sem `volatile!` o compilador pode lê-la uma vez e guardar o valor para sempre.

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

Cada leitura e cada escrita por um ponteiro é feita, uma vez, e na ordem em que você escreveu. Uma variável da função conta quando você pega o endereço dela com `&`.

Ele vai depois dos parâmetros, e pode estar junto com [nopanic!](carla/panic): `fn() volatile! nopanic! { ... }`, e com [unsafe!](carla/if). As funções que ela chama não são voláteis, a menos que digam isso.

## Eu preciso dele?

| Caso | Use |
| --- | --- |
| Um registrador com um tipo, como `UCSR0A.can_send` | Nada: ele é sempre lido e escrito |
| `reg[mem, ...]` ou `reg[io, ...]` | Nada |
| Um ponteiro para um endereço do hardware, como `0x40020014 as uint32*` | `volatile!` |
| Uma variável que uma interrupção muda | `volatile!`, e as interrupções desligadas em volta do que tem mais de um byte no Uno |
| Uma variável de duas threads | [Atômicos](carla/atomics) ou um mutex |

Um loop vazio que espera é onde isso aparece: sem `volatile!`, `while ready.* == 0 {}` pode ler uma vez e nunca terminar.

## Footer
Isso não diz nada sobre outras threads ou núcleos: o processador ainda pode mostrar a eles as escritas em outra ordem. É para isso que servem os [atômicos](carla/atomics).

## References
- Registradores e hardware|carla/registers

# Atômicos {#atomics}

Um número que duas threads mudam ao mesmo tempo perde mudanças, porque `n += 1` é uma leitura, uma soma e uma escrita. Um `atomic!` é uma operação que ninguém vê pela metade.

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

| Operação | O que faz |
| --- | --- |
| `atomic! load(p)` | Lê |
| `atomic! store(p, v)` | Escreve. Não devolve nada |
| `atomic! swap(p, v)` | Escreve, e dá o que havia lá |
| `atomic! add(p, v)`, `sub`, `and`, `or`, `xor` | Muda, e dá o que havia lá **antes** |
| `atomic! cas(p, old, new)` | Escreve `new` só se havia `old`. Escreveu quando o que ele dá é igual a `old` |
| `atomic! fence()` | Coloca em ordem as leituras e escritas em volta |
| `atomic! pause()` | Diz ao processador que este loop só está esperando |

`p` aponta para um inteiro de até 64 bits, ou para outro ponteiro. Onde o processador tem uma instrução para isso, é só ela que há: `lock xadd` em x86_64, `ldadd` em ARM64.

`cas` faz qualquer outra operação. Esta guarda o maior número:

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

## A ordem da memória

Um processador pode deixar outros núcleos verem as suas escritas em outra ordem. O último argumento diz quanto disso você aceita. Sem ele você tem `.seq_cst`, a mais forte, que está sempre certa:

| Ordem | Promete |
| --- | --- |
| `.monotonic` | Só este número é seguro. Para contadores que ninguém espera. Não em `fence` |
| `.acquire` | O que vem depois fica depois. Para ler uma flag, ou pegar uma trava. Não em `store` |
| `.release` | O que vem antes fica antes. Para escrever a flag, ou devolver a trava. Não em `load` |
| `.acq_rel` | As duas. Não em `load` nem `store` |
| `.seq_cst` | As duas, e toda thread vê a mesma ordem. O padrão |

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

Uma ordem que não faz sentido para a operação não compila.

## O que ele não faz

- **Duas seguidas não são uma.** Entre um `load` e um `store`, outra thread pode entrar. Use `cas`, ou um `mutex` de [threads](stdlib/threads).
- **É para memória, e não para registradores do hardware.** Um timer continua contando entre a leitura e a escrita de um `add`. No Arduino Uno, um bit de uma porta é seguro (`atomic! or(port, 32);`), porque isso é um único `sbi` ou `cbi`. As outras operações desligam as interrupções, o que para uma interrupção e não o hardware.

## O que cada um dá

Todos, menos `store`, `fence` e `pause`, dão o que havia lá **antes**:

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

Se você precisa do valor novo de um `add`, some de novo: `atomic! add(&n, 1) + 1`. Ler `n` depois é outra operação, e alguém pode ter passado por ali no meio.

## Footer
No Uno, `cas` vai até 32 bits, e no ESP32 toda operação é de 32 bits. Quando o resultado não importa, `atomic! add(n, 1);` sozinho basta.

## References
- Threads, travas e canais|stdlib/threads
- O que a Morgana faz com isso|morgana/atomics

# Alvos {#targets}

Um compilador atende um desktop, um celular e um chip com 2 KiB de RAM. Você muda uma flag, e não as ferramentas na sua cabeça.

```shell | run
carla build                                   # this machine
carla build -t aarch64-darwin                 # macOS, from Linux too
carla build -t llvm --larch:stm32f405         # a whole firmware: .elf, .bin and .hex
carla build -t llvm --larch:riscv64-linux     # cross compiling through LLVM
carla build -t llvm --larch:armv7em+fp -o static-archive   # any Cortex-M4F, to link with your startup
```

| Alvo | Máquina | Precisa de |
| --- | --- | --- |
| `x86_64-linux` | PC | `as`, `ld` |
| `x86_64-windows` | PC | MinGW-w64 |
| `aarch64-linux` | Servidores e placas ARM64 | GNU binutils para AArch64 |
| `aarch64-android` | Celulares | Android NDK, ou Termux no celular |
| `aarch64-windows` | Windows em ARM | llvm-mingw |
| `aarch64-darwin` | Apple Silicon | clang e `ld64.lld`, ou Xcode |
| `avr_atmega328p` | ATmega328P (`-M arduino`) | `avr-gcc` |
| `xtensa_lx6` | ESP32 | ESP-IDF |
| `xtensa_lx7` | ESP32-S3 (`-M esp32s3`) | ESP-IDF |
| `wasm64-web` | [Um navegador](carla/web), ou Node | Nada |
| `llvm --larch:<chip>` | `stm32f103`, `stm32f205`, `stm32f405`, `esp32c3` | LLVM; ESP-IDF para o C3 |
| `llvm --larch:<core>` | Qualquer Cortex-M, qualquer RV32 | LLVM e o startup do seu chip |

Nos chips STM32, `write()` vai para a USART1 e `alloc()` pega da RAM livre, então o hello world desta página também aparece lá.

## Escolha a máquina

- **Um PC ou um servidor** só precisa do alvo. O desta máquina é `auto`, e cross-compile precisa das ferramentas da última coluna acima.
- **Uma placa com alvo próprio** também recebe `-M`, o nome da placa: ele decide a memória, o boot e o que `write` faz.
- **Qualquer outro chip** passa pelo LLVM, com o nome do chip, se a Carla conhece a placa dele, ou do núcleo. Só com o núcleo você recebe uma biblioteca para linkar com o startup do fabricante.

`int` muda com a máquina, e as bibliotecas que fazem sentido nela também. Threads e arquivos são de um sistema; `hal` é de uma placa. Uma função que não é para um alvo diz isso [quando você a chama](carla/constexpr).

Para compilar para muitas máquinas de uma vez, coloque-as nos [artefatos](carla/build) de `target.eva`.

## References
- Núcleos e chips|morgana/microcontrollers

# A web {#web}

Um programa em Carla também roda em um navegador. O backend é da Morgana, então não há nada para instalar: nem LLVM nem Emscripten.

```shell
carla build -t wasm64-web
```

O resultado fica em `target/wasm64-web/native-bin/`:

| Arquivo | O que é |
| --- | --- |
| `index.html` | Uma página com tudo dentro. Abra com um clique duplo, ou coloque em qualquer servidor |
| `program.wasm` | Só o programa |
| `carla.js` | O que o programa pede ao navegador, para quem escreve a própria página |

`print` escreve na página e no console do navegador. Com o [carla-ui](https://github.com/devlucasfs/carla-ui) o programa tem janelas e botões, que são elementos da página: este site é um desses programas.

## No Node

O mesmo programa roda sem um navegador, com os argumentos e o código de saída dele. É bom para os testes:

```shell
node target/wasm64-web/native-bin/carla.js target/wasm64-web/native-bin/program.wasm
```

## O que muda lá

- **Ponteiros e `int` têm 64 bits**, como em um PC. O navegador precisa do `memory64` do WebAssembly.
- **Arquivos** ficam no `localStorage` da página, que é pequeno, e no Node são os do disco.
- **Não há threads**, e ninguém pode dormir: `sleep` espera sem fazer nada, e a página para com ele.
- **`syscall!` e `asm!`** não existem lá, porque não há sistema nem processador por baixo.

Para o que é só da web:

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
- Alvos|carla/targets
- Código para cada alvo|carla/constexpr

# Mande para uma placa {#upload}

`carla upload` encontra o que foi compilado, a placa e uma ferramenta que você tem, e grava o programa. Quando não consegue escolher, ele para e diz o que falta.

```shell
carla build -t avr_atmega328p -M arduino        # Arduino Uno
carla build -t xtensa_lx6                       # ESP32
carla build -t llvm --larch:stm32f103           # STM32F103
carla upload
```

| Ele diz que | Faça isto |
| --- | --- |
| Há programas de mais de um microcontrolador | Escolha um: `carla upload -t avr_atmega328p` |
| Há mais de uma porta serial | Escolha uma: `carla upload -d /dev/ttyUSB0` |
| Você não pode abrir a porta | Adicione o seu usuário ao grupo das portas seriais. A mensagem tem o comando |
| Nenhum programa que grava no chip está instalado | Instale um dos que estão na mensagem |

`carla upload --list` mostra as ferramentas de cada chip e as portas seriais.

## A ferramenta

A Carla não grava no chip sozinha: ela chama um programa que sabe como. Ela tenta nesta ordem, e usa o primeiro que está instalado:

| Chip | Ferramentas |
| --- | --- |
| AVR | `avrdude` |
| ESP32 | `esptool`, `espflash` |
| STM32 | `probe-rs`, `openocd`, `pyocd`, `st-flash`, `dfu-util`, `stm32flash` |
| Qualquer outro | `probe-rs`, `openocd`, `pyocd` |

```shell
carla upload --tool openocd --programmer cmsis-dap
carla upload --programmer usbasp                # an AVR without its bootloader
```

| Flag | Uso |
| --- | --- |
| `-t`, `--target` | Qual de `target/`, quando há mais de um |
| `-T`, `--tool` | Quem grava: um da tabela, `copy`, ou um do seu Sake |
| `-p`, `--programmer` | O gravador: `usbasp`, `stlink`, `cmsis-dap`, `jlink`... |
| `-d`, `--device` | A porta serial. Sem ela, a única que houver |
| `-b`, `--baudrate` | A velocidade da porta serial |
| `-m`, `--mcu` | O chip, com o nome que o fabricante dá |
| `-f`, `--file` | Um programa que não foi compilado aqui. Precisa de `-m` |
| `-l`, `--list` | As ferramentas e as portas |

## Um chip para o qual a Carla não compila

`--file` grava um programa que foi linkado em outro lugar. Qualquer nome de chip serve, se a ferramenta o conhece:

```shell
carla upload -m stm32g431cb --file firmware.elf
carla upload -m rp2040 --file firmware.elf
```

## A sua própria ferramenta

Ela vai no [Sake](sake/overview) do projeto, no namespace `flash`. Com o nome do chip ela é usada sozinha, e com qualquer outro nome chame-a com `--tool`:

```sake
flash::rp2040 {
    dependencies { }
    runner upload { `picotool load {elf} || touch {failed}` }
}
```

A Carla preenche `{elf}`, `{hex}`, `{bin}`, `{device}`, `{baudrate}` e `{chip}`. Mantenha o `|| touch {failed}`: é assim que a Carla sabe que o comando deu errado.

## References
- Alvos|carla/targets
- Pinos, serial e o resto|stdlib/hal

# Projetos e pacotes {#projects}

Um projeto são quatro arquivos legíveis, e um pacote é um repositório Git. Não há um registro onde fazer login e nenhuma trava em como você organiza o resto.

```text
workspace/
├── src/main.crl          entry file
├── core/constexpr.lua    compile-time definitions
├── target.eva            entry file, targets, precompiler
├── Sake                  build operations
└── target/               generated files
```

| Comando | Descrição |
| --- | --- |
| `carla init` | Faz da pasta atual um projeto em Carla |
| `carla build` | Compila, com [estas flags](carla/build) |
| `carla upload` | [Manda o programa para uma placa](carla/upload) |
| `carla pkg` | [Pacotes](carla/packages): `-i author@lib` instala, `-u author@lib` atualiza, `-g` usa o caminho global |
| `carla regs` | Os registradores de um chip, a partir do arquivo do fabricante: [periféricos](carla/peripherals) |
| `carla lsp` | O servidor de linguagem, para os [editores](carla/editors) |
| `carla version`, `carla help` | Versão; todos os comandos com as flags |

## Mais de um arquivo

`main` em `target.eva` diz onde o programa começa, e o resto vem pelos [imports](carla/imports): não há lista de arquivos para manter. Um jeito comum de organizá-los:

```text
src/
├── main.crl          reads the options and calls the rest
├── game/
│   ├── board.crl     the types, and their extend
│   └── rules.crl     ..@import("./board.crl");
└── screen.crl        ..@import("./game/board.crl");
```

Um tipo que dois arquivos usam vai em um arquivo próprio, que os dois importam.

## Programas do mesmo projeto

`-m` muda o arquivo principal para um build, então uma pasta de ferramentas ou de testes pode viver ao lado do programa: `carla build -m tests/board.crl`. Todos vão para o mesmo lugar em `target/`, então copie ou rode um antes de compilar o próximo.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# Saídas do build {#build}

Um build pode dar o programa, uma biblioteca para C e um para cada máquina que você atende. A lista mora em `target.eva`, então todos que clonam o projeto recebem os mesmos arquivos.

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

Um artefato é o nome de um alvo, ou um mapa com estes campos:

| Campo | Significado | Padrão |
| --- | --- | --- |
| `target` | Um [alvo](carla/targets), ou `"auto"` para esta máquina | Obrigatório |
| `outputs` | `native-bin`, `static-archive`, `shared-object` | `[ "native-bin" ]` |
| `libs` | Bibliotecas para linkar, como `"shared:name"` ou `"static:name"` | Nenhuma |

Cada resultado vai para a própria pasta: `target/<target>/<output>/`.

## Flags

As flags ganham do arquivo, para um build:

| Flag de `carla build` | Uso |
| --- | --- |
| `-t`, `--target` | Alvo |
| `-M`, `--mcu` | Placa, como `arduino` ou `esp32` |
| `-m`, `--main` | Arquivo de entrada |
| `-C`, `--constexpr` | O arquivo de Lua com as definições de `constexpr` |
| `-o`, `--output-format` | Saídas, separadas por vírgulas |
| `-l`, `--libs` | Bibliotecas, como `shared:m,static:foo` |

As flags de `carla upload` estão na [página dele](carla/upload).

## Truques

Um truque é uma flag para o compilador inteiro, e não para um comando:

| Truque | Uso |
| --- | --- |
| `--platform:<name>` | Os padrões das flags vêm de `@<name>` do `target.eva`, e não de `@target` |
| `--larch:<machine>` | A máquina de `-t llvm`: `x86_64-linux`, `riscv64-linux`, um núcleo ou um chip |
| `--libc` | Com `-t llvm` no Linux, linka a glibc daquela máquina. Por padrão não há libc |

## Uma biblioteca para C

Com `static-archive` ou `shared-object`, o projeto dá uma biblioteca. Só as funções com [export](carla/unfold) têm um nome que o C consegue encontrar:

```carla file:src/main.crl | save
export int32 add_numbers = fn(int32 a, int32 b) { a + b }
```

```shell
carla build -o static-archive,shared-object
```

Do lado do C, escreva os mesmos tipos em um header: `int32_t add_numbers(int32_t, int32_t);`.

Uma biblioteca não tem `main` nem `@_start`.

## References
- target.eva|eva/project-files
- Núcleos e chips|morgana/microcontrollers

# Publique um pacote {#packages}

Um pacote é um repositório que tem um header. Quem o instala digita uma linha, e com as bibliotecas já compiladas, nada é compilado lá.

```shell
carla pkg -i author@lib        # into the project
carla pkg -i author@lib -g     # for all the projects
carla pkg -u author@lib        # update
```

Os arquivos do repositório:

- `include.h.crl`, na raiz, em `lib-binaries` ou em `src`, é o header: funções `extern` e tipos. É instalado como `<repository>.h.crl`.
- `lib-binaries/`, se existe, tem as bibliotecas prontas, como `libfoo-x86_64-linux.so` e `libfoo-x86_64-windows.dll`. A da máquina é instalada como `libfoo.so`, junto com as da mesma arquitetura para os outros sistemas.
- Sem essa pasta, a Carla compila o projeto do repositório e pega as bibliotecas que saem, então o `target.eva` dele precisa de `shared-object` em `outputs`.

| | Bibliotecas vão para | Header vai para | Import |
| --- | --- | --- | --- |
| No projeto | `./libs` | `./libs` | `@import("./../libs/foo.h.crl")`, a partir de `src` |
| Com `-g` | `~/.carla/shared` | `~/.carla/libs` | `@import("foo.h")` |

Depois adicione `"shared:foo"` aos `libs` do [artefato](carla/build). Pacotes vêm do GitHub, e `-p` escolhe outro provedor.

## Antes do primeiro

- **O header é o pacote.** Quem o instala lê `include.h.crl` antes de qualquer coisa: comece-o com um comentário que diz o que ele faz e um exemplo pequeno.
- **Dê aos seus nomes um começo próprio**, como `ui_` ou `http_`. O header vai direto para o arquivo de alguém, ao lado dos nomes dele.
- **Só `export` sai de uma biblioteca.** Uma função sem isso não é encontrada por quem a linka.
- **Diga os sistemas** que têm um arquivo em `lib-binaries`. Onde falta, `carla pkg` diz que o pacote não é para aquela máquina.

Para a web, `<repository>-web.js` em `lib-binaries` é instalado como `<repository>.js`, e entra na página de quem usa o pacote. Uma biblioteca que só é aberta depois é `lib<repository>-<part>-<target>`.

# Editores {#editors}

O editor pergunta ao próprio compilador, então um erro que você vê enquanto digita é o que `carla build` daria, e um tipo mostrado é o de verdade.

```shell
carla lsp      # started by the editor, not by you
```

É um servidor de linguagem: erros enquanto você digita, completar, informações ao passar o mouse, assinaturas, ir para a definição, referências, símbolos, os tipos das variáveis e um formatador. Ele lê o texto que ainda não foi salvo.

## Zed

A extensão [Carla](https://github.com/devlucasfs/carla-zed) tem as cores de Carla, Eva e Sake e o servidor de linguagem, em um pacote. Ela usa o `carla` do `PATH`, ou então o de `~/.carla/bin`. Para outro, nas configurações:

```json
{ "lsp": { "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } } } }
```

## Outros editores

Qualquer editor com LSP pode iniciar `carla lsp` para os arquivos `.crl`. Em uma pasta com um `target.eva` o programa começa no `main` dele; um arquivo que `main` não importa é conferido sozinho. `constexpr` é avaliado para a máquina onde está o editor.

## O formatador

Ele coloca a indentação e os espaços em ordem, deixa no máximo uma linha em branco e alinha as notas e os comentários que estão juntos. Uma tupla com notas fica com um membro por linha. No resto, onde uma linha quebra e as colunas que você alinhou ficam como você escreveu. Enquanto um colchete, um texto ou uma nota está aberto, ele não muda nada.

## O que o servidor de linguagem faz

Além dos erros: `rename` muda um nome em todos os arquivos, ou em nenhum se um dos usos não pode ser entendido; os usos do nome sob o cursor são destacados; e as cores vêm do que cada nome é, então um tipo e uma variável nunca parecem iguais.

# Limitações conhecidas {#known-limitations}

É melhor ler isto aqui do que descobrir à meia-noite. São lacunas do alpha, e não decisões de projeto.

- **Métodos** não podem ter parâmetros de tipo. Uma [função](carla/generics) pode.
- **Arrays dentro de tuplas** podem ser medidos, mas não montados. `@json(text, ptr)` pode preencher um que está em memória alocada.
- **`@field(&p, ...)`** só funciona para o primeiro membro. Guarde o ponteiro em uma variável antes.
- **Tipos de tupla escritos em linha em um builtin**, como em `@sizeof(|int, byte|)`, são divididos na vírgula. Dê um nome ao tipo com `using`.
- **Bits de um registrador** (`reg[mem, 0x2000, 32, 0..3]`) só são escritos com `=` e um literal binário, e lidos com `.*`. Um tipo com [campos](carla/register-types) aceita qualquer valor.
- **Um bit por um ponteiro**, como em uma função com `self`, é uma leitura e uma escrita, e não uma instrução. `PORTB.led = true;`, pelo nome, é um único `sbi` no Arduino Uno.
- **`half` e `float16`**, como `short` e `int16`, são nomes diferentes: ir de um para o outro precisa de `as`.
- **Arquivos que se importam** precisam fazer isso com `..@import`, e não com um nome.
- **Ponto flutuante** funciona em x86_64 e pelo LLVM, e não em AVR ou Xtensa. `float16` precisa de um processador com F16C.
- **Números de mais de 64 bits** não podem ser argumentos de uma função de C. No Windows eles ainda não foram testados.
- **`nopanic!`** dá zero depois de um panic, sem dizer que houve um. Devolva `|T, bool|` quando isso importa.
- **`atomic!` em um registrador do hardware** compila, mas só é seguro como descrito em [atômicos](carla/atomics).
- **`asm!`** só vai dentro de uma função, os operandos têm até 64 bits (32 no ESP32), e um argumento da função não pode ser um `out`: copie-o para um `let` antes.
- **Nomes globais comuns**, como `c`, `i` ou `total`, podem bater com variáveis locais da biblioteca padrão: o erro aponta para um arquivo de `~/.carla/libs`.

- **Os argumentos de uma função comum** são conferidos pelo jeito como a máquina os guarda, e não pelos nomes. Um `float64` no lugar de um `int` é um erro, e um `Id` no lugar de um `Price`, um `int32` no lugar de um `int`, ou até um texto no lugar de um `int` entram. Atribuições, `return` e [sobrecargas](carla/overloads) conferem o tipo exato.
- **`break` e `continue`** pulam os `defer`s da volta que terminam. Um `return` os roda: veja [defer](carla/defer).
- **Uma função que termina sem um valor** dá zero, e não há aviso.
- **Parênteses em um `constexpr`** deixam a condição falsa: veja [alvos na compilação](carla/constexpr).
- **Uma função sobrecarregada chamada acima da declaração**, no mesmo arquivo, pode terminar em `Function ... not found`. Coloque-a antes.

# Leia um erro {#errors}

Um erro do compilador mostra o lugar, e depois o que cada parte dele achou daquela linha. Só um desses motivos é o seu, e é o que fala dos seus nomes e dos seus tipos.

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

Esta linha poderia ser uma declaração, um tipo ou uma expressão, e cada parser diz por que não é a dele. `Unknown type` e `Every declaration starts with a type` aparecem em quase todo erro: pule-os. O último é o que aconteceu.

A seta fica no começo do comando, e não no lugar exato, então com uma linha longa olhe para ela inteira.

## Os que aparecem mais

| Ele diz | O que costuma ser |
| --- | --- |
| `Expected ; or , after an expression, found ...` | Falta o `;` da linha **anterior** |
| `Unclosed block(s) detected at end of input` | Um `{`, um `(` ou um `[` que nunca foi fechado. O formatador do editor mostra onde a indentação sai do lugar |
| `unknown symbol: 'x'` | Um nome escrito de outro jeito, um `@import` que falta, ou uma constante de outro arquivo sem `our` |
| `x is already known` | Um `let` com um nome que existe neste bloco ou em volta dele |
| `mismatched types in Add: ...` | Dois tipos em uma operação: coloque um `as` em um deles |
| `can't assign a ... to ...`, `You defined ... as a ... but was found ...` | O valor tem outro tipo |
| `You can't return a ..., because the expected type is ...` | A última expressão, ou um `return`. Um `void` ali muitas vezes é um `;` a mais |
| `-> needs a pointer to a tuple` | A variável é a tupla: use `let p := &x;` e `p->0.*` |
| `cannot take a reference to a temporary value` | Chame com `::` no lugar do ponto |
| `has no extended function` | O método não é deste tipo, ou o arquivo que tem o `extend` não foi importado |
| `Syntax error: 'x' is not an allocation` | Um parâmetro recebeu um valor. Copie-o para um `let` |
| `Norn: ...` | Uma macro, um `@for` ou um `@match`, antes do compilador |

## Sem uma linha

`Comptime error when build` vem da Morgana, do assembler ou do linker. Os nomes são os do código gerado, mas o fim da mensagem ajuda:

| Ele diz | O que costuma ser |
| --- | --- |
| `unknown name '...' in main` | Uma variável fora das funções, que a Carla não tem |
| `Was expected 1 arguments, but was received 2` | Uma chamada com o número errado de argumentos |
| `undefined reference to ...` | Um `extern` cuja biblioteca não está nos `libs` do [artefato](carla/build) |

Quando nada faz sentido, tire metade da função e compile de novo. Um erro que aponta para um arquivo de `~/.carla/libs` é quase sempre um nome seu que é igual a um de lá.

## Quando roda e para

| O programa termina com | O que foi |
| --- | --- |
| O código 101, e `panic at file:line` | Um [panic](carla/panic) |
| `Segmentation fault`, código 139 em um shell | Uma leitura ou escrita por um `nil`, ou fora do que é seu |
| `Floating point exception`, código 136 | Um inteiro dividido por zero |

## References
- O que não está pronto|carla/known-limitations
- Os editores mostram isto enquanto você digita|carla/editors

# Todas as palavras da linguagem {#words}

O vocabulário inteiro cabe em uma página. Se uma palavra não está aqui, ela é o nome de algo que você ou uma biblioteca escreveu.

| Palavra | Onde |
| --- | --- |
| `let`, `var`, `const`, `mut` | [Variáveis e constantes](carla/variables-and-constants); `mut self` em um método diz a quem lê que ele muda o valor |
| `fn`, `return`, `dyn`, `varargs` | [Funções](carla/functions), [uma para todo tipo](carla/generics), [funções variádicas](carla/variadics) |
| `if`, `else`, `switch`, `case`, `default`, `where` | [If](carla/if), [switch](carla/switch), [concepts](carla/concepts) |
| `for`, `while`, `repeat`, `break`, `continue` | [Loops](carla/loops) |
| `defer` | [Defer](carla/defer) |
| `using`, `ns_using`, `as`, `sizeof` | [Nomes de tipos](carla/using) |
| `extend`, `self` | [Extensões](carla/extend); `extend Concept for Type` em [concepts](carla/concepts) |
| `concept` | [Concepts](carla/concepts) |
| `namespace`, `set_symbol!` | [Namespaces e símbolos](carla/namespaces) |
| `unfold`, `extern`, `export` | [Declarações](carla/unfold) |
| `our` | [Imports](carla/imports) |
| `constexpr`, `runa` | [Alvos na compilação](carla/constexpr) |
| `reg`, `reg_ok` | [Registradores e hardware](carla/registers), [com campos](carla/register-types), [periféricos](carla/peripherals) |
| `ro`, `wo`, `rw`, `w1c`, `step` | Só dentro de um `reg`: [campos](carla/register-types), [periféricos](carla/peripherals) |
| `enum` | [Enums](carla/enum) |
| `syscall!` | [Baixo nível](carla/low-level) |
| `asm!` | [Assembly em linha](carla/asm) |
| `panic!`, `nopanic!` | [Panic](carla/panic) |
| `unsafe!` | [O mesmo nome de novo](carla/if) |
| `volatile!` | [Volatile](carla/volatile) |
| `atomic!` | [Atômicos](carla/atomics) |
| `thread!` | Aquilo de que [threads](stdlib/threads) é feita no Linux: use a biblioteca |
| `true`, `false`, `nil`, `nullptr`, `_` | [Literais](carla/literals); `_` ignora um valor, ou não devolve nada |

| Builtin | Onde |
| --- | --- |
| `@import`, `@outside`, `@pragma` | [Imports](carla/imports) |
| `@_start` | [Primeiros passos](carla/getting-started) |
| `@typeof`, `@typename`, `@sizeof`, `@alignof`, `@offsetof`, `@typeinfo`, `@fieldinfo`, `@fieldindex`, `@field`, `@note`, `@hasnote` | [Reflexão de tipos](carla/reflection) |
| `@fieldtype`, `@elemtype`, `@fieldcount`, `@hasfield`, `@kind`, `@zero`, `@setfield`, `@getfield` | [Tipos como valores](carla/type-builtins) |
| `@destruct` | [Notas](carla/notes) |
| `@json`, `@jsonfree` | [JSON](carla/json), [ler JSON](carla/json-read) |
| `@define`, `@redef`, `@undef` | [Macros](carla/macros) |
| `@for`, `@zip`, `@if`, `@elseif`, `@else`, `@assert`, `@embed` | [Repetir e escolher código](carla/norn-control) |
| `@match` | [Uma sintaxe sua](carla/match) |
| `@uncert` | [errors](stdlib/errors) |
| `@error` | [Alvos na compilação](carla/constexpr) |
| `@vtable` | [Uma função para todo tipo](carla/generics) |
