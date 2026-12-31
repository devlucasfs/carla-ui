# Visão geral {#overview}

Um arquivo `Sake` diz à Carla quais ferramentas transformam a saída dela em um binário. Se você sabe escrever o comando no terminal, sabe escrever aqui: não há plugin para aprender.

A linguagem se chama Samar, e pega uma ideia do Perl: o que está entre crases roda no shell.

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

Um projeto novo em Carla precisa de uma única linha, que traz as regras de todos os alvos:

```sake file:Sake
amends "{env:HOME}/.carla/Basic"
```

## References
- Código-fonte|https://github.com/devlucasfs/samar

# Regras e dependências {#rules}

Uma ferramenta que falta deveria dizer o próprio nome e como instalá-la. Uma regra é o que roda quando isso acontece, no lugar de um erro obscuro do linker.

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

`{@}` é o nome do que falta, então uma regra serve para muitas ferramentas. `die` escreve a mensagem e termina com o status 14; `log` escreve e continua.

# Runners {#runners}

Um runner é uma receita que o compilador chama pelo nome. O compilador diz o que construir e o projeto diz como, então dá para mudar um sem o outro.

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

Os nomes entre chaves são argumentos do programa que chama o runner. Em C:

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

Um argumento é usado por uma chamada e depois removido.

# Condições {#when}

Um arquivo para todas as suas máquinas: `when` liga uma dependência ou um passo só onde faz sentido.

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

`$os` é a máquina do build, como `x86_64-linux`. Qualquer outro `$nome` é um argumento. Os operadores são `-eq` e `-ne`, unidos por `and` e `or`.

# Trocar um passo {#override}

Mantenha os padrões e mude só o que o seu projeto precisa. Você não copia um arquivo de build de 700 linhas para adicionar uma flag.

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

Em um projeto em Carla, ele vai depois de `amends`. Este compila para o ATmega328P com as próprias flags:

```sake file:Sake | save:avr
amends "{env:HOME}/.carla/Basic"

override avr_atmega328p::arduino {
    runner native_bin {
        `avr-gcc -nostartfiles -mmcu=atmega328p -Os -o {elf} {file}`
        `avr-objcopy -O ihex -R .eeprom {elf} {hex}`
    }
}
```
