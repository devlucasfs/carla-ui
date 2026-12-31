# مقدمة {#introduction}

Eva هي لغة ديال الكونفيگ اللي كتعرف تفكر شوية: كتقرا المحيط، كتعاود تخدم بالقيمة وكتختار قيمة افتراضية، هكا البروغرام ديالك كياخد بيانات واجدة.

- **ساهلة على العين.** `@namespace`، ومن بعد `name: value`. الفراغات ما كتعني والو، والـ map ما محتاجاش الفاصلات.
- **23 فونكسيون.** بور افتراضي ولا طريق من `$HOME` هو سطر واحد فالفيشي، ماشي كود فكل بروغرام كيقراه.
- **ماشي لغة ديال البرمجة.** بلا لوبات، بلا فونكسيونات ديال اليوزر، بلا مفاجآت: الفيشي ديما كيسالي.
- **صغيرة باش تدخلها.** مكتبة وحدة ب C ABI، و headers ل C و C++.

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

نفس الفكرة ب JSON خاصها كود فالبروغرام ديالك على الـ host الافتراضي وعلى العنوان.

## References
- ديال مشروع Carla|eva/project-files
- السورس كود|https://github.com/carla-repos/eva

# Namespaces {#namespaces}

`@name` كتبدا قسم وكيبقى حتى للقسم اللي من بعد. ديما كتعرف فين ساكنة القيمة، حيت الأقسام ما يقدروش يدخلو فبعضهم بالغلط على جوج فراغات ناقصين.

```eva file:config.eva
@target
name: "my-program"

@author
name: "Jane Doe"
```

بجوجهم عندهم `name`، وما كاين حتى تصادم: كتطلب `author` و `name`. اللي كيجي قبل أول `@` كيمشي لـ namespace سميتو `root`.

التعليقات كيبداو ب apostrophe وكيمشيو حتى لآخر السطر:

```eva file:config.eva
' The whole line
@build
jobs: 8        ' or the rest of it
```

```output
jobs: 8
```

# الأنواع {#types}

خمسة ديال الأنواع و `nil`. ما كاين لا تواريخ، لا hexadecimal ولا خمسة ديال الطرق باش تكتب نص خاصك تعقل عليهم.

| النوع | كيفاش كيتكتب |
| --- | --- |
| `string` | `"text"` |
| `number` | `8080`, `-5`, `3.14`, `1e3` |
| `boolean` | `true`, `false` |
| `list` | `[ 1, 2, 3 ]`، بالفاصلات |
| `map` | `{ key: value key: value }`؛ الفاصلات اختياريين |
| `nil` | `nil`، ملي ما كاينش قيمة |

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

## سوارت محسوبين

الساروت اللي بين القواس المربعين هو عبارة كتتحسب:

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


# المراجع {#ref}

كتب القيمة مرة وحدة. ملي كيتبدل البور، كلشي اللي معتمد عليه كيتبدل معاه، وهادشي علاش كاينين variables فالكونفيگ.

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

`ref(name)` كتقرا خانة من **نفس الـ namespace** اللي تكتبات **قبل**. بلا `ref`، السمية ماشي قيمة.

# فونكسيونات ديال النص {#text}

نقّي وجمع النص فالفيشي، باش كل بروغرام كيقراه ياخد نفس النتيجة.

| الفونكسيون | شنو كتعطي |
| --- | --- |
| `format("{} and {}", a, b)` | النص بكل `{}` مبدولة، بالترتيب |
| `upper(text)`, `lower(text)` | النص كامل بالحروف الكبار ولا الصغار |
| `trim(text)` | النص بلا فراغات فالطراف |
| `startswith(text, prefix)`, `endswith(text, suffix)` | `true` ولا `false` |
| `contains(text, piece)` | `true` ولا `false`؛ كتخدم حتى مع ليسطة |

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

# ختار قيمة {#choosing}

القيم الافتراضية بلاصتهم فالكونفيگ. هاد الفونكسيونات كيحيدو من الكود ديالك السلوم المعتاد ديال `if config.port is None`.

| الفونكسيون | شنو كتعطي |
| --- | --- |
| `else(value, fallback)` | `fallback` ملي القيمة خاوية |
| `coalesce(a, b, ...)` | أول وحدة اللي ماشي `nil` |
| `if(value, yes, no)` | وحدة من الجوج |
| `important(value)` | القيمة، ولا **كتوقف البروغرام** ملي تكون `nil` |
| `clamp(number, min, max)` | العدد وسط الحدود |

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

## شنو كيتحسب خاوي

بالنسبة ل `else` و `if`، هادو كيتحسبو خاويين: `nil` و `false` و `0` و `""` وليسطة ولا map بلا عناصر. `coalesce` كتنقز غير `nil`، إذن خدم بيها ملي `0` ولا `false` يكون جواب صحيح:

```eva file:config.eva
@retries
with_else: else(0, 3)
with_coalesce: coalesce(0, 3)
```

```output
with_else: 3
with_coalesce: 0
```

## قيمة ما خاصهاش تكون ناقصة

`important(env("API_TOKEN"))` كتسالي البروغرام برسالة ملي ما كيكونش الـ variable. حسن يفشل ملي كيبدا السيرفيس من أنه يفشل فأول طلب.

# الليسطات والـ maps {#collections}

خلي القيم الافتراضية ف map واللي كيتبدل فوحدة أخرى. الفيشي كيدير الجمع اللي كل مشروع كيعاود يكتبو بيدو.

| الفونكسيون | شنو كتعطي |
| --- | --- |
| `merge(base, other)` | الـ maps بجوج؛ الساروت المعاود كيجي كامل من `other` |
| `deepmerge(base, other)` | نفس الشي، ولكن حتى الـ maps اللي وسط الـ maps كيتجمعو |
| `keys(map)`, `values(map)` | ليسطة |
| `entries(map)` | ليسطة ديال `[key, value]` |
| `contains(list, value)` | `true` ولا `false` |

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

`merge` ضيعات `on: true` حيت بدلات `tls` كاملة. `deepmerge` حافظات عليها، وهي اللي كتبغي أغلب المرات.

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

# الطرقان والمحيط {#paths}

نفس الفيشي كيخدم فالماشين ديالك، فالسيرفور وفالماشين ديال صاحبك، حيت اللي كيتبدل كيجي من برا.

| الفونكسيون | شنو كتعطي |
| --- | --- |
| `env(name)` | variable ديال المحيط، ولا `nil` |
| `absolute(path)` | الطريق كاملة، من الدوسي اللي نتا فيه |
| `basename(path)` | السمية ديال الفيشي |
| `extname(path)` | الـ extension **بلا النقطة**، ولا `nil` |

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

`debug(value)` كتطبع القيمة ملي الفيشي كيتقرا وكترجع نفس القيمة، إذن تقدر تحطها فوسط أي عبارة.

# قراه من C {#c}

حلّ الفيشي، طلب خانة وشوف الـ `tag` ديالها. الفونكسيونات تحلو من قبل: C كتشوف غير النتائج.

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

| الفونكسيون | لاش كتصلح |
| --- | --- |
| `eva_make(path)` | كتقرا فيشي؛ `status` هو 0 ملي كتنجح |
| `eva_get(config, ns, field)` | قيمة، ولا وحدة بالـ tag ‏`eva_nil` |
| `eva_listlen(list)`, `eva_listget(list, i)` | الحجم والعناصر ديال ليسطة |
| `eva_maplen(map)`, `eva_mapget(map, key)` | الحجم والخانات ديال map |
| `eva_mapkeys(map)`, `eva_mapexist(map, key)` | السوارت ديالها؛ واش ساروت كاين |

الـ tags هما `eva_string` و `eva_number` و `eva_bool` و `eva_map` و `eva_list` و `eva_nil`.

# قراه من C++ ولغات أخرين {#cpp}

ف C++ النوع اللي كتطلب كيتشاف، والخانة الناقصة كتكون `false` ماشي exception.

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

خانة بنوع آخر كترمي `std::runtime_error`، بالسمية ديال الخانة.

| اللغة | الدعم |
| --- | --- |
| C, C++ | رسمي |
| TypeScript (Bun)، ‏`eva-dcl` ف npm | رسمي |
| Java, Python | المجتمع |

## References
- TypeScript|https://github.com/Carla-Corp/eva-ts
- Java|https://github.com/guigui-will/Eva-java
- Python|https://github.com/guigui-will/Eva-py

# target.eva {#project-files}

كل مشروع ديال Carla عندو واحد. كيقول شنو يتبنى ولأشمن ماشينات، ففيشي اللي يقدر يقراه حتى واحد عمرو ما شاف Carla.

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

`"auto"` كتبني للماشين اللي نتا فيها. كتب بزاف ديال الأجهزة باش تكومبيلي نفس الكود ليهم كاملين:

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

مع `--platform:esp32`، ‏Carla كتقرا `@esp32` فبلاصة `@target`، إذن كل platform تقدر يكون عندها القيم الافتراضية ديالها فنفس الفيشي.

## References
- كاع الخانات ديال artifact|carla/build
