# Introducción {#introduction}

Eva es un lenguaje de configuración que sabe pensar un poco: lee el entorno, reutiliza un valor y elige uno por defecto. Así tu programa recibe datos listos para usar.

- **Fácil de leer.** `@namespace`, y luego `name: value`. La indentación no significa nada, y un mapa no necesita comas.
- **23 funciones.** Un puerto por defecto o una ruta a partir de `$HOME` es una línea en el archivo, y no código en cada programa que lo lee.
- **No es un lenguaje de programación.** Sin bucles, sin funciones del usuario, sin sorpresas: un archivo siempre termina.
- **Pequeña de integrar.** Una biblioteca con ABI de C, y headers para C y C++.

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

La misma idea en JSON necesita código en tu programa para el host por defecto y para la dirección.

## References
- El de un proyecto en Carla|eva/project-files
- Código fuente|https://github.com/carla-repos/eva

# Namespaces {#namespaces}

`@name` empieza una sección, que dura hasta la siguiente. Siempre sabes dónde vive un valor, porque las secciones no se pueden anidar por accidente con dos espacios de menos.

```eva file:config.eva
@target
name: "my-program"

@author
name: "Jane Doe"
```

Los dos tienen un `name`, y no hay conflicto: pides por `author` y `name`. Lo que viene antes del primer `@` va al namespace `root`.

Los comentarios empiezan con un apóstrofo y llegan hasta el final de la línea:

```eva file:config.eva
' The whole line
@build
jobs: 8        ' or the rest of it
```

```output
jobs: 8
```

# Tipos {#types}

Cinco tipos y `nil`. No hay fechas, ni hexadecimal, ni cinco maneras de escribir una cadena que recordar.

| Tipo | Se escribe |
| --- | --- |
| `string` | `"text"` |
| `number` | `8080`, `-5`, `3.14`, `1e3` |
| `boolean` | `true`, `false` |
| `list` | `[ 1, 2, 3 ]`, con comas |
| `map` | `{ key: value key: value }`; las comas son opcionales |
| `nil` | `nil`, la ausencia de un valor |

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

## Claves calculadas

Una clave entre corchetes es una expresión:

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


# Referencias {#ref}

Escribe un valor una vez. Cuando el puerto cambia, todo lo que depende de él cambia también, y para eso son las variables en una configuración.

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

`ref(name)` lee un campo del **mismo namespace** que se escribió **antes**. Sin `ref`, un nombre no es un valor.

# Funciones de texto {#text}

Limpia y combina textos en el archivo, para que cada programa que lo lee reciba el mismo resultado.

| Función | Resultado |
| --- | --- |
| `format("{} and {}", a, b)` | El texto con cada `{}` reemplazado, en orden |
| `upper(text)`, `lower(text)` | El texto en mayúsculas o en minúsculas |
| `trim(text)` | El texto sin espacios en los extremos |
| `startswith(text, prefix)`, `endswith(text, suffix)` | `true` o `false` |
| `contains(text, piece)` | `true` o `false`; también funciona con una lista |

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

# Elegir un valor {#choosing}

Los valores por defecto van en la configuración. Estas funciones quitan de tu código la escalera de siempre, la de `if config.port is None`.

| Función | Resultado |
| --- | --- |
| `else(value, fallback)` | `fallback` cuando el valor está vacío |
| `coalesce(a, b, ...)` | El primero que no es `nil` |
| `if(value, yes, no)` | Uno de los dos |
| `important(value)` | El valor, o **detiene el programa** cuando es `nil` |
| `clamp(number, min, max)` | El número dentro de los límites |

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

## Qué cuenta como vacío

Para `else` e `if`, estos cuentan como vacíos: `nil`, `false`, `0`, `""` y una lista o un mapa sin elementos. `coalesce` solo se salta `nil`, así que úsalo cuando `0` o `false` sea una respuesta válida:

```eva file:config.eva
@retries
with_else: else(0, 3)
with_coalesce: coalesce(0, 3)
```

```output
with_else: 3
with_coalesce: 0
```

## Un valor que no puede faltar

`important(env("API_TOKEN"))` termina el programa con un mensaje cuando la variable no existe. Es mejor fallar cuando el servicio arranca que en la primera solicitud.

# Listas y mapas {#collections}

Guarda los valores por defecto en un mapa y lo que cambia en otro. El archivo hace la combinación que cada proyecto vuelve a escribir a mano.

| Función | Resultado |
| --- | --- |
| `merge(base, other)` | Los dos mapas; una clave repetida viene entera de `other` |
| `deepmerge(base, other)` | Lo mismo, pero los mapas dentro de mapas también se combinan |
| `keys(map)`, `values(map)` | Una lista |
| `entries(map)` | Una lista de `[key, value]` |
| `contains(list, value)` | `true` o `false` |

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

`merge` perdió `on: true` porque reemplazó todo el `tls`. `deepmerge` lo conservó, y es lo que quieres la mayoría de las veces.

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

# Rutas y entorno {#paths}

El mismo archivo funciona en tu máquina, en el servidor y en la máquina de un amigo, porque las partes que cambian vienen de afuera.

| Función | Resultado |
| --- | --- |
| `env(name)` | Una variable de entorno, o `nil` |
| `absolute(path)` | La ruta completa, desde la carpeta actual |
| `basename(path)` | El nombre del archivo |
| `extname(path)` | La extensión **sin el punto**, o `nil` |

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

`debug(value)` imprime un valor mientras se lee el archivo y devuelve el mismo valor, así que puedes ponerlo en medio de cualquier expresión.

# Léelo desde C {#c}

Abre el archivo, pide un campo y revisa su `tag`. Las funciones ya están resueltas: C solo ve los resultados.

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

| Función | Uso |
| --- | --- |
| `eva_make(path)` | Lee un archivo; `status` es 0 cuando funcionó |
| `eva_get(config, ns, field)` | Un valor, o uno con el tag `eva_nil` |
| `eva_listlen(list)`, `eva_listget(list, i)` | Tamaño y elementos de una lista |
| `eva_maplen(map)`, `eva_mapget(map, key)` | Tamaño y campos de un mapa |
| `eva_mapkeys(map)`, `eva_mapexist(map, key)` | Sus claves; si una existe |

Los tags son `eva_string`, `eva_number`, `eva_bool`, `eva_map`, `eva_list` y `eva_nil`.

# Léelo desde C++ y otros {#cpp}

En C++ se revisa el tipo que pides, y un campo que falta es un `false` y no una excepción.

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

Un campo de otro tipo lanza `std::runtime_error`, con el nombre del campo.

| Lenguaje | Soporte |
| --- | --- |
| C, C++ | Oficial |
| TypeScript (Bun), `eva-dcl` en npm | Oficial |
| Java, Python | Comunidad |

## References
- TypeScript|https://github.com/Carla-Corp/eva-ts
- Java|https://github.com/guigui-will/Eva-java
- Python|https://github.com/guigui-will/Eva-py

# target.eva {#project-files}

Todo proyecto en Carla tiene uno. Dice qué construir y para qué máquinas, en un archivo que puede leer alguien que nunca vio Carla.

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

`"auto"` compila para la máquina actual. Lista varios objetivos para hacer compilación cruzada del mismo código:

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

Con `--platform:esp32`, Carla lee `@esp32` en lugar de `@target`, así que cada plataforma puede tener sus propios valores por defecto en el mismo archivo.

## References
- Todos los campos de un artefacto|carla/build
