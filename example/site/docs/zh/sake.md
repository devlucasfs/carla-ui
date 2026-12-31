# 概述 {#overview}

`Sake` 文件告诉 Carla 用哪些工具把它的输出变成二进制文件。只要你会在终端里写这条命令，就会在这里写：没有插件要学。

这门语言叫 Samar，它借用了 Perl 的一个想法：反引号之间的内容在 shell 中运行。

```sake file:Sake | run:x86_64::linux::greet who=World
architecture x86_64

x86_64::linux {
    dependencies {}

    runner greet {
        log "Hello, {who}!"
        `echo "from the shell: {who}"`
    }
}
```

```output
LOG: Hello, World!
from the shell: World
```

新的 Carla 项目只需要一行，它会引入所有目标平台的规则：

```sake file:Sake
amends "{env:HOME}/.carla/Basic"
```

## References
- 源码|https://github.com/devlucasfs/samar

# 规则与依赖 {#rules}

缺少的工具应该说出自己的名字以及如何安装。规则就是这时运行的内容，而不是链接器的一条晦涩错误。

```sake file:Sake | run:x86_64::linux::binary fails
rule package {
    die "{@} is not installed."
}

architecture x86_64

x86_64::linux {
    dependencies {
        ld => package
        "a-tool-that-is-missing" => package
    }

    runner binary {
        log "never gets here"
    }
}
```

```output
a-tool-that-is-missing is not installed.
```

`{@}` 是缺少的东西的名称，所以一条规则可以覆盖许多工具。`die` 写出信息并以状态码 14 结束；`log` 写出信息并继续。

# Runner {#runners}

runner 是编译器按名称调用的一份步骤清单。编译器说明要构建什么，项目说明如何构建，所以可以只改其中一个。

```sake file:Sake
architecture x86_64

x86_64::linux {
    dependencies {}

    runner binary {
        `as {file} -o {object}`
        `ld {object} -o {elf}`
    }
}
```

花括号之间的名称是调用 runner 的程序传入的参数。在 C 中：

```c file:build.c
void *__samar_load(char *file);
void  __samar_push_arg(void *state, char *name, char *value);
void  __samar_call_runner(void *state, char *runner);

void build(void) {
    void *sake = __samar_load("./Sake");
    __samar_push_arg(sake, "file", "main.s");
    __samar_push_arg(sake, "object", "main.o");
    __samar_push_arg(sake, "elf", "main");
    __samar_call_runner(sake, "x86_64::linux::binary");
}
```

一个参数被一次调用使用，之后就会移除。

# 条件 {#when}

一个文件适用于你的所有机器：`when` 只在合适的地方启用某个依赖或步骤。

```sake file:Sake | run:x86_64::linux::binary mode=debug
architecture x86_64

x86_64::linux {
    dependencies {
        when $os -eq "x86_64-linux" { ld => package }
    }

    runner binary {
        when $mode -eq "debug" and $os -ne "x86_64-windows" {
            log "debug build"
        }
        when $mode -eq "release" {
            log "release build"
        }
        log "done"
    }
}

rule package { die "{@} is not installed." }
```

```output
LOG: debug build
LOG: done
```

`$os` 是构建所用的机器，例如 `x86_64-linux`。其他任何 `$name` 都是参数。运算符是 `-eq` 和 `-ne`，用 `and` 和 `or` 连接。

# 覆盖一个步骤 {#override}

保留默认配置，只改你的项目需要的部分。不用为了加一个选项而复制 700 行的构建文件。

```sake file:Sake | run:x86_64::linux::binary
architecture x86_64

x86_64::linux {
    dependencies {}
    runner binary { log "default build" }
}

override x86_64::linux {
    runner binary { log "custom build" }
}
```

```output
LOG: custom build
```

在 Carla 项目中，它写在 `amends` 之后。下面这个用自己的选项为 ATmega328P 构建：

```sake file:Sake | save:avr
amends "{env:HOME}/.carla/Basic"

override avr_atmega328p::arduino {
    runner native_bin {
        `avr-gcc -nostartfiles -mmcu=atmega328p -Os -o {elf} {file}`
        `avr-objcopy -O ihex -R .eeprom {elf} {hex}`
    }
}
```
