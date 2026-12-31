# 简介 {#introduction}

Carla 给你 C 的控制力，却没有它隐藏的部分：数据的布局、对系统的调用，以及编译时运行的内容，全都写在源码里。

它是一门多范式的系统语言，有自己的后端 Morgana。不用安装 LLVM，不用链接 libc，也没有要启动的运行时：一个 hello world 就是约 14 KiB 的静态二进制文件。

- **明确。** 语言核心没有隐式转换，也没有隐藏的内存分配。
- **一个关键字，一个含义**，不论上下文如何。
- **用元组代替结构体**，行为由 `extend` 附加。
- **编译时反射。** 类型的名称、大小和注记在你的程序里都是普通的值。
- **PC 和芯片用同一份源码。** `constexpr` 为每个目标平台选出需要的代码块。

Carla 处于 alpha 阶段：请做好会有不兼容改动的准备，并在用于正式项目之前阅读[已知限制](carla/known-limitations)。

## 从源码到程序

每一步都是一个只做一件事的独立工具，你可以查看从一步传到下一步的内容：

| 步骤 | 由谁完成 | 做什么 |
| --- | --- | --- |
| 1 | [Norn](carla/macros) | 重复和选择代码：所有以 `@define`、`@for`、`@if` 和 `@match` 开头的内容。它只看到记号，看不到类型 |
| 2 | Carla 编译器 | 读取并检查类型，用 Runa 选出 [constexpr](carla/constexpr) 的代码块，然后写出 Morgana |
| 3 | [Morgana](morgana/introduction) | 优化并写出目标平台的汇编 |
| 4 | [Sake](sake/overview) | 调用汇编器和链接器，命令写在一个你能读懂的文件里 |

错误信息会说明停在哪一步：`Norn:` 是第一步，带有你文件中某一行的 `Carla FAIL` 是第二步，`Comptime error` 是第三或第四步。

## 它没有什么

知道哪些东西不存在，可以省去一番寻找。下面每一项都是有意为之：

- **没有垃圾回收。** 用 `alloc` 申请的内存归你所有，直到你调用 `dump`。[Defer](carla/defer) 让这两者写在一起。
- **没有异常。** 错误是函数返回的值，而 [panic](carla/panic) 只用于无法继续的情况。
- **没有闭包，也没有匿名函数。** 函数地址不附带数据，所以请把数据作为参数传入。
- **没有继承。** [扩展](carla/extend)为类型添加函数，[concepts](carla/concepts) 说明类型能做什么。
- **函数之外没有变量。** 多个函数需要的东西以指针的形式从一个传到另一个，所以签名会显示函数能修改的一切。

## References
- 入门|carla/getting-started
- 源码|https://github.com/devlucasfs/carla

# 入门 {#getting-started}

四条命令，从零到一个原生二进制文件，而且项目里只有你能读懂的文件。

在 Linux 上用这条命令安装 Carla。它会从源码把所有内容编译到 `~/.carla`，如果缺少工具会告诉你：

```shell
bash <(curl -fsSL https://raw.githubusercontent.com/devlucasfs/carla/main/install.sh)
```

在 Windows 上，请使用[安装程序](https://github.com/devlucasfs/carla-windows-installer/releases)。

## 你的第一个项目

三条命令，从空文件夹到原生二进制文件：

```shell | run
mkdir hello && cd hello
carla init      # creates src/main.crl, target.eva, Sake and core/constexpr.lua
carla build     # the result goes to target/
```

一个完整的程序：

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

`@_start` 引入调用 `main` 的入口点。最后一个表达式 `0` 是退出码。

## 如何阅读示例

为了简短，其他示例省略了 `basic` 和 `stdio`（命名为 `io`）的导入以及 `main` 函数：`-- in main` 之后的行要放在 `main` 里面。这些示例的**复制**按钮会给你完整的、可以直接编译的程序。

## 每一行的作用

| 行 | 含义 |
| --- | --- |
| `const io := @import("stdio");` | 引入 `stdio` 库并命名为 `io`。名称由你决定 |
| `@_start` | 写出此目标平台的入口点。只在主文件中出现一次 |
| `int main = fn() { ... }` | 一个没有参数、返回 `int` 的函数 |
| `let language := "Carla";` | 一个变量，类型由值推断 |
| `io.printf("... %!\n", language);` | 每个 `%` 是下一个参数，不论什么类型：没有会写错的 `%d` 或 `%s` |
| `0` | 最后一个不带 `;` 的表达式就是函数的返回值 |

## 退出码

`main` 返回的就是程序的退出码，shell 或脚本会读取它。按照惯例，0 表示一切正常：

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

`main` 总是返回 `int`。`void main` 只用于开发板，因为那里没有人读取它。

## 项目的文件

| 文件 | 说明 |
| --- | --- |
| `src/main.crl` | 你的程序。其他文件放在它旁边，通过[导入](carla/imports)使用 |
| `target.eva` | 主文件、[目标平台](carla/targets)和[输出](carla/build) |
| `core/constexpr.lua` | [constexpr](carla/constexpr) 认识的名称，例如 `Linux` |
| `Sake` | 构建的命令。大多数项目从不修改它 |
| `target/` | 构建生成的内容。可以放心删除 |

程序位于 `target/<target>/native-bin/bin`，例如 `target/x86_64-linux/native-bin/bin`。

`carla init` 会在当前文件夹写入这些文件，所以请在新文件夹里运行：在已有项目的文件夹里，它会覆盖原来的文件。

## References
- target.eva|eva/project-files
- Sake|sake/overview

# 变量与常量 {#variables-and-constants}

`:=` 推断类型，`const` 在编译时就消失，所以简短的代码在运行时没有任何开销。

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

常量没有地址：每次使用都是值本身，所以它也可以作为数组的大小（`.[int; limit]`）。

常量也可以写明类型，`const limit: uint8 = 200;`，也可以放在函数里。只有常量是全局的：程序在函数之外没有变量。

`let` 和 `var` 声明的是同样的变量。两者的区别只在[绑定](carla/if)中体现，并且都可以再次赋值。参数不可以：要修改它，请复制到一个变量中。

## 没有隐式转换

字面量会适应它所用于的类型。其他任何情况都需要 `as`，所以截断在代码里总是看得见：

```carla
-- in main
let big := 300;
let small := big as ubyte;
io.printf("%\n", small);
```

```output
44
```

## 名称在哪里有效

变量从它所在的行开始有效，直到所在代码块结束。花括号之间的任何内容都是代码块：`if` 的主体、循环的主体，或单独的一对花括号，后者可以用来让名称只短暂存在。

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

内层代码块能看到外层的名称，但不能用 `let` 再次声明它们。在许多语言里，第二个 `x` 会遮住第一个，你想对其中一个做的修改就会落到另一个上：

```carla | fails
-- in main
let x := 1;
if x == 1 { let x := 2; io.printf("%\n", x); }
```

```output
x is already known
```

如果确实想把同一个名称用于另一个值，例如第二个 `err`，可以使用[绑定中的 var](carla/if)。

## 常量可以是什么

`const` 的值必须在编译时已知：字面量，或字面量与其他常量之间的计算。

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

常量的类型是一个承诺，在声明处就会检查，而不是在使用处：

```carla | fails
const limit: uint8 = 300;

-- in main
io.printf("%\n", limit);
```

```output
the value 300 doesn't fit in `uint8` (compile-time overflow)
```

## 会检查什么

赋值必须与变量的类型一致。错误信息会写出这两种类型：

```carla | fails
-- in main
let count := 5;
count = 2.5;
```

```output
can't assign a `float64` to `count`, which is a `int` (no implicit conversion; use `as`)
```

两个变量之间的运算也一样：`int` 加 `int32` 是错误，尽管两者都是整数。用 `as` 选择结果的类型：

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
用 `.( )` 给表达式分组。`as` 会读取整个类型，所以要写 `.(x as int) * 2`：不分组的话，`int *` 会被读成指针类型。

# 字面量与文本 {#literals}

写什么就是什么：数字在有类型之前保留全部数位，并排的两段文本是一段，在编译时连接。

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

| 字面量 | 类型 |
| --- | --- |
| `12`, `0xFF`, `0o17`, `0b1010_0101` | `int`，或它所用于的类型。`_` 用来分隔带前缀的数字的数位 |
| 64 位放不下的数字 | 能容纳它的最小宽整数 |
| `1.5`, `.5`, `1e3`, `1.5e-3` | `float64`，或它所用于的类型 |
| `true`, `false` | `bool` |
| `"text"` | `c_strz` |
| `nil`, `nullptr` | 地址 0，一个可与任何指针比较的 `generic_ptr` |

转义有 `\n`、`\r`、`\t`、`\0`、`\\`、`\"` 和 `\xNN`。没有字符字面量：`"a"[0]` 就是一个字符。

## 注释

`--` 开始一条直到行尾的注释。紧贴在名称后面并跟着 `;` 时，它是自减：

```carla
-- in main
let x := 5;  -- a comment
x--;         -- a decrement, and a comment
io.printf("%\n", x);
```

```output
4
```

## 文本就是它的字节加上一个零

`c_strz` 是第一个字节的地址，文本在第一个为 0 的字节处结束，与 C 相同。字节采用 UTF-8，所以一个带重音的字母占两个字节。下标得到一个字节，`printf` 会把它写成数字：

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

想不计数就得到长度，或者要搜索、截取和比较，请把它转换为 [string](stdlib/strings)。

两个 `c_strz` 之间的 `==` 比较的是**地址**，而不是字母。同一程序中两个相同的字面量地址相同，所以看起来可能没问题，直到其中一个来自文件：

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

## 长文本

没有多行字面量。并排的文本会合为一段，它们可以写在文件的不同行：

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

## 数字何时得到类型

字面量采用它所在位置的类型，放不下就是错误，绝不截断。在两种位置，不超过 64 位的整数已经是 `int`，需要写 `as`：

| 位置 | 只写 `5` 够吗？ |
| --- | --- |
| `const size: uint8 = 5;` | 够 |
| 赋值：`size = 5;`、`size += 5;` | 够 |
| 与变量的运算：`size + 5`、`size == 5` | 够 |
| 参数：`f(5)` | 够 |
| 声明浮点数或超过 64 位的数：`float x = 2.5;`、`int128 y = 5;` | 够 |
| 声明其他整数 | 不够：`let size := 5 as uint8;` |
| 函数的返回值 | 不够：`return 5 as uint8;` |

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

# 运算符 {#operators}

与 C 的相同，但没有那些意外：比较得到 `bool`，位运算符的优先级高于比较，而 `a < b < c` 这样的连写是错误，而不是 bug。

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

优先级从低到高：

| 运算符 | 用途 |
| --- | --- |
| `\|\|` | 或；只有需要时才运行右边 |
| `&&` | 与；同上 |
| `==` `!=` `<` `<=` `>` `>=` | 比较，得到 `bool`，不能连写 |
| `\|` | 按位或 |
| `^` | 按位异或。`x ^ -1` 反转所有位：没有 `~` |
| `&` | 按位与 |
| `<<` `>>` | 移位；`>>` 保留有符号数的符号 |
| `+` `-` | 加法和减法 |
| `*` `/` `%` | 乘法、除法和余数。整数之间的除法会截断 |
| `as` | 转换为某个类型 |
| `-x` `!x` `&x` `&&x` | 取负、非、地址、临时值的地址 |
| `x.*` `x->0` `x[i]` `x.f()` `x::f()` | 访问 |

## 赋值

`=`、`+=`、`-=`、`*=`、`/=`、`%=`、`&=`、`|=`、`^=`、`<<=`、`>>=`、`++` 和 `--` 是语句而不是值，所以 `=` 永远不会藏在条件里。

可以只为了函数的作用而调用它。如果它返回的值没有人使用，编译器会给出警告，`_ =` 表示这是有意的：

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

`syscall!`、`atomic!` 以及 `@setfield` 等内建不会给出警告。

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

## 整数会回绕

超过上限的整数会回到另一端，在每个目标平台、每个优化级别都是如此。它不是错误，也不是未定义行为，而在 C 中有符号数是未定义的：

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

如果上限很重要，请在相加之前比较，或用更大的类型计算后再查看结果。

## 除法

整数之间的结果会丢掉小数部分，也就是向零取整，余数的符号与第一个数相同。`>>` 对负数不同：它向下取整。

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

要判断一个数是否为奇数，请与零比较，`n % 2 != 0`：用 `== 1` 会漏掉负数。

整数除以零会使程序停止：处理器拒绝执行，也没有提示信息。如果用的是字面量，则无法编译。浮点数遵循 IEEE 754，会继续运行：

```carla
-- in main
let zero := 0.0;
io.printf("% %\n", 1.0 / zero, zero / zero);
```

```output
inf nan
```

## 浮点数与相等

浮点数保存的是能容纳的最接近的数，所以纸面上结果相同的两个计算可能并不相等。请比较差值：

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

## 只运行需要的部分

只有左边无法决定结果时，才会运行 `&&` 和 `||` 的右边。这是有保证的，所以一个检查可以保护它后面的内容，例如 `p != nil && p.* > 0`：

```carla
bool say = fn(c_strz name, bool answer) { io.printf("% ", name); answer }

-- in main
if say("a", false) && say("b", true) { io.print("never "); }
if say("c", true) || say("d", true) { io.println("done"); }
```

```output
a c done
```

## 比较不能连写

在 C 中，`0 < a < 3` 是用 0 或 1 与 3 比较，结果总为真。在这里它无法编译：

```carla | fails
-- in main
let a := 1;
if 0 < a < 3 { io.println("between"); }
```

```output
comparison operators can't be chained (use `a < b && b < c`)
```

## Footer
`.( )` 用于分组。普通括号只用于调用和参数，所以分组不会与它们混淆。

# 类型 {#types}

数字的宽度是它名称的一部分，从 8 位到 2048 位，所以同样的代码在每台机器上含义都相同。

| 类型 | 含义 |
| --- | --- |
| `int`, `uint` | 与目标平台字长相同的整数 |
| `int8` `byte` `ibyte`, `uint8` `ubyte` `char` | 8 位 |
| `int16` `short` `ishort`, `uint16` `ushort` | 16 位 |
| `int32` `word` `iword`, `uint32` `uword` | 32 位 |
| `int64` `long` `ilong`, `uint64` `ulong` | 64 位 |
| `int128` 到 `int2048`，`uint128` 到 `uint2048` | 宽整数，在目标平台支持的情况下 |
| `float16` `half`, `float32` `float`, `float64` `double` | IEEE 754 浮点数 |
| `float128` 到 `float1024` | 具有 34、71、147 和 300 位数字的浮点数 |
| `bool` | `true` / `false` |
| `T*`, `generic_ptr`, `fn_ref` | 带类型的指针、不带类型的指针、函数地址 |
| `c_strz` | 以零结尾的文本，即 `"..."` 的类型 |
| `string`, `heap_string` | 长度和指针，来自 `basic` |

```carla
-- in main
let third := 1.0 / 3.0;
let small := third as float;
io.printf("% % %\n", third, small, .(third * 10.0) as int);
```

```output
0.3333333333333333 0.33333334 3
```

浮点数打印时使用能还原出同一个数的最少数位。

## 范围

| 类型 | 从 | 到 |
| --- | --- | --- |
| `int8` | -128 | 127 |
| `uint8` | 0 | 255 |
| `int16` | -32768 | 32767 |
| `uint16` | 0 | 65535 |
| `int32` | -2147483648 | 2147483647 |
| `uint32` | 0 | 4294967295 |
| `int64` | -9223372036854775808 | 9223372036854775807 |
| `uint64` | 0 | 18446744073709551615 |
| `float32` | 16777216 以内的整数精确 | 约 7 位数字 |
| `float64` | 9007199254740992 以内的整数精确 | 约 16 位数字 |

`int` 在 PC 和手机上是 64 位，在 ESP32 和 STM32 上是 32 位，在 Arduino Uno 上是 16 位。如果一个数在所有平台上都必须相同，例如文件或网络中的数，请写明大小：`int32`、`uint8`。

`byte` 带符号。处理文件的字节时，如果其中某个可能超过 127，应该用 `uint8` 或 `char`。

## 每种转换的作用

`as` 在运行时永远不会失败。值得知道它会给出什么：

| 从 | 到 | 结果 |
| --- | --- | --- |
| 整数 | 更小的整数 | 保留低位：`300 as uint8` 是 44 |
| 整数 | 更大的整数 | 同一个数。如果新类型带符号，负数仍为负 |
| 有符号 | 同样大小的无符号 | 同样的位：-1 是最大的数 |
| 浮点数 | 整数 | 去掉小数部分，向零取整 |
| 整数 | 浮点数 | 能容纳的最接近的数 |
| `bool` | 整数 | 0 或 1 |
| 指针 | `int`、`uint` 或 64 位整数 | 地址，也可以转回来 |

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

字面量不同：编译器知道它的值，所以放不下就是错误，而不是截断。

```carla | fails
-- in main
io.printf("%\n", -1 as uint8);
```

```output
the value -1 doesn't fit in `uint8` (compile-time overflow)
```

从数字到 `bool`，请比较而不要转换：写 `n != 0`。`n as bool` 会原样保留数字，里面是 5 的 `bool` 在 `if` 中为真，但用 `==` 与 `true` 比较时却不相等。

# 类型名称 {#using}

`using` 给类型起一个名称，而这个名称本身就是一个类型：`Id` 不会意外存进 `Price`。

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

从一个类型转到它的另一个名称需要 `as`，两者布局相同时没有任何开销。`sizeof(T)` 是 `@sizeof` 的简写。

## 类型中的类型

`extend` 里的 `using` 属于该类型，用点来读取：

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

`ns_using` 与 `using` 作用相同。

## 名称在哪里保护你

变量、赋值和 `return` 要求名称完全一致，只有 `as` 能从一个转到另一个：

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

调用的参数目前还没有同样严格的检查：`Id` 可以传入接收 `Price` 的函数。这是[已知限制](carla/known-limitations)之一。

## 数字保留它的运算符

数字的名称能做数字能做的一切，结果也保留该名称：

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

## 文件中的顺序

函数可以在写出之前使用，类型不行：`using` 要放在第一个提到它的函数上方。如果两个文件需要相同的类型，请放在第三个文件里，由两者[导入](carla/imports)。

# 宽数字 {#wide-numbers}

在 Carla 中，最多 2048 位的整数就是普通数字。在 C 中，你得引入 GMP 这样的库，并放弃运算符。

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

每个目标平台都有自己的上限：x86_64 和 LLVM 可达 2048 位，AVR 和 Xtensa 为 64 位。目标平台没有的类型是编译错误，绝不会得到错误的结果。

## 一个需要它们的例子

20 的阶乘是 64 位能容纳的最后一个。用 `uint256` 可以算到 57 的阶乘，而代码不用改：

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

## 降到常用大小

`as` 保留低位，与其他整数一样。要取得其他部分，请先移位：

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

它们在自己的上限处回绕，可以传给函数和从函数返回，可以放在元组和数组中，打印时显示全部数位。只有 C 函数不能接收它们。

## Footer
整数是原生代码（`adc`、`mul` 链，SSE2 复制）。宽浮点数是 `wide` 库的函数，比 `float64` 慢得多。不使用这些数字的程序不会带上它们。

# 函数 {#functions}

函数与其他声明一样，只是值为 `fn`。学会一种形式，就能用在顶层、`extend` 里和命名空间里。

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

相同类型的参数可以共用类型，`fn(int w, h)`。用 `return` 提前返回：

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

## 多个值

函数以元组的形式返回多个值。不需要输出指针，也不用专门为返回值定义结构体：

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

## 没有返回值

`void` 函数会自行结束。`return;` 可以提前离开，`_` 是隐式形式：代码块的最后一项，不带 `;`。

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

`void f = fn() -> _;` 是一个什么也不做的函数。

## 参数

参数是传入值的名称，不能赋值。要修改它，请复制到变量中：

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

数字、元组和指针按值传递：函数得到自己的副本，对它的修改在外面看不到。要修改调用者的东西，请接收指针。调用处的 `&` 会让读代码的人看到这一点：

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

以 `_` 开头的名称表示该参数不会使用，例如 `fn(int _unused)`。

## 函数的结尾

最后一个不带 `;` 的表达式就是返回值。如果结尾是 `if` 或 `switch`，返回值就是所运行分支的值。在那里加上 `;` 会使它成为语句，值就丢失了。

每条返回路径都应该给出一个值。如果某条没有，函数会给出**零**，而且没有错误：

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

而类型不对的值则无法编译：

```carla | fails
int answer = fn() { "42" }

-- in main
io.printf("%\n", answer());
```

```output
You can't return a c_strz, because the expected type is int
```

## 调用自己

函数可以调用自己，也可以调用写在它后面的函数。每次调用都有自己的变量：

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
- 把函数传给另一个函数|carla/fn-ref
- 使用 C 的函数|carla/unfold

# If 与 else {#if}

`if` 可以是语句、值，或带条件的绑定，所以结果和对它的检查可以放在一起。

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

条件必须是 `bool`：写 `x != 0`，不要写 `x`。这样，C 的一整类 bug 在这里都无法编译。

## 不用代码块

主体只有一条语句时，`:` 可以代替花括号。在 `else` 中它是可选的：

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

## 作为值

带 `else` 的 `if` 是表达式，可以放在任何能放表达式的地方。只有被选中的分支会运行。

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

两个分支的值类型必须相同。字面量采用另一分支的类型，`nullptr` 采用另一个指针的类型。行内 `else` 的值会尽可能向后延伸，所以要在计算中间使用时，请用 `.( )` 把 `if` 分组。

## 带绑定

`let` 把名称限制在 `if` 内；`var` 让名称留在外层作用域；`_` 忽略一个值。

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

## 再次使用同一个名称

`var` 可以使用函数中任何其他变量的名称，类型不同也可以。像 `err` 这样的名称不用在末尾加数字。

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

- **它是另一个变量。** 指向旧变量的指针仍然指向旧变量；在内层代码块中，代码块结束时旧变量会恢复。
- **旧变量的 `defer`**，如果在同一代码块中，会在新变量得到值之后立即运行，且只运行一次。在 `while var` 或 `for var` 中，则等到代码块结束。
- **它会给出警告，** 说明之前和之后的类型。文件开头的 `unsafe!;` 会在该文件中关闭警告，`fn() unsafe! { ... }` 则在一个函数中关闭。它不会关闭别的任何东西。

`let` 永远不能使用正在使用的名称。

## 与 nopanic! 一起使用

`unsafe!`、[nopanic!](carla/panic) 和 [volatile!](carla/volatile) 写在参数之后，顺序不限，每个只写一次：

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

`nopanic!` 会阻止 panic，所以第二次调用得到零。`unsafe!` 只关闭警告：生成的代码完全相同。

## 只接受 bool

数字、指针或文本都不是条件。错误信息会告诉你该写什么：

```carla | fails
-- in main
let left := 3;
if left { io.println("some"); }
```

```output
must be `bool`, found `int` (compare explicitly, e.g. `x != 0`)
```

条件外面不需要括号，要对其中一部分分组请用 `.( )`：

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

## 提前返回

为每种可能出错的情况写一个带 `return` 的 `if`，函数其余部分就不会一层层向右缩进：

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
`if var ...; false {}` 是把元组解构到当前作用域的惯用写法。

# Switch {#switch}

case 永远不会落入下一个，一个分支可以匹配多个值，`where` 可以添加守卫：C 中忘写 `break` 的问题不会发生。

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

| 形式 | 匹配 |
| --- | --- |
| `case 1:` | 一个值。字面量采用 `switch` 中内容的类型，例如 `char` |
| `case 1, 2, 3:` | 其中任意一个值 |
| `case 1, 2 where cond:` | 其中一个值，并且守卫也为真 |
| `case let x:` | 任何内容，值绑定到 `x` |
| `case let x where cond:` | 任何通过守卫的内容 |
| `default:` | 剩下的一切 |

## 作为值和作为语句

在函数结尾，或在 `return` 之后，整个 `switch` 是一个值，每个分支是一个表达式。在其他地方，每个分支是一条语句，带有自己的 `;` 或花括号：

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

带花括号的分支可以有自己的变量，最后一个表达式就是它的值：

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

## 顺序很重要

分支从上往下读取，第一个匹配的获胜。过于宽泛的守卫会遮住它后面的内容：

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

## 没有 default

如果没有匹配，又没有 `default`，语句什么也不做，而值为**零**，与没有 `return` 的函数一样。只有当各个 case 已涵盖所有可能时才省略 `default`，例如你自己定义的枚举：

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

## 可以放什么

整数、`char`、`bool`、浮点数、枚举和 `c_strz`。文本按地址比较，所以对 `c_strz` 使用 `switch` 只适合你自己程序中的字面量。对来自外部的文本，请在 `if` 中用 [string](stdlib/strings) 比较。

`switch` 里的 `break` 和 `continue` 属于外面的循环，因为分支会自行结束：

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

# 枚举 {#enum}

取值为少数几个名称之一的值。在机器中它是一个数字，而在你的代码中，它不会意外变成别的东西。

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

第一个名称是 0，没有写数字的是前一个加 1。`.even` 采用所在位置的类型：参数、`return`、比较、`case`。如果没有任何东西说明类型，例如 `let p := .even;`，请写 `Parity.even`。

数字不是 `Parity`，反过来也不是：用 `as` 在两者之间转换。如果值放得下，它在内存中是 `uint8`，`enum[16] { ... }` 则可指定其他大小。

## 自己的函数

借助 [extend](carla/extend)，枚举能做的事就和它放在一起：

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

名称是有顺序的，所以 `<` 和 `>` 也能用：`level > .low`。

## 把名称变成文本

在程序中，枚举只是它的数字，`printf` 写出的也是数字。要得到名称，请用 [@for](carla/norn-control) 把列表重复一次：`$n` 是名称，`#$n` 是它的文本。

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

## 无法编译的情况

数字不是名称，两个名称不能有相同的值，不在列表中的名称会在你写它的那一行报错：

```carla | fails
using Level = enum { low = 1, mid = 1 };

-- in main
io.println("never here");
```

```output
`mid` and `low` of this `enum` have the same value
```

## Footer
`as` 不会检查数字是否有对应的名称，硬件也可能给出没有名称的数字：对它使用的 `switch` 应该有 `default`。

## References
- 带字段的寄存器|carla/register-types

# 循环 {#loops}

用范围计数，用 `while let` 一直读到结束，需要时也有 C 的形式。它们编译出的机器码与手写循环相同。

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

`for ;; { ... }` 永远不会自行结束。C 的形式也可以带绑定，为每个值起一个名称：

```carla
|int, int| limits = fn() { 1, 5 }

-- in main
for let low, high := limits(); low < high; low++ { io.printf("% ", low); }
```

```output
1 2 3 4
```

## While

`while` 在每一轮之前检查条件，所以主体可能一次都不运行。带绑定时，每一轮都会重新运行表达式：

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

主体在检查之前运行，所以至少运行一次。末尾的 `;` 是必需的。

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

`break` 和 `continue` 在每种循环中都能用，所有循环也都接受 `:` 形式。

## 范围是如何工作的

两端只在第一轮之前计算一次，终点可以是任何表达式。起点在终点之后的范围一轮也没有：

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

范围变量的类型就是两端的类型，所以 count 为 `ulong` 时，`for let i : 0..count` 给出 `ulong`，不用 `as` 就能作下标。它只在循环内存在：要知道循环停在哪里，请把数字存到事先声明的变量中。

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

它只会逐一递增。要递减或按步长前进，请使用 C 的形式：

```carla
-- in main
for int i = 3; i > 0; i-- { io.printf("%... ", i); }
io.println("go");
```

```output
3... 2... 1... go
```

## 跳出循环

`break` 结束所在的循环，`continue` 进入下一轮；在 C 的形式中，步进仍会运行。没有标签，所以要一次离开两层循环，请把它们放进函数并使用 `return`：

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

# 值代码块 {#value-blocks}

变量可以由它自己的代码块计算出来。临时名称留在里面，外面的函数就保持易读。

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

## 形式

先写类型，然后是 `->`，然后是语句，最后一个表达式就是值。右花括号之后要写 `;`，因为整体是一个声明。代码块能看到周围的变量，它声明的内容随它一起结束。

它适合需要循环才能得到的值，在其他语言里，这种值会是一个一直可以被修改的变量：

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

代码块中的 `return` 会离开整个**函数**，而不只是代码块：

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

它只能用在声明中。作为参数时，请在调用之前给它起一个名称。

# Defer {#defer}

把清理写在分配旁边。`defer` 会在函数结束时运行一次调用，不论走的是哪个 `return`，并且最后写的最先运行。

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

一个更实用的例子，用于内存：

```carla
-- in main
let text := io.sprintf("% + % = %", 2, 3, 2 + 3);
defer text.deinit();
io.println(text);
```

```output
2 + 3 = 5
```

在 `if` 或循环的主体中，它在该主体结束时运行。

## 何时运行

先计算 `return` 的值，然后运行各个 `defer`，最后函数给出该值。所以 `defer` 可以释放用来得到该值的东西：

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

只有程序经过的才算数。`defer` 上方的 `return` 会不带它就离开：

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

## 它保存什么

它保存的是调用，而不是值：参数在**它运行时**才读取。在 `defer` 之后改变过的变量，那时是新的值：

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

对于增长后地址改变的缓冲区，这正是你想要的。如果想保留现在的值，请把它复制到没有人会修改的变量中。

## 在循环中

它在每一轮结束时运行，所以在循环中打开的文件会在下一个之前关闭：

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

循环内的 `return` 也会运行它。**`break` 和 `continue` 目前不会**：在它们结束的那一轮，主体的 `defer` 会被跳过。如果这很重要，请把主体放进函数，并用 `return` 离开该轮：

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

## 后面可以写什么

一次调用，或者在它给出你不需要的值时写 `_ = call();`。如果要做多件事，请写一个函数，或写多个 `defer`。因 [panic](carla/panic) 而结束的程序不会运行它们，除非途中有 `nopanic!`。

# Panic {#panic}

用于无法继续的情况：没有意义的下标、不该存在的状态。`panic!` 写出原因和位置，并以代码 101 结束程序。对于调用者能处理的错误，请[把它返回](stdlib/errors)。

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

信息写到标准错误，带有文件、行和列：

```text
panic at src/main.crl:5:19: percent of nothing
```

## 永不 panic 的函数

`nopanic!` 函数总会返回。如果它 panic，或它调用的任何东西 panic，途中的 `defer` 会运行，然后它返回零：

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

这是在编译时完成的，方法是为可能 panic 的函数生成第二个版本。没有展开表，在微控制器上也能用，没有 `nopanic!` 的程序不付出任何代价。

这个零并不能说明是发生了 panic，还是答案确实为 0。如果这很重要，请返回 `|T, bool|`，在正常路径上给出 `true`。

## 结束之前

名为 `on_panic` 的函数会收到原因和位置：

```carla
void on_panic = fn(c_strz why, c_strz place) { io.printf("saving everything: %\n", why); }

-- in main
panic!("no more memory");
```

```output
saving everything: no more memory
[exit 101]
```

## 在开发板上

| 开发板 | 会发生什么 |
| --- | --- |
| ESP32 | 写出信息并重启 |
| STM32 | 把信息写到串口并停在那里 |
| Arduino Uno | 停在那里，关闭中断且没有信息。用 `on_panic` 写出信息 |

## 用 panic 还是错误？

| 情况 | 使用 |
| --- | --- |
| 程序编写者的失误：超出列表的下标、不可能存在的状态 | `panic!` |
| 正常情况下也可能发生的事：文件不存在、文本不是数字 | [返回错误](stdlib/errors) |

语言不检查的东西也不会 panic。超出数组的下标和通过 `nil` 的读取，Carla 都看不到：系统会停止程序，或者程序读到不属于你的内容。如果数字来自外部，请事先检查：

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

原因可以是任何 `c_strz`，也可以是保存在变量中的。

## Footer
已经编译好的库中的 panic 无法阻止。在 `nopanic!` 中通过地址调用的函数也必须是 `nopanic!`，编译器会提示这一点。

# 元组 {#tuples}

Carla 没有 `struct` 或 `union`。元组按声明顺序组合数据，布局可以预测，也可以测量。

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

`p->0` 是指向成员 0 的指针，`p->0.*` 是成员本身，可读可写。类型不需要名称：`|int, bool| { 12, false }`。

## 读写成员

`->` 需要指针，所以对变量要先取地址。`p->1` 是成员的地址，`p->1.*` 是成员本身：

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

第二种形式把元组展开为新变量，它们是副本。有了[注记](carla/notes)，成员就有名称，`@destruct` 可以一次给出全部。

没有指针就无法编译：

```carla | fails
using Player = |c_strz, int|;

-- in main
let ana := Player { "Ana", 10 };
io.printf("%\n", ana->1.*);
```

```output
`->` needs a pointer to a tuple, found `Player`
```

## 副本是另一个元组

`let b := a;`、参数、`return` 和 `p.*` 都会复制所有成员。对副本的修改不会影响原来的：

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

只复制成员。如果其中一个是指针，两个元组会指向同一处。

## 元组中的元组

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

`io.printf("%:#\n", edge)` 可以写出任何元组及其全部内容，这是查看元组最快的方式：请看 [stdio](stdlib/stdio)。

## 它在内存中的样子

成员按你书写的顺序排列，每个都位于其类型可用的地址上，与 C 的结构体相同。顺序会改变大小：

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

从最大的成员到最小的成员排列，中间就没有空隙。编译器从不替你改变顺序，所以元组可以是文件头或 C 的结构体。

## 只有一个成员

`return` 需要逗号，以表明它是元组：`return value,;`。用名称构建时没有特别之处：`Meters { 5 }`。

## References
- 给成员命名|carla/notes
- 给它添加函数|carla/extend

# 数组 {#arrays}

数组就在你声明它的地方，大小是类型的一部分。`{::}` 只预留空间，适合反正要填充的缓冲区。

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

## 数组的数组

内层花括号不用重复类型。`.[T; N]*` 是指向数组的指针：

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

字面量下标会被检查：`list[5]` 无法编译。只有运行时才知道的下标则不检查。

## 遍历数组

程序运行时，数组不知道自己的大小，因为大小在类型里。用常量可以让两者保持一致：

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

`&sales as int*` 是把数组传给函数的常用方式：第一个元素的地址，以及元素数量。这个函数适用于任何大小，也适用于中间的一段：`total(&sales as int* + 1, 2)`。

## 初始值

每个位置都需要一个值：多了或少了都是错误。要让它们全部相同，或由计算得到，请用 [@for](carla/norn-control) 重复；要全部为零，可以用 `@zero`：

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

`{::}` 不会填零：里面是内存原来的内容。读取某个位置之前请先写入。

## 复制

`let b := a;` 会复制所有元素，`a = b;` 也一样：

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

函数接收的是指针，`.[int; 2]*` 或 `int*`，而不是数组本身。

## 元组数组与文本数组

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

## 行与列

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

各行在内存中依次排列，所以在内层循环中遍历列是最快的方式。需要会增长的列表时，请用 [containers](stdlib/containers) 的 `VEC`。

# 指针与内存 {#pointers}

通过指针读取写作 `p.*`，放在名称之后，所以连续的访问从左往右读，而不是从里往外读。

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

对指针做加法时按元素计数，与 C 相同，`p[i]` 就是 `.(p + i).*`：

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

`generic_ptr` 是没有类型的指针：读取之前用 `as` 给它一个类型。

## 堆

`alloc(size)` 给出已清零的内存，`dump(ptr)` 归还它。在 Linux 上它们是直接的系统调用，不经过 libc：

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

## 各种写法

| 写法 | 结果 |
| --- | --- |
| `&x` | 变量 `x` 的地址，类型为 `T*` |
| `&&value` | 没有名称的值的地址，保留到函数结束 |
| `p.*` | 那里的内容，可读可写 |
| `p[i]` | 它之后的第 `i` 个元素 |
| `p + n`, `p - n`, `p += n` | 往后或往前 `n` 个元素的地址 |
| `p->n` | 元组第 `n` 个成员的地址 |
| `p as U*` | 同一个地址，看作另一种类型 |
| `p as int` | 以数字表示的地址 |

## 修改别人的东西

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

## 遍历列表

`+=` 移动指针，`!=` 判断它是否到达末尾。指针没有 `++`，两个指针也不能相减：要得到距离，请使用它们的数值。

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

## 查看字节

转换为 `uint8*` 可以看到值是如何保存的。在 PC 上，最低字节在最前：

```carla
-- in main
let color := 0x01020304 as uint32;
let bytes := &color as uint8*;
io.printf("% % % %\n", bytes[0], bytes[1], bytes[2], bytes[3]);
```

```output
4 3 2 1
```

## 没有类型

```carla | fails
-- in main
let x := 5;
let anything := &x as generic_ptr;
io.printf("%\n", anything.*);
```

```output
cannot dereference `generic_ptr`: it is an untyped pointer (cast it first, e.g. `as T*`)
```

## 容纳多个元素

大小以字节为单位：元素数量乘以单个元素的大小。`alloc` 给出的内容全部为零：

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

每次 `alloc` 至少向系统申请一页，在 Linux 上是 4096 字节，所以它适合大块内存，而不是单个数字。对于许多小对象，可以用 [arena 等分配器](stdlib/allocators)，列表则用 [containers](stdlib/containers)。

## 编译器看不到的问题

这些都能编译，出现奇怪现象时应该检查它们：

- **已结束的变量的地址。** `fn() { let x := 1; &x }` 给出的地址会被下一次调用覆盖。请返回值，或让调用者提供位置。
- **通过 `nil` 读取。** 程序会因系统信号而停止，而且没有行号。请先与 `nil` 比较。
- **在 `dump` 之后使用内存**，或调用 `dump` 两次。请紧跟在 `alloc` 之后把 `dump` 写进 `defer`。
- **越过末尾。** 没有人检查 `p[i]`。

# 扩展 {#extend}

`extend` 可以给任何类型添加方法，包括 `int`。你享有对象的便利，而数据仍是普通元组，没有虚表，也没有隐藏字段。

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

## 任意长度的数组

里面可以使用 `N`：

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

## self 是什么

`self` 是指向值的指针，所以 `self.*` 是值，`self->0.*` 是元组的第一个成员。因此方法可以修改它。方法用 `self.*.name()` 调用另一个方法：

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

如果你有指针，请在点之前先取得值：`p.*.up()`。`p.up()` 会是指针类型的方法，指针类型也可以有自己的 `extend`。

## 点与双冒号

| 写法 | 用于 |
| --- | --- |
| `x.f()` | 变量：方法得到它的地址，可以修改它 |
| `value::f()` | 字面量，或函数给出的值：在这次调用中它保存在一个隐藏变量里 |
| `T.f(...)` | 没有 `self`、属于该类型的函数 |
| `T.f(&x)` | 以普通函数形式书写的方法 |

```carla | fails
extend int { int twice = fn(self) { self.* * 2 } }

-- in main
let y := 21.twice();
```

```output
cannot take a reference to a temporary value of type `int` to use as `self` with `.`; call it with `::`
```

## 不属于你的类型

`extend` 可用于语言自身的类型和任何库的类型。文本可以数出自己的字母，列表可以给自己求和：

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

一个类型可以在多个文件中有多个 `extend`，也可以有名称相同而参数不同的方法。值不会增加任何东西：不论有零个还是五十个，`@sizeof` 都一样。

# Concepts {#concepts}

concept 说明一个类型必须能做什么。函数用 `<T: Concept>` 为类型命名一次，该 concept 就在整个函数中有效。编译器在调用处检查，所以错误是关于你的类型的，而不是别人模板的第 40 行。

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

`where` 之后的名称是方法，括号里是返回的类型，后面是接收的参数。类型可以是任意大小，包括元组。

## 为类型扩展 concept

`extend Shape for Box { }` 是一个同时作出承诺的 [extend](carla/extend)：`Shape` 要求的一切都必须存在，类型正确，而且没有多余的东西。普通的 `extend Box { }` 只要有同样的方法，也足以成为 `Shape`，但直到第一次调用才会检查。

```carla | fails
concept Shape = T where (int) T.area();

extend Shape for int { int size = fn(self) { self.* } }

-- in main
io.println("never here");
```

```output
`.size` isn't of `Shape`: put it in an `extend int`
```

## 多个 concept

`+` 可以组合 concept，用在函数、`extend` 和自定义的 concept 中：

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

concept 也可以写在参数旁边，如 `both` 中那样。只写在其中一个参数上，对该函数中的每个 `T` 都有效。

## 没有要求，或只是标记

`concept Any = T where _;` 没有任何要求，所以每个类型都满足。没有 `where` 的 concept 是标记，类似 Rust 的 `Send` 和 `Sync`：只有为它写了 `extend` 的类型才满足，即使内容为空。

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

## 编译器何时检查什么

在函数声明处检查函数体：对 `T` 只能使用 concept 承诺过的内容。在每次调用处检查传入的类型。错误信息包含函数名、类型以及缺少的内容：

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

任何人写的 `extend` 都算数，包括不是你写的库，也包括语言自身的类型。所以带 concept 的函数能用于编写它时还不存在的类型。

## Footer
`&&` 写在 `where` 的方法之间，`+` 写在 concept 之间。

## References
- 函数内部发生了什么|carla/generics
- 已有的 concept|stdlib/concepts

# 一个函数用于所有类型 {#generics}

带有 `<T: Concept>` 的函数只编译一次，不论有哪些类型调用它。调用者会传入一张隐藏的表，包含 `T` 的大小和方法地址，所以十种类型不会使程序变大十倍。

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

`T` 由参数得出，所以至少有一个参数必须提到它。没有 `as` 的数字采用其他参数的类型。

## 能对 T 做什么

在函数内部，没有人知道 `T` 是什么类型。你可以复制它、返回它、存入变量、遍历 `T*`、求 `@sizeof(T)`、调用其 concept 的方法，以及把它传给要求相同或更少的另一个函数。需要类型本身的操作则是错误：

```carla | fails
concept Any = T where _;
bool less = fn<T: Any>(T a, b) { a < b }

-- in main
io.printf("%\n", less(1, 2));
```

```output
operator Lt doesn't apply to `T`: inside of the function only the methods of its concepts are known (e.g. `a.compare(b) < 0`, with `T: Ordered`)
```

对 `T` 使用 `printf`、像 `0 as T` 这样的转换、`@typename(T)`，以及内含 `T` 的元组或数组也一样。请要求一个能完成它的方法：[concepts](stdlib/concepts) 中的 `Summed` 有 `zero` 和 `plus`。

## 开销

每个方法通过表调用一次，约一到两纳秒。在文本排序中看不出来，在只做数字加法的循环中则看得出来。如果这很重要，请为该类型写专门的函数，或用 [@for](carla/norn-control) 重复：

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

## 地址

在拥有 `T` 的函数内部，`::name<T>` 是另一个函数的地址。通过地址调用不会附加隐藏的表，所以请先用 `@vtable(T)` 传入它：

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

这张表的存活时间与带来它的调用相同：不要保存它的地址。

## 任意内容的列表

有了 `T*` 和下标，一个函数就能处理文本列表、数字列表和元组列表：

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

在一次调用中，同一个 `T` 的所有参数类型必须相同：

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
方法不能有自己的类型参数：请把它写成函数。如果整个类型都随 `T` 变化，请使用[宏](carla/macros)，就像 [containers](stdlib/containers) 的 `VEC` 和 `MAP` 那样。

## References
- 说明 `T` 必须能做什么|carla/concepts
- 函数地址|carla/fn-ref

# 重载 {#overloads}

参数不同的函数可以共用一个名称，所以调用者不用记住 `show_int` 和 `show_text`。选择在编译时完成。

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

## 如何选择

首先看参数数量，然后看参数类型，类型必须完全一致。`extend` 的方法也可以重载：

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

返回什么不算在内：只有返回值不同的两个函数等于同一个函数写了两次，这是错误。

带有 [concept](carla/generics) 的函数可以与普通函数同名。写明确切类型的普通函数优先：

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

## 无法选择时

字面量适合多种类型。如果有多种形式都接受它，请用 `as` 说明是哪一种：

```carla | fails
void show = fn(uint8 _n) { io.println("small"); }
void show = fn(int64 _n) { io.println("big"); }

-- in main
show(5);
```

```output
the call `show(int)` is ambiguous (use `as` to choose). Candidates:
```

如果没有任何形式接受，错误信息会列出所有存在的形式：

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
请把各种形式写在同一文件中第一个调用它们的函数之前。写在它们上方的调用可能以 `Function show__ov_... not found` 结束，这是编译器的 bug。重载名称的地址 `::show` 也不存在：请使用有自己名称的函数。

# 可变参数函数 {#variadics}

函数知道收到了多少个参数，使用 `dyn` 时还知道每个参数的类型。C 的 `va_arg` 两者都不知道。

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

`[]T` 接受任意数量的 `T`。`[]dyn` 接受任意类型的值，并带有类型名称。没有起名时，参数名为 `varargs`。

## 前面带固定参数

可变参数总是最后一个。它前面的参数在每次调用中都是必需的：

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

这些参数在调用者的函数中组成一个数组，所以 `list` 是指向它的指针，只在函数结束之前有效。`count` 是 `ulong`。

每个参数都会检查。类型不同就无法编译：

```carla | fails
int sum = fn([]int _nums) { 0 }

-- in main
_ = sum(1, "a");
```

```output
variadic argument 2 of `sum` must be a `int`, found `c_strz`
```

`printf` 就是这样的函数，使用 `[]dyn`：所以它知道每个 `%` 是什么。单独的 `nil` 没有类型，请给它一个：`nil as byte*`。

# 函数地址 {#fn-ref}

函数可以作为参数，与 C 相同，但调用处会写明：`fn f(...)` 调用的是地址，`f(...)` 调用的是名称，所以你总能看出是哪一种。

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

## 函数列表

因为地址就是值，所以一张地址表可以代替很长的 `switch`：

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

`fn` 后面需要变量名，所以调用之前请先把地址从数组或元组中取出来。

## 带数据的函数

没有闭包：函数需要的东西放在元组里和它一起传递。按钮或定时器就是这样保存要做的事的：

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

只要还有人可能调用它，`generic_ptr` 所指的内容就必须存在。

## 返回结果

通过地址调用不会返回任何东西。请传入存放结果的位置：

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

没有人检查这些参数，既不检查数量也不检查类型。使用回调的程序行为异常时，请先检查它们。

## Footer
`fn_ref` 只是一个地址：参数不会检查，调用也不返回值，所以请通过指针写出结果。没有闭包，也没有匿名函数，重载的名称也没有唯一的地址。带有 [concept](carla/generics) 的函数，在另一个拥有 `T` 的函数内部，以 `::name<T>` 给出地址。

# 声明 {#unfold}

函数可以在写出它的那一行之前使用，因为预编译器会替你声明。`unfold` 就是这种声明，供你需要手写时使用。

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

| 形式 | 用途 |
| --- | --- |
| `unfold T name = fn(...);` | 函数在同一程序的后面 |
| `extern T name = fn(...);` | 函数来自另一个程序，例如 C 库 |
| `export T name = fn(...) { ... }` | 保留符号的原始名称，供其他程序链接。不能有重载 |

## 从 C 到 C

```carla
export int triple = fn(int x) { x * 3 }   -- `long triple(long)`, for a header of C

-- in main
io.printf("%\n", triple(14));
```

```output
42
```

`extern` 在链接时需要对应的库：`carla build -l shared:m`，或[构建产物](carla/build)的 `libs` 字段。

## 三个关键字

它们都表示某个名称存在，区别在于代码在哪里：

- **`unfold`**：就在这里，在更后面。预编译器会为文件中的每个函数写一个，所以你几乎用不到它。
- **`extern`**：在另一个程序中，由链接器带来。名称就是你写的那个，类型则是没有人能检查的承诺：如果 C 函数接收 32 位的 `int`，请写 `int32`。
- **`export`**：就在这里，其他程序可以用这个名称找到它。

没有 `export` 的函数在二进制文件中有更长的名称，包含参数类型。正因如此，你的代码中两个函数才能同名。

| C，Linux x86_64 | Carla |
| --- | --- |
| `char`, `unsigned char` | `int8`, `uint8` |
| `short`, `int`, `long` | `int16`, `int32`, `int64` |
| `float`, `double` | `float32`, `float64` |
| `const char *` | `c_strz` |
| `void *`、指向函数的指针 | `generic_ptr`, `fn_ref` |
| `struct { int32_t a; double b; }` | `\|int32, float64\|`，布局相同 |

# 命名空间与符号 {#namespaces}

不用前缀就能给名称分组，也不用包装函数就能给符号起第二个名称：`set_symbol!` 没有任何调用开销。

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

类型、常量和 `extend` 也可以放进命名空间。同一个命名空间可以打开多次，在它内部，其中的名称不需要前缀。

## 带类型和常量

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

在命名空间内部，`tax` 和 `Item` 是短名称，在外面则总要在前面加上 `shop.`。

## 命名空间还是导入？

`const shapes := @import("./shapes.crl");` 已经把整个文件放在一个名称之后，由导入者决定名称。几乎所有的库这样就够了。`namespace` 适用于名称必须对所有人都相同，或一个文件中有多个分组的情况。

# 宏 {#macros}

预编译器 Norn 会在编译器看到之前替你重复代码。要给许多类型添加同一个方法，这是最简短的方式。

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

宏只在自己的文件中可见，`our @define` 或 `our @match` 会同时提供给导入该文件的人。

## 值

值是一个字面量：数字、文本、`true`、`false` 或 `nil`。其他任何代码请用花括号。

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

## 参数

参数可以说明它接受什么，所以错误会出现在调用处，而不是宏内部。同一个名称可以有多种形式，由参数决定用哪一种。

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

| 种类 | 接受 |
| --- | --- |
| `identifier` | 一个名称 |
| `literal`, `string`, `int` | 任意字面量、文本、整数 |
| `expr` | 一个表达式 |
| `type` | 一个类型 |
| `block` | 一个 `{ ... }` |
| `token`, `tt` | 一个记号；一个记号或一整个分组 |
| `any` | 任何内容，与不写种类相同 |
| `\|a, b\|` | 种类的元组：`p::0` 和 `p::1` 是它的元素 |
| `[]kind` | 任意数量：`list::len` 给出数量 |

## 它重复的是文本

参数会出现在其名称所在的每一处，而不是事先计算好的值。出现两次的调用会运行两次：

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

第二行展示了另一个陷阱：`3 * 2 + 2` 是 8。如果宏的主体是计算，请放在 `.( )` 中，例如 `@define DOUBLE(a) { .(a + a) }`。如果函数能完成这项工作，请使用函数。

## 语句

宏可以是函数中的几行。调用时不写 `;`：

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

宏声明的变量会留在你的函数中，所以在同一代码块中调用两次就会声明两次，这是错误。这又是使用函数的一个理由。

## 为每种类型生成一个类型

只有宏能做到的事，是写出完整的类型：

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

## 种类不对的参数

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
宏在编译器了解任何类型之前运行。要根据类型决定，请使用[反射](carla/reflection)；要根据机器决定，请使用 [constexpr](carla/constexpr)。

## References
- 重复与选择代码|carla/norn-control
- 自定义语法|carla/match
- Norn|https://github.com/devlucasfs/norn

# 重复与选择代码 {#norn-control}

只写一次的值表，可以变成常量、函数，以及对它们是否一致的检查。给表添加一行时，别的地方都不会遗漏。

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

| `in` 之后 | 遍历 |
| --- | --- |
| `0..4`, `0..=4` | 数字，不含终点和包含终点 |
| `range(0, 10, 2)` | 带步长的数字 |
| `(a, b, c)` | 任意内容的列表 |
| `(\|a, 1\|, \|b, 2\|)` | 元组的列表，每个元素有一个名称：`@for \|k, v\| in ...` |
| `$name` | 写在 `@define name { (a, b, c) }` 中的列表 |

`sep ", "` 写在各轮之间，`$_index` 是轮次编号，从 0 开始。`@zip` 可以同时遍历多个列表：

```carla
@zip name, value in (one, two), (1, 2) { const $name := $value; }

-- in main
io.printf("% %\n", one, two);
```

```output
1 2
```

## 条件

`@if` 保留一个代码块，丢掉其他的。`@assert` 会用你的信息中止构建。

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

比较有 `eq`、`ne`、`lt`、`le`、`gt` 和 `ge`，用 `and`、`or` 和 `not` 组合。单独的名称在已定义时为真。

```carla | fails
@define WORD 2;
@assert WORD ge 4, "the word is too small";

-- in main
io.println("never built");
```

```output
Norn: @assert failed: the word is too small
```

## 程序中的文件

`@embed` 是文件的文本，所以二进制文件在运行时不需要它：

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

## 有名称的列表

同一个列表用在多处时，只写一次：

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

给列表添加一种颜色，常量和文本就会一起出现。

## 嵌套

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

二进制文件中有九次调用，一个接一个，因为是预编译器写出来的。轮次很多时，请使用语言的[循环](carla/loops)，它只有一段会重复的代码。

`@for` 内部的错误指向 `@for` 所在的行，因为它生成的行不在你的文件中。

# 自定义语法 {#match}

`@match` 把记号的模式替换为模板，不论它出现在哪里。像 `unless` 这样的代码块，或用于测试的小型语言，不必等编译器来支持。

```carla
@match { unless(cond:$expr) body:$block } { if !.($cond) $body }

-- in main
let ready := false;
unless(ready) { io.println("not ready"); }
```

```output
not ready
```

第一个记号是锚点，必须是字面的，例如 `unless`。`name:$kind` 捕获一个片段，使用[宏的种类](carla/macros)，`$name` 把它放进模板。`#$name` 则作为文本放入。

```carla
@match { show value:$expr; } { io.printf("% = %\n", #$value, $value); }

-- in main
let a := 2;
show a + 3;
```

```output
a + 3 = 5
```

## 重复的片段

`name..$( ... )` 多次捕获一个分组。之后是分隔符和数量：`*` 表示任意数量，`+` 表示至少一个。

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

在模板中，`$items::v` 是这一轮的片段。`..$( ... )` 使用模式中的同一个分隔符重复，`...$( ... )` 则不用分隔符。

可能不存在的片段是带有 `?` 的分组：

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

## 值得吗？

读你代码的人懂 Carla，但不懂你的语法。函数有可以查找的名称和可以检查的类型，编辑器也能跟踪它。请把 `@match` 留给函数做不到的事：接收代码块，或带有自己关键字的形式，例如测试表：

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
`$expr` 会一直延伸到模式的下一个记号，所以请在它后面放一个：`unless(cond:$expr)` 可以用，而 `unless cond:$expr body:$block` 会把代码块也吞进去。

# 注记 {#notes}

元组的成员可以在反引号之间携带元数据。编译器会读取它，你的程序不付出代价，布局也不变。

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;

-- in main
io.println(@note(Person, 1, "json"));
```

```output
years
```

注记是以空格分隔的 `key:"value"` 对，类似 Go 的结构体标签。按照惯例，`id` 是成员的名称，`json` 是它在 JSON 中的键。其他键可以自由使用。

## 成员的名称

`@destruct` 为每个成员声明一个变量，名称来自它的 `id` 注记或其他键：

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

## 成员本身

`@destruct` 给出什么，取决于你传给它什么。传入**指针**时，每个名称就是成员本身：修改它就会修改元组。传入**值**时，每个名称是一个副本。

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

它没有任何开销，大型元组的方法也因此像类的方法一样易读。`&life` 是该成员的地址。名称必须没有被占用：同一函数中如果有名为 `life` 的参数或变量，就是错误。

没有注记的成员会被跳过，但仍保留自己的编号。

## 可能出错的地方

注记在编译时检查。值没有引号、键重复或缺少空格，都会在类型所在的行报错，请求不存在的键也一样：

```carla | fails
using Player = |c_strz `id:"name"`|;

-- in main
io.println(@note(Player, 0, "json"));
```

```output
member 0 of `Player` has no note key `json`
```

想先询问是否存在，可以用 `@hasnote`。

## References
- 读取注记|carla/reflection

# 类型反射 {#reflection}

向编译器询问一个类型，得到的是普通的值。二进制文件中没有类型表，不像 Go 或 Java。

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

`T / v` 表示该内建接受类型或值。下标和键必须是字面量。

| 内建 | 结果 |
| --- | --- |
| `@typeof(v)` | `v` 的类型，可用在需要类型的地方 |
| `@typename(T / v)` | 类型的名称 |
| `@sizeof(T / v)`, `@alignof(T / v)` | 以字节为单位的大小和对齐 |
| `@offsetof(T / v, i)` | 成员 `i` 的字节偏移 |
| `@typeinfo(T / v)` | 名称、大小、对齐和成员数量 |
| `@fieldinfo(T / v, i)` | 成员的类型、偏移、大小和注记 |
| `@note(T / v, i, "key")`, `@hasnote(...)` | 某个键的值；该键是否存在 |
| `@fieldindex(T / v, "key", "value")` | 带有该注记的成员的编号 |
| `@field(ptr, "key", "value")`, `@field(ptr, i)` | 成员本身，可读可写 |

## 按注记查找成员

`@field` 按名称而不是位置查找成员，所以在元组前面添加成员不会破坏任何东西：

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

## 遍历所有成员

下标必须是字面量，而 [@for](carla/norn-control) 可以写出字面量。两者结合就能访问类型的每个成员：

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

只是想写出带成员名称的值，则不需要这样做：`io.printf("%:#\n", player)` 就可以。

## 询问什么，不保留什么

这些全都在编译时得到答案，答案是程序中的一个数字或文本。所以那时必须知道类型和下标。Carla 中不存在运行时才到来的类型：要据此选择，请使用与值放在一起的[枚举](carla/enum)。

## References
- 作为值的类型和成员|carla/type-builtins

# 作为值的类型 {#type-builtins}

适用于任意类型的代码需要知道其各部分的类型。这些内建给出它们，可用在需要类型的地方，所以生成容器或序列化器的宏不需要逐一列举。它们需要真正的类型，而不是 [concept](carla/generics) 的 `T`。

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

`@kind` 会看穿类型的别名，给出 `int`、`uint`、`float`、`bool`、`string`、`c_strz`、`tuple`、`array`、`pointer` 或 `void`。

## 运行时才到来的名称

`@field` 需要在源码中写出名称。`@setfield` 和 `@getfield` 接受任何 `c_strz`，例如来自表单或命令行的，并且需要 `reflect`：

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

值的类型也参与选择成员：如果没有**该类型**的成员叫这个名称，结果就是 `false`，什么也不会改变。名称是字面量时，两者都在编译时检查，数字则采用成员的类型：`@setfield(&p, "id", "age", 30)`。

## @kind 和 @zero 的结果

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

`@zero` 可用于数字、元组、指针和数组：所有字节都为零。

# JSON {#json}

一次调用就能序列化一个类型，键已经在二进制文件中：由编译器遍历类型，所以运行时不用再去发现什么。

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
| 带有 `json` 或 `id` 注记的元组 | 对象；键是 `json` 注记，没有则用 `id` |
| 带有 `json:"-"` 的成员 | 省略 |
| 没有这些注记的元组、数组 | 数组 |
| 任意大小的整数、`char` | 数字，包含全部数位 |
| 浮点数 | 数字，无穷大或 NaN 则为 `null` |
| `string`, `heap_string`, `c_strz` | 转义后的字符串，空指针则为 `null` |

## 列表与嵌套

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

它总是一行，没有空格。给人看的话，`%:#` 更好。

JSON 只有一种数字，许多程序把它读成 `float64`：大于 9007199254740992 的整数在那里可能丢失最后几位。如果读取方不是 Carla，请把大数作为文本发送。

## Footer
结果是分配出来的：请用 `.deinit()` 释放。在扩展内部，请用 `@json(self)`。指针成员和重复的键是编译错误。

# 读取 JSON {#json-read}

有第二个参数时，`@json` 反向工作：从文本得到你的类型的值，并且已经检查过。不用遍历节点树才发现某个数字原来是字符串。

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

文本可以是 `string`、`heap_string` 或 `c_strz`。结果是值、是否成功、错误，以及错误在文本中的字节位置。

- 成员可以按任意顺序出现。类型中没有的键会被跳过，文本中没有的成员保持为零，与 `null` 的成员相同。
- 数组，或没有注记的元组，需要的值的数量必须与它完全一致。
- 整数会按类型的大小检查，浮点数会舍入到最接近的值。
- 字符串是分配出来的。`@jsonfree(&p)` 释放一个值的全部字符串。出错之后没有要释放的内容：值为零。

## 写入已有的值

用指针代替类型时，它会填充该值，只给出后三个结果：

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

它会替换成员而不释放旧的字符串，也不会触碰带有 `json:"-"` 的成员。

## 各种错误的含义

错误是固定的文本，字节从 0 开始计数。所以你可以向文件的作者指出位置：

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

如果某个键出现两次，以最后一个为准。必须存在的成员无法与值为零的成员区分，所以请在读取之后检查。

## Footer
无法读取超过 64 位的浮点数和指针。

# 导入 {#imports}

模块是一个值，名称由你选择，它对外公开的内容用 `our` 标记。不会像 C 头文件的宏那样意外泄漏。

```carla
const io := @import("stdio");     -- everything under the name `io`
..@import("strings");             -- straight into this file, like a C #include

-- in main
io.println("imported");
```

```output
imported
```

名称表示 `~/.carla/libs` 中的库。以 `./` 开头的路径表示文件，相对于导入它的文件。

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

- 即使有多个文件导入，一个文件也只编译一次。如果要在每次 `..@import` 时重复它，请在文件开头写 `@pragma always`。
- 在库内部，`@outside { ..@import("strings"); }` 会让这些导入不进入导入该库时所用的命名空间。
- 两个文件可以用 `..@import` 互相导入，但不能带名称。

## 文件公开什么

函数和类型对导入该文件的人可见。常量、导入的名称和宏是私有的，除非带有 `our`：

| 形式 | 效果 |
| --- | --- |
| `our const sides := 4;` | 常量随导入一起提供 |
| `our const io := @import("stdio");` | 模块的名称也一样 |
| `our ..@import("./colors.crl");` | 转而公开 `colors.crl` 所公开的内容 |
| `our @define`, `our @redef`, `our @match` | 宏随导入一起提供 |

宏也会反向传递：被导入的文件一开始就拥有导入方在那一行已有的全部宏，不论是否带 `our`。它可以用相同的名称定义自己的宏。

## 在哪里查找

| 导入 | 文件 |
| --- | --- |
| `@import("text")` | `~/.carla/libs/text.crl` |
| `@import("./shapes.crl")` | 与写有这一行的文件在同一处 |
| `@import("./../libs/foo.h.crl")` | 它的上一级文件夹：项目的一个[包](carla/packages) |

文件不存在时会报错，并给出查找时的完整路径：

```carla | fails
const x := @import("nothing_here");

-- in main
io.println("never here");
```

```output
can't import `nothing_here`: there is no
```

## 带名称还是直接导入？

| | `const io := @import("stdio");` | `..@import("strings");` |
| --- | --- | --- |
| 在你的代码中 | `io.println` | `string`，前面什么都不加 |
| 两个同名的库 | 没有问题 | 错误 |
| 库的 `extend` | 在整个文件中有效 | 相同 |

一条好的规则是：以函数为主的给一个名称，例如 `io`；以类型和方法为主的直接导入，例如 `strings` 和 `text`。

每个文件都要导入自己使用的内容。你导入的文件为自己引入的东西留在那里，除非它写了 `our`。

`@import` 写在文件顶部，不能写在函数里，没有使用的内容不会进入程序。

## References
- 标准库|stdlib/overview

# 编译时目标平台 {#constexpr}

`constexpr` 只在条件对目标平台为真时才包含代码块。其他实现永远不会进入程序，所以一个文件可以同时容纳 Linux、Windows 和微控制器的代码。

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

条件是 Lua 表达式，由 Runa 使用 `core/constexpr.lua` 中的定义求值，每个项目都可以修改它。

| 名称 | 内容 |
| --- | --- |
| `arch` | `x86_64`, `aarch64`, `xtensa_lx7`, `avr`, `llvm`... |
| `os` | `Linux`, `Windows`, `Darwin`, `"android"`, `NO_OS`... |
| `larch` | 使用 `-t llvm` 时，由 `--larch` 选择的机器 |
| `chip` | 使用 `--larch` 并指定芯片时，芯片的名称 |
| `libc` | 程序链接系统的 libc 时为 `gnu`，否则为 `none` |
| `floats`, `wide`, `pretty` | 程序使用浮点数、超过 64 位的数字或 `%:#` 时为 1 |

它也可以包住函数之外的声明：`constexpr(runa: os == Linux and arch == x86_64) { ... }`。

## 常量与类型

包住声明时，每个目标平台可以有自己的版本。程序其余部分只使用名称，不知道是哪一个：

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

没有 `else`。请写出相反的条件，或者在函数中，在代码块里写 `return`，把其余情况放在后面。

## 条件

采用 Lua 的写法：`==`、表示不等的 `~=`、`and`、`or`、`not`。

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

有两点需要知道，因为它们不会报错：

- **不能用括号。** Runa 目前还不理解条件中的括号：`arch == x86_64 and (os == Linux or os == Darwin)` 永远为假。请展开它：`arch == x86_64 and os == Linux or arch == x86_64 and os == Darwin`。
- **不存在的名称是 `nil`。** `os == Linus` 在所有目标平台上都为假，代码块会悄悄消失。

没有被选中的代码块只需要花括号配对正确：编译器不读取其中的内容，所以里面的错误只会在另一个目标平台上出现。请不时为所有目标平台构建一次。

## 目标平台没有的功能

用 `@error("why")` 代替函数体的函数，存在的意义只是说明原因。调用它的人会在调用所在的行看到你的文本，而不是链接器的奇怪错误：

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

没有人调用就没有错误。单独放在代码块中时，`constexpr(runa: os == Windows) { @error("why"); }` 会在导入该文件时中止该目标平台的构建。

## References
- 添加你自己的定义|runa/definitions

# 底层 {#low-level}

系统调用和函数地址是语言的一部分。不需要编译器属性，中间也没有 libc。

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

| 关键字 | 用途 |
| --- | --- |
| `syscall! 0xNN(...)` | 直接的系统调用，使用你的目标平台的编号。给出 `int` |
| `extern T name = fn(...);` | 在别处定义的函数，例如在 C 中 |
| `export T name = fn(...) {...}` | 保留原始符号名称，供其他程序链接 |
| `reg[...]` | [寄存器](carla/registers)、I/O 端口或内存地址 |
| `asm!("...")` | [处理器的指令](carla/asm)，你的变量放在它的寄存器中 |

## 调用的结果

调用编号和参数是系统的，而不是 C 库的。在 Linux 上，负的结果就是取反后的错误码：没有 `errno`。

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

-9 是 `EBADF`，"bad file descriptor"。同一个调用在每种机器上编号不同：

| 调用 | Linux x86_64 | Linux ARM64 |
| --- | --- | --- |
| `read` | `0x0` | `0x3f` |
| `write` | `0x1` | `0x40` |
| `close` | `0x3` | `0x39` |
| `getpid` | `0x27` | `0xac` |
| `exit_group` | `0xe7` | `0x5e` |

所以 `syscall!` 要放在 [constexpr](carla/constexpr) 中，写明适用的机器。文件、时间和内存方面，[标准库](stdlib/overview)已经在所有系统上做好了。

# 寄存器与硬件 {#registers}

芯片的寄存器怎么写就是什么：位置、宽度和位。芯片手册与你的代码使用相同的数字，中间没有厂商头文件。

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    reg[io, 0x04, 8, 5..6] = 0b1;      -- DDRB, bit 5: the LED pin is an output
    reg[io, 0x05, 8, 5..6] = 0b1;      -- PORTB, bit 5: LED on
    while true { }
}
```

各部分依次是种类、名称或地址、以位为单位的大小，之后是可选的访问权限、通道或某些位。

| 位置 | 含义 |
| --- | --- |
| `reg[reg, ax, 64]` | 通用寄存器 |
| `reg[sreg, ccount, 32]` | 特殊寄存器 |
| `reg[vreg, xmm0, 128]` | SIMD 寄存器 |
| `reg[vreg, xmm0, 128, u32, 2]` | 它的第 2 通道，看作 `uint32`：`u8` 到 `u128`、`i8` 到 `i128`、`f16` 到 `f64` |
| `reg[mem, 0x2000, 32]` | 内存映射地址 |
| `reg[io, 0x25, 8]` | I/O 端口 |
| `reg[mem, 0x2000, 32, ro]` | 只读；还有只写的 `wo` 和 `rw` |
| `reg[io, 0x25, 8, 0..3]`, `0..=2` | 只有这些位 |

整个位置与其他值一样使用。位用 `=` 和二进制字面量写入，用 `.*` 和 `as` 读取：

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

## 它存在吗？

`reg_ok[...]` 是编译时的 `bool`，说明该位置是否有效。对无效位置使用 `reg[...]` 是编译错误。

```carla
-- in main
io.printf("% %\n", reg_ok[vreg, xmm0, 128, u32, 2], reg_ok[vreg, xmm0, 128, u32, 7]);
```

```output
1 0
```

## Footer
编译器不会为你保留所写的寄存器：在你的两行代码之间，它也可能使用它们。要用名称操作引脚、串口、SPI 和 I2C，可以用 [hal](stdlib/hal)。

## References
- 带字段的寄存器|carla/register-types
- 外设|carla/peripherals
- 芯片与内核|morgana/microcontrollers

# 带字段的寄存器 {#register-types}

寄存器的位可以有名称和类型。你把手册的内容写一次，编译器负责移位和掩码，并拒绝硬件不接受的内容。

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

字段由它的位、名称以及可选的类型组成：类型可以是[枚举](carla/enum)（有名称或就地写出），或无符号整数。没有类型时，一位是 `bool`，多位是数字。

类型写在[寄存器](carla/registers)大小的位置：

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

| 名称之前 | 含义 |
| --- | --- |
| 不写，或 `rw` | 可读可写 |
| `ro` | 只读：写入是错误 |
| `wo` | 只写：读取是错误，使用 `..` 也是，因为没有人知道原来的内容 |
| `w1c` | 写入 1 会产生作用，例如清除标志，写入 0 则没有作用 |

## 不会误清的标志

修改一个字段时，寄存器会被读取、修改再写回。如果某个 `w1c` 标志原来是 1，写回去就会清除它，你就丢失了它。在这里，与该标志无关的写入会在那里写 0：`UCSR0A.double_speed = true;` 不会影响 `sent`，而 `UCSR0A.sent = true;` 会清除它。

如果寄存器中没有其他需要保留的内容，就不会先读取；在 Arduino Uno 上，单独一位就是一条 `sbi` 或 `cbi`。

## 自己的函数

借助 [extend](carla/extend)，寄存器类型可以有函数。`self` 就是寄存器本身，所以函数写入的内容会到达硬件，并同样注意 `w1c`：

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

`self.* = { .., double_speed: true };` 一次修改多个字段。没有 `self` 的函数属于类型：`Status.after_reset()`。任何 `Status*` 用法都相同，`&UCSR0A` 就能得到一个。

## 副本

`let r := UCSR0A;` 是寄存器的另一个名称：每次使用都会读取它。`UCSR0A.*` 是它此刻的内容，可以只读一次就查看多个字段。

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

## 不用开发板也能试

该类型的值只是一个数字，所以在硬件到手之前就可以在 PC 上测试移位：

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

## 它拒绝什么

超出位数的值、不存在的字段，以及对只读内容的写入，都无法编译：

```carla | fails
using Motor = reg[8] { 1..=2: speed uint8 };

-- in main
let motor := Motor { speed: 9 };
```

```output
9 doesn't fit in the 2 bit(s) of the field `speed`
```

运行时才知道的数字会被截断到字段的位数，不会影响旁边的位。

## Footer
副本的值，或 `Control { ... }` 的值，只是内存中的数字：在那里 `ro` 和 `w1c` 没有意义，除非通过指向它的指针访问。函数得到的是地址，所以不是 `mem` 的寄存器没有地址。带 `..` 的写入或对单个字段的写入不是单一操作：如果中断也会修改同一个寄存器，请在前后关闭中断。

## References
- 外设|carla/peripherals
- 枚举|carla/enum

# 外设 {#peripherals}

外设是从某个地址开始的多个寄存器。不写大小的 `reg` 说明每个寄存器的位置，以距起点的字节数表示。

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

`USART0` 是 `Usart*`：函数像接收任何指针一样接收它，并适用于所有同类外设。它背后始终是硬件，所以每次读取和写入都会执行，并按你书写的顺序。

寄存器可以是整数、带[字段](carla/register-types)的类型或另一个块，名称前可以写 `ro` 或 `wo`。多个相同的寄存器是列表，`step` 说明从一个到下一个的字节数：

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

## 自己的函数

`extend` 给外设添加函数，所有该类型的外设都会拥有它们：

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

它也适用于 `carla regs` 写出的类型：`extend chip.USART0_REGS { ... }`。

## 运行时的地址

`reg[mem, ...]` 的地址可以是任何表达式。带有块时，它给出指针：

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

## 来自厂商的文件

你不用自己写。`carla regs` 读取描述芯片的文件，SVD（ARM、RISC-V、ESP32）或 ATDF（AVR），并用手册中的名称写出 Carla 代码：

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

| 选项 | 作用 |
| --- | --- |
| `--file`, `-f` | SVD 或 ATDF 文件 |
| `--only`, `-n` | 只要这些外设，用逗号分隔 |
| `--output`, `-o` | 写到哪里。不写时，代码输出到终端 |

## Footer
代码的质量取决于文件。许多文件（例如 ST 的）没有说明哪些标志会因写入而清除：请查看手册并加上 `w1c`。对于 AVR，`carla regs` 已经知道经典 ATmega 的标志。

## References
- 带字段的寄存器|carla/register-types
- 芯片与内核|morgana/microcontrollers

# 内联汇编 {#asm}

用于语言没有提供的指令。`asm!` 先接收文本，再接收操作数，说明你的哪些值进出，以及在哪些寄存器中。编译器会在它前后保存和恢复函数其余部分所需的内容。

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

`{0}` 是第一个操作数，`{1}` 是第二个，按你书写的顺序。

| 操作数 | 作用 |
| --- | --- |
| `in(R) value` | 文本开始时值在 `R` 中。文本必须保持它不变：要修改它请用 `inout` |
| `out(R) place` | 文本留在 `R` 中的内容写入变量或 `p.*` |
| `out(R) type` | 同上，但它是 `asm!` 的值。只能有一个 |
| `inout(R) place` | 值传入，结束时的内容传出 |
| `clobber(R, ...)` | 文本会修改的其他寄存器。它在文本中没有编号 |

`R` 是寄存器的名称，例如 `rax`、`xmm0`、`x3`、`r24` 或 `a8`。任意寄存器都可以时写 `reg`，浮点寄存器写 `vreg`，由编译器选择空闲的。操作数可以是不超过 64 位的整数、指针、`float32` 或 `float64`。

## 指定名称的寄存器

有些指令会指定寄存器。请写出它们的名称，并把会改变但你不需要的放进 `clobber`。如果漏掉一个，编译器可能正把你的东西放在那里。标志位和内存总是视为已改变。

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

用逗号分隔的文本是不同的行，一段文本中用 `;` 分隔的也一样。

## 大小

文本中的寄存器大小与类型一致：`rax` 中的 `uint32` 写作 `eax`。`:` 之后的数字可以指定其他大小。

```carla
-- in main
let n := 0 as ulong;
asm!("mov {0:32}, 0x1234; mov {0:8}, 0xFF", out(reg) n);
io.printf("%\n", n == 0x12FF);
```

```output
1
```

| 处理器 | `reg` | `vreg` |
| --- | --- | --- |
| x86_64 | `{0:8}`, `{0:16}`, `{0:32}`, `{0:64}` | `{0:128}`, `{0:256}` |
| ARM64 | `{0:32}`, `{0:64}` | `{0:32}`, `{0:64}`, `{0:128}`, `{0:v}` |
| AVR | `{0:0}`、`{0:1}`...：操作数的一个字节，各在自己的寄存器中 | 没有 |
| Xtensa | 只有 `{0}`，最多 32 位 | 没有 |

## 标签

请使用只有数字的标签，并用 `b`（在前面的）或 `f`（在后面的）跳转到它。带名称的标签在程序中只能出现一次。在 x86_64 上，跳转时请避免 `0:` 和 `1:`，因为 `0b` 和 `1b` 可能被读成二进制数。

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

## 每种处理器一段文本

文本属于某一种处理器：x86_64 使用 Intel 语法，其他则是汇编器接受的写法。文本中的花括号要写两次，`{{`。在 Arduino Uno 上：

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    let n := 1000 as uint16;
    asm!("swap {0:0}; com {0:1}", inout(reg) n);     -- its two bytes
    asm!("sbi 0x04, 5; sbi 0x05, 5");                -- no operands: the LED
    while true { }
}
```

对于适用于多种处理器的库，请用 [constexpr](carla/constexpr) 选择。

## Footer
栈寄存器和帧寄存器（x86_64 上的 `rsp` 和 `rbp`）不能作为操作数。错误的指令或寄存器会由汇编器或 Morgana 报错，它们不会显示你文件中的行。

## References
- 寄存器与硬件|carla/registers
- Morgana 如何处理它|morgana/asm

# Volatile {#volatile}

用于不经过你的代码就会改变的内存：硬件寄存器，或中断写入的变量。没有 `volatile!`，编译器可能只读一次，然后一直保留该值。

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

通过指针的每次读取和写入都会执行一次，并按你书写的顺序。函数的变量在你用 `&` 取得地址时也算在内。

它写在参数之后，可以与 [nopanic!](carla/panic) 一起使用：`fn() volatile! nopanic! { ... }`，也可以与 [unsafe!](carla/if) 一起使用。它调用的函数不是 volatile 的，除非它们自己写明。

## 我需要它吗？

| 情况 | 使用 |
| --- | --- |
| 带类型的寄存器，例如 `UCSR0A.can_send` | 不需要：它总会被读取和写入 |
| `reg[mem, ...]` 或 `reg[io, ...]` | 不需要 |
| 指向硬件地址的指针，例如 `0x40020014 as uint32*` | `volatile!` |
| 由中断修改的变量 | `volatile!`；在 Uno 上，访问超过一个字节的内容时还要在前后关闭中断 |
| 两个线程共用的变量 | [原子操作](carla/atomics)或互斥锁 |

空的等待循环最能体现这一点：没有 `volatile!`，`while ready.* == 0 {}` 可能只读一次，然后永远不结束。

## Footer
它与其他线程或内核无关：处理器仍可能以另一种顺序向它们展示写入。那是[原子操作](carla/atomics)的用途。

## References
- 寄存器与硬件|carla/registers

# 原子操作 {#atomics}

两个线程同时修改一个数字会丢失修改，因为 `n += 1` 是一次读取、一次加法和一次写入。`atomic!` 是一个没有人会看到半途状态的操作。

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

| 操作 | 作用 |
| --- | --- |
| `atomic! load(p)` | 读取 |
| `atomic! store(p, v)` | 写入。不返回任何东西 |
| `atomic! swap(p, v)` | 写入，并给出原来的值 |
| `atomic! add(p, v)`, `sub`, `and`, `or`, `xor` | 修改，并给出**之前**的值 |
| `atomic! cas(p, old, new)` | 只有原来是 `old` 时才写入 `new`。给出的值等于 `old` 时表示已写入 |
| `atomic! fence()` | 对它周围的读写排序 |
| `atomic! pause()` | 告诉处理器这个循环只是在等待 |

`p` 指向不超过 64 位的整数，或另一个指针。如果处理器有对应的指令，就只有这一条：x86_64 上是 `lock xadd`，ARM64 上是 `ldadd`。

`cas` 可以构成任何其他操作。下面这个保留最大的数：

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

## 内存序

处理器可能让其他内核以另一种顺序看到你的写入。最后一个参数说明你能接受到什么程度。不写时得到 `.seq_cst`，它最强，也总是正确的：

| 内存序 | 保证 |
| --- | --- |
| `.monotonic` | 只有这个数字是安全的。用于没有人等待的计数器。不能用于 `fence` |
| `.acquire` | 后面的仍在后面。用于读取标志或取得锁。不能用于 `store` |
| `.release` | 前面的仍在前面。用于写入标志或归还锁。不能用于 `load` |
| `.acq_rel` | 两者都有。不能用于 `load` 和 `store` |
| `.seq_cst` | 两者都有，并且所有线程看到同一个顺序。默认值 |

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

对该操作没有意义的内存序无法编译。

## 它不能做什么

- **连续两个并不是一个。** 在 `load` 和 `store` 之间，另一个线程可以插进来。请使用 `cas`，或 [threads](stdlib/threads) 的 `mutex`。
- **它用于内存，而不是硬件寄存器。** 在 `add` 的读取和写入之间，定时器仍在计数。在 Arduino Uno 上，端口的一位是安全的（`atomic! or(port, 32);`），因为它只是一条 `sbi` 或 `cbi`。其他操作会关闭中断，这能阻止中断，但不能阻止硬件。

## 各操作的结果

除了 `store`、`fence` 和 `pause`，其余都给出**之前**的值：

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

如果需要 `add` 之后的新值，请再加一次：`atomic! add(&n, 1) + 1`。之后再读取 `n` 是另一个操作，中间可能有别的线程来过。

## Footer
在 Uno 上，`cas` 最多 32 位；在 ESP32 上，所有操作都是 32 位。不关心结果时，单独写 `atomic! add(n, 1);` 就够了。

## References
- 线程、锁与通道|stdlib/threads
- Morgana 如何处理它|morgana/atomics

# 目标平台 {#targets}

一个编译器就能覆盖桌面电脑、手机和只有 2 KiB 内存的芯片。你只改一个选项，而不用在脑子里换一套工具链。

```shell | run
carla build                                   # this machine
carla build -t aarch64-darwin                 # macOS, from Linux too
carla build -t llvm --larch:stm32f405         # a whole firmware: .elf, .bin and .hex
carla build -t llvm --larch:riscv64-linux     # cross compiling through LLVM
carla build -t llvm --larch:armv7em+fp -o static-archive   # any Cortex-M4F, to link with your startup
```

| 目标平台 | 机器 | 需要 |
| --- | --- | --- |
| `x86_64-linux` | PC | `as`, `ld` |
| `x86_64-windows` | PC | MinGW-w64 |
| `aarch64-linux` | ARM64 服务器和开发板 | 用于 AArch64 的 GNU binutils |
| `aarch64-android` | 手机 | Android NDK，或手机上的 Termux |
| `aarch64-windows` | ARM 上的 Windows | llvm-mingw |
| `aarch64-darwin` | Apple Silicon | clang 和 `ld64.lld`，或 Xcode |
| `avr_atmega328p` | ATmega328P (`-M arduino`) | `avr-gcc` |
| `xtensa_lx6` | ESP32 | ESP-IDF |
| `xtensa_lx7` | ESP32-S3 (`-M esp32s3`) | ESP-IDF |
| `wasm64-web` | [浏览器](carla/web)，或 Node | 不需要 |
| `llvm --larch:<chip>` | `stm32f103`, `stm32f205`, `stm32f405`, `esp32c3` | LLVM；C3 需要 ESP-IDF |
| `llvm --larch:<core>` | 任何 Cortex-M、任何 RV32 | LLVM 和你芯片的启动代码 |

在 STM32 芯片上，`write()` 写到 USART1，`alloc()` 从空闲内存中取，所以本页的 hello world 在那里也能打印。

## 选择机器

- **PC 或服务器**只需要目标平台。当前机器用 `auto`，交叉编译则需要上表最后一列的工具。
- **有专属目标平台的开发板**还需要 `-M`，即开发板的名称：它决定内存、启动方式以及 `write` 的作用。
- **其他任何芯片**都通过 LLVM，写芯片的名称（如果 Carla 认识它的开发板）或内核的名称。只写内核时，你会得到一个库，与厂商的启动代码一起链接。

`int` 随机器变化，适合使用的库也一样。线程和文件属于有操作系统的环境；`hal` 属于开发板。不适用于某目标平台的函数会[在你调用时说明](carla/constexpr)。

要同时为多种机器构建，请把它们写进 `target.eva` 的[构建产物](carla/build)。

## References
- 内核与芯片|morgana/microcontrollers

# 网页 {#web}

Carla 程序也能在浏览器中运行。后端由 Morgana 提供，所以什么都不用安装：不需要 LLVM，也不需要 Emscripten。

```shell
carla build -t wasm64-web
```

结果位于 `target/wasm64-web/native-bin/`：

| 文件 | 说明 |
| --- | --- |
| `index.html` | 包含全部内容的页面。双击打开，或放到任何服务器上 |
| `program.wasm` | 只有程序 |
| `carla.js` | 程序向浏览器请求的内容，供自己编写页面的人使用 |

`print` 会写到页面和浏览器控制台。借助 [carla-ui](https://github.com/devlucasfs/carla-ui)，程序可以有窗口和按钮，它们都是页面的元素：本站就是这样的程序之一。

## 在 Node 中

同一个程序不用浏览器也能运行，带有自己的参数和退出码。很适合测试：

```shell
node target/wasm64-web/native-bin/carla.js target/wasm64-web/native-bin/program.wasm
```

## 有哪些不同

- **指针和 `int` 是 64 位**，与 PC 相同。浏览器需要支持 WebAssembly 的 `memory64`。
- **文件**保存在页面的 `localStorage` 中，空间很小；在 Node 中则是磁盘上的文件。
- **没有线程**，也不能休眠：`sleep` 只是空等，页面也会随之停住。
- **`syscall!` 和 `asm!`** 在那里不存在，因为下面没有系统也没有处理器。

只用于网页的内容：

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
- 目标平台|carla/targets
- 各目标平台的代码|carla/constexpr

# 发送到开发板 {#upload}

`carla upload` 会找到已构建的内容、开发板和你已有的工具，并写入程序。无法选择时，它会停下来说明缺少什么。

```shell
carla build -t avr_atmega328p -M arduino        # Arduino Uno
carla build -t xtensa_lx6                       # ESP32
carla build -t llvm --larch:stm32f103           # STM32F103
carla upload
```

| 提示 | 该怎么做 |
| --- | --- |
| 有多个微控制器的程序 | 选择一个：`carla upload -t avr_atmega328p` |
| 有多个串口 | 选择一个：`carla upload -d /dev/ttyUSB0` |
| 无法打开串口 | 把你的用户加入串口用户组。提示信息中有对应命令 |
| 没有安装能写入芯片的程序 | 安装提示信息中的任意一个 |

`carla upload --list` 会显示每种芯片的工具和串口。

## 工具

Carla 自己不写入芯片：它调用能写入的程序。它按以下顺序尝试，使用第一个已安装的：

| 芯片 | 工具 |
| --- | --- |
| AVR | `avrdude` |
| ESP32 | `esptool`, `espflash` |
| STM32 | `probe-rs`, `openocd`, `pyocd`, `st-flash`, `dfu-util`, `stm32flash` |
| 其他任何芯片 | `probe-rs`, `openocd`, `pyocd` |

```shell
carla upload --tool openocd --programmer cmsis-dap
carla upload --programmer usbasp                # an AVR without its bootloader
```

| 选项 | 用途 |
| --- | --- |
| `-t`, `--target` | `target/` 中有多个时，指定哪一个 |
| `-T`, `--tool` | 由谁写入：表中的一个、`copy`，或你的 Sake 中的一个 |
| `-p`, `--programmer` | 烧录器：`usbasp`、`stlink`、`cmsis-dap`、`jlink`... |
| `-d`, `--device` | 串口。不写时使用唯一的那个 |
| `-b`, `--baudrate` | 串口速度 |
| `-m`, `--mcu` | 芯片，使用厂商给出的名称 |
| `-f`, `--file` | 不在这里构建的程序。需要 `-m` |
| `-l`, `--list` | 工具和串口 |

## Carla 不为其构建的芯片

`--file` 可以写入在别处链接的程序。只要工具认识，任何芯片名称都可以：

```shell
carla upload -m stm32g431cb --file firmware.elf
carla upload -m rp2040 --file firmware.elf
```

## 你自己的工具

它写在项目的 [Sake](sake/overview) 中，位于命名空间 `flash`。用芯片名称命名时会自动使用，用其他名称时请用 `--tool` 调用：

```sake
flash::rp2040 {
    dependencies { }
    runner upload { `picotool load {elf} || touch {failed}` }
}
```

Carla 会填入 `{elf}`、`{hex}`、`{bin}`、`{device}`、`{baudrate}` 和 `{chip}`。请保留 `|| touch {failed}`：Carla 靠它知道命令失败了。

## References
- 目标平台|carla/targets
- 引脚、串口等|stdlib/hal

# 项目与包 {#projects}

一个项目就是四个可读的文件，一个包就是一个 Git 仓库。不用登录任何注册中心，其余部分如何组织也没有限制。

```text
workspace/
├── src/main.crl          entry file
├── core/constexpr.lua    compile-time definitions
├── target.eva            entry file, targets, precompiler
├── Sake                  build operations
└── target/               generated files
```

| 命令 | 说明 |
| --- | --- |
| `carla init` | 把当前文件夹变成 Carla 项目 |
| `carla build` | 编译，可用[这些选项](carla/build) |
| `carla upload` | [把程序发送到开发板](carla/upload) |
| `carla pkg` | [包](carla/packages)：`-i author@lib` 安装，`-u author@lib` 更新，`-g` 使用全局路径 |
| `carla regs` | 根据厂商文件生成芯片的寄存器：[外设](carla/peripherals) |
| `carla lsp` | 语言服务器，供[编辑器](carla/editors)使用 |
| `carla version`, `carla help` | 版本；所有命令及其选项 |

## 多个文件

`target.eva` 中的 `main` 说明程序从哪里开始，其余的通过[导入](carla/imports)引入：没有需要维护的文件列表。常见的组织方式：

```text
src/
├── main.crl          reads the options and calls the rest
├── game/
│   ├── board.crl     the types, and their extend
│   └── rules.crl     ..@import("./board.crl");
└── screen.crl        ..@import("./game/board.crl");
```

两个文件都使用的类型放在单独的文件中，由两者导入。

## 同一项目中的多个程序

`-m` 为一次构建更换主文件，所以工具或测试的文件夹可以与程序放在一起：`carla build -m tests/board.crl`。它们都输出到 `target/` 中的同一处，所以构建下一个之前请先复制或运行当前这个。

## References
- target.eva|eva/project-files
- Sake|sake/overview

# 构建输出 {#build}

一次构建可以给出程序、供 C 使用的库，以及你所支持的每种机器的版本。列表写在 `target.eva` 中，所以克隆项目的每个人都得到相同的文件。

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

构建产物是一个目标平台的名称，或带有以下字段的映射：

| 字段 | 含义 | 默认值 |
| --- | --- | --- |
| `target` | [目标平台](carla/targets)，或表示当前机器的 `"auto"` | 必填 |
| `outputs` | `native-bin`, `static-archive`, `shared-object` | `[ "native-bin" ]` |
| `libs` | 要链接的库，写作 `"shared:name"` 或 `"static:name"` | 无 |

每个结果放在自己的文件夹：`target/<target>/<output>/`。

## 选项

对于单次构建，选项优先于文件：

| `carla build` 的选项 | 用途 |
| --- | --- |
| `-t`, `--target` | 目标平台 |
| `-M`, `--mcu` | 开发板，例如 `arduino` 或 `esp32` |
| `-m`, `--main` | 入口文件 |
| `-C`, `--constexpr` | 包含 `constexpr` 定义的 Lua 文件 |
| `-o`, `--output-format` | 输出，用逗号分隔 |
| `-l`, `--libs` | 库，例如 `shared:m,static:foo` |

`carla upload` 的选项在[它的页面](carla/upload)。

## Trick

trick 是作用于整个编译器的选项，而不是某一个命令：

| Trick | 用途 |
| --- | --- |
| `--platform:<name>` | 选项的默认值来自 `target.eva` 的 `@<name>`，而不是 `@target` |
| `--larch:<machine>` | `-t llvm` 的机器：`x86_64-linux`、`riscv64-linux`、某个内核或芯片 |
| `--libc` | 在 Linux 上使用 `-t llvm` 时，链接该机器的 glibc。默认没有 libc |

## 供 C 使用的库

使用 `static-archive` 或 `shared-object` 时，项目会给出一个库。只有带 [export](carla/unfold) 的函数才有 C 能找到的名称：

```carla file:src/main.crl | save
export int32 add_numbers = fn(int32 a, int32 b) { a + b }
```

```shell
carla build -o static-archive,shared-object
```

在 C 那边，请在头文件中写出相同的类型：`int32_t add_numbers(int32_t, int32_t);`。

库没有 `main`，也没有 `@_start`。

## References
- target.eva|eva/project-files
- 内核与芯片|morgana/microcontrollers

# 发布包 {#packages}

包是带有头文件的仓库。安装者只需输入一行，如果库已经构建好，那边就不用编译任何东西。

```shell
carla pkg -i author@lib        # into the project
carla pkg -i author@lib -g     # for all the projects
carla pkg -u author@lib        # update
```

仓库中的文件：

- `include.h.crl`，位于根目录、`lib-binaries` 或 `src`，是头文件：`extern` 函数和类型。安装后名为 `<repository>.h.crl`。
- `lib-binaries/`（如果存在）包含构建好的库，例如 `libfoo-x86_64-linux.so` 和 `libfoo-x86_64-windows.dll`。对应当前机器的会安装为 `libfoo.so`，同时安装同一架构下其他系统的版本。
- 如果没有该文件夹，Carla 会构建仓库中的项目并取用生成的库，所以它的 `target.eva` 需要在 `outputs` 中写 `shared-object`。

| | 库的位置 | 头文件的位置 | 导入 |
| --- | --- | --- | --- |
| 在项目中 | `./libs` | `./libs` | `@import("./../libs/foo.h.crl")`，从 `src` 导入 |
| 使用 `-g` | `~/.carla/shared` | `~/.carla/libs` | `@import("foo.h")` |

然后把 `"shared:foo"` 加到[构建产物](carla/build)的 `libs` 中。包来自 GitHub，`-p` 可以选择其他提供方。

## 发布第一个之前

- **头文件就是包。** 安装者首先读的是 `include.h.crl`：请在开头写一段注释，说明它的作用并给出一个小示例。
- **给你的名称加上自己的前缀**，例如 `ui_` 或 `http_`。头文件会直接进入别人的文件，与他们的名称放在一起。
- **只有 `export` 会离开库。** 没有它的函数，链接者找不到。
- **说明支持哪些系统**，即 `lib-binaries` 中有文件的系统。缺少时，`carla pkg` 会说明该包不适用于那台机器。

对于网页，`lib-binaries` 中的 `<repository>-web.js` 会安装为 `<repository>.js`，并进入使用者的页面。之后才打开的库命名为 `lib<repository>-<part>-<target>`。

# 编辑器 {#editors}

编辑器直接询问编译器本身，所以你输入时看到的错误就是 `carla build` 会给出的错误，显示的类型也是真实的类型。

```shell
carla lsp      # started by the editor, not by you
```

它是一个语言服务器：输入时的错误、补全、悬停提示、签名、跳转到定义、引用、符号、变量的类型以及格式化。它读取尚未保存的文本。

## Zed

扩展 [Carla](https://github.com/devlucasfs/carla-zed) 在一个包里提供 Carla、Eva 和 Sake 的高亮以及语言服务器。它使用 `PATH` 中的 `carla`，否则使用 `~/.carla/bin` 中的那个。要使用其他的，请在设置中写：

```json
{ "lsp": { "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } } } }
```

## 其他编辑器

任何支持 LSP 的编辑器都可以为 `.crl` 文件启动 `carla lsp`。在有 `target.eva` 的文件夹中，程序从它的 `main` 开始；`main` 没有导入的文件会单独检查。`constexpr` 按编辑器所在的机器求值。

## 格式化

它整理缩进和空格，最多保留一个空行，并对齐相邻的注记和注释。带注记的元组每行一个成员。除此之外，换行位置和你对齐的列都保持原样。括号、文本或注记尚未闭合时，它不做任何改动。

## 语言服务器的功能

除了错误之外：`rename` 会修改所有文件中的名称，如果有一处使用无法理解，就一处也不改；光标下名称的各处使用会高亮；颜色取决于每个名称是什么，所以类型和变量不会看起来一样。

# 已知限制 {#known-limitations}

在这里读到它们，好过在半夜才发现。它们是 alpha 阶段的缺口，而不是设计上的决定。

- **方法**不能有类型参数。[函数](carla/generics)可以。
- **元组中的数组**可以测量，但不能构建。`@json(text, ptr)` 可以填充位于已分配内存中的数组。
- **`@field(&p, ...)`** 只对第一个成员有效。请先把指针存入变量。
- **直接写在内建中的元组类型**，例如 `@sizeof(|int, byte|)`，会在逗号处被拆开。请用 `using` 给类型命名。
- **寄存器的位**（`reg[mem, 0x2000, 32, 0..3]`）只能用 `=` 和二进制字面量写入，用 `.*` 读取。带[字段](carla/register-types)的类型接受任何值。
- **通过指针访问一位**，例如在带 `self` 的函数中，是一次读取加一次写入，而不是一条指令。直接用名称的 `PORTB.led = true;` 在 Arduino Uno 上是一条 `sbi`。
- **`half` 与 `float16`**，以及 `short` 与 `int16`，是不同的名称：互相转换需要 `as`。
- **互相导入的文件**必须使用 `..@import`，不能带名称。
- **浮点数**在 x86_64 上和通过 LLVM 时可用，在 AVR 和 Xtensa 上不可用。`float16` 需要带 F16C 的处理器。
- **超过 64 位的数字**不能作为 C 函数的参数。在 Windows 上还没有测试过。
- **`nopanic!`** 在 panic 之后给出零，但不说明发生过 panic。如果这很重要，请返回 `|T, bool|`。
- **对硬件寄存器使用 `atomic!`** 可以编译，但只在[原子操作](carla/atomics)中所述的情况下才安全。
- **`asm!`** 只能写在函数里，操作数最多 64 位（ESP32 上为 32 位），函数的参数不能作为 `out`：请先复制到 `let`。
- **常见的全局名称**，例如 `c`、`i` 或 `total`，可能与标准库的局部变量冲突：错误会指向 `~/.carla/libs` 中的文件。

- **普通函数的参数**按机器保存它们的方式检查，而不是按名称。用 `float64` 代替 `int` 是错误，但用 `Id` 代替 `Price`、用 `int32` 代替 `int`，甚至用文本代替 `int`，都能通过。赋值、`return` 和[重载](carla/overloads)会检查确切的类型。
- **`break` 和 `continue`** 会跳过它们所结束的那一轮的 `defer`。`return` 会运行它们：请看 [defer](carla/defer)。
- **没有返回值就结束的函数**会给出零，而且没有警告。
- **`constexpr` 中的括号**会使条件为假：请看[编译时目标平台](carla/constexpr)。
- **在声明上方调用的重载函数**，如果在同一文件中，可能以 `Function ... not found` 结束。请把声明放在前面。

# 读懂错误 {#errors}

编译器的错误先显示位置，然后是编译器各部分对那一行的看法。其中只有一个原因是真正的原因，就是提到你的名称和类型的那一个。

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

这一行可能是声明、类型或表达式，每个解析器都会说明为什么不是自己负责的那种。`Unknown type` 和 `Every declaration starts with a type` 几乎出现在每个错误中：请跳过它们。最后一个才是真正发生的事。

箭头指向语句的开头，而不是确切的位置，所以遇到长行时请查看整行。

## 最常见的错误

| 提示 | 通常的原因 |
| --- | --- |
| `Expected ; or , after an expression, found ...` | **上一行**缺少 `;` |
| `Unclosed block(s) detected at end of input` | 有 `{`、`(` 或 `[` 没有闭合。编辑器的格式化会显示缩进从哪里开始不对 |
| `unknown symbol: 'x'` | 名称写法不同、缺少 `@import`，或另一个文件的常量没有 `our` |
| `x is already known` | `let` 使用了本代码块或外层已有的名称 |
| `mismatched types in Add: ...` | 一个运算中有两种类型：给其中一个加上 `as` |
| `can't assign a ... to ...`, `You defined ... as a ... but was found ...` | 值是另一种类型 |
| `You can't return a ..., because the expected type is ...` | 最后一个表达式或 `return` 的问题。如果出现 `void`，往往是多了一个 `;` |
| `-> needs a pointer to a tuple` | 变量是元组本身：请用 `let p := &x;` 和 `p->0.*` |
| `cannot take a reference to a temporary value` | 请用 `::` 代替点来调用 |
| `has no extended function` | 该方法不属于这个类型，或者没有导入包含 `extend` 的文件 |
| `Syntax error: 'x' is not an allocation` | 对参数进行了赋值。请复制到 `let` |
| `Norn: ...` | 宏、`@for` 或 `@match` 的问题，发生在编译器之前 |

## 没有行号的错误

`Comptime error when build` 来自 Morgana、汇编器或链接器。其中的名称属于生成的代码，但信息的末尾会有帮助：

| 提示 | 通常的原因 |
| --- | --- |
| `unknown name '...' in main` | 函数之外的变量，Carla 没有这种变量 |
| `Was expected 1 arguments, but was received 2` | 调用的参数数量不对 |
| `undefined reference to ...` | `extern` 对应的库不在[构建产物](carla/build)的 `libs` 中 |

如果怎么都说不通，请去掉函数的一半再构建。指向 `~/.carla/libs` 中文件的错误，几乎总是因为你的某个名称与那里的相同。

## 运行后停止

| 程序结束时 | 原因 |
| --- | --- |
| 代码 101，以及 `panic at file:line` | [panic](carla/panic) |
| `Segmentation fault`，在 shell 中为代码 139 | 通过 `nil` 读写，或读写了不属于你的内存 |
| `Floating point exception`，代码 136 | 整数除以零 |

## References
- 尚未完成的功能|carla/known-limitations
- 编辑器会在你输入时显示这些|carla/editors

# 语言的所有词汇 {#words}

全部词汇放得进一页。如果某个词不在这里，它就是你或某个库所写的名称。

| 关键字 | 位置 |
| --- | --- |
| `let`, `var`, `const`, `mut` | [变量与常量](carla/variables-and-constants)；方法中的 `mut self` 告诉读者它会修改值 |
| `fn`, `return`, `dyn`, `varargs` | [函数](carla/functions)、[一个函数用于所有类型](carla/generics)、[可变参数函数](carla/variadics) |
| `if`, `else`, `switch`, `case`, `default`, `where` | [If](carla/if), [switch](carla/switch), [concepts](carla/concepts) |
| `for`, `while`, `repeat`, `break`, `continue` | [循环](carla/loops) |
| `defer` | [Defer](carla/defer) |
| `using`, `ns_using`, `as`, `sizeof` | [类型名称](carla/using) |
| `extend`, `self` | [扩展](carla/extend)；`extend Concept for Type` 见 [concepts](carla/concepts) |
| `concept` | [Concepts](carla/concepts) |
| `namespace`, `set_symbol!` | [命名空间与符号](carla/namespaces) |
| `unfold`, `extern`, `export` | [声明](carla/unfold) |
| `our` | [导入](carla/imports) |
| `constexpr`, `runa` | [编译时目标平台](carla/constexpr) |
| `reg`, `reg_ok` | [寄存器与硬件](carla/registers)、[带字段的寄存器](carla/register-types)、[外设](carla/peripherals) |
| `ro`, `wo`, `rw`, `w1c`, `step` | 只在 `reg` 内使用：[字段](carla/register-types)、[外设](carla/peripherals) |
| `enum` | [枚举](carla/enum) |
| `syscall!` | [底层](carla/low-level) |
| `asm!` | [内联汇编](carla/asm) |
| `panic!`, `nopanic!` | [Panic](carla/panic) |
| `unsafe!` | [再次使用同一个名称](carla/if) |
| `volatile!` | [Volatile](carla/volatile) |
| `atomic!` | [原子操作](carla/atomics) |
| `thread!` | Linux 上 [threads](stdlib/threads) 的底层：请使用库 |
| `true`, `false`, `nil`, `nullptr`, `_` | [字面量](carla/literals)；`_` 忽略一个值，或不返回任何东西 |

| 内建 | 位置 |
| --- | --- |
| `@import`, `@outside`, `@pragma` | [导入](carla/imports) |
| `@_start` | [入门](carla/getting-started) |
| `@typeof`, `@typename`, `@sizeof`, `@alignof`, `@offsetof`, `@typeinfo`, `@fieldinfo`, `@fieldindex`, `@field`, `@note`, `@hasnote` | [类型反射](carla/reflection) |
| `@fieldtype`, `@elemtype`, `@fieldcount`, `@hasfield`, `@kind`, `@zero`, `@setfield`, `@getfield` | [作为值的类型](carla/type-builtins) |
| `@destruct` | [注记](carla/notes) |
| `@json`, `@jsonfree` | [JSON](carla/json)、[读取 JSON](carla/json-read) |
| `@define`, `@redef`, `@undef` | [宏](carla/macros) |
| `@for`, `@zip`, `@if`, `@elseif`, `@else`, `@assert`, `@embed` | [重复与选择代码](carla/norn-control) |
| `@match` | [自定义语法](carla/match) |
| `@uncert` | [errors](stdlib/errors) |
| `@error` | [编译时目标平台](carla/constexpr) |
| `@vtable` | [一个函数用于所有类型](carla/generics) |
