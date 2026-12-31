# 简介 {#introduction}

Runa 用一个约 100 行的 C 头文件在你的程序里运行 Lua。Carla 用它在编译时决定每个目标平台得到哪些代码。

- **你的构建规则就是一个脚本**，放在项目里，而不是编译器里的选项。
- **没有东西要生成。** 原生函数就是普通的 C 指针：没有绑定，没有桩代码，也没有动态 FFI。
- **明确的所有权。** 跨越边界的值要么由你释放，要么归 Runa 所有，绝不会两者都是。
- **一个小型库**，用 Rust 编写，带 C ABI，可用于 C、C++、Rust、Zig 和 Carla。

```lua file:main.lua
local board = { name = "devkit", baud = 115200 }

print("board: " .. board.name)
if board.baud == 115200 then
    print("fast serial")
end
```

```output
board: devkit
fast serial
```

它是 Lua 的一个子集，而不是替代品。选择它之前请阅读[目前还不能用的功能](runa/limitations)。

## References
- 源码|https://github.com/devlucasfs/runa
- Carla 用它做什么|runa/constexpr

# 在 Carla 中：constexpr {#constexpr}

`constexpr` 的条件就是 Lua，所以可以用 `and`、`or` 和你自己起的名称来描述目标平台。C 的预处理器只认识数字。

```carla
c_strz platform = fn() {
    constexpr(runa: os == Linux and arch == x86_64) { return "Linux on a PC"; }
    constexpr(runa: os == Darwin) { return "a Mac"; }
    constexpr(runa: os == NO_OS) { return "a chip"; }
    "something else"
}

-- in main
io.println(platform());
```

```output
Linux on a PC
```

条件为假时，代码块在编译器看到之前就被移除。里面可以使用这个目标平台没有的系统调用或寄存器。

## References
- 可以使用的名称|carla/constexpr

# 你自己的定义 {#definitions}

`core/constexpr.lua` 属于你的项目。在里面加一个名称，它就成为构建的一个开关，不需要记住任何选项。

```lua file:core/constexpr.lua | append
-- at the end of the file
local debug = 1
local board = "devkit"
local devkit = "devkit"
```

```carla file:src/main.crl
const io := @import("stdio");

@_start
int main = fn() {
    constexpr(runa: debug == 1) { io.println("debug build"); }
    constexpr(runa: board == devkit and os == Linux) { io.println("devkit on Linux"); }
    constexpr(runa: board == "factory") { io.println("factory"); }
    0
}
```

```output
debug build
devkit on Linux
```

文件开头是 Carla 认识的目标平台：操作系统、架构、ABI 和 GPU 系列。一个定义只影响包含它的项目。

# 语言 {#language}

会 Lua 就会这个。下面这些部分，本站的测试在每次改动时都会运行。

```lua file:main.lua
local a, b = 6, 7
print(a * b)
print(2 + 3 * 4)
print(7 // 2)
print(10 % 4)
print("answer: " .. a * b)
```

```output
42
14
3
2
answer: 42
```

## 表

用名称，或用从 1 开始的位置：

```lua file:main.lua
local dev = { name = "Lucas", age = 17 }
dev.age = 18
print(dev.name .. " is " .. dev.age)

local colors = { "purple", "pink" }
print(colors[2])
```

```output
Lucas is 18
pink
```

## 条件

`and` 和 `or` 的每一边都是一个比较。`not` 可以放在比较前面。

```lua file:main.lua
local n = 7
if n > 5 and n < 10 then print("in range") end
if n == 0 or n % 2 == 1 then print("odd") end
if not n == 2 then print("not two") end
```

```output
in range
odd
not two
```

## 循环与函数

目前循环要放在文件末尾：请看[限制](runa/limitations)。

```lua file:main.lua
for i = 1, 6, 2 do print(i) end
```

```output
1
3
5
```

```lua file:main.lua
local n = 0
while n < 2 do
    print("turn " .. n)
    n = n + 1
end
```

```output
turn 0
turn 1
```

```lua file:main.lua
function area(w, h)
    return w * h
end
print(area(6, 7))
```

```output
42
```

# 嵌入到 C 中 {#embedding}

三次调用：启动、加载、释放。`print` 没有内置，因为住在你程序里的运行时不应该决定你的文本去哪里。

```lua file:main.lua | save
print("Hello from Lua!")
```

```c file:host.c | libs:runa
#include <stdio.h>
#include "runa.h"

static void print(Runa *runa) {
    RunaValueFFI val = runa_peek_arg(runa, 0);         // first argument
    char *str = runa_value_to_string(runa, val);
    printf("print from C: %s\n", str);
    runa_optional(RUNA_FREE_STRING_BY_VALUE, runa_str_free, str, val);
    runa_value_free(val);
}

int main(void) {
    Runa *runa = runa_start();
    runa_push_function(runa, "print", (runa_callback)print, 1);   // 1 argument
    runa_loadfile(runa, "main.lua");
    runa_free(runa);
    return 0;
}
```

```output
print from C: Hello from Lua!
```

```shell
cc host.c -I include -L ~/.carla/bin -lruna -Wl,-rpath,$HOME/.carla/bin -o host
```

# 与 C 交换值 {#values}

数据以表的形式传入，以带标签的值返回，所以配置脚本不需要你自己写解析器。

```c file:host.c | libs:runa
#include <stdio.h>
#include "runa.h"

static void double_it(Runa *runa) {
    RunaValueFFI n = runa_peek_arg(runa, 0);
    runa_push_result(runa, make_integer(as_integer(n) * 2));   // the return value
}

int main(void) {
    Runa *runa = runa_start();
    runa_push_function(runa, "double_it", (runa_callback)double_it, 1);

    runa_push_field(runa, "name", make_string("Lucas"));
    runa_push_field(runa, "age", make_integer(17));
    runa_push_table(runa, "dev", 2);                           // takes the last 2 fields

    RunaValueFFI age = runa_loadstring(runa, "return double_it(21)\n");
    printf("%zu\n", as_integer(age));

    RunaValueFFI name = runa_loadstring(runa, "return dev.name\n");
    printf("%s\n", as_string(name));
    runa_value_free(name);

    runa_free(runa);
    return 0;
}
```

```output
42
Lucas
```

`runa_loadstring` 在已有的状态上运行，之后再恢复它：代码片段可以读取你的表，但不能破坏它们。

## 调用 Lua 函数

回调在函数的作用域创建之后运行。在那里放入函数将作为局部名称看到的内容。

```lua file:main.lua | save
function double_width()
    local w = size.w
    return w * 2
end
```

```c file:host.c | libs:runa
#include <stdio.h>
#include "runa.h"

static void scope(Runa *runa) {
    runa_push_field(runa, "w", make_integer(6));
    runa_push_field(runa, "h", make_integer(7));
    runa_push_table(runa, "size", 2);
}

int main(void) {
    Runa *runa = runa_start();
    runa_loadfile(runa, "main.lua");
    RunaValueFFI r = runa_spawn_function(runa, "double_width", (runa_callback)scope);
    printf("%zu\n", as_integer(r));
    runa_free(runa);
    return 0;
}
```

```output
12
```

# C API {#api}

全部内容放得进一张表，每个函数都接收 `runa_start` 给你的 `Runa *`。

| 函数 | 用途 |
| --- | --- |
| `runa_start()`, `runa_free(runa)` | 创建和销毁运行时 |
| `runa_loadfile(runa, path)` | 运行一个文件 |
| `runa_loadstring(runa, text)` | 在当前状态上运行一段文本；得到它返回的内容 |
| `runa_push_function(runa, name, fn, argc)` | 公开一个 C 函数 |
| `runa_peek_arg(runa, i)` | 调用的第 `i` 个参数，从 0 开始 |
| `runa_push_result(runa, value)` | C 函数的返回值 |
| `runa_push_field(runa, key, value)` | 下一个表的一个字段 |
| `runa_push_table(runa, name, n)` | 由最后 `n` 个字段组成的表 |
| `runa_spawn_function(runa, name, scope)` | 从 C 调用 Lua 函数 |
| `runa_value_to_string(runa, value)`, `runa_str_free(str)` | 值的文本；释放该文本 |
| `runa_value_free(value)` | 释放一个值 |

值用 `make_string`、`make_integer`、`make_float`、`make_boolean` 和 `make_nil` 创建，用 `as_string`、`as_integer`、`as_float` 和 `as_boolean` 读取。`tag` 字段说明它是哪一种。

# 已知限制 {#limitations}

Runa 还很年轻。下面这些是合法的 Lua，但目前在 Runa 中会失败，你可以据此避开它们。

- **`else` 和 `elseif`** 会使程序停止。请为每种情况写一个 `if`。
- **`true`、`false` 和 `nil`** 还不是字面量。请用 `1` 和 `0`。
- **函数里的循环**，以及 `for` 里的另一个 `for`，不会运行。
- **循环之后的内容** 运行得太早，在第一轮之后就运行了。把循环放在文件末尾，也不要用它来累加数字。
- **同一个运算里的两个字段**，如 `size.w * size.h`，会使程序停止。先把其中一个复制到 `local`。
- **表达式不能以括号开头**：要写 `3 * (1 + 2)`，不要写 `(1 + 2) * 3`。负数也不能放在开头。
- **表里的表** 不能打印，也不能用两个点读取。
- **全局变量** 不存在：请用 `local` 声明。
- **Lua 的标准库** 没有包含在内。需要什么就从 C 公开什么。
