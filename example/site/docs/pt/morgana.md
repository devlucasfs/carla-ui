# Introdução {#introduction}

A Morgana transforma uma linguagem de texto pequena em código de máquina. É por causa dela que a Carla compila em uma fração de segundo, sem gigabytes de LLVM no seu disco, e você pode usá-la na sua própria linguagem.

- **Pequena.** A linguagem inteira está nesta página: cerca de 60 instruções, com um só formato, `name = instruction operands`.
- **Entra texto, sai binário.** Gere com `printf`, leia com os olhos, depure com um editor de texto.
- **Tipada.** O parser recusa um ponteiro errado, uma tupla com o formato errado ou um float onde vai um inteiro, e te diz a linha.
- **Otimizada.** Ela tem o próprio otimizador e alocador de registradores. Os benchmarks da página inicial são a saída dela.
- **O layout não é problema seu.** Você dá os tipos; tamanhos, preenchimento, espaços na pilha e convenções de chamada são com o backend.

```morgana file:main.morg
# Write to the terminal and leave, with two system calls
export void _start() {
  msg = str h48656c6c6f2c204d6f7267616e61210a
  n = syscall 1, 1, msg, 16
  r = syscall 60, 0
}
```

```output
Hello, Morgana!
```

## References
- Use no seu compilador|morgana/c-api
- Todas as instruções|morgana/instructions
- Código-fonte|https://github.com/devlucasfs/morgana

# Como é um programa {#structure}

A sintaxe é tão pouca que um gerador de código para ela cabe em uma tarde: declarações, funções, labels e uma instrução por linha.

```morgana file:main.morg
unfold i32 answer()              # declared now, defined below
extern i32 puts(ptr)             # defined somewhere else: here, in libc

i32 answer() {
  slot = alloc i32               # a slot on the stack
  store slot 42                  # write to it
  value = load slot              # read it
  ret value
}

export void _start() {           # `export` keeps the name for the linker
  code = call answer()
  r = syscall 60, code
}
```

```output
[exit 42]
```

- `unfold` declara uma função deste arquivo antes do corpo dela. Se ninguém a usa, nada é emitido.
- `extern` declara uma função que o linker vai encontrar.
- `export` mantém o nome cru de uma função.
- Comentários começam com `#`.

Um nome é só um nome: atribua de novo e você tem um valor novo. O que precisa sobreviver a um salto mora em um `alloc`.

# Tipos {#types}

Os tipos são os da máquina, mais as tuplas. Um frontend mapeia os próprios tipos para estes e esquece o alinhamento.

| Tipo | Significado |
| --- | --- |
| `i8` `i16` `i32` `i64`, `u8` `u16` `u32` `u64` | Inteiros |
| `i128` a `i2048`, `u128` a `u2048` | Inteiros largos, onde o alvo os tem |
| `int`, `uint` | Inteiro com o tamanho da palavra do alvo |
| `f16` `f32` `f64` | Ponto flutuante |
| `ptr` | Ponteiro, sem o tipo para onde aponta |
| `void` | Nenhum valor, só como tipo de retorno |
| `{ T, T, ... }` | Tupla, que pode ter outras dentro |

Valores de mais de 64 bits e tuplas são passados e devolvidos por referência, e o backend faz isso por você.

```morgana file:main.morg | libs:shared:c
extern i32 printf(ptr, i32, i64)
extern void exit(i32)

{ i32, i64 } pair(i32, i64) {
  @_ : a, b                      # names for the parameters
  t = pack { i32, i64 } a, b     # build a tuple
  ret t
}

export void _start() {
  t = call pair(7, 1000)
  p = ptr_to t
  first = deref i32 p            # member 0
  q = add p, 8                   # an i64 is aligned to 8 bytes
  second = deref i64 q           # member 1
  fmt = str h256420256c640a00
  w = call printf(fmt, first, second)
  call exit(0)
}
```

```output
7 1000
```

## Footer
`second = extract i64 t, 1` lê um membro sem um ponteiro. O backend x86_64 atual ainda não tem isso; AArch64, Xtensa e LLVM têm.

# Funções e parâmetros {#functions}

Uma assinatura só tem tipos. `@_ :` dá nome aos parâmetros, então uma função que os ignora não inventa nenhum.

```morgana file:main.morg
i64 factorial(i64) {
  @_ : n
  small = sle n, 1
  brez small, recurse            # jump if `small` is zero
  ret 1

  ::recurse::
  m = sub n, 1
  rest = call factorial(m)
  out = mul n, rest
  ret out
}

export void _start() {
  code = call factorial(5)
  r = syscall 60, code
}
```

```output
[exit 120]
```

Uma função que devolve algo precisa ser recolhida (`x = call f()`), e uma `void` não pode ser. O parser confere o número e o tipo dos argumentos.

## Ponteiros de função

`ptr_to` pega o endereço de uma função, também de uma que até agora só foi declarada com `unfold`. Em uma chamada indireta a assinatura não é conhecida, então o tipo de retorno é escrito nela:

```morgana file:main.morg
i64 twice(i64) {
  @_ : x
  y = mul x, 2
  ret y
}

export void _start() {
  f = ptr_to twice
  code = call_indirect i64 f(21)
  r = syscall 60, code
}
```

```output
[exit 42]
```

# Fluxo de controle {#control-flow}

Três saltos e labels bastam para todo `if`, `switch` e loop. Sem nós phi: um valor que muda mora em um `alloc`, e o otimizador o coloca em um registrador.

```morgana file:main.morg | libs:shared:c
extern i32 printf(ptr, i64)
extern void exit(i32)

export void _start() {
  fmt = str h73756d203d20256c640a00
  i = alloc i64
  total = alloc i64
  store i 1
  store total 0

  ::loop::
  n = load i
  done = sgt n, 10
  brnz done, end                 # leave when n > 10
  t = load total
  t2 = add t, n
  store total t2
  n2 = add n, 1
  store i n2
  br loop

  ::end::
  result = load total
  w = call printf(fmt, result)
  call exit(0)
}
```

```output
sum = 55
```

| Instrução | Salta |
| --- | --- |
| `br label` | Sempre |
| `brez cond, label` | Se `cond` é zero |
| `brnz cond, label` | Se `cond` não é zero |

# Memória e ponteiros {#memory}

São duas ideias para aprender: `alloc` é um espaço, e `ptr` é um endereço. `load` e `store` trabalham no primeiro, `deref` e `storep` no segundo.

```morgana file:main.morg
void increment(ptr) {
  @_ : p
  v = deref i32 p                # v = *(int32_t *)p
  v2 = add v, 1
  storep i32 p, v2               # *(int32_t *)p = v2
}

export void _start() {
  counter = alloc i32
  store counter 9
  address = ptr_to counter       # &counter
  call increment(address)
  code = load counter
  r = syscall 60, code
}
```

```output
[exit 10]
```

O tipo vai em `deref` e `storep` porque um `ptr` não sabe para o que aponta. Ele também diz a largura do acesso.

# Floats e conversões {#floats}

Toda conversão é uma instrução, então o custo de uma nunca se esconde dentro de uma soma.

```morgana file:main.morg | libs:shared:c
extern i32 printf(ptr, f64)
extern void exit(i32)

export void _start() {
  fmt = str h25670a00
  seven = alloc i64
  store seven 7
  s = load seven
  a = cast f64 s                 # integer -> float
  b = fdiv a, 4611686018427387904
  w = call printf(fmt, b)        # 7 / 2.0
  call exit(0)
}
```

```output
3.5
```

Literais são sempre inteiros. Onde se espera um float, eles são os **bits** dele: `2.0` é `4611686018427387904` em um `f64`. Parece estranho escrito à mão, e é exatamente o que um compilador tem na memória, sem um texto decimal que arredonda no caminho.

# Strings {#strings}

Uma string é escrita como os bytes dela em hexadecimal, então não há regras de escape para discordar.

```shell | run
printf 'Hi\n\0' | xxd -p
```

```output
48690a00
```

```morgana file:main.morg | libs:shared:c
extern i32 puts(ptr)
extern void exit(i32)

export void _start() {
  msg = str h48692c20736865657000
  n = call puts(msg)
  call exit(0)
}
```

```output
Hi, sheep
```

O valor é um `ptr`. A Morgana não coloca um `00` no fim: coloque-o ali quando o texto for para uma função de C.

# Registradores e hardware {#registers}

Um driver precisa de um bit exato de um registrador exato. Aqui isso é uma instrução com um nome, um tamanho e uma fatia, e não uma string de assembly.

| Família | Lugar |
| --- | --- |
| `reg_*` | Registrador geral |
| `sreg_*` | Registrador especial ou de status |
| `vreg_*` | Registrador SIMD, de 64 a 512 bits |
| `io_*` | Endereço no espaço de E/S (AVR) |
| `mem_*` | Endereço no espaço de dados |

Cada família tem `load` e `store` para o todo, `get` e `set` para uma fatia (primeiro bit e largura):

```morgana file:blink.morg | target:avr_atmega328p asm
void _start() {
  io_set 0x04, 8, 5, 1, 1        # DDRB: bit 5 is an output
  io_set 0x05, 8, 5, 1, 1        # PORTB: bit 5 on
  before = io_load 0x05, 8       # the whole register
  ::forever::
  br forever
}
```

# Operações atômicas {#atomics}

Threads que dividem um número precisam de uma operação que não possa ser cortada no meio. Você escreve uma instrução, e cada backend usa a melhor do processador dele.

```morgana file:main.morg
export void _start() {
  n = alloc i64
  store n 40
  p = ptr_to n
  before = atomic add i64 p, 5          # gives what was there: 40
  old = atomic cas i64 p, 45, 7         # there was 45, so now there is 7
  atomic store release i64 p, 9
  now = atomic load acquire i64 p       # 9
  a = add before, old                   # 85
  code = add a, now                     # 94
  r = syscall 60, code
}
```

```output
[exit 94]
```

| Instrução | Significado |
| --- | --- |
| `x = atomic load T p` | Lê |
| `atomic store T p, v` | Escreve |
| `x = atomic swap T p, v` | Escreve, e dá o que havia lá |
| `x = atomic add T p, v` | Também `sub`, `and`, `or`, `xor`. Dá o que havia lá |
| `x = atomic cas T p, a, b` | Escreve `b` se havia `a`. Escreveu quando `x` é igual a `a` |
| `atomic fence` | Ordena a memória em volta |
| `atomic pause` | Dentro de um loop que espera |

`T` é um inteiro ou um `ptr`. O otimizador não move nada através de uma operação atômica, e não junta nem remove nenhuma.

## Ordens

A ordem vai depois da operação, como em `x = atomic add monotonic i64 p, 1`. São as do C++ e do LLVM:

| Ordem | Promete |
| --- | --- |
| `monotonic` | Só este valor é atômico. Não serve para `fence` |
| `acquire` | O que vem depois fica depois. Não serve para `store` |
| `release` | O que vem antes fica antes. Não serve para `load` |
| `acq_rel` | As duas. Não serve para `load` nem `store` |
| `seq_cst` | As duas, em uma só ordem para todas as threads. O padrão |

Um `cas` que não escreve tem só a parte da leitura.

## O que sai

| Backend | Bits | Instruções |
| --- | --- | --- |
| `x86_64` | 8 a 64 | `lock xadd`, `xchg`, `lock cmpxchg`. Quando ninguém lê o resultado, `lock add` e as outras |
| `aarch64` | 8 a 64 | `ldadd`, `swp`, `cas` e as outras do ARMv8.1, ou um loop de `ldxr` / `stxr` nos mais antigos. O programa pergunta quando começa; o macOS sempre as tem |
| `xtensa_lx7` | 32 | Um loop de `s32c1i` |
| `avr_atmega328p` | 8 a 64, `cas` até 32 | As interrupções desligadas. Um bit dos registradores 0x20 a 0x3F: `sbi` ou `cbi` |
| `llvm` | 8 a 64, ou 32 em núcleos de 32 bits | O que o LLVM escolher |

Uma ordem mais fraca custa menos onde o processador deixa: em x86_64 um `store` vira um `mov` comum, em ARM64 a instrução perde o `a` ou o `l`, e no Xtensa um `memw` some.

## Threads

No Linux, começar uma thread troca a pilha no meio de uma chamada de sistema, então um `syscall` não basta. Há duas instruções para isso:

| Instrução | Significado |
| --- | --- |
| `id = thread start f, arg, stack_top, flags, id_address` | `clone`, e a thread nova chama `f(arg)` |
| `thread end stack, size` | Devolve a pilha e sai |

Nos outros sistemas, declare a função deles com `extern`.

## Footer
Em AVR, desligar as interrupções não para o hardware: um registrador que muda sozinho, como um timer, só é seguro com `sbi` e `cbi`.

## References
- Na Carla|carla/atomics

# Acesso volátil {#volatile}

O otimizador remove uma leitura que ele já fez. Para um registrador do hardware, ou memória que uma interrupção muda, isso é um bug, então você diz isso na instrução.

```morgana file:main.morg
export void _start() {
  port = alloc u8
  p = ptr_to port
  volatile storep u8 p, 1               # both writes are done
  volatile storep u8 p, 3
  a = volatile deref u8 p               # and both reads
  b = volatile deref u8 p
  sum = add a, b
  code = cast i64 sum
  r = syscall 60, code
}
```

```output
[exit 6]
```

Cada um é feito tantas vezes quantas foi escrito, e naquela ordem. Um valor maior que um registrador da máquina leva mais de um acesso.

## Footer
Isso não diz nada sobre outros núcleos: para isso há o [atômico](morgana/atomics).

# Instruções da máquina {#asm}

Quando nenhuma instrução da Morgana resolve, `asm` escreve a sua. O texto vai em hexadecimal, como em `str`, e cada operando diz qual registrador quer.

```morgana file:main.morg
export void _start() {
  x = alloc i64
  p = ptr_to x
  # add {0}, {1}
  asm h616464207b307d2c207b317d, inout reg i64 40 p, in reg i64 2
  code = load x
  r = syscall 60, code
}
```

```output
[exit 42]
```

| Operando | Significado |
| --- | --- |
| `in R type value` | Está em `R` quando o texto começa |
| `out R type address` | O que o texto deixa em `R` é guardado ali |
| `inout R type value address` | Os dois |
| `give R type` | O resultado, em `y = asm ...`. Só um |
| `clobber R` | Outro registrador que o texto muda |

`R` é um registrador, ou `reg` ou `vreg` para qualquer um que esteja livre. No texto, `{0}` é o primeiro operando e `;` termina uma linha. x86_64 usa a sintaxe da Intel.

Nada é movido, juntado ou removido através de um `asm`, e as flags e a memória são sempre tratadas como mudadas. Um registrador que uma chamada manteria é salvo em volta dele.

## Footer
Um operando tem até 64 bits, e 32 em `xtensa_lx7`. Só x86_64, ARM64 e `llvm` têm `vreg`.

## References
- Assembly dentro da Carla|carla/asm

# Todas as instruções {#instructions}

Uma tabela para deixar aberta enquanto você escreve o seu gerador de código.

| Instrução | Significado |
| --- | --- |
| `x = alloc T` | Um espaço na pilha |
| `store x v`, `y = load x` | Escreve e lê um espaço |
| `p = ptr_to x` | Endereço de um espaço ou de uma função |
| `y = deref T p`, `storep T p, v` | Lê e escreve por um ponteiro |
| `y = volatile deref T p`, `volatile storep T p, v` | O mesmo, [nunca removido](morgana/volatile) |
| `x = atomic add T p, v`... | [Operações atômicas](morgana/atomics) |
| `id = thread start ...`, `thread end ...` | [Threads do Linux](morgana/atomics) |
| `y = move x` | Outro nome para um valor |
| `y = cast T x` | Conversão |
| `t = pack {T, ...} a, ...`, `y = extract T t, i` | Monta uma tupla; lê um membro (ainda não em x86_64) |
| `p = str h...` | Endereço de bytes constantes |
| `y = call f(...)`, `call f(...)` | Chamada, com e sem resultado |
| `y = call_indirect T p(...)` | Chamada por um ponteiro |
| `y = syscall n, a, ...` | Chamada de sistema, com até 6 argumentos |
| `asm h..., in R T a, ...` | [Instruções da máquina](morgana/asm) |
| `ret v` | Sai da função |
| `br`, `brez`, `brnz` | Saltos |
| `add` `sub` `mul` | Aritmética |
| `sdiv` `udiv` `srem` `urem` | Divisão e resto, com e sem sinal |
| `and` `or` `xor` `shl` `shr` `sar` | Bits; `sar` mantém o sinal |
| `eq` `ne` | Igualdade |
| `slt` `sle` `sgt` `sge` | Comparações com sinal |
| `ult` `ule` `ugt` `uge` | Comparações sem sinal |
| `fadd` `fsub` `fmul` `fdiv` `frem` | Ponto flutuante |
| `feq` `fne` `flt` `fle` `fgt` `fge` | Comparações de floats |

Pelo menos um operando precisa ser um nome. Uma comparação dá um `u8` com 0 ou 1.

# Use no seu compilador {#c-api}

É uma biblioteca com uma função: escreva um arquivo, chame-a, e você tem um binário. Nada da API de C++ do LLVM para acompanhar de versão em versão.

```morgana file:main.morg | save
export void _start() {
  r = syscall 60, 7
}
```

```c file:compiler.c | libs:morgana
void __morgana_build(
    const char *file,      // the .morg
    const char *target,    // folder of the output, which has to exist
    const char *extensor,  // the backend: "x86_64-linux", "avr_atmega328p", "llvm"...
    const char *sake,      // build file that calls the assembler and the linker
    const char *extra,     // board, or --larch of the llvm backend
    const char *format,    // "native-bin", "shared-object" or "static-archive"
    const char *libs       // "shared:c,static:foo", or ""
);

int main(void) {
    __morgana_build("main.morg", "out", "x86_64-linux", "Sake", "", "native-bin", "");
    return 0;
}
```

O arquivo `Sake` pode ser o de um projeto novo em Carla, uma única linha:

```sake file:Sake | save
amends "{env:HOME}/.carla/Basic"
```

```shell | run
mkdir -p out
cc compiler.c -L ~/.carla/bin -lmorgana -Wl,-rpath,$HOME/.carla/bin -o compiler
./compiler
./out/bin || echo $?
```

```output
7
```

O assembly fica em `out/asm.s`, que é o melhor jeito de ver o que o backend fez com o seu código.

# Backends {#backends}

Um backend se chama extensor. Cada um é uma pasta com o gerador de código dele, então uma arquitetura nova não toca nas outras. Eles dividem o otimizador, que trabalha na linguagem de texto antes de qualquer um deles.

| Extensor | Saída |
| --- | --- |
| `x86_64-linux`, `x86_64-windows` | PC |
| `aarch64-linux`, `aarch64-windows`, `aarch64-android` | ARM64 |
| `aarch64-darwin` | Apple Silicon, Mach-O. Faz cross-compile a partir do Linux |
| `avr_atmega328p` | ATmega328P |
| `xtensa_lx7` | ESP32, dentro de um projeto do ESP-IDF |
| `llvm` | LLVM IR, compilado por `opt` e `llc` |

## Quando usar o llvm

Ele é opcional, e existe para as máquinas que a Morgana não conhece: RISC-V, a família Cortex-M e outras.

```shell | run
carla build -t llvm                          # for this machine
carla build -t llvm --larch:riscv64-linux    # cross compiling, static, without a libc
```

## Footer
Ainda por fazer: no Apple Silicon, os argumentos variádicos de uma função de C vão na pilha, então um `extern` como `printf` não os recebe. As funções da Carla não são afetadas.

# Microcontroladores {#microcontrollers}

Um núcleo e um chip são coisas diferentes, e a Morgana deixa você escolher qualquer um: um chip conhecido te dá um firmware para gravar, e um núcleo funciona com qualquer fabricante.

## Chips

| `--larch` | Núcleo | Resultado |
| --- | --- | --- |
| `stm32f103` | Cortex-M3, 64 KiB de flash, 20 KiB de RAM | `firmware.elf`, `.bin`, `.hex` |
| `stm32f205` | Cortex-M3, 128 KiB, 64 KiB | `firmware.elf`, `.bin`, `.hex` |
| `stm32f405` | Cortex-M4F, 1 MiB, 128 KiB | `firmware.elf`, `.bin`, `.hex` |
| `esp32c3` | RV32IMC | `flash.bin`, feito com o ESP-IDF |

```shell | run
carla build -t llvm --larch:stm32f405
```

```shell
st-flash write target/llvm-stm32f405/native-bin/firmware.bin 0x08000000
```

Você não precisa da placa para testar. O QEMU roda o mesmo arquivo:

```shell | run forever
qemu-system-arm -M netduinoplus2 -nographic \
    -kernel target/llvm-stm32f405/native-bin/firmware.elf
```

```output
Hello, World 100% made in Carla!
```

## Núcleos

| `--larch` | Para | Extensões |
| --- | --- | --- |
| `armv6m` | Cortex-M0, M0+, M1 | |
| `armv7m` | Cortex-M3 | |
| `armv7em` | Cortex-M4, M7 | `+fp`, `+fpdp` |
| `armv8m.base` | Cortex-M23 | |
| `armv8m.main` | Cortex-M33, M35P, M52, M55 | `+dsp`, `+fp`, `+fpdp` |
| `riscv32imc`, `riscv32imac`... | RV32 | As letras depois de `i`: `m`, `a`, `f`, `d`, `c` |

Um núcleo dá um `static-archive` com o seu código. O startup, o linker script e a HAL são os do seu fabricante: chame `int __carla_start()` a partir do reset e forneça três funções.

```c file:board.c
#include <stdint.h>

void  __carla_board_write(const uint8_t *text, uint32_t size);  // where write() goes
void *__carla_board_alloc(uint64_t size);                       // zeroed memory, or null
void  __carla_board_free(void *memory);
```

```shell
carla build -t llvm --larch:armv7em+fp -o static-archive
arm-none-eabi-gcc -mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard startup.c \
    target/llvm-armv7em+fp/static-archive/archive.a -T your_chip.ld -nostartfiles -o firmware.elf
```
