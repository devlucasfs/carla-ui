# Introdução {#introduction}

Eva é uma linguagem de configuração que sabe pensar um pouco: ela lê o ambiente, reaproveita um valor e escolhe um padrão. Assim o seu programa recebe dados prontos para usar.

- **Fácil de ler.** `@namespace`, depois `nome: valor`. A indentação não significa nada, e um mapa não precisa de vírgulas.
- **23 funções.** Uma porta padrão ou um caminho a partir de `$HOME` é uma linha no arquivo, e não código em cada programa que o lê.
- **Não é uma linguagem de programação.** Sem loops, sem funções do usuário, sem surpresas: um arquivo sempre termina.
- **Pequena para embutir.** Uma biblioteca com ABI de C, e headers para C e C++.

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

A mesma ideia em JSON precisa de código no seu programa para o host padrão e para o endereço.

## References
- O de um projeto em Carla|eva/project-files
- Código-fonte|https://github.com/carla-repos/eva

# Namespaces {#namespaces}

`@nome` começa uma seção, que vai até a próxima. Você sempre sabe onde um valor mora, porque não dá para aninhar seções por acidente com dois espaços a menos.

```eva file:config.eva
@target
name: "my-program"

@author
name: "Jane Doe"
```

Os dois têm um `name`, e não há conflito: você pede por `author` e `name`. O que vem antes do primeiro `@` vai para o namespace `root`.

Comentários começam com um apóstrofo e vão até o fim da linha:

```eva file:config.eva
' The whole line
@build
jobs: 8        ' or the rest of it
```

```output
jobs: 8
```

# Tipos {#types}

Cinco tipos e `nil`. Não há datas, nem hexadecimal, nem cinco jeitos de escrever uma string para decorar.

| Tipo | Escrita |
| --- | --- |
| `string` | `"text"` |
| `number` | `8080`, `-5`, `3.14`, `1e3` |
| `boolean` | `true`, `false` |
| `list` | `[ 1, 2, 3 ]`, com vírgulas |
| `map` | `{ key: value key: value }`; as vírgulas são opcionais |
| `nil` | `nil`, a ausência de um valor |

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

## Chaves calculadas

Uma chave entre colchetes é uma expressão:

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


# Referências {#ref}

Escreva um valor uma vez. Quando a porta muda, tudo o que depende dela muda junto, e é para isso que servem as variáveis em uma configuração.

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

`ref(nome)` lê um campo do **mesmo namespace** que foi escrito **antes**. Sem `ref`, um nome não é um valor.

# Funções de texto {#text}

Limpe e combine textos no arquivo, para que todo programa que o lê receba o mesmo resultado.

| Função | Resultado |
| --- | --- |
| `format("{} and {}", a, b)` | O texto com cada `{}` trocado, em ordem |
| `upper(text)`, `lower(text)` | O texto todo em maiúsculas ou minúsculas |
| `trim(text)` | O texto sem espaços nas pontas |
| `startswith(text, prefix)`, `endswith(text, suffix)` | `true` ou `false` |
| `contains(text, piece)` | `true` ou `false`; também funciona com uma lista |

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

# Escolher um valor {#choosing}

Os padrões pertencem à configuração. Estas funções tiram do seu código a escada de sempre, de `if config.port is None`.

| Função | Resultado |
| --- | --- |
| `else(value, fallback)` | `fallback` quando o valor é vazio |
| `coalesce(a, b, ...)` | O primeiro que não é `nil` |
| `if(value, yes, no)` | Um dos dois |
| `important(value)` | O valor, ou **para o programa** quando é `nil` |
| `clamp(number, min, max)` | O número dentro dos limites |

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

## O que é vazio

Para `else` e `if`, estes contam como vazios: `nil`, `false`, `0`, `""` e uma lista ou mapa sem itens. `coalesce` só pula `nil`, então use-o quando `0` ou `false` for uma resposta válida:

```eva file:config.eva
@retries
with_else: else(0, 3)
with_coalesce: coalesce(0, 3)
```

```output
with_else: 3
with_coalesce: 0
```

## Um valor que não pode faltar

`important(env("API_TOKEN"))` termina o programa com uma mensagem quando a variável não existe. É melhor falhar quando o serviço começa do que na primeira requisição.

# Listas e mapas {#collections}

Guarde os padrões em um mapa e o que muda em outro. O arquivo faz a junção que todo projeto escreve de novo na mão.

| Função | Resultado |
| --- | --- |
| `merge(base, other)` | Os dois mapas; uma chave repetida vem inteira de `other` |
| `deepmerge(base, other)` | O mesmo, mas mapas dentro de mapas também são juntados |
| `keys(map)`, `values(map)` | Uma lista |
| `entries(map)` | Uma lista de `[key, value]` |
| `contains(list, value)` | `true` ou `false` |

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

`merge` perdeu `on: true` porque trocou o `tls` inteiro. `deepmerge` manteve, e é o que você quer na maioria das vezes.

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

# Caminhos e ambiente {#paths}

O mesmo arquivo funciona na sua máquina, no servidor e na máquina de um amigo, porque as partes que mudam vêm de fora.

| Função | Resultado |
| --- | --- |
| `env(name)` | Uma variável de ambiente, ou `nil` |
| `absolute(path)` | O caminho completo, a partir da pasta atual |
| `basename(path)` | O nome do arquivo |
| `extname(path)` | A extensão **sem o ponto**, ou `nil` |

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

`debug(value)` imprime um valor enquanto o arquivo é lido e devolve o mesmo valor, então dá para colocá-lo no meio de qualquer expressão.

# Leia em C {#c}

Abra o arquivo, peça um campo e confira o `tag` dele. As funções já foram resolvidas: o C só vê os resultados.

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

| Função | Uso |
| --- | --- |
| `eva_make(path)` | Lê um arquivo; `status` é 0 quando deu certo |
| `eva_get(config, ns, field)` | Um valor, ou um com o tag `eva_nil` |
| `eva_listlen(list)`, `eva_listget(list, i)` | Tamanho e itens de uma lista |
| `eva_maplen(map)`, `eva_mapget(map, key)` | Tamanho e campos de um mapa |
| `eva_mapkeys(map)`, `eva_mapexist(map, key)` | As chaves dele; se uma existe |

Os tags são `eva_string`, `eva_number`, `eva_bool`, `eva_map`, `eva_list` e `eva_nil`.

# Leia em C++ e outras {#cpp}

Em C++, o tipo que você pede é conferido, e um campo que falta é um `false`, e não uma exceção.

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

Um campo de outro tipo lança `std::runtime_error`, com o nome do campo.

| Linguagem | Suporte |
| --- | --- |
| C, C++ | Oficial |
| TypeScript (Bun), `eva-dcl` no npm | Oficial |
| Java, Python | Comunidade |

## References
- TypeScript|https://github.com/Carla-Corp/eva-ts
- Java|https://github.com/guigui-will/Eva-java
- Python|https://github.com/guigui-will/Eva-py

# target.eva {#project-files}

Todo projeto em Carla tem um. Ele diz o que construir e para quais máquinas, em um arquivo que alguém que nunca viu Carla consegue ler.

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

`"auto"` compila para a máquina atual. Liste vários alvos para fazer cross-compile do mesmo código:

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

Com `--platform:esp32`, a Carla lê `@esp32` no lugar de `@target`, então cada plataforma pode ter os próprios padrões no mesmo arquivo.

## References
- Todos os campos de um artefato|carla/build
