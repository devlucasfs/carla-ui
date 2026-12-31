# 简介 {#introduction}

Morgana 把一门小型文本语言变成机器码。正因为有它，Carla 的构建只需零点几秒，磁盘上也不需要几个 GB 的 LLVM。你也可以把它用于自己的语言。

- **小。** 整门语言都在这一页：约 60 条指令，只有一种形式，`name = instruction operands`。
- **输入文本，输出二进制。** 用 `printf` 生成，用眼睛阅读，用文本编辑器调试。
- **有类型。** 解析器会拒绝错误的指针、形状不对的元组、或在需要整数处出现的浮点数，并告诉你是哪一行。
- **经过优化。** 它有自己的优化器和寄存器分配器。首页的性能测试就是它的输出。
- **布局不用你操心。** 你给出类型；大小、填充、栈槽和调用约定都归后端管。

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
- 在你的编译器中使用|morgana/c-api
- 所有指令|morgana/instructions
- 源码|https://github.com/devlucasfs/morgana

# 程序的样子 {#structure}

语法非常少，为它写一个代码生成器只要一个下午：声明、函数、标签，以及每行一条指令。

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

- `unfold` 在函数体之前声明本文件中的函数。没人使用它时，不会生成任何内容。
- `extern` 声明一个由链接器去找的函数。
- `export` 保留函数的原始名称。
- 注释以 `#` 开头。

名称只是名称：再次赋值，你就有了一个新的值。需要在跳转之后仍然存在的东西，要放在 `alloc` 里。

# 类型 {#types}

类型就是机器的类型，再加上元组。前端把自己的类型映射到这些类型，就不用再管对齐了。

| 类型 | 含义 |
| --- | --- |
| `i8` `i16` `i32` `i64`、`u8` `u16` `u32` `u64` | 整数 |
| `i128` 到 `i2048`、`u128` 到 `u2048` | 宽整数，在目标平台支持的情况下 |
| `int`、`uint` | 与目标平台字长相同的整数 |
| `f16` `f32` `f64` | 浮点数 |
| `ptr` | 指针，不带所指的类型 |
| `void` | 没有值，只用作返回类型 |
| `{ T, T, ... }` | 元组，里面可以有其他元组 |

超过 64 位的值和元组按引用传递和返回，后端会替你完成。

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
`second = extract i64 t, 1` 不用指针就能读取成员。目前的 x86_64 后端还没有它；AArch64、Xtensa 和 LLVM 都有。

# 函数与参数 {#functions}

签名里只有类型。`@_ :` 给参数命名，所以忽略参数的函数不用编造名称。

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

有返回值的函数必须接收结果（`x = call f()`），而 `void` 函数不能接收。解析器会检查参数的数量和种类。

## 函数指针

`ptr_to` 取得函数的地址，即使到目前为止它只用 `unfold` 声明过。间接调用时不知道签名，所以返回类型要写在里面：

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

# 控制流 {#control-flow}

三种跳转加上标签，就足够写出所有 `if`、`switch` 和循环。没有 phi 节点：会变化的值放在 `alloc` 里，由优化器放进寄存器。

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

| 指令 | 跳转条件 |
| --- | --- |
| `br label` | 总是跳转 |
| `brez cond, label` | `cond` 为零时 |
| `brnz cond, label` | `cond` 不为零时 |

# 内存与指针 {#memory}

要学的概念有两个：`alloc` 是一个槽位，`ptr` 是一个地址。`load` 和 `store` 用于前者，`deref` 和 `storep` 用于后者。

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

类型写在 `deref` 和 `storep` 里，因为 `ptr` 不知道自己指向什么。它也说明了访问的宽度。

# 浮点数与转换 {#floats}

每次转换都是一条指令，所以它的开销不会藏在一次加法里。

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

字面量总是整数。在需要浮点数的地方，它们是浮点数的**位**：`2.0` 在 `f64` 中就是 `4611686018427387904`。手写看起来很怪，但这正是编译器内存里的内容，不会经过在途中舍入的十进制文本。

# 字符串 {#strings}

字符串以十六进制字节的形式写出，所以没有会引起分歧的转义规则。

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

值是一个 `ptr`。Morgana 不会在末尾添加 `00`：文本要交给 C 函数时，请自己加上。

# 寄存器与硬件 {#registers}

驱动程序需要某个寄存器的某一位。在这里，它是一条带有名称、大小和片段的指令，而不是一段汇编字符串。

| 系列 | 位置 |
| --- | --- |
| `reg_*` | 通用寄存器 |
| `sreg_*` | 特殊寄存器或状态寄存器 |
| `vreg_*` | SIMD 寄存器，64 到 512 位 |
| `io_*` | I/O 空间中的地址（AVR） |
| `mem_*` | 数据空间中的地址 |

每个系列都有用于整体的 `load` 和 `store`，以及用于片段（起始位和宽度）的 `get` 和 `set`：

```morgana file:blink.morg | target:avr_atmega328p asm
void _start() {
  io_set 0x04, 8, 5, 1, 1        # DDRB: bit 5 is an output
  io_set 0x05, 8, 5, 1, 1        # PORTB: bit 5 on
  before = io_load 0x05, 8       # the whole register
  ::forever::
  br forever
}
```

# 原子操作 {#atomics}

共享一个数字的线程需要一种不会在中途被打断的操作。你写一条指令，每个后端使用其处理器上最好的那条。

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

| 指令 | 含义 |
| --- | --- |
| `x = atomic load T p` | 读取 |
| `atomic store T p, v` | 写入 |
| `x = atomic swap T p, v` | 写入，并给出原来的值 |
| `x = atomic add T p, v` | 还有 `sub`、`and`、`or`、`xor`。给出原来的值 |
| `x = atomic cas T p, a, b` | 如果原来是 `a` 就写入 `b`。当 `x` 等于 `a` 时表示已写入 |
| `atomic fence` | 对周围的内存访问排序 |
| `atomic pause` | 用在等待的循环里 |

`T` 是整数或 `ptr`。优化器不会让任何东西越过原子操作，也不会合并或删除原子操作。

## 内存序

内存序写在操作之后，例如 `x = atomic add monotonic i64 p, 1`。它们与 C++ 和 LLVM 的相同：

| 内存序 | 保证 |
| --- | --- |
| `monotonic` | 只有这个值是原子的。不能用于 `fence` |
| `acquire` | 后面的仍在后面。不能用于 `store` |
| `release` | 前面的仍在前面。不能用于 `load` |
| `acq_rel` | 两者都有。不能用于 `load` 和 `store` |
| `seq_cst` | 两者都有，且所有线程看到同一个顺序。默认值 |

没有写入的 `cas` 只有读取部分的保证。

## 生成的内容

| 后端 | 位数 | 指令 |
| --- | --- | --- |
| `x86_64` | 8 到 64 | `lock xadd`、`xchg`、`lock cmpxchg`。没人读取结果时用 `lock add` 等 |
| `aarch64` | 8 到 64 | ARMv8.1 的 `ldadd`、`swp`、`cas` 等，较旧的处理器上则是 `ldxr` / `stxr` 循环。程序在启动时检测；macOS 上总是可用 |
| `xtensa_lx7` | 32 | `s32c1i` 循环 |
| `avr_atmega328p` | 8 到 64，`cas` 最多 32 | 关闭中断。寄存器 0x20 到 0x3F 的一位：`sbi` 或 `cbi` |
| `llvm` | 8 到 64，32 位内核上为 32 | 由 LLVM 选择 |

在处理器允许的地方，较弱的内存序开销更小：在 x86_64 上，`store` 变成普通的 `mov`；在 ARM64 上，指令去掉 `a` 或 `l`；在 Xtensa 上则少一条 `memw`。

## 线程

在 Linux 上，启动线程会在系统调用中途切换栈，所以一条 `syscall` 不够。为此有两条指令：

| 指令 | 含义 |
| --- | --- |
| `id = thread start f, arg, stack_top, flags, id_address` | 即 `clone`，新线程会调用 `f(arg)` |
| `thread end stack, size` | 归还栈并退出 |

在其他系统上，用 `extern` 声明它们的函数。

## Footer
在 AVR 上，关闭中断并不能让硬件停下来：会自行变化的寄存器（例如定时器）只有用 `sbi` 和 `cbi` 才安全。

## References
- 在 Carla 中|carla/atomics

# 易变访问 {#volatile}

优化器会删除它已经做过的读取。对于硬件寄存器，或由中断修改的内存，这就是 bug，所以要在指令中写明。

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

写了几次就执行几次，并按书写的顺序执行。比机器寄存器更大的值需要不止一次访问。

## Footer
它与其他内核无关：那是[原子操作](morgana/atomics)的事。

# 机器指令 {#asm}

当 Morgana 没有对应的指令时，`asm` 可以写出你自己的。文本像 `str` 一样用十六进制书写，每个操作数说明它需要哪个寄存器。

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

| 操作数 | 含义 |
| --- | --- |
| `in R type value` | 文本开始时位于 `R` 中 |
| `out R type address` | 文本留在 `R` 中的内容会存到那里 |
| `inout R type value address` | 两者兼有 |
| `give R type` | 结果，用于 `y = asm ...`。只能有一个 |
| `clobber R` | 文本会修改的另一个寄存器 |

`R` 是一个寄存器，或者用 `reg` 或 `vreg` 表示任意空闲的寄存器。在文本中，`{0}` 是第一个操作数，`;` 结束一行。x86_64 使用 Intel 语法。

没有任何东西会越过 `asm` 被移动、合并或删除，标志位和内存总是视为已改变。普通调用会保留的寄存器，会在它前后保存和恢复。

## Footer
操作数最多 64 位，在 `xtensa_lx7` 上是 32 位。只有 x86_64、ARM64 和 `llvm` 有 `vreg`。

## References
- Carla 中的内联汇编|carla/asm

# 所有指令 {#instructions}

写代码生成器时可以一直打开的一张表。

| 指令 | 含义 |
| --- | --- |
| `x = alloc T` | 栈上的一个槽位 |
| `store x v`, `y = load x` | 写入和读取槽位 |
| `p = ptr_to x` | 槽位或函数的地址 |
| `y = deref T p`, `storep T p, v` | 通过指针读取和写入 |
| `y = volatile deref T p`, `volatile storep T p, v` | 同上，但[绝不会被删除](morgana/volatile) |
| `x = atomic add T p, v`... | [原子操作](morgana/atomics) |
| `id = thread start ...`, `thread end ...` | [Linux 线程](morgana/atomics) |
| `y = move x` | 一个值的另一个名称 |
| `y = cast T x` | 转换 |
| `t = pack {T, ...} a, ...`, `y = extract T t, i` | 构建元组；读取成员（x86_64 上暂不支持） |
| `p = str h...` | 常量字节的地址 |
| `y = call f(...)`, `call f(...)` | 调用，有结果和没有结果 |
| `y = call_indirect T p(...)` | 通过指针调用 |
| `y = syscall n, a, ...` | 系统调用，最多 6 个参数 |
| `asm h..., in R T a, ...` | [机器指令](morgana/asm) |
| `ret v` | 离开函数 |
| `br`, `brez`, `brnz` | 跳转 |
| `add` `sub` `mul` | 算术运算 |
| `sdiv` `udiv` `srem` `urem` | 除法和余数，有符号和无符号 |
| `and` `or` `xor` `shl` `shr` `sar` | 位运算；`sar` 保留符号 |
| `eq` `ne` | 相等比较 |
| `slt` `sle` `sgt` `sge` | 有符号比较 |
| `ult` `ule` `ugt` `uge` | 无符号比较 |
| `fadd` `fsub` `fmul` `fdiv` `frem` | 浮点运算 |
| `feq` `fne` `flt` `fle` `fgt` `fge` | 浮点数比较 |

至少有一个操作数必须是名称。比较的结果是值为 0 或 1 的 `u8`。

# 在你的编译器中使用 {#c-api}

它是只有一个函数的库：写一个文件，调用它，就得到一个二进制文件。不用一个版本一个版本地追着 LLVM 的 C++ API 跑。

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

`Sake` 文件可以用新 Carla 项目的那个，只有一行：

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

汇编代码保存在 `out/asm.s`，这是查看后端如何处理你的代码的最好方式。

# 后端 {#backends}

后端称为 extensor。每个后端都是一个带有自己代码生成器的文件夹，所以新增架构不会影响其他架构。它们共用优化器，优化器先于任何后端处理文本语言。

| Extensor | 输出 |
| --- | --- |
| `x86_64-linux`, `x86_64-windows` | PC |
| `aarch64-linux`, `aarch64-windows`, `aarch64-android` | ARM64 |
| `aarch64-darwin` | Apple Silicon，Mach-O。可从 Linux 交叉编译 |
| `avr_atmega328p` | ATmega328P |
| `xtensa_lx7` | ESP32，放在 ESP-IDF 项目中 |
| `llvm` | LLVM IR，由 `opt` 和 `llc` 编译 |

## 什么时候用 llvm 后端

它是可选的，用于 Morgana 不认识的机器：RISC-V、Cortex-M 系列等。

```shell | run
carla build -t llvm                          # for this machine
carla build -t llvm --larch:riscv64-linux    # cross compiling, static, without a libc
```

## Footer
尚未完成：在 Apple Silicon 上，C 函数的可变参数要放在栈上，所以像 `printf` 这样的 `extern` 收不到它们。Carla 的函数不受影响。

# 微控制器 {#microcontrollers}

内核和芯片是两回事，Morgana 让你任选其一：已知的芯片会给你可烧录的固件，而内核适用于任何厂商。

## 芯片

| `--larch` | 内核 | 结果 |
| --- | --- | --- |
| `stm32f103` | Cortex-M3，64 KiB 闪存，20 KiB 内存 | `firmware.elf`, `.bin`, `.hex` |
| `stm32f205` | Cortex-M3, 128 KiB, 64 KiB | `firmware.elf`, `.bin`, `.hex` |
| `stm32f405` | Cortex-M4F, 1 MiB, 128 KiB | `firmware.elf`, `.bin`, `.hex` |
| `esp32c3` | RV32IMC | `flash.bin`，用 ESP-IDF 生成 |

```shell | run
carla build -t llvm --larch:stm32f405
```

```shell
st-flash write target/llvm-stm32f405/native-bin/firmware.bin 0x08000000
```

不需要开发板也能试。QEMU 可以运行同一个文件：

```shell | run forever
qemu-system-arm -M netduinoplus2 -nographic \
    -kernel target/llvm-stm32f405/native-bin/firmware.elf
```

```output
Hello, World 100% made in Carla!
```

## 内核

| `--larch` | 用于 | 扩展 |
| --- | --- | --- |
| `armv6m` | Cortex-M0, M0+, M1 | |
| `armv7m` | Cortex-M3 | |
| `armv7em` | Cortex-M4, M7 | `+fp`, `+fpdp` |
| `armv8m.base` | Cortex-M23 | |
| `armv8m.main` | Cortex-M33, M35P, M52, M55 | `+dsp`, `+fp`, `+fpdp` |
| `riscv32imc`, `riscv32imac`... | RV32 | `i` 之后的字母：`m`、`a`、`f`、`d`、`c` |

内核会给你一个包含你代码的 `static-archive`。启动代码、链接脚本和 HAL 使用厂商的：在复位时调用 `int __carla_start()`，并提供三个函数。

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
