# Introducción {#introduction}

Runa ejecuta Lua dentro de tu programa con un header de C de unas 100 líneas. Carla la usa para decidir, al compilar, qué código recibe cada objetivo.

- **Tus reglas de compilación son un script**, en el proyecto, en lugar de opciones dentro del compilador.
- **Nada que generar.** Las funciones nativas son punteros comunes de C: sin bindings, sin stubs y sin FFI dinámica.
- **Dueño explícito.** Un valor que cruza la frontera lo liberas tú o es de Runa, nunca los dos.
- **Una biblioteca pequeña**, escrita en Rust, con ABI de C para C, C++, Rust, Zig y Carla.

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

Es una parte de Lua, no un reemplazo. Lee [lo que todavía no funciona](runa/limitations) antes de elegirla.

## References
- Código fuente|https://github.com/devlucasfs/runa
- Lo que Carla hace con ella|runa/constexpr

# En Carla: constexpr {#constexpr}

La condición de un `constexpr` es Lua, así que un objetivo se puede describir con `and`, `or` y nombres que tú inventaste. El preprocesador de C solo conoce números.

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

Cuando la condición es falsa, el bloque se quita antes de que el compilador lo mire. Puede usar una llamada al sistema o un registro que este objetivo no tiene.

## References
- Los nombres que puedes usar|carla/constexpr

# Tus propias definiciones {#definitions}

`core/constexpr.lua` es de tu proyecto. Agrega un nombre ahí y se vuelve un interruptor de tu compilación, sin opciones que recordar.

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

El archivo empieza con los objetivos que Carla conoce: sistemas operativos, arquitecturas, ABIs y familias de GPU. Una definición solo afecta al proyecto que la tiene.

# El lenguaje {#language}

Si sabes Lua, ya sabes esto. Las partes de abajo son las que las pruebas de este sitio ejecutan en cada cambio.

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

## Tablas

Con nombres o con posiciones, que empiezan en 1:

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

## Condiciones

Cada lado de `and` y `or` es una comparación. `not` funciona delante de una.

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

## Bucles y funciones

Por ahora un bucle va al final de su archivo: mira las [limitaciones](runa/limitations).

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

# Intégrala en C {#embedding}

Tres llamadas: iniciar, cargar, liberar. `print` no viene incluido, porque un runtime que vive dentro de tu programa no debería decidir a dónde va tu texto.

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

# Intercambiar valores con C {#values}

Los datos entran como una tabla y vuelven como un valor con tag, así que un script de configuración no necesita un parser tuyo.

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

`runa_loadstring` se ejecuta sobre el estado que ya existe y lo restaura después: un fragmento puede leer tus tablas y no puede romperlas.

## Llamar a una función de Lua

El callback se ejecuta después de crear el ámbito de la función. Pon ahí lo que la función verá como sus nombres locales.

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

# API de C {#api}

Todo cabe en una tabla, y cada función recibe el `Runa *` que te dio `runa_start`.

| Función | Uso |
| --- | --- |
| `runa_start()`, `runa_free(runa)` | Crea y destruye un runtime |
| `runa_loadfile(runa, path)` | Ejecuta un archivo |
| `runa_loadstring(runa, text)` | Ejecuta un texto sobre el estado actual; da lo que devolvió |
| `runa_push_function(runa, name, fn, argc)` | Expone una función de C |
| `runa_peek_arg(runa, i)` | El argumento `i` de la llamada, desde 0 |
| `runa_push_result(runa, value)` | El valor de retorno de una función de C |
| `runa_push_field(runa, key, value)` | Un campo para la próxima tabla |
| `runa_push_table(runa, name, n)` | Una tabla con los últimos `n` campos |
| `runa_spawn_function(runa, name, scope)` | Llama a una función de Lua desde C |
| `runa_value_to_string(runa, value)`, `runa_str_free(str)` | El texto de un valor; lo libera |
| `runa_value_free(value)` | Libera un valor |

Los valores se crean con `make_string`, `make_integer`, `make_float`, `make_boolean` y `make_nil`, y se leen con `as_string`, `as_integer`, `as_float` y `as_boolean`. El campo `tag` dice cuál de ellos es.

# Limitaciones conocidas {#limitations}

Runa es joven. Estos programas son Lua válido y hoy fallan en Runa, para que puedas planear alrededor de ellos.

- **`else` y `elseif`** detienen el programa. Usa un `if` para cada caso.
- **`true`, `false` y `nil`** todavía no son literales. Usa `1` y `0`.
- **Los bucles dentro de funciones**, y un `for` dentro de otro, no se ejecutan.
- **Lo que viene después de un bucle** se ejecuta demasiado pronto, tras la primera vuelta. Pon el bucle al final del archivo, y no lo uses para sumar números.
- **Dos campos en la misma operación**, como en `size.w * size.h`, detienen el programa. Copia uno a un `local` antes.
- **Un paréntesis no puede empezar una expresión**: escribe `3 * (1 + 2)`, no `(1 + 2) * 3`. Un número negativo tampoco puede.
- **Las tablas dentro de tablas** no se pueden imprimir ni leer con dos puntos seguidos.
- **Las variables globales** no existen: declara con `local`.
- **La biblioteca estándar de Lua** no viene incluida. Expón lo que necesites desde C.
