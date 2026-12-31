# مقدمة {#introduction}

Runa كتخدم Lua وسط البروغرام ديالك ب header ديال C فيه تقريبا 100 سطر. Carla كتخدم بيها باش تقرر، وقت الكومبيلاسيون، أشمن كود كياخد كل جهاز.

- **القواعد ديال البيلد هي سكريبت**، وسط المشروع، فبلاصة flags وسط الكومبيلاتور.
- **ما كاين ما تصاوب.** الفونكسيونات ديال C هي بوينتورات عاديين: بلا bindings، بلا stubs وبلا FFI ديناميك.
- **الملكية واضحة.** القيمة اللي كتقطع الحدود يا إما كتحررها نتا يا إما ديال Runa، عمرها ما كتكون بجوج.
- **مكتبة وحدة صغيرة**، مكتوبة ب Rust، ب C ABI ل C و C++ و Rust و Zig و Carla.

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

هي غير جزء من Lua، ماشي بديل ليها. قرا [شنو مازال ما خدامش](runa/limitations) قبل ما تختارها.

## References
- السورس كود|https://github.com/devlucasfs/runa
- شنو كتدير بيها Carla|runa/constexpr

# ف Carla: constexpr {#constexpr}

الشرط ديال `constexpr` هو Lua، إذن الجهاز يقدر يتوصف ب `and` و `or` وسميات اللي خترعتيهم نتا. الـ preprocessor ديال C كيعرف غير الأرقام.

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

ملي الشرط ما كيكونش صحيح البلوك كيتحيد قبل ما يشوفو الكومبيلاتور. يقدر يخدم بنداء ديال السيستيم ولا register اللي ما كاينش فهاد الجهاز.

## References
- السميات اللي تقدر تخدم بيهم|carla/constexpr

# التعريفات ديالك {#definitions}

`core/constexpr.lua` هو ديال المشروع ديالك. زيد فيه سمية وكتولي زر ديال البيلد ديالك، بلا flag اللي تعقل عليه.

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

الفيشي كيبدا بالأجهزة اللي كتعرفهم Carla: أنظمة التشغيل، المعماريات، الـ ABI والعائلات ديال GPU. التعريف كيأثر غير على المشروع اللي هو فيه.

# اللغة {#language}

إلا كنتي كتعرف Lua راك كتعرف هادشي. الأجزاء اللي لتحت هما اللي كيخدموهم التيستات ديال هاد السيت فكل تبديل.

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

## الطابلوهات

بالسميات ولا بالبلايص، اللي كيبداو من 1:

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

## الشروط

كل جهة ديال `and` و `or` هي مقارنة. `not` كتخدم قدام وحدة.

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

## اللوبات والفونكسيونات

دابا اللوب خاصها تكون فآخر الفيشي: شوف [الحدود](runa/limitations).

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

# دخلها ف C {#embedding}

ثلاثة ديال النداءات: بدا، شارجي، حرّر. `print` ما جاياش معاها، حيت runtime اللي ساكن وسط البروغرام ديالك ما خاصوش يقرر فين يمشي النص ديالك.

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

# تبادل القيم مع C {#values}

البيانات كتدخل طابلو وكترجع قيمة عندها tag، إذن سكريبت ديال الكونفيگ ما محتاجش parser ديالك.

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

`runa_loadstring` كتخدم فوق الحالة اللي كاينة وكترجعها من بعد: طرف ديال الكود يقدر يقرا الطابلوهات ديالك وما يقدرش يهرسهم.

## عيّط لفونكسيون ديال Lua

الـ callback كيخدم من بعد ما يتصاوب الـ scope ديال الفونكسيون. حط تما اللي غادي تشوف الفونكسيون كسميات محليين.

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

كلشي كيدخل فطابلو واحد، وكل فونكسيون كتاخد `Runa *` اللي عطاتك `runa_start`.

| الفونكسيون | لاش كتصلح |
| --- | --- |
| `runa_start()`, `runa_free(runa)` | تصاوب وتهدم runtime |
| `runa_loadfile(runa, path)` | تخدم فيشي |
| `runa_loadstring(runa, text)` | تخدم نص فوق الحالة ديال دابا؛ كتعطي اللي رجع |
| `runa_push_function(runa, name, fn, argc)` | تبين فونكسيون ديال C |
| `runa_peek_arg(runa, i)` | الـ argument ‏`i` ديال النداء، من 0 |
| `runa_push_result(runa, value)` | القيمة اللي كترجعها فونكسيون ديال C |
| `runa_push_field(runa, key, value)` | خانة للطابلو الجاي |
| `runa_push_table(runa, name, n)` | طابلو بآخر `n` خانات |
| `runa_spawn_function(runa, name, scope)` | تعيط لفونكسيون ديال Lua من C |
| `runa_value_to_string(runa, value)`, `runa_str_free(str)` | النص ديال قيمة؛ تحررو |
| `runa_value_free(value)` | تحرر قيمة |

القيم كيتصاوبو ب `make_string` و `make_integer` و `make_float` و `make_boolean` و `make_nil`، وكيتقراو ب `as_string` و `as_integer` و `as_float` و `as_boolean`. الخانة `tag` كتقول أشمن وحدة هي.

# الحدود المعروفة {#limitations}

Runa مازال صغيرة. هاد البروغرامات هما Lua صحيحة وكيفشلو ف Runa اليوم، باش تقدر تخطط على حسابهم.

- **`else` و `elseif`** كيوقفو البروغرام. خدم ب `if` وحدة لكل حالة.
- **`true` و `false` و `nil`** مازال ماشي قيم مكتوبين. خدم ب `1` و `0`.
- **اللوبات وسط الفونكسيونات**، و `for` وسط وحدة أخرى، ما كيخدموش.
- **اللي كيجي من بعد اللوب** كيخدم بكري بزاف، من بعد الدورة اللولة. حط اللوب فآخر الفيشي، وما تخدمش بيها باش تجمع الأعداد.
- **جوج خانات فنفس العملية**، بحال `size.w * size.h`، كيوقفو البروغرام. كوبي وحدة ف `local` قبل.
- **القوس ما يقدرش يبدا عبارة**: كتب `3 * (1 + 2)`، ماشي `(1 + 2) * 3`. حتى العدد السالب ما يقدرش يبداها.
- **الطابلوهات وسط الطابلوهات** ما يمكنش يتطبعو ولا يتقراو بجوج نقط.
- **الـ variables العامين** ما كاينينش: صرح ب `local`.
- **المكتبة الأساسية ديال Lua** ما داخلاش. بيّن اللي محتاج من C.
