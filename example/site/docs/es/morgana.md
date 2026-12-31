# Introducción {#introduction}

Morgana convierte un pequeño lenguaje de texto en código máquina. Por ella Carla compila en una fracción de segundo, sin gigabytes de LLVM en tu disco, y puedes usarla para tu propio lenguaje.

- **Pequeña.** Todo el lenguaje está en esta página: unas 60 instrucciones, con una sola forma, `name = instruction operands`.
- **Entra texto, sale un binario.** Genéralo con `printf`, léelo con los ojos, depúralo con un editor de texto.
- **Con tipos.** El parser rechaza un puntero equivocado, una tupla con la forma equivocada o un float donde va un entero, y te dice la línea.
- **Optimizada.** Tiene su propio optimizador y asignador de registros. Los benchmarks de la página de inicio son su salida.
- **La disposición no es problema tuyo.** Tú das los tipos; los tamaños, el relleno, los espacios en la pila y las convenciones de llamada le tocan al backend.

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
- Úsala en tu compilador|morgana/c-api
- Todas las instrucciones|morgana/instructions
- Código fuente|https://github.com/devlucasfs/morgana

# Cómo se ve un programa {#structure}

Hay tan poca sintaxis que un generador de código para ella cabe en una tarde: declaraciones, funciones, etiquetas y una instrucción por línea.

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

- `unfold` declara una función de este archivo antes de su cuerpo. Si nadie la usa, no se emite nada.
- `extern` declara una función que el enlazador va a encontrar.
- `export` conserva el nombre crudo de una función.
- Los comentarios empiezan con `#`.

Un nombre es solo un nombre: asígnalo de nuevo y tienes un valor nuevo. Lo que debe sobrevivir a un salto vive en un `alloc`.

# Tipos {#types}

Los tipos son los de la máquina, más las tuplas. Un frontend traduce sus tipos a estos y se olvida de la alineación.

| Tipo | Significado |
| --- | --- |
| `i8` `i16` `i32` `i64`, `u8` `u16` `u32` `u64` | Enteros |
| `i128` a `i2048`, `u128` a `u2048` | Enteros anchos, donde el objetivo los tiene |
| `int`, `uint` | Entero con el tamaño de palabra del objetivo |
| `f16` `f32` `f64` | Punto flotante |
| `ptr` | Puntero, sin el tipo al que apunta |
| `void` | Ningún valor, solo como tipo de retorno |
| `{ T, T, ... }` | Tupla, que puede tener otras dentro |

Los valores de más de 64 bits y las tuplas se pasan y se devuelven por referencia, y el backend lo hace por ti.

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
`second = extract i64 t, 1` lee un miembro sin un puntero. El backend x86_64 actual todavía no lo tiene; AArch64, Xtensa y LLVM sí.

# Funciones y parámetros {#functions}

Una firma solo tiene tipos. `@_ :` les da un nombre a los parámetros, así que una función que los ignora no inventa ninguno.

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

Una función que devuelve algo se debe recoger (`x = call f()`), y una `void` no se puede. El parser revisa el número y el tipo de los argumentos.

## Punteros a función

`ptr_to` toma la dirección de una función, también de una que hasta ahora solo se declaró con `unfold`. En una llamada indirecta no se conoce la firma, así que el tipo de retorno se escribe en ella:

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

# Flujo de control {#control-flow}

Tres saltos y las etiquetas bastan para cada `if`, `switch` y bucle. Sin nodos phi: un valor que cambia vive en un `alloc`, y el optimizador lo pone en un registro.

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

| Instrucción | Salta |
| --- | --- |
| `br label` | Siempre |
| `brez cond, label` | Si `cond` es cero |
| `brnz cond, label` | Si `cond` no es cero |

# Memoria y punteros {#memory}

Hay dos ideas que aprender: `alloc` es un espacio, y `ptr` es una dirección. `load` y `store` trabajan con el primero, `deref` y `storep` con la segunda.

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

El tipo va en `deref` y `storep` porque un `ptr` no sabe a qué apunta. También dice qué tan ancho es el acceso.

# Floats y conversiones {#floats}

Cada conversión es una instrucción, así que su costo nunca se esconde dentro de una suma.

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

Los literales siempre son enteros. Donde se espera un float, son sus **bits**: `2.0` es `4611686018427387904` en un `f64`. A mano se ve raro, y es exactamente lo que un compilador tiene en memoria, sin un texto decimal que redondee en el camino.

# Cadenas {#strings}

Una cadena se escribe como sus bytes en hexadecimal, así que no hay reglas de escape sobre las que discutir.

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

El valor es un `ptr`. Morgana no agrega un `00` al final: ponlo ahí cuando el texto vaya a una función de C.

# Registros y hardware {#registers}

Un driver necesita un bit exacto de un registro exacto. Aquí eso es una instrucción con un nombre, un tamaño y una porción, y no una cadena de ensamblador.

| Familia | Lugar |
| --- | --- |
| `reg_*` | Registro general |
| `sreg_*` | Registro especial o de estado |
| `vreg_*` | Registro SIMD, de 64 a 512 bits |
| `io_*` | Dirección en el espacio de E/S (AVR) |
| `mem_*` | Dirección en el espacio de datos |

Cada familia tiene `load` y `store` para el total, `get` y `set` para una porción (primer bit y ancho):

```morgana file:blink.morg | target:avr_atmega328p asm
void _start() {
  io_set 0x04, 8, 5, 1, 1        # DDRB: bit 5 is an output
  io_set 0x05, 8, 5, 1, 1        # PORTB: bit 5 on
  before = io_load 0x05, 8       # the whole register
  ::forever::
  br forever
}
```

# Operaciones atómicas {#atomics}

Los hilos que comparten un número necesitan una operación que no se pueda cortar a la mitad. Tú escribes una instrucción, y cada backend usa la mejor de su procesador.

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

| Instrucción | Significado |
| --- | --- |
| `x = atomic load T p` | Lee |
| `atomic store T p, v` | Escribe |
| `x = atomic swap T p, v` | Escribe, y da lo que había ahí |
| `x = atomic add T p, v` | También `sub`, `and`, `or`, `xor`. Da lo que había ahí |
| `x = atomic cas T p, a, b` | Escribe `b` si había `a`. Lo hizo cuando `x` es igual a `a` |
| `atomic fence` | Ordena la memoria a su alrededor |
| `atomic pause` | Dentro de un bucle que espera |

`T` es un entero o un `ptr`. El optimizador no mueve nada a través de una operación atómica, y no une ni quita ninguna.

## Órdenes

El orden va después de la operación, como en `x = atomic add monotonic i64 p, 1`. Son los de C++ y LLVM:

| Orden | Promete |
| --- | --- |
| `monotonic` | Solo este valor es atómico. No sirve para `fence` |
| `acquire` | Lo que viene después se queda después. No sirve para `store` |
| `release` | Lo que viene antes se queda antes. No sirve para `load` |
| `acq_rel` | Los dos. No sirve para `load` ni `store` |
| `seq_cst` | Los dos, en un solo orden para todos los hilos. El de por defecto |

Un `cas` que no escribe tiene solo la parte de la lectura.

## Qué sale

| Backend | Bits | Instrucciones |
| --- | --- | --- |
| `x86_64` | 8 a 64 | `lock xadd`, `xchg`, `lock cmpxchg`. Cuando nadie lee el resultado, `lock add` y las otras |
| `aarch64` | 8 a 64 | `ldadd`, `swp`, `cas` y las otras de ARMv8.1, o un bucle de `ldxr` / `stxr` en los más antiguos. El programa pregunta al arrancar; macOS siempre las tiene |
| `xtensa_lx7` | 32 | Un bucle de `s32c1i` |
| `avr_atmega328p` | 8 a 64, `cas` hasta 32 | Las interrupciones apagadas. Un bit de los registros 0x20 a 0x3F: `sbi` o `cbi` |
| `llvm` | 8 a 64, o 32 en núcleos de 32 bits | Lo que LLVM elija |

Un orden más débil cuesta menos donde el procesador lo permite: en x86_64 un `store` se vuelve un `mov` común, en ARM64 la instrucción pierde su `a` o su `l`, y en Xtensa desaparece un `memw`.

## Hilos

En Linux, iniciar un hilo cambia la pila a la mitad de una llamada al sistema, así que un `syscall` no basta. Hay dos instrucciones para eso:

| Instrucción | Significado |
| --- | --- |
| `id = thread start f, arg, stack_top, flags, id_address` | `clone`, y el hilo nuevo llama a `f(arg)` |
| `thread end stack, size` | Devuelve la pila y sale |

En los otros sistemas, declara su función con `extern`.

## Footer
En AVR, apagar las interrupciones no detiene el hardware: un registro que cambia solo, como un timer, solo es seguro con `sbi` y `cbi`.

## References
- En Carla|carla/atomics

# Acceso volátil {#volatile}

El optimizador quita una lectura que ya hizo. Para un registro del hardware, o memoria que cambia una interrupción, eso es un bug, así que lo dices en la instrucción.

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

Cada uno se hace tantas veces como está escrito, y en ese orden. Un valor más grande que un registro de la máquina toma más de un acceso.

## Footer
No dice nada sobre otros núcleos: eso es lo [atómico](morgana/atomics).

# Instrucciones de la máquina {#asm}

Cuando ninguna instrucción de Morgana lo hace, `asm` escribe la tuya. El texto va en hexadecimal, como en `str`, y cada operando dice qué registro quiere.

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
| `in R type value` | Está en `R` cuando empieza el texto |
| `out R type address` | Lo que el texto deja en `R` se guarda ahí |
| `inout R type value address` | Los dos |
| `give R type` | El resultado, en `y = asm ...`. Solo uno |
| `clobber R` | Otro registro que el texto cambia |

`R` es un registro, o `reg` o `vreg` para cualquiera que esté libre. En el texto, `{0}` es el primer operando y `;` termina una línea. x86_64 usa la sintaxis de Intel.

Nada se mueve, se une ni se quita a través de un `asm`, y las banderas y la memoria siempre se toman como cambiadas. Un registro que una llamada conservaría se guarda a su alrededor.

## Footer
Un operando tiene hasta 64 bits, y 32 en `xtensa_lx7`. Solo x86_64, ARM64 y `llvm` tienen `vreg`.

## References
- Ensamblador en línea en Carla|carla/asm

# Todas las instrucciones {#instructions}

Una tabla para tener abierta mientras escribes tu generador de código.

| Instrucción | Significado |
| --- | --- |
| `x = alloc T` | Un espacio en la pila |
| `store x v`, `y = load x` | Escribe y lee un espacio |
| `p = ptr_to x` | Dirección de un espacio o de una función |
| `y = deref T p`, `storep T p, v` | Lee y escribe a través de un puntero |
| `y = volatile deref T p`, `volatile storep T p, v` | Lo mismo, [nunca se quita](morgana/volatile) |
| `x = atomic add T p, v`... | [Operaciones atómicas](morgana/atomics) |
| `id = thread start ...`, `thread end ...` | [Hilos de Linux](morgana/atomics) |
| `y = move x` | Otro nombre para un valor |
| `y = cast T x` | Conversión |
| `t = pack {T, ...} a, ...`, `y = extract T t, i` | Arma una tupla; lee un miembro (todavía no en x86_64) |
| `p = str h...` | Dirección de bytes constantes |
| `y = call f(...)`, `call f(...)` | Llamada, con y sin resultado |
| `y = call_indirect T p(...)` | Llamada a través de un puntero |
| `y = syscall n, a, ...` | Llamada al sistema, con hasta 6 argumentos |
| `asm h..., in R T a, ...` | [Instrucciones de la máquina](morgana/asm) |
| `ret v` | Sale de la función |
| `br`, `brez`, `brnz` | Saltos |
| `add` `sub` `mul` | Aritmética |
| `sdiv` `udiv` `srem` `urem` | División y residuo, con y sin signo |
| `and` `or` `xor` `shl` `shr` `sar` | Bits; `sar` conserva el signo |
| `eq` `ne` | Igualdad |
| `slt` `sle` `sgt` `sge` | Comparaciones con signo |
| `ult` `ule` `ugt` `uge` | Comparaciones sin signo |
| `fadd` `fsub` `fmul` `fdiv` `frem` | Punto flotante |
| `feq` `fne` `flt` `fle` `fgt` `fge` | Comparaciones de floats |

Al menos un operando debe ser un nombre. Una comparación da un `u8` con 0 o 1.

# Úsala desde tu compilador {#c-api}

Es una biblioteca con una función: escribe un archivo, llámala, y tienes un binario. Nada de la API de C++ de LLVM que seguir de versión en versión.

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

El archivo `Sake` puede ser el de un proyecto nuevo en Carla, una sola línea:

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

El ensamblador queda en `out/asm.s`, que es la mejor manera de ver qué hizo el backend con tu código.

# Backends {#backends}

Un backend se llama extensor. Cada uno es una carpeta con su generador de código, así que una arquitectura nueva no toca las demás. Comparten el optimizador, que trabaja sobre el lenguaje de texto antes que cualquiera de ellos.

| Extensor | Salida |
| --- | --- |
| `x86_64-linux`, `x86_64-windows` | PC |
| `aarch64-linux`, `aarch64-windows`, `aarch64-android` | ARM64 |
| `aarch64-darwin` | Apple Silicon, Mach-O. Compilación cruzada desde Linux |
| `avr_atmega328p` | ATmega328P |
| `xtensa_lx7` | ESP32, dentro de un proyecto de ESP-IDF |
| `llvm` | LLVM IR, compilado por `opt` y `llc` |

## Cuándo usar el de llvm

Es opcional, y está para las máquinas que Morgana no conoce: RISC-V, la familia Cortex-M y otras.

```shell | run
carla build -t llvm                          # for this machine
carla build -t llvm --larch:riscv64-linux    # cross compiling, static, without a libc
```

## Footer
Falta por hacer: en Apple Silicon los argumentos variádicos de una función de C van en la pila, así que un `extern` como `printf` no los recibe. Las funciones de Carla no se ven afectadas.

# Microcontroladores {#microcontrollers}

Un núcleo y un chip son cosas distintas, y Morgana te deja elegir cualquiera: un chip conocido te da un firmware para grabar, y un núcleo funciona con cualquier fabricante.

## Chips

| `--larch` | Núcleo | Resultado |
| --- | --- | --- |
| `stm32f103` | Cortex-M3, 64 KiB de flash, 20 KiB de RAM | `firmware.elf`, `.bin`, `.hex` |
| `stm32f205` | Cortex-M3, 128 KiB, 64 KiB | `firmware.elf`, `.bin`, `.hex` |
| `stm32f405` | Cortex-M4F, 1 MiB, 128 KiB | `firmware.elf`, `.bin`, `.hex` |
| `esp32c3` | RV32IMC | `flash.bin`, hecho con ESP-IDF |

```shell | run
carla build -t llvm --larch:stm32f405
```

```shell
st-flash write target/llvm-stm32f405/native-bin/firmware.bin 0x08000000
```

No necesitas la placa para probarlo. QEMU ejecuta el mismo archivo:

```shell | run forever
qemu-system-arm -M netduinoplus2 -nographic \
    -kernel target/llvm-stm32f405/native-bin/firmware.elf
```

```output
Hello, World 100% made in Carla!
```

## Núcleos

| `--larch` | Para | Extensiones |
| --- | --- | --- |
| `armv6m` | Cortex-M0, M0+, M1 | |
| `armv7m` | Cortex-M3 | |
| `armv7em` | Cortex-M4, M7 | `+fp`, `+fpdp` |
| `armv8m.base` | Cortex-M23 | |
| `armv8m.main` | Cortex-M33, M35P, M52, M55 | `+dsp`, `+fp`, `+fpdp` |
| `riscv32imc`, `riscv32imac`... | RV32 | Las letras después de `i`: `m`, `a`, `f`, `d`, `c` |

Un núcleo da un `static-archive` con tu código. El arranque, el linker script y la HAL son los de tu fabricante: llama a `int __carla_start()` desde el reset y aporta tres funciones.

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
