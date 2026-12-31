# 概述 {#overview}

标准库就是普通的 Carla 代码：你可以打开 `~/.carla/libs` 把它全部读完。几乎所有内容都能在 Linux、Windows、macOS 和 Android 上使用，不需要 C 库，每个文件的开头都列出了它的函数。

| 文本与数字 | 内容 |
| --- | --- |
| [stdio](stdlib/stdio) | `print`、`println`、`printf`、`sprintf`、带缓冲的输出 |
| [strings](stdlib/strings) | `string`、`heap_string`、`trim`、转换 |
| [text](stdlib/text) | 在各种文本中搜索、截取、分割和替换 |
| [regex](stdlib/regex) | 线性时间的正则表达式 |
| [numbers](stdlib/numbers) | 整数的方法，以及浮点数的排序 |
| [math](stdlib/math) | 浮点数、方程、几何、统计、多项式、矩阵 |
| [random](stdlib/time-and-random) | 随机数 |

| 数据与内存 | 内容 |
| --- | --- |
| [containers](stdlib/containers) | 向量和映射 |
| [algo](stdlib/algo) | 排序和搜索 |
| [memory](stdlib/memory)、[mem](stdlib/mem) | `alloc`、`dump`；复制、填充、比较 |
| [arena, nashj](stdlib/allocators) | 为大量小对象提供更快的内存 |
| [concepts](stdlib/concepts) | `Ordered`, `Summed`, `Hashed`, `Text`, `Writer`... |
| [errors](stdlib/errors) | `error` 类型、`err()` 和 `what()` |
| `json` | [@json](carla/json) 在运行时的那一半 |

| 系统 | 内容 |
| --- | --- |
| [threads](stdlib/threads) | 线程、锁、通道、工作线程 |
| [parallel, parallel_math](stdlib/parallel) | 用所有内核排序、搜索和做矩阵乘法 |
| [files](stdlib/files) | 文件和文件夹，带缓冲 |
| [clock](stdlib/time-and-random) | 时间和休眠 |
| [sys](stdlib/sys) | `read`, `write` |
| [net/request, net/dns](stdlib/net) | TCP 客户端和 DNS 查询 |
| [hal](stdlib/hal)、[embedded](stdlib/embedded) | 开发板的引脚和总线，以及适用于任何开发板的驱动 |

`basic` 会带上 `strings`，`utils` 里有 `bswap16` 和 `bswap32`。其余的（`floats`、`json_read`、`wide`、`wide_text`、`reflect`、`panic`、`entry`）是语言的组成部分，会自动引入。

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
- 导入的工作方式|carla/imports

# stdio {#stdio}

`printf` 知道每个参数的类型，所以没有会写错的 `%d` 或 `%s`：一个 `%` 适用于所有类型。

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

| 文本中 | 打印 |
| --- | --- |
| `%` | 下一个参数 |
| `%:N` | 第 `N` 个参数，从 0 开始 |
| `%:#` | 下一个参数，任何类型，按 Carla 的写法 |
| `%%` | 一个百分号 |

## 任何值

`%:#` 也能打印元组和数组，所以不用为了查看数据而写函数。每个成员占一行，带有 `id` 注记时会显示名称：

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

数组以 `&list` 传入。指向元组或数组的指针会打印它所指的内容，其他指针则打印地址，或 `nil`。没有使用 `%:#` 的程序不会带上打印它们的代码。

## 内存中的文本

`sprintf` 给出一个 `heap_string`，由你来释放：

```carla
-- in main
let line := io.sprintf("%-%", "stm32", 405);
defer line.deinit();
io.println(line);
```

```output
stm32-405
```

## 带缓冲的输出

每次 `print` 都是一次系统调用。缓冲区会把成千上万次合并为一次，在高频循环里这正是你需要的：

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

`print`、`println` 和 `printf` 把缓冲区作为第一个参数。`init` 的第二个参数表示是否在每次调用结束时写出；如果不是，`.flush()` 会写出等待中的内容，`.deinit()` 会写出并释放内存。

## 读取一行

`read_until(buffer, size, end)` 从标准输入读取，直到遇到某个字节，并给出读取的数量：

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

`string` 由长度和指针组成，所以 `len()` 没有开销，截取一段也不会复制任何内容。

| 函数 | 结果 |
| --- | --- |
| `"text"::to_string()` | 基于 `c_strz` 的 `string`，不复制 |
| `string.init(size, ptr)`, `string.init_heap(size, ptr)` | 基于你已有内存的 `string`；`heap_string`，用 `deinit` 释放它 |
| `.len()` | 字节长度 |
| `.as_cstr()` | 指针，类型为 `c_strz` |
| `.trim()`, `.trim_left()`, `.trim_right()` | 就地去掉两端的空格 |
| `.deinit()` | 释放 `heap_string` |
| `strcmp_z(a, b)` | 两个 `c_strz` 相等时为 0 |
| `c.is_space()` | 某个 `char` 是否为空格 |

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

`string`、`heap_string` 和 `c_strz` 有相同的方法，所以不用为了搜索而转换文本。方法接收另一段文本时，可以是三者中的任何一种，也可以是单个字节。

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

| 种类 | 方法 |
| --- | --- |
| 查看 | `is_empty`, `at`, `first`, `last`, `equals`, `equals_ignore_case`, `compare`, `hash`, `index_of`, `last_index_of`, `contains`, `count_of`, `starts_with`, `ends_with`, `is_ascii`, `is_utf8`, `letters`, `is_integer` |
| 截取 | `view`, `substring`, `take`, `skip`, `take_last`, `skip_last`, `trimmed`, `trimmed_start`, `trimmed_end`, `before`, `after`, `without_prefix`, `without_suffix`, `split`, `lines`, `words` |
| 生成 | `copy`, `plus`, `upper`, `lower`, `reversed`, `repeated`, `replaced`, `pad_start`, `pad_end` |
| 解析 | `to_int`、`to_uint`、`to_bool`，给出 `\|value, ok\|` |

**截取**类的方法给出一个指向相同字节的 `string`：没有开销，与原文本存活时间相同。**生成**类的方法给出 `heap_string`，由你来调用 `deinit`。

## 构建文本

`text_buf` 会随着写入而增长：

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

任何模式、任何文本都不会使它变慢的正则表达式：时间只随文本的大小增长。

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

| 方法 | 结果 |
| --- | --- |
| `regex.init(pattern)`, `.ok()` | 表达式，以及模式是否正确 |
| `.matches(text)`, `.matches_all(text)` | 文本中某处是否匹配，或整段文本是否匹配 |
| `.find(text)` | `\|string, bool\|`，包含第一个匹配 |
| `.group(n)`, `.has_group(n)` | 上一次匹配中第 `n` 个括号里的片段 |
| `.find_all(text)` | 遍历所有匹配：`while it.next(&found) { ... }` |
| `.count_of(text)` | 有多少个 |
| `.replaced(text, with)` | 一个 `heap_string`，其中 `$1` 是第一个分组 |

| 模式中 | 含义 |
| --- | --- |
| `a.c`, `[a-z_]`, `[^...]` | 任意字符、其中之一、都不是 |
| `a\|b`, `(a)`, `(?:a)` | 二选一、分组、不保留的分组 |
| `\d` `\w` `\s`, `\D` `\W` `\S` | 数字、单词字符、空白，以及它们的反义 |
| `a*` `a+` `a?` `a{2,5}` | 数量。后面加 `?` 表示尽可能少 |
| `^` `$` `\b` `\B` | 开头、结尾、是否为单词边界 |
| `(?i)`, `(?m)` | 写在开头：忽略大小写、`^` 和 `$` 对每一行生效 |

## Footer
文本是 UTF-8，所以 `.` 匹配一个完整的字符。模式里不能引用分组。不要在两个线程中使用同一个 `regex`。

# numbers {#numbers}

各种大小的整数都有相同的方法，不论是否带符号。浮点数在这里有 `equals`、`compare`、`zero` 和 `plus`，其余的在 [math](stdlib/math) 中。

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

| 种类 | 方法 |
| --- | --- |
| 排序 | `min`, `max`, `clamp`, `compare`, `equals`, `abs_diff`, `lowest`, `highest` |
| 算术 | `plus`, `zero`, `pow`, `gcd`, `lcm`, `sqrt`, `log2`, `log10`, `div_ceil`, `is_even`, `is_odd` |
| 位 | `count_ones`, `leading_zeros`, `trailing_zeros`, `rotate_left`, `rotate_right`, `swap_bytes`, `reverse_bits`, `bit`, `set_bit`, `clear_bit`, `flip_bit`, `size_bits` |
| 溢出 | `add_checked`、`sub_checked`、`mul_checked` 给出 `\|value, ok\|`；`add_capped`、`sub_capped` 停在极限值 |
| 文本 | `to_hex`, `to_binary`, `to_base`, `digits` |
| 有符号 | `abs`, `sign`, `is_negative`, `unsigned_abs` |
| 无符号 | `is_power_of_two`, `next_power_of_two` |
| `char`、`byte`、`uint8` | `is_digit`、`is_letter`、`upper` 等 |

# math {#math}

用纯 Carla 编写的浮点数学，不需要 C 库：在每个系统上都得到相同的数字。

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

| 种类 | 内容 |
| --- | --- |
| 浮点数的方法 | `abs`, `sign`, `floor`, `ceil`, `round`, `trunc`, `fract`, `min`, `max`, `clamp`, `lerp`, `is_nan`, `is_infinite`, `sqrt`, `cbrt`, `root(n)`, `hypot`, `exp`, `exp2`, `ln`, `log2`, `log10`, `pow`, `powi`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `to_degrees`, `to_radians` |
| 文本的方法 | `to_float`，给出 `\|value, ok\|` |
| 求根 | `square(x, n)`，任意次方根 |
| 方程 | `linear`, `bhaskara`, `bhaskara_complex`, `cubic`, `zero_of` |
| 几何 | `thales`, `hypotenuse`, `leg`, `heron`, `law_of_cosines`, `law_of_sines`, `angle_between`, `distance`, `slope` |
| 计数 | `factorial`, `arrangements`, `combinations`, `fibonacci`, `is_prime`, `ap_term`, `ap_sum`, `gp_term`, `gp_sum` |
| 统计 | `sum`、`mean`、`variance`、`deviation`，接收一个 `float64*` 和数量 |
| 函数 | `derivative_at`, `integral_of` |

`thales(a, b, c)` 就是 `a / b = c / d` 中的 `d`，即比例法则。

## 多项式

`poly` 接收从最高次项开始的系数。除法给出商、余数，以及是否可行：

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

它有 `add`、`sub`、`mul`、`div`、`value`、`derivative`、`integral`、`scaled`、`power` 和 `roots`。

## 矩阵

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

它有 `identity`、`add`、`sub`、`mul`、`scaled`、`transposed`、`det`、`inverse` 和 `solve`。对于大矩阵，[par_mul](stdlib/parallel) 会使用所有内核。

## Footer
误差在最后一两位数字。角度以弧度为单位，超过一百万圈之后，`sin` 等函数会损失精度。

# containers {#containers}

任意类型的向量和映射。每一种都是一个宏，它会生成类型及其方法，所以要写在函数外面。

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

| 类型 | 方法 |
| --- | --- |
| `VEC(Name, T)` | `init`, `deinit`, `size`, `is_empty`, `items`, `clear`, `reserve`, `push`, `push_all`, `pop`, `at`, `set`, `insert`, `remove`, `swap_remove` |
| `MAP(Name, K, V)` | `init`, `deinit`, `size`, `clear`, `has`, `get`, `set`, `slot`, `remove`, `next`, `key`, `value` |

`get` 给出 `\|value, ok\|`。`swap_remove` 用最后一个元素填补空位，所以不会移动其他元素。

## Footer
映射的键需要 `hash` 和 `equals`。数字和文本已经有了，来自 `numbers` 和 `text`；你自己的类型请[扩展它](carla/extend)。映射中的文本不会被复制：它们必须与映射存活同样久。

# algo {#algo}

在任何列表中排序和搜索：只需指向第一个元素的指针，以及元素数量。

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

| 类型需要 | 函数 |
| --- | --- |
| `Ordered`：`compare` 和 `equals` | `sort`, `sort_items`, `is_sorted`, `search`, `search_items`, `min_of`, `max_of` |
| `Equal`：`equals` | `place_of`, `has_item`, `count_items` |
| `Summed`：`zero` 和 `plus` | `sum_of` |
| 没有要求 | `reverse_items` |

数字全部具备；文本在引入 [text](stdlib/text) 后，除 `Summed` 外都具备。`search` 需要已排序的列表。`sort_items` 会保持相等元素的顺序；`sort` 不会，但不使用额外内存。元素不存在时，`place_of` 给出元素总数。

## 你自己的类型

给它对应的 [concept](stdlib/concepts)，同样的函数就能用：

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
- 用所有内核做同样的事|stdlib/parallel

# memory {#memory}

两个函数，一进一出，在代码里都看得见。你的程序背后没有分配器在运行。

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

内存在得到时已清零。`alloc` 背后是什么取决于目标平台：Linux 上是 `mmap`，Windows 上是 `VirtualAlloc`，STM32 上是空闲内存，ESP32 上是 ESP-IDF 的堆。

# mem {#mem}

复制、填充、比较和搜索字节块，在处理器支持的情况下一次 64 字节。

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

| 函数 | 作用 |
| --- | --- |
| `memcpy`, `memmove` | 复制；两处重叠时用 `memmove` |
| `memset`, `memzero` | 填充；值可以是 `int`、`byte`、`char` 或 `uint8` |
| `memcmp`, `memeq` | 比较：哪个在前，或仅判断是否相等 |
| `memchr`, `mem_find` | 查找一个字节，或一个片段 |
| `strlen` | 任何文本的大小 |
| `copy_items`, `move_items`, `fill_items`, `swap` | 同上，但按元素而不是字节计数 |

# 分配器 {#allocators}

`alloc` 每次都向系统申请内存。创建成千上万个小对象的程序，用下面这些会快得多，要释放的也更少。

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

| 类型 | 用于 | 方法 |
| --- | --- | --- |
| `arena` | 同时结束的许多对象 | `init`, `take`, `reset`, `deinit` |
| `pool` | 大小相同的许多对象 | `init(size)`, `take`, `give`, `deinit` |
| `nashj` | 在一个有上限的区域里存放各种大小的对象 | 见下文 |

## nashj

*Nashj*（编织）给出的是句柄而不是地址。因此它可以移动内存块来填补空隙，并在句柄已经释放时告诉你。每个块前面都没有头部信息。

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

`room` 是区域末尾仍然空闲的大小，`capacity` 是区域的总大小，`reset` 一次释放全部内容。

## Footer
没有 `mutex` 时，它们都不能同时被两个线程使用。

# concepts {#concepts}

库对类型提出的问题，你的函数也可以直接使用。你的类型只要有了这些方法，就会自动满足。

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

| Concept | 要求 |
| --- | --- |
| `Equal` | `equals` |
| `Ordered` | `equals` 和 `compare`，后者给出小于 0、0 或大于 0 |
| `Hashed` | `equals` 和 `hash` |
| `Summed` | `zero` 和 `plus` |
| `Any`、`Bytes` | 没有要求；`data` 和 `size`。它们在 [mem](stdlib/mem) 中 |
| `Bounded` | `lowest`, `highest` |
| `Number`、`Signed`、`Integer`、`Unsigned` | [numbers](stdlib/numbers) 中的方法 |
| `Text`、`Printable` | `data` 和 `size`；`to_string` |
| `Reader`, `Writer` | `read`; `write` |

`numbers` 把它们给了整数，并把 `Equal`、`Ordered` 和 `Summed` 给了浮点数，浮点数其余的在 `math` 中。`text` 把它们给了文本。对你自己的类型，`extend Ordered for Point { }` 会检查没有遗漏：请看 [concepts](carla/concepts)。

# errors {#errors}

错误是与结果一起返回的值。调用者在类型中就能看到它，也没有需要展开的异常。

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

`e.what()` 是错误的文本，一个 `string`。在返回值或错误的函数中，`@uncert(T)` 是 `|T, error|` 的简写：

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

其他一切都由这两个调用构成，在每个系统上名称都相同。当你已经有描述符又不需要缓冲时使用它们。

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

`read(fd, buffer, size)` 给出字节数，结束时为 0，出错时为负数。在微控制器上，`write` 会写到串口。

# net {#net}

一个 TCP 客户端和一个 DNS 查询，大约 200 行，你可以读完。要与自己网络中的服务器通信，这就够了，不用引入别的库。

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

| 函数 | 用途 |
| --- | --- |
| `http_client.init()` | 打开套接字 |
| `.connect(host, port)` | host 是地址，或要查询的名称（`c_strz` 或 `string`）。给出 `\|int, error\|`，无人应答时数字为负 |
| `.send(text)` | 发送一个 `string`。给出 `\|int, error\|`。 |
| `buffer.read_http(&client)` | 读取到 `.[byte; N]` 中。给出 `\|int, error\|`，包含字节数 |
| `.deinit()` | 关闭套接字 |
| `net/dns` 的 `resolve_ipv4(name)` | 名称对应的地址，或 0 |

## Footer
它只支持 x86_64 上的 Linux，也没有 TLS。要做服务器，请看 [carla-http](https://github.com/devlucasfs/carla-http)。


# threads {#threads}

同时做多件事，在 Linux、Windows、macOS、Android 和 ESP32 上用同样的代码。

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

| 类型 | 用于 |
| --- | --- |
| `thread` | `start(::f, pointer)`、`ok`、`join` 等待它结束，`detach` 不再管它 |
| `parallel(count, ::f, pointer)` | 在每个内核上调用 `f(pointer, from, to)`，直到 `0..count` 全部完成 |
| `parallel_of(count, ::f<T>, @vtable(T), pointer)` | 同上，用于带有 [concept](carla/generics) 的 `f` |
| `workers` | 常驻并领取任务的线程：`init(n)`、`run(::f, pointer)`、`wait`、`deinit` |
| `mutex` | 一次一个：`lock`、`try_lock`、`unlock` |
| `rwlock` | 多个读或一个写：`read`、`done_reading`、`write`、`done_writing` |
| `semaphore` | 最多 `n` 个在内：`init(n)`、`take`、`try_take`、`give` |
| `signal` | 休眠直到有变化：`wait(&mutex)`、`wait_ms`、`one`、`all` |
| `countdown` | 等待多件事完成：`add(n)`、`done`、`wait` |
| `once` | `run(::f)` 只在第一次时调用它 |
| `CHANNEL(Name, T)` | 线程之间的元素队列：`init(room)`、`send`、`receive`、`try_receive`、`size`、`close`、`deinit` |
| `cores()`, `thread_id()`, `thread_yield()` | 内核数量、当前是哪个线程、让其他线程运行 |

## 没有竞争地共享

两个线程都使用、且其中一个会修改的东西，要放进 [atomic!](carla/atomics) 或用 `mutex` 保护：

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

## 发送值

通道往往比锁更简单：一边生产，一边使用。`receive` 会等待，当通道已关闭且为空时，它的 `ok` 为假。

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
线程正在使用锁时，不要复制或移动它：请传递它的地址。线程接收的东西必须存活到线程结束。`main` 返回时，所有线程都会结束。Arduino Uno 和 STM32 没有线程，只有 `atomic!`。

## References
- 原子操作与内存序|carla/atomics
- 用所有内核排序和搜索|stdlib/parallel

# parallel {#parallel}

[algo](stdlib/algo) 的功能，使用所有内核。结果与单线程相同，浮点数求和也一样，不会随内核数量变化。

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

| 函数 | 单线程版本 | 实测提升 |
| --- | --- | --- |
| `par_sort` | `sort` | 400 万个数字，4 倍 |
| `par_sort_items` | `sort_items` | 200 万对数据，4 倍 |
| `par_min_of`, `par_max_of` | `min_of`, `max_of` | 32 MB，3.5 倍 |
| `par_sum_of` | `sum_of` | 32 MB，4.5 倍 |
| `par_count_items`, `par_place_of` | `count_items`, `place_of` | 32 MB，3 倍 |
| `parallel_math` 的 `par_mul(a, b)` | `a.mul(b)` | 800 x 800 的矩阵，5 倍 |

在 6 核 12 线程的 Ryzen 5 4600G 上测得。只读一遍列表的函数最终受限于内存速度，更多内核也改变不了。每个函数要求的 concept 与 [algo](stdlib/algo) 中相同。

启动线程约需四分之一毫秒，所以小列表会自动使用单线程版本：排序少于 4 万个元素，其余少于 12 MB。

## Footer
排序会使用与所接收列表同样大小的额外内存。其他情况可以用 [threads](stdlib/threads) 中的 `parallel`。

# files {#files}

读取、写入和移动文件与文件夹，在每个系统上调用方式都相同。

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

| 种类 | 内容 |
| --- | --- |
| 整个文件 | `read_file(name)` 给出 `\|heap_string, bool\|`；`write_file(name, text)` |
| 名称 | `file_exists`, `remove_file`, `rename_file(from, to)`, `make_folder`, `remove_folder` |
| `file` | `open(name, mode)`, `ok`, `read`, `write`, `seek`, `seek_end`, `position`, `size`, `read_rest`, `close` |
| 模式 | 一个[枚举](carla/enum)，`file_mode`：`.read`、`.write`（从头写）、`.append`、`.update`。`FILE_READ`、`FILE_WRITE`... 这些名称仍然可用 |
| `reader` | `init(file)`, `read_line`, `read_byte`, `read`, `deinit` |
| `writer` | `init(file)`, `write`, `write_line`, `write_byte`, `flush`, `deinit` |

`reader` 和 `writer` 会在内存中保留文件的一部分，所以许多小的读取不会变成许多系统调用。`file.stdin()` 和 `file.stdout()` 也能与它们一起使用。

# 时间与随机 {#time-and-random}

测量、等待和掷骰子。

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

| `clock` | 结果 |
| --- | --- |
| `clock.now()` | 一个起点，带有 `elapsed_ns`、`elapsed_us`、`elapsed_ms` 和 `lap` |
| `sleep_ms(ms)`, `sleep_ns(ns)` | 不占用处理器地等待 |
| `unix_seconds()`, `unix_ns()` | 自 1970 年以来的时间 |

| `random` | 结果 |
| --- | --- |
| `random.init(seed)` | 骰子 |
| `.next()`, `.below(n)`, `.between(a, b)`, `.coin()` | 64 位、0 到 `n` - 1、`a` 到 `b`、真或假 |
| `shuffle(&dice, list, count)` | 打乱列表 |

## Footer
`random` 很快，并且有意可重复：不要用于密码或密钥。

# hal {#hal}

用一种方式使用 Arduino Uno、ESP32 和 STM32F103（"blue pill"）的引脚与总线。同一个程序可以为三者编译。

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

| 类型 | 方法 |
| --- | --- |
| `gpio` | `init(pin)`, `output`, `input`, `input_pullup`, `high`, `low`, `write`, `toggle`, `read`, `pulse(us)`, `start_pwm`, `pwm(0..255)`, `start_analog`, `analog` |
| `uart` | `init(baud)`, `print`, `println`, `put`, `write`, `flush`, `ready`, `get`, `read_line` |
| `spi` | `init(select, hz)`, `begin`, `end`, `swap`, `write`, `exchange` |
| `i2c` | `init(sda, scl, khz)`、`found`、`write`、`read`、`set`、`get`，使用 7 位地址 |
| `ticker` | `init(ms)`、`due`：每隔若干毫秒做一件事，不阻塞其他部分 |
| `button` | `init(pin)`、`pressed`：接地，已消除抖动 |
| 时间 | `millis`, `micros`, `delay_ms`, `delay_us` |

`LED`、`SDA` 和 `SCL` 是各开发板自己的，`ANALOG_MAX` 是 `analog` 的最大值。写程序时就已知的引脚，用名称访问更快，例如 `pins.d13.high()`：Uno 上是 `d0` 到 `d13` 和 `a0` 到 `a5`，ESP32 上是 `io2`，STM32 上是 `pc13`。它只是一条指令。

```shell
carla build -t avr_atmega328p -M arduino
carla build -t xtensa_lx7 -M esp32
carla build -t llvm --larch:stm32f103
```

## Footer
已在真实的 Uno 和真实的 ESP32 上测试。STM32 在模拟器中测试。

## References
- 为任何开发板编写驱动|stdlib/embedded
- 手动操作寄存器|carla/registers

# embedded {#embedded}

驱动只写一次，就能用于任何 HAL：Carla 的、你自己的，或同一芯片上的两个。驱动只说明它需要哪些方法，别的都不管。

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

| Concept | 方法 |
| --- | --- |
| `Output`、`Input`、`Pin` | `high()`、`low()`；`read() -> bool`；两者都有 |
| `Wire` | `Pin` 的方法，其中 `high` 只是释放线路 |
| `Pwm`, `Analog` | `pwm(uint8)`; `analog() -> int` |
| `Clock` | `micros() -> uint32`, `delay_us(int)` |
| `Serial` | `put(uint8)`, `ready() -> bool`, `get() -> uint8` |
| `SpiBus` | `begin()`, `end()`, `write(byte*, int)`, `exchange(byte*, int)` |
| `I2cBus` | `write(uint8, byte*, int) -> bool`, `read(uint8, byte*, int) -> bool` |

[hal](stdlib/hal) 的类型全部具备，`chip_clock` 是它的时钟。驱动只编译一次，通过[隐藏的表](carla/generics)取得每个引脚和总线的方法：两条总线不会占用两倍闪存。

这些适用于任何 HAL：

| 函数 | 用途 |
| --- | --- |
| `say`, `say_line`, `hear_line` | 在任何 `Serial` 上收发文本 |
| `wait_ms` | 用任何 `Clock` 等待 |
| `i2c_found`, `i2c_set`, `i2c_get` | `I2cBus` 上的设备及其寄存器 |
| `wire_write`, `wire_read` | 由两个 `Wire` 和一个 `Clock` 组成的 I2C |
| `pin_swap` | 用任意三个引脚收发一个 SPI 字节 |
| `debounce`, `every` | 消除抖动的按钮；每隔若干微秒做一件事 |
