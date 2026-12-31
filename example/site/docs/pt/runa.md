# Introdução {#introduction}

A Runa roda Lua dentro do seu programa com um header de C de umas 100 linhas. A Carla usa a Runa para decidir, na compilação, que código cada alvo recebe.

- **As regras do seu build são um script**, no projeto, no lugar de flags dentro do compilador.
- **Nada para gerar.** Funções nativas são ponteiros comuns de C: sem bindings, sem stubs e sem FFI dinâmica.
- **Dono explícito.** Um valor que cruza a fronteira é liberado por você ou é da Runa, nunca os dois.
- **Uma biblioteca pequena**, escrita em Rust, com ABI de C para C, C++, Rust, Zig e Carla.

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

É uma parte do Lua, e não um substituto. Leia [o que ainda não funciona](runa/limitations) antes de escolhê-la.

## References
- Código-fonte|https://github.com/devlucasfs/runa
- O que a Carla faz com ela|runa/constexpr

# Na Carla: constexpr {#constexpr}

A condição de um `constexpr` é Lua, então dá para descrever um alvo com `and`, `or` e nomes que você inventou. O pré-processador do C só conhece números.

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

Quando a condição é falsa, o bloco é removido antes de o compilador olhar para ele. Ele pode usar uma chamada de sistema ou um registrador que este alvo não tem.

## References
- Os nomes que você pode usar|carla/constexpr

# As suas próprias definições {#definitions}

`core/constexpr.lua` é do seu projeto. Adicione um nome ali e ele vira uma chave do seu build, sem flag para lembrar.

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

O arquivo começa com os alvos que a Carla conhece: sistemas operacionais, arquiteturas, ABIs e famílias de GPU. Uma definição só afeta o projeto que a tem.

# A linguagem {#language}

Se você sabe Lua, você já sabe isto. As partes abaixo são as que os testes deste site rodam a cada mudança.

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

## Tabelas

Com nomes ou com posições, que começam em 1:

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

## Condições

Cada lado de `and` e `or` é uma comparação. `not` funciona na frente de uma.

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

## Loops e funções

Por enquanto, um loop vai no fim do arquivo: veja as [limitações](runa/limitations).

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

# Use dentro de C {#embedding}

Três chamadas: começar, carregar, liberar. `print` não vem embutido, porque um runtime que mora dentro do seu programa não deveria decidir para onde vai o seu texto.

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

# Trocar valores com C {#values}

Os dados entram como uma tabela e voltam como um valor com tag, então um script de configuração não precisa de um parser seu.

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

`runa_loadstring` roda sobre o estado que já existe e o restaura depois: um trecho pode ler as suas tabelas e não pode quebrá-las.

## Chamar uma função de Lua

O callback roda depois que o escopo da função é criado. Coloque ali o que a função vai ver como nomes locais.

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

Tudo cabe em uma tabela, e toda função recebe o `Runa *` que o `runa_start` te deu.

| Função | Uso |
| --- | --- |
| `runa_start()`, `runa_free(runa)` | Cria e destrói um runtime |
| `runa_loadfile(runa, path)` | Roda um arquivo |
| `runa_loadstring(runa, text)` | Roda um texto sobre o estado atual; dá o que ele retornou |
| `runa_push_function(runa, name, fn, argc)` | Expõe uma função de C |
| `runa_peek_arg(runa, i)` | O argumento `i` da chamada, a partir de 0 |
| `runa_push_result(runa, value)` | O valor de retorno de uma função de C |
| `runa_push_field(runa, key, value)` | Um campo para a próxima tabela |
| `runa_push_table(runa, name, n)` | Uma tabela com os últimos `n` campos |
| `runa_spawn_function(runa, name, scope)` | Chama uma função de Lua a partir de C |
| `runa_value_to_string(runa, value)`, `runa_str_free(str)` | Texto de um valor; libera esse texto |
| `runa_value_free(value)` | Libera um valor |

Valores são feitos com `make_string`, `make_integer`, `make_float`, `make_boolean` e `make_nil`, e lidos com `as_string`, `as_integer`, `as_float` e `as_boolean`. O campo `tag` diz qual deles é.

# Limitações conhecidas {#limitations}

A Runa é nova. Estes programas são Lua válido e hoje falham na Runa, então você pode se planejar em volta deles.

- **`else` e `elseif`** param o programa. Use um `if` para cada caso.
- **`true`, `false` e `nil`** ainda não são literais. Use `1` e `0`.
- **Loops dentro de funções**, e um `for` dentro de outro, não rodam.
- **O que vem depois de um loop** roda cedo demais, depois da primeira volta. Coloque o loop no fim do arquivo, e não o use para somar números.
- **Dois campos na mesma operação**, como em `size.w * size.h`, param o programa. Copie um para um `local` antes.
- **Um parêntese não pode começar uma expressão**: escreva `3 * (1 + 2)`, e não `(1 + 2) * 3`. Um número negativo também não pode.
- **Tabelas dentro de tabelas** não podem ser impressas nem lidas com dois pontos seguidos.
- **Variáveis globais** não existem: declare com `local`.
- **A biblioteca padrão do Lua** não vem junto. Exponha o que você precisa a partir de C.
