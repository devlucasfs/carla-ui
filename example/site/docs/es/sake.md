# Visión general {#overview}

Un archivo `Sake` le dice a Carla qué herramientas convierten su salida en un binario. Si sabes escribir el comando en la terminal, sabes escribirlo aquí: no hay ningún plugin que aprender.

El lenguaje se llama Samar, y toma una idea de Perl: lo que está entre comillas invertidas se ejecuta en el shell.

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

Un proyecto nuevo en Carla necesita una sola línea, que trae las reglas de todos los objetivos:

```sake file:Sake
amends "{env:HOME}/.carla/Basic"
```

## References
- Código fuente|https://github.com/devlucasfs/samar

# Reglas y dependencias {#rules}

Una herramienta que falta debería decir su nombre y cómo instalarla. Una regla es lo que se ejecuta cuando eso pasa, en lugar de un error oscuro del enlazador.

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

`{@}` es el nombre de lo que falta, así que una regla sirve para muchas herramientas. `die` escribe el mensaje y termina con el estado 14; `log` escribe y continúa.

# Runners {#runners}

Un runner es una receta que el compilador llama por su nombre. El compilador dice qué construir y el proyecto dice cómo, así que puedes cambiar uno sin el otro.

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

Los nombres entre llaves son argumentos del programa que llama al runner. En C:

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

Un argumento lo usa una llamada y después se quita.

# Condiciones {#when}

Un archivo para todas tus máquinas: `when` activa una dependencia o un paso solo donde tiene sentido.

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

`$os` es la máquina de la compilación, como `x86_64-linux`. Cualquier otro `$name` es un argumento. Los operadores son `-eq` y `-ne`, unidos por `and` y `or`.

# Reemplazar un paso {#override}

Conserva los valores por defecto y cambia solo lo que tu proyecto necesita. No copias un archivo de 700 líneas para agregar una opción.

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

En un proyecto en Carla va después de `amends`. Este compila para el ATmega328P con sus propias opciones:

```sake file:Sake | save:avr
amends "{env:HOME}/.carla/Basic"

override avr_atmega328p::arduino {
    runner native_bin {
        `avr-gcc -nostartfiles -mmcu=atmega328p -Os -o {elf} {file}`
        `avr-objcopy -O ihex -R .eeprom {elf} {hex}`
    }
}
```
