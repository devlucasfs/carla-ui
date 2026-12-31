# 简介 {#introduction}

Eva 是一门会稍微思考的配置语言：它读取环境变量、重复使用一个值、选取默认值，所以你的程序拿到的是可以直接使用的数据。

- **看起来轻松。** `@namespace`，然后是 `name: value`。缩进没有任何含义，映射也不需要逗号。
- **23 个函数。** 默认端口或来自 `$HOME` 的路径，在文件里只是一行，而不是每个读取它的程序里的代码。
- **不是编程语言。** 没有循环，没有用户函数，没有意外：文件总会读完。
- **嵌入体积小。** 一个带 C ABI 的库，以及 C 和 C++ 的头文件。

```eva file:config.eva
@project
name: "Morning coffee"
version: "3.20"
stable: true

@server
host: else(env("COFFEE_HOST"), "localhost")
port: 8080
url: format("http://{}:{}", ref(host), ref(port))
```

```output
name: "Morning coffee"
version: "3.20"
stable: true
host: "localhost"
port: 8080
url: "http://localhost:8080"
```

用 JSON 做同样的事，默认主机和地址都需要在你的程序里写代码。

## References
- Carla 项目里的 target.eva|eva/project-files
- 源码|https://github.com/carla-repos/eva

# 命名空间 {#namespaces}

`@name` 开始一个小节，直到下一个小节为止。你总能知道一个值在哪里，因为不会因为少了两个空格而意外嵌套小节。

```eva file:config.eva
@target
name: "my-program"

@author
name: "Jane Doe"
```

两者都有 `name`，但没有冲突：你请求的是 `author` 和 `name`。第一个 `@` 之前的内容属于命名空间 `root`。

注释以撇号开头，直到行尾：

```eva file:config.eva
' The whole line
@build
jobs: 8        ' or the rest of it
```

```output
jobs: 8
```

# 类型 {#types}

五种类型加上 `nil`。没有日期，没有十六进制，也没有五种要记住的字符串写法。

| 类型 | 写法 |
| --- | --- |
| `string` | `"text"` |
| `number` | `8080`, `-5`, `3.14`, `1e3` |
| `boolean` | `true`, `false` |
| `list` | `[ 1, 2, 3 ]`，用逗号分隔 |
| `map` | `{ key: value key: value }`；逗号可省略 |
| `nil` | `nil`，表示没有值 |

```eva file:config.eva
@types
text: "Hello"
number: -3.5
enabled: false
colors: [ "purple", "pink" ]
contact: {
    phone: "00 999 000000"
    email: "jane@example.com"
}
nothing: nil
```

```output
text: "Hello"
number: -3.5
enabled: false
colors: ["purple", "pink"]
contact: { phone: "00 999 000000", email: "jane@example.com" }
nothing: nil
```

## 计算得到的键

方括号里的键是一个表达式：

```eva file:config.eva
@pins
map: {
    [format("led_{}", 1)]: 13
    [format("led_{}", 2)]: 12
}
```

```output
map: { led_1: 13, led_2: 12 }
```


# 引用 {#ref}

一个值只写一次。端口改变时，依赖它的一切都随之改变，这正是配置里变量的用途。

```eva file:config.eva
@server
host: "example.com"
port: 8080
url: format("https://{}:{}", ref(host), ref(port))
health: format("{}/health", ref(url))
```

```output
url: "https://example.com:8080"
health: "https://example.com:8080/health"
```

`ref(name)` 读取**同一命名空间**中写在**前面**的字段。没有 `ref`，名称就不是值。

# 文本函数 {#text}

在文件里清理和组合文本，这样每个读取它的程序都得到相同的结果。

| 函数 | 结果 |
| --- | --- |
| `format("{} and {}", a, b)` | 依次替换每个 `{}` 之后的文本 |
| `upper(text)`, `lower(text)` | 全部大写或全部小写的文本 |
| `trim(text)` | 去掉两端空格的文本 |
| `startswith(text, prefix)`, `endswith(text, suffix)` | `true` 或 `false` |
| `contains(text, piece)` | `true` 或 `false`；也可用于列表 |

```eva file:config.eva
@text
greeting: format("{} + {} = {}", 2, 3, 5)
code: upper("abc-123")
user: lower("John Smith")
clean: trim("John Smith   ")
secure: startswith("https://example.com", "https")
image: endswith("photo.png", ".png")
found: contains("hello world", "world")
```

```output
greeting: "2 + 3 = 5"
code: "ABC-123"
user: "john smith"
clean: "John Smith"
secure: true
image: true
found: true
```

# 选择一个值 {#choosing}

默认值应该写在配置里。这些函数能去掉代码里常见的一长串 `if config.port is None`。

| 函数 | 结果 |
| --- | --- |
| `else(value, fallback)` | 值为空时得到 `fallback` |
| `coalesce(a, b, ...)` | 第一个不是 `nil` 的值 |
| `if(value, yes, no)` | 两者之一 |
| `important(value)` | 该值；若为 `nil` 则**终止程序** |
| `clamp(number, min, max)` | 限制在范围内的数字 |

```eva file:config.eva
@choices
port: else(env("COFFEE_PORT"), 8080)
theme: coalesce(nil, "dark", "light")
debug: false
level: if(ref(debug), "verbose", "quiet")
volume: clamp(150, 0, 100)
```

```output
port: 8080
theme: "dark"
level: "quiet"
volume: 100
```

## 什么算空

对 `else` 和 `if` 来说，这些算空：`nil`、`false`、`0`、`""`，以及没有元素的列表或映射。`coalesce` 只跳过 `nil`，所以当 `0` 或 `false` 是有效答案时请用它：

```eva file:config.eva
@retries
with_else: else(0, 3)
with_coalesce: coalesce(0, 3)
```

```output
with_else: 3
with_coalesce: 0
```

## 不能缺少的值

变量不存在时，`important(env("API_TOKEN"))` 会带着一条信息结束程序。在服务启动时失败，好过在第一个请求时失败。

# 列表与映射 {#collections}

把默认值放在一个映射里，把变化的部分放在另一个里。每个项目都要手写一遍的合并，由文件来完成。

| 函数 | 结果 |
| --- | --- |
| `merge(base, other)` | 两个映射合并；重复的键整个取自 `other` |
| `deepmerge(base, other)` | 同上，但映射里的映射也会合并 |
| `keys(map)`, `values(map)` | 一个列表 |
| `entries(map)` | 由 `[key, value]` 组成的列表 |
| `contains(list, value)` | `true` 或 `false` |

```eva file:config.eva
@merge
base: { port: 80 tls: { on: true version: 2 } }
user: { tls: { version: 3 } debug: true }
shallow: merge(ref(base), ref(user))
deep: deepmerge(ref(base), ref(user))
```

```output
shallow: { port: 80, tls: { version: 3 }, debug: true }
deep: { port: 80, tls: { on: true, version: 3 }, debug: true }
```

`merge` 丢掉了 `on: true`，因为它替换了整个 `tls`。`deepmerge` 保留了它，多数时候这才是你想要的。

```eva file:config.eva
@inspect
server: { host: "localhost" port: 8080 }
names: keys(ref(server))
data: values(ref(server))
pairs: entries(ref(server))
fruits: [ "banana", "apple" ]
has_apple: contains(ref(fruits), "apple")
```

```output
names: ["host", "port"]
data: ["localhost", 8080]
pairs: [["host", "localhost"], ["port", 8080]]
has_apple: true
```

# 路径与环境 {#paths}

同一个文件可以用在你的机器、服务器和朋友的机器上，因为会变化的部分来自外部。

| 函数 | 结果 |
| --- | --- |
| `env(name)` | 环境变量，或 `nil` |
| `absolute(path)` | 从当前文件夹算起的完整路径 |
| `basename(path)` | 文件名 |
| `extname(path)` | **不带点**的扩展名，或 `nil` |

```eva file:config.eva
@files
photo: "/home/user/documents/photo.jpg"
name: basename(ref(photo))
type: extname(ref(photo))
archive: extname("backup.tar.gz")
none: extname("document")
missing: env("THIS_DOES_NOT_EXIST")
```

```output
name: "photo.jpg"
type: "jpg"
archive: "gz"
none: nil
missing: nil
```

`debug(value)` 在读取文件时打印一个值，并原样返回它，所以可以放在任何表达式中间。

# 从 C 读取 {#c}

打开文件，请求一个字段，检查它的 `tag`。函数都已求值：C 只看到结果。

```eva file:config.eva | save
@project
name: "EVA"

@dev
name: "Lucas Silveira"
messages: [
    format("Hello, I am {}!", ref(name)),
    "Hello, world"
]
```

```c file:main.c | libs:eva
#include <stddef.h>
#include <stdio.h>
#include "eva.h"

int main(void) {
    EvaParser *config = eva_make("config.eva");
    if (config->status != 0) return 1;          // not found, or a syntax error

    EvaValue name = eva_get(config, "project", "name");
    if (name.tag == eva_string) printf("project %s\n", name.data.string);

    EvaValue messages = eva_get(config, "dev", "messages");
    for (int i = 0; i < eva_listlen(messages); i++)
        printf("- %s\n", eva_listget(messages, i).data.string);

    return 0;
}
```

```output
project EVA
- Hello, I am Lucas Silveira!
- Hello, world
```

| 函数 | 用途 |
| --- | --- |
| `eva_make(path)` | 读取文件；成功时 `status` 为 0 |
| `eva_get(config, ns, field)` | 一个值，或带有标签 `eva_nil` 的值 |
| `eva_listlen(list)`, `eva_listget(list, i)` | 列表的大小和元素 |
| `eva_maplen(map)`, `eva_mapget(map, key)` | 映射的大小和字段 |
| `eva_mapkeys(map)`, `eva_mapexist(map, key)` | 它的键；某个键是否存在 |

标签有 `eva_string`、`eva_number`、`eva_bool`、`eva_map`、`eva_list` 和 `eva_nil`。

# 从 C++ 和其他语言读取 {#cpp}

在 C++ 中会检查你请求的类型，缺少的字段是 `false` 而不是异常。

```eva file:config.eva | save
@server
host: "localhost"
port: 8080
tags: [ "web", "beta" ]
```

```cpp file:main.cpp | libs:eva
#include <stddef.h>
#include <iostream>
#include <stdlib.h>
#include <string>
#include "eva.hpp"

int main() {
    eva config("config.eva");

    auto [has_host, host] = config.get<std::string>("server", "host");
    auto [has_port, port] = config.get<int>("server", "port");
    if (has_host && has_port) std::cout << host << ":" << port << std::endl;

    auto [has_tags, tags] = config.get<eva::list>("server", "tags");
    if (has_tags) std::cout << tags.size() << " tags" << std::endl;

    auto [has_user, user] = config.get<std::string>("server", "user");
    if (!has_user) std::cout << "no user" << std::endl;
}
```

```output
localhost:8080
2 tags
no user
```

类型不同的字段会抛出 `std::runtime_error`，并带有字段名。

| 语言 | 支持 |
| --- | --- |
| C、C++ | 官方 |
| TypeScript (Bun)，npm 上的 `eva-dcl` | 官方 |
| Java、Python | 社区 |

## References
- TypeScript|https://github.com/Carla-Corp/eva-ts
- Java|https://github.com/guigui-will/Eva-java
- Python|https://github.com/guigui-will/Eva-py

# target.eva {#project-files}

每个 Carla 项目都有一个。它说明要构建什么、为哪些机器构建，从没见过 Carla 的人也能读懂。

```eva file:target.eva
@target
main: "src/main.crl"
constexpr: "core/constexpr.lua"
artifacts: [ "auto" ]

@precompiler
name: "norn"
```

```output
main: "src/main.crl"
artifacts: ["auto"]
```

`"auto"` 为当前机器构建。列出多个目标平台，就能交叉编译同一份代码：

```eva file:target.eva
@target
main: "src/main.crl"
constexpr: "core/constexpr.lua"
artifacts: [
    "x86_64-linux",
    "aarch64-darwin",
    "avr_atmega328p"
]
```

使用 `--platform:esp32` 时，Carla 读取 `@esp32` 而不是 `@target`，所以每个平台都可以在同一个文件里有自己的默认值。

## References
- 构建产物的所有字段|carla/build
