# מבוא {#introduction}

Runa מריצה Lua בתוך התוכנית שלכם עם קובץ header של C בן כ-100 שורות. Carla משתמשת בה כדי להחליט, בזמן ההידור, איזה קוד כל יעד מקבל.

- **כללי הבנייה שלכם הם סקריפט**, בתוך הפרויקט, במקום דגלים בתוך המהדר.
- **אין מה לייצר.** פונקציות מקוריות הן מצביעי C רגילים: בלי bindings, בלי stubs ובלי FFI דינמי.
- **בעלות מפורשת.** ערך שחוצה את הגבול משוחרר על ידכם או שייך ל-Runa, אף פעם לא שניהם.
- **ספרייה קטנה אחת**, כתובה ב-Rust, עם C ABI עבור C, C++, Rust, Zig ו-Carla.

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

זו תת-קבוצה של Lua, ולא תחליף לה. קראו [מה עדיין לא עובד](runa/limitations) לפני שאתם בוחרים בה.

## References
- קוד המקור|https://github.com/devlucasfs/runa
- מה Carla עושה איתה|runa/constexpr

# ב-Carla: constexpr {#constexpr}

התנאי של `constexpr` הוא Lua, ולכן אפשר לתאר יעד עם `and`, `or` ושמות שהמצאתם. הקדם-מעבד של C מכיר רק מספרים.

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

כשהתנאי שגוי, הבלוק מוסר לפני שהמהדר מסתכל עליו. הוא יכול להשתמש בקריאת מערכת או באוגר שאין ליעד הזה.

## References
- השמות שאפשר להשתמש בהם|carla/constexpr

# ההגדרות שלכם {#definitions}

`core/constexpr.lua` שייך לפרויקט שלכם. הוסיפו שם שם חדש והוא הופך למתג של הבנייה, בלי דגל לזכור.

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

הקובץ מתחיל ביעדים ש-Carla מכירה: מערכות הפעלה, ארכיטקטורות, ABI ומשפחות GPU. הגדרה משפיעה רק על הפרויקט שמכיל אותה.

# השפה {#language}

אם אתם מכירים Lua, אתם מכירים את זה. החלקים שלמטה הם אלה שהבדיקות של האתר מריצות בכל שינוי.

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

## טבלאות

עם שמות או עם מיקומים, שמתחילים ב-1:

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

## תנאים

כל צד של `and` ו-`or` הוא השוואה. `not` עובד לפני השוואה.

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

## לולאות ופונקציות

בינתיים לולאה צריכה להיות בסוף הקובץ: ראו את [המגבלות](runa/limitations).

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

# הטמעה ב-C {#embedding}

שלוש קריאות: התחלה, טעינה, שחרור. `print` לא מובנה, כי runtime שגר בתוך התוכנית שלכם לא אמור להחליט לאן הולך הטקסט שלכם.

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

# החלפת ערכים עם C {#values}

הנתונים נכנסים כטבלה וחוזרים כערך עם תג, ולכן סקריפט תצורה לא צריך מפענח משלכם.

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

`runa_loadstring` רץ על המצב הקיים ומשחזר אותו אחר כך: קטע קוד יכול לקרוא את הטבלאות שלכם ולא יכול לשבור אותן.

## קריאה לפונקציית Lua

ה-callback רץ אחרי שנוצר ה-scope של הפונקציה. הכניסו שם את מה שהפונקציה תראה כשמות מקומיים.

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

הכול נכנס בטבלה אחת, וכל פונקציה מקבלת את ה-`Runa *` ש-`runa_start` נתן לכם.

| פונקציה | שימוש |
| --- | --- |
| `runa_start()`, `runa_free(runa)` | יצירה והשמדה של runtime |
| `runa_loadfile(runa, path)` | הרצת קובץ |
| `runa_loadstring(runa, text)` | הרצת טקסט על המצב הנוכחי; נותן את מה שהוחזר |
| `runa_push_function(runa, name, fn, argc)` | חשיפת פונקציית C |
| `runa_peek_arg(runa, i)` | ארגומנט `i` של הקריאה, החל מ-0 |
| `runa_push_result(runa, value)` | ערך ההחזרה של פונקציית C |
| `runa_push_field(runa, key, value)` | שדה לטבלה הבאה |
| `runa_push_table(runa, name, n)` | טבלה עם `n` השדות האחרונים |
| `runa_spawn_function(runa, name, scope)` | קריאה לפונקציית Lua מ-C |
| `runa_value_to_string(runa, value)`, `runa_str_free(str)` | הטקסט של ערך; שחרור שלו |
| `runa_value_free(value)` | שחרור ערך |

ערכים נוצרים עם `make_string`, `make_integer`, `make_float`, `make_boolean` ו-`make_nil`, ונקראים עם `as_string`, `as_integer`, `as_float` ו-`as_boolean`. השדה `tag` אומר איזה מהם זה.

# מגבלות ידועות {#limitations}

Runa צעירה. התוכניות האלה הן Lua תקין ונכשלות היום ב-Runa, כך שתוכלו לתכנן סביבן.

- **`else` ו-`elseif`** עוצרים את התוכנית. השתמשו ב-`if` אחד לכל מקרה.
- **`true`, `false` ו-`nil`** עדיין אינם ליטרלים. השתמשו ב-`1` וב-`0`.
- **לולאות בתוך פונקציות**, ו-`for` בתוך `for` אחר, לא רצים.
- **מה שבא אחרי לולאה** רץ מוקדם מדי, אחרי הסיבוב הראשון. שימו את הלולאה בסוף הקובץ, ואל תשתמשו בה כדי לסכם מספרים.
- **שני שדות באותה פעולה**, כמו ב-`size.w * size.h`, עוצרים את התוכנית. העתיקו אחד מהם ל-`local` קודם.
- **סוגריים לא יכולים לפתוח ביטוי**: כתבו `3 * (1 + 2)`, ולא `(1 + 2) * 3`. גם מספר שלילי לא יכול לפתוח ביטוי.
- **טבלאות בתוך טבלאות** אי אפשר להדפיס או לקרוא עם שתי נקודות.
- **משתנים גלובליים** לא קיימים: הצהירו עם `local`.
- **הספרייה הסטנדרטית של Lua** אינה כלולה. חשפו מ-C את מה שאתם צריכים.
