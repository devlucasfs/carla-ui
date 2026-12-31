# מבוא {#introduction}

Eva היא שפת תצורה שיודעת לחשוב קצת: היא קוראת את משתני הסביבה, משתמשת שוב בערך ובוחרת ברירת מחדל, כך שהתוכנית שלכם מקבלת נתונים מוכנים לשימוש.

- **נעימה לעין.** `@namespace`, ואז `name: value`. להזחה אין משמעות, ומפה לא צריכה פסיקים.
- **23 פונקציות.** פורט ברירת מחדל או נתיב מתוך `$HOME` הם שורה אחת בקובץ, ולא קוד בכל תוכנית שקוראת אותו.
- **לא שפת תכנות.** בלי לולאות, בלי פונקציות משתמש, בלי הפתעות: קובץ תמיד מסתיים.
- **קטנה להטמעה.** ספרייה אחת עם C ABI, וקובצי header ל-C ול-C++.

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

אותו רעיון ב-JSON דורש קוד בתוכנית שלכם עבור ה-host שבברירת המחדל ועבור הכתובת.

## References
- הקובץ של פרויקט Carla|eva/project-files
- קוד המקור|https://github.com/carla-repos/eva

# מרחבי שמות {#namespaces}

`@name` פותח חלק שנמשך עד החלק הבא. תמיד יודעים איפה ערך נמצא, כי אי אפשר לקנן חלקים בטעות בגלל שני רווחים חסרים.

```eva file:config.eva
@target
name: "my-program"

@author
name: "Jane Doe"
```

לשניהם יש `name`, ואין התנגשות: מבקשים `author` ו-`name`. מה שבא לפני ה-`@` הראשון שייך למרחב השמות `root`.

הערות מתחילות בגרש ונמשכות עד סוף השורה:

```eva file:config.eva
' The whole line
@build
jobs: 8        ' or the rest of it
```

```output
jobs: 8
```

# טיפוסים {#types}

חמישה טיפוסים ו-`nil`. אין תאריכים, אין הקסדצימלי ואין חמש דרכים לכתוב מחרוזת שצריך לזכור.

| טיפוס | איך כותבים |
| --- | --- |
| `string` | `"text"` |
| `number` | `8080`, `-5`, `3.14`, `1e3` |
| `boolean` | `true`, `false` |
| `list` | `[ 1, 2, 3 ]`, עם פסיקים |
| `map` | `{ key: value key: value }`; הפסיקים אופציונליים |
| `nil` | `nil`, היעדר ערך |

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

## מפתחות מחושבים

מפתח בין סוגריים מרובעים הוא ביטוי:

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


# הפניות {#ref}

כתבו ערך פעם אחת. כשהפורט משתנה, כל מה שתלוי בו משתנה גם הוא, ולשם כך קיימים משתנים בתצורה.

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

`ref(name)` קורא שדה של **אותו מרחב שמות** שנכתב **לפניו**. בלי `ref`, שם אינו ערך.

# פונקציות טקסט {#text}

נקו וחברו טקסט בתוך הקובץ, כך שכל תוכנית שקוראת אותו מקבלת אותה תוצאה.

| פונקציה | תוצאה |
| --- | --- |
| `format("{} and {}", a, b)` | הטקסט כשכל `{}` מוחלף, לפי הסדר |
| `upper(text)`, `lower(text)` | הטקסט באותיות גדולות או קטנות |
| `trim(text)` | הטקסט בלי רווחים בקצוות |
| `startswith(text, prefix)`, `endswith(text, suffix)` | `true` או `false` |
| `contains(text, piece)` | `true` או `false`; עובד גם עם רשימה |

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

# בחירת ערך {#choosing}

ברירות מחדל שייכות לתצורה. הפונקציות האלה מסירות מהקוד את הסולם הרגיל של `if config.port is None`.

| פונקציה | תוצאה |
| --- | --- |
| `else(value, fallback)` | `fallback` כשהערך ריק |
| `coalesce(a, b, ...)` | הראשון שאינו `nil` |
| `if(value, yes, no)` | אחד מהשניים |
| `important(value)` | הערך, או **עצירת התוכנית** כשהוא `nil` |
| `clamp(number, min, max)` | המספר בתוך הגבולות |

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

## מה נחשב ריק

עבור `else` ו-`if`, אלה נחשבים ריקים: `nil`, `false`, `0`, `""` ורשימה או מפה בלי פריטים. `coalesce` מדלג רק על `nil`, ולכן השתמשו בו כאשר `0` או `false` הם תשובה תקינה:

```eva file:config.eva
@retries
with_else: else(0, 3)
with_coalesce: coalesce(0, 3)
```

```output
with_else: 3
with_coalesce: 0
```

## ערך שאסור שיחסר

`important(env("API_TOKEN"))` מסיים את התוכנית עם הודעה כשהמשתנה לא קיים. עדיף להיכשל כשהשירות מתחיל מאשר בבקשה הראשונה.

# רשימות ומפות {#collections}

שמרו את ברירות המחדל במפה אחת ואת מה שמשתנה באחרת. הקובץ עושה את המיזוג שכל פרויקט כותב מחדש ביד.

| פונקציה | תוצאה |
| --- | --- |
| `merge(base, other)` | שתי המפות; מפתח שחוזר מגיע בשלמותו מ-`other` |
| `deepmerge(base, other)` | אותו דבר, אבל גם מפות בתוך מפות ממוזגות |
| `keys(map)`, `values(map)` | רשימה |
| `entries(map)` | רשימה של `[key, value]` |
| `contains(list, value)` | `true` או `false` |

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

`merge` איבד את `on: true` כי הוא החליף את כל ה-`tls`. `deepmerge` שמר אותו, וזה מה שרוצים ברוב המקרים.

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

# נתיבים וסביבה {#paths}

אותו קובץ עובד במחשב שלכם, בשרת ובמחשב של חבר, כי החלקים שמשתנים מגיעים מבחוץ.

| פונקציה | תוצאה |
| --- | --- |
| `env(name)` | משתנה סביבה, או `nil` |
| `absolute(path)` | הנתיב המלא, מהתיקייה הנוכחית |
| `basename(path)` | שם הקובץ |
| `extname(path)` | הסיומת **בלי הנקודה**, או `nil` |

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

`debug(value)` מדפיס ערך בזמן קריאת הקובץ ומחזיר את אותו ערך, ולכן אפשר לשים אותו באמצע כל ביטוי.

# קריאה מ-C {#c}

פתחו את הקובץ, בקשו שדה ובדקו את ה-`tag` שלו. הפונקציות כבר נפתרו: C רואה רק את התוצאות.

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

| פונקציה | שימוש |
| --- | --- |
| `eva_make(path)` | קורא קובץ; `status` הוא 0 כשהצליח |
| `eva_get(config, ns, field)` | ערך, או ערך עם התג `eva_nil` |
| `eva_listlen(list)`, `eva_listget(list, i)` | הגודל והפריטים של רשימה |
| `eva_maplen(map)`, `eva_mapget(map, key)` | הגודל והשדות של מפה |
| `eva_mapkeys(map)`, `eva_mapexist(map, key)` | המפתחות שלה; האם מפתח קיים |

התגים הם `eva_string`, `eva_number`, `eva_bool`, `eva_map`, `eva_list` ו-`eva_nil`.

# קריאה מ-C++ ומאחרות {#cpp}

ב-C++ הטיפוס שמבקשים נבדק, ושדה חסר הוא `false` ולא חריגה.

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

שדה מטיפוס אחר זורק `std::runtime_error`, עם שם השדה.

| שפה | תמיכה |
| --- | --- |
| C, C++ | רשמית |
| TypeScript (Bun), `eva-dcl` ב-npm | רשמית |
| Java, Python | קהילה |

## References
- TypeScript|https://github.com/Carla-Corp/eva-ts
- Java|https://github.com/guigui-will/Eva-java
- Python|https://github.com/guigui-will/Eva-py

# target.eva {#project-files}

לכל פרויקט Carla יש אחד. הוא אומר מה לבנות ולאילו מכונות, בקובץ שגם מי שמעולם לא ראה Carla יכול לקרוא.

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

`"auto"` בונה למכונה הנוכחית. רשמו כמה יעדים כדי להדר את אותו קוד לפלטפורמות אחרות:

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

עם `--platform:esp32`, ‏Carla קוראת את `@esp32` במקום את `@target`, כך שלכל פלטפורמה יכולות להיות ברירות מחדל משלה באותו קובץ.

## References
- כל השדות של תוצר בנייה|carla/build
