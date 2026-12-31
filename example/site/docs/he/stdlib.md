# סקירה {#overview}

הספרייה הסטנדרטית היא Carla רגילה: אפשר לפתוח את `~/.carla/libs` ולקרוא את כולה. כמעט הכול עובד ב-Linux, ב-Windows, ב-macOS וב-Android, בלי ספריית C, ובתחילת כל קובץ יש רשימה של הפונקציות שלו.

| טקסט ומספרים | תוכן |
| --- | --- |
| [stdio](stdlib/stdio) | `print`, `println`, `printf`, `sprintf`, פלט עם חוצץ |
| [strings](stdlib/strings) | `string`, `heap_string`, `trim`, המרות |
| [text](stdlib/text) | חיפוש, חיתוך, פיצול והחלפה, בכל סוג של טקסט |
| [regex](stdlib/regex) | ביטויים רגולריים בזמן לינארי |
| [numbers](stdlib/numbers) | המתודות של השלמים, והסדר של העשרוניים |
| [math](stdlib/math) | נקודה צפה, משוואות, גאומטריה, סטטיסטיקה, פולינומים, מטריצות |
| [random](stdlib/time-and-random) | מספרים אקראיים |

| נתונים וזיכרון | תוכן |
| --- | --- |
| [containers](stdlib/containers) | וקטורים ומפות |
| [algo](stdlib/algo) | מיון וחיפוש |
| [memory](stdlib/memory), [mem](stdlib/mem) | `alloc`, `dump`; העתקה, מילוי, השוואה |
| [arena, nashj](stdlib/allocators) | זיכרון מהיר יותר להרבה דברים קטנים |
| [concepts](stdlib/concepts) | `Ordered`, `Summed`, `Hashed`, `Text`, `Writer`... |
| [errors](stdlib/errors) | הטיפוס `error`, ‏`err()` ו-`what()` |
| `json` | החצי של [@json](carla/json) שרץ עם התוכנית |

| מערכת | תוכן |
| --- | --- |
| [threads](stdlib/threads) | תהליכונים, מנעולים, ערוצים, workers |
| [parallel, parallel_math](stdlib/parallel) | מיון, חיפוש וכפל מטריצות בכל הליבות |
| [files](stdlib/files) | קבצים ותיקיות, עם חוצץ |
| [clock](stdlib/time-and-random) | זמן והמתנה |
| [sys](stdlib/sys) | `read`, `write` |
| [net/request, net/dns](stdlib/net) | לקוח TCP וחיפוש DNS |
| [hal](stdlib/hal), [embedded](stdlib/embedded) | הפינים והאפיקים של הלוחות, ודרייברים לכל לוח |

`basic` מביא את `strings`, וב-`utils` יש `bswap16` ו-`bswap32`. האחרות (`floats`, `json_read`, `wide`, `wide_text`, `reflect`, `panic`, `entry`) הן חלקים של השפה שמגיעים מעצמם.

```carla
..@import("strings");

-- in main
let name := "  Carla  "::to_string();
_ = name.trim();
io.println(name);
io.printf("% letters\n", name.len());
```

```output
Carla
5 letters
```

## References
- איך עובד הייבוא|carla/imports

# stdio {#stdio}

`printf` יודע את הטיפוס של כל ארגומנט, ולכן אין `%d` או `%s` לטעות בהם: `%` מספיק לכולם.

```carla
-- in main
io.printf("% is % years old, %\n", "Ana", 30, true);
io.printf("%:1 before %:0\n", "second", "first");
io.printf("100%%\n");
```

```output
Ana is 30 years old, 1
first before second
100%
```

| בטקסט | מדפיס |
| --- | --- |
| `%` | הארגומנט הבא |
| `%:N` | ארגומנט `N`, החל מ-0 |
| `%:#` | הארגומנט הבא, מכל טיפוס, כפי ש-Carla כותבת אותו |
| `%%` | סימן אחוז |

## כל ערך

`%:#` מדפיס גם טאפלים ומערכים, ולכן לא כותבים פונקציה כדי להסתכל על הנתונים. לכל איבר יש שורה, עם השם שלו כשיש לו הערת `id`:

```carla
using Address = |string `id:"street"`, uint16 `id:"number"`|;
using Person = |int `id:"id"`, c_strz `id:"name"`, byte, Address `id:"address"`|;

-- in main
let p := Person { 7, "Lucas", 17, Address { "Main St"::to_string(), 12 } };
io.printf("%:#\n", p);

let list := .[int; 3] { 1, 2, 3 };
io.printf("%:# %:#\n", &list, "text");
```

```output
Person {
    id: 7,
    name: "Lucas",
    17,
    address: Address {
        street: "Main St",
        number: 12
    }
}
{ 1, 2, 3 } "text"
```

מערך נכתב כ-`&list`. מצביע לטאפל או למערך מדפיס את מה שהוא מצביע עליו, וכל מצביע אחר הוא הכתובת שלו, או `nil`. תוכנית שלא משתמשת ב-`%:#` לא נושאת את הקוד שמדפיס אותם.

## טקסט בזיכרון

`sprintf` נותן `heap_string`, שעליכם לשחרר:

```carla
-- in main
let line := io.sprintf("%-%", "stm32", 405);
defer line.deinit();
io.println(line);
```

```output
stm32-405
```

## פלט עם חוצץ

כל `print` הוא קריאת מערכת. חוצץ אוסף אלפים מהן לאחת, וזה מה שרוצים בתוך לולאה עמוסה:

```carla
-- in main
let out := io.out_buff.init(4096 as ulong, false);
defer out.deinit();
for let i : 0..5 { io.print(out, i); io.print(out, " "); }
io.println(out, "");
```

```output
0 1 2 3 4
```

`print`, `println` ו-`printf` מקבלים את החוצץ כארגומנט הראשון. הארגומנט השני של `init` אומר אם לכתוב בסוף כל קריאה; בלי זה, `.flush()` כותב את מה שממתין, ו-`.deinit()` כותב אותו ומשחרר את הזיכרון.

## קריאת שורה

`read_until(buffer, size, end)` קורא את הקלט הסטנדרטי עד לבית מסוים, ונותן כמה קרא:

```carla
-- in main
let line := .[byte; 128] {::};
let count := io.read_until(&line as byte*, 128 as ulong, "\n"[0] as byte);
io.printf("% bytes\n", count);
```

```output
0 bytes
```

# strings {#strings}

`string` הוא אורך ומצביע, ולכן `len()` חינם וחיתוך קטע לא מעתיק כלום.

| פונקציה | תוצאה |
| --- | --- |
| `"text"::to_string()` | `string` מעל `c_strz`, בלי העתקה |
| `string.init(size, ptr)`, `string.init_heap(size, ptr)` | `string` מעל זיכרון שיש לכם; `heap_string`, שמשחרר אותו עם `deinit` |
| `.len()` | אורך בבתים |
| `.as_cstr()` | המצביע, כ-`c_strz` |
| `.trim()`, `.trim_left()`, `.trim_right()` | מסיר את הרווחים בקצוות, במקום |
| `.deinit()` | משחרר `heap_string` |
| `strcmp_z(a, b)` | 0 כששני `c_strz` שווים |
| `c.is_space()` | האם `char` הוא רווח |

```carla
-- in main
let s := "metal  "::to_string();
_ = s.trim_right();
io.println(s);
io.printf("%\n", s.len());
if strcmp_z("a", "a") == 0 : io.println("equal");
```

```output
metal
5
equal
```

# text {#text}

ל-`string`, ל-`heap_string` ול-`c_strz` יש אותן מתודות, ולכן אף פעם לא ממירים טקסט רק כדי לחפש בו. היכן שמתודה מקבלת טקסט נוסף, הוא יכול להיות כל אחד מהשלושה, או בית בודד.

```carla
..@import("text");

-- in main
let line := "  name = Carla ";
io.printf("[%] [%]\n", line.before("=")::trimmed(), line.after("=")::trimmed());

let path := "src/compiler/main.crl";
io.println(path.after("/"));
io.printf("% %\n", path.ends_with(".crl"), path.index_of("main"));

let parts := path.split("/");
let part := ""::view();
while parts.next(&part) { io.printf("[%] ", part); }
io.println("");

let loud := path.replaced("/", " > ");
defer loud.deinit();
io.println(loud);
```

```output
[name] [Carla]
compiler/main.crl
1 13
[src] [compiler] [main.crl] 
src > compiler > main.crl
```

| סוג | מתודות |
| --- | --- |
| הסתכלות | `is_empty`, `at`, `first`, `last`, `equals`, `equals_ignore_case`, `compare`, `hash`, `index_of`, `last_index_of`, `contains`, `count_of`, `starts_with`, `ends_with`, `is_ascii`, `is_utf8`, `letters`, `is_integer` |
| חיתוך | `view`, `substring`, `take`, `skip`, `take_last`, `skip_last`, `trimmed`, `trimmed_start`, `trimmed_end`, `before`, `after`, `without_prefix`, `without_suffix`, `split`, `lines`, `words` |
| יצירה | `copy`, `plus`, `upper`, `lower`, `reversed`, `repeated`, `replaced`, `pad_start`, `pad_end` |
| קריאה | `to_int`, `to_uint`, `to_bool`, שנותנות `\|value, ok\|` |

אלה ש**חותכות** נותנות `string` שמסתכל על אותם בתים: הן לא עולות דבר וחיות כל עוד הטקסט חי. אלה ש**יוצרות** נותנות `heap_string`, שעליכם לקרוא לו `deinit`.

## בניית טקסט

`text_buf` גדל ככל שכותבים בו:

```carla
..@import("text");

-- in main
let out := text_buf.init();
defer out.deinit();
let i := 1;
while i <= 3 {
    out.push("item ");
    out.push(i);
    out.push(", ");
    i++;
}
io.println(out.view()::without_suffix(", "));
```

```output
item 1, item 2, item 3
```

# regex {#regex}

ביטויים רגולריים ששום תבנית ושום טקסט לא יכולים להאט: הזמן גדל עם גודל הטקסט, ותו לא.

```carla
..@import("regex");

-- in main
let date := regex.init("(\\d+)-(\\d+)");
defer date.deinit();

if let found, ok := date.find("due 12-25, or 12-31"); ok {
    io.printf("% has day %\n", found, date.group(2));
}
io.printf("%\n", date.count_of("due 12-25, or 12-31"));

let turned := date.replaced("due 12-25", "$2/$1");
defer turned.deinit();
io.println(turned);
```

```output
12-25 has day 25
2
due 25/12
```

| מתודה | תוצאה |
| --- | --- |
| `regex.init(pattern)`, `.ok()` | הביטוי, והאם התבנית תקינה |
| `.matches(text)`, `.matches_all(text)` | האם הוא נמצא אי שם בטקסט, או שהוא הטקסט כולו |
| `.find(text)` | `\|string, bool\|` עם הראשון |
| `.group(n)`, `.has_group(n)` | הקטע של ההתאמה האחרונה בסוגריים `n` |
| `.find_all(text)` | מעבר על כולם: `while it.next(&found) { ... }` |
| `.count_of(text)` | כמה יש |
| `.replaced(text, with)` | `heap_string`, שבו `$1` הוא הקבוצה הראשונה |

| בתבנית | משמעות |
| --- | --- |
| `a.c`, `[a-z_]`, `[^...]` | כל תו, אחד מאלה, אף אחד מאלה |
| `a\|b`, `(a)`, `(?:a)` | זה או זה, קבוצה, קבוצה שלא נשמרת |
| `\d` `\w` `\s`, `\D` `\W` `\S` | ספרה, תו מילה, רווח, וההפכים |
| `a*` `a+` `a?` `a{2,5}` | כמה. עם `?` אחריו, כמה שפחות |
| `^` `$` `\b` `\B` | התחלה, סוף, גבול של מילה או לא |
| `(?i)`, `(?m)` | בהתחלה: התעלמות מגודל האותיות, `^` ו-`$` בכל שורה |

## Footer
הטקסט הוא UTF-8, ולכן `.` לוקח אות שלמה. אין הפניות לקבוצה בתוך התבנית. אל תשתמשו באותו `regex` בשני תהליכונים.

# numbers {#numbers}

לשלמים בכל הגדלים יש אותן מתודות, עם סימן ובלי. לנקודה צפה יש כאן `equals`, `compare`, `zero` ו-`plus`, והשאר נמצא ב-[math](stdlib/math).

```carla
..@import("numbers");

-- in main
let n := 48;
io.printf("% % %\n", n.gcd(36), n.pow(2), n.clamp(0, 10));
io.printf("% % %\n", n.count_ones(), n.is_even(), n.sqrt());

let small := 250 as uint8;
if let _, ok := small.add_checked(10 as uint8); !ok { io.println("doesn't fit"); }
io.printf("%\n", small.add_capped(10 as uint8));

let bits := small.to_binary();                   -- all the digits of the type
defer bits.deinit();
io.println(bits);
```

```output
12 2304 10
2 1 6
doesn't fit
255
11111010
```

| סוג | מתודות |
| --- | --- |
| סדר | `min`, `max`, `clamp`, `compare`, `equals`, `abs_diff`, `lowest`, `highest` |
| חשבון | `plus`, `zero`, `pow`, `gcd`, `lcm`, `sqrt`, `log2`, `log10`, `div_ceil`, `is_even`, `is_odd` |
| ביטים | `count_ones`, `leading_zeros`, `trailing_zeros`, `rotate_left`, `rotate_right`, `swap_bytes`, `reverse_bits`, `bit`, `set_bit`, `clear_bit`, `flip_bit`, `size_bits` |
| גלישה | `add_checked`, `sub_checked`, `mul_checked` נותנות `\|value, ok\|`; ‏`add_capped`, `sub_capped` נעצרות בגבול |
| טקסט | `to_hex`, `to_binary`, `to_base`, `digits` |
| עם סימן | `abs`, `sign`, `is_negative`, `unsigned_abs` |
| בלי סימן | `is_power_of_two`, `next_power_of_two` |
| `char`, `byte`, `uint8` | `is_digit`, `is_letter`, `upper` ואחרות |

# math {#math}

המתמטיקה של נקודה צפה ב-Carla נטו, בלי ספריית C: אותן ספרות בכל מערכת.

```carla
..@import("math");

-- in main
let x := 2.0;
io.printf("% %\n", x.sqrt(), x.pow(10.0));
io.printf("% %\n", square(81.0, 4), thales(2.0, 3.0, 8.0));

if let a, b, count := bhaskara(1.0, -5.0, 6.0); count == 2 { io.printf("% %\n", a, b); }
io.printf("% %\n", hypotenuse(3.0, 4.0), combinations(5, 2));
```

```output
1.4142135623730951 1024.0
3.0 12.0
2.0 3.0
5.0 10
```

| סוג | מה יש |
| --- | --- |
| מתודות של float | `abs`, `sign`, `floor`, `ceil`, `round`, `trunc`, `fract`, `min`, `max`, `clamp`, `lerp`, `is_nan`, `is_infinite`, `sqrt`, `cbrt`, `root(n)`, `hypot`, `exp`, `exp2`, `ln`, `log2`, `log10`, `pow`, `powi`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `to_degrees`, `to_radians` |
| של טקסט | `to_float`, שנותנת `\|value, ok\|` |
| שורשים | `square(x, n)`, השורש מכל סדר |
| משוואות | `linear`, `bhaskara`, `bhaskara_complex`, `cubic`, `zero_of` |
| גאומטריה | `thales`, `hypotenuse`, `leg`, `heron`, `law_of_cosines`, `law_of_sines`, `angle_between`, `distance`, `slope` |
| ספירה | `factorial`, `arrangements`, `combinations`, `fibonacci`, `is_prime`, `ap_term`, `ap_sum`, `gp_term`, `gp_sum` |
| סטטיסטיקה | `sum`, `mean`, `variance`, `deviation`, של `float64*` וכמות |
| פונקציות | `derivative_at`, `integral_of` |

`thales(a, b, c)` הוא ה-`d` של `a / b = c / d`, ערך משולש.

## פולינומים

`poly` מקבל את המקדמים מהחזקה הגבוהה ביותר. החילוק נותן את המנה, את השארית, והאם הוא היה אפשרי:

```carla
..@import("math");

-- in main
let a := .[float64; 3] { 1.0, 1.0, -6.0 };          -- x² + x - 6
let b := .[float64; 2] { 1.0, -2.0 };               -- x - 2
let p := poly.init(&a as float64*, 3 as ulong);
let q := poly.init(&b as float64*, 2 as ulong);

if let whole, rest, ok := div_pol(p, q); ok {
    io.printf("% %\n", whole.value(10.0), rest.value(10.0));     -- x + 3, and nothing left
    whole.deinit();
    rest.deinit();
}
io.printf("%\n", p.value(2.0));
p.deinit();
q.deinit();
```

```output
13.0 0.0
0.0
```

יש לו `add`, `sub`, `mul`, `div`, `value`, `derivative`, `integral`, `scaled`, `power` ו-`roots`.

## מטריצות

```carla
..@import("math");

-- in main
let items := .[float64; 4] { 2.0, 1.0, 1.0, 3.0 };
let m := matrix.init(&items as float64*, 2 as ulong, 2 as ulong);
defer m.deinit();
io.printf("%\n", m.det());

let twice := m.mul(m);
defer twice.deinit();
io.printf("% %\n", twice.at(0 as ulong, 0 as ulong), twice.at(1 as ulong, 1 as ulong));
```

```output
5.0
5.0 10.0
```

יש לה `identity`, `add`, `sub`, `mul`, `scaled`, `transposed`, `det`, `inverse` ו-`solve`. לגדולות, [par_mul](stdlib/parallel) משתמש בכל הליבות.

## Footer
השגיאות הן בספרה האחרונה או בשתיים האחרונות. הזוויות ברדיאנים, ואחרי מיליון סיבובים `sin` והאחרות מאבדות ספרות.

# containers {#containers}

וקטורים ומפות מכל טיפוס. כל אחד הוא מאקרו שיוצר את הטיפוס עם המתודות שלו, ולכן כתבו אותו מחוץ לפונקציות.

```carla
..@import("containers");
..@import("text");

VEC(Ints, int)
MAP(Ages, string, int)

-- in main
let v := Ints.init();
defer v.deinit();
v.push(5);
v.push(7);
v.insert(0 as ulong, 3);
io.printf("% items, the last is %\n", v.size(), v.pop());

let ages := Ages.init();
defer ages.deinit();
ages.set("ana"::view(), 30);
ages.set("lucas"::view(), 17);
if let age, ok := ages.get("ana"::view()); ok { io.printf("ana is %\n", age); }
io.printf("%\n", ages.has("bia"::view()));

let i := 0 as ulong;
let total := 0;
while ages.next(&i) { total += ages.value(i); i++; }
io.printf("%\n", total);
```

```output
3 items, the last is 7
ana is 30
0
47
```

| טיפוס | מתודות |
| --- | --- |
| `VEC(Name, T)` | `init`, `deinit`, `size`, `is_empty`, `items`, `clear`, `reserve`, `push`, `push_all`, `pop`, `at`, `set`, `insert`, `remove`, `swap_remove` |
| `MAP(Name, K, V)` | `init`, `deinit`, `size`, `clear`, `has`, `get`, `set`, `slot`, `remove`, `next`, `key`, `value` |

`get` נותן `\|value, ok\|`. ‏`swap_remove` שם את הפריט האחרון בחור, ולכן לא מזיז את האחרים.

## Footer
המפתח של מפה צריך `hash` ו-`equals`. למספרים ולטקסטים יש אותם, מ-`numbers` ומ-`text`; לטיפוס משלכם, [הרחיבו אותו](carla/extend). הטקסטים שבתוך מפה לא מועתקים: הם צריכים לחיות כל עוד היא חיה.

# algo {#algo}

מיון וחיפוש בכל רשימה: מצביע לפריט הראשון, וכמה יש.

```carla
..@import("algo");

-- in main
let list := .[int; 6] { 5, 2, 9, 2, 7, 1 };
let first := &list as int*;
let count := 6 as ulong;

sort(first, count);
io.printf("% % %\n", list[0], list[1], list[5]);
if let place, ok := search(first, count, 7); ok { io.printf("7 is in %\n", place); }
io.printf("% % %\n", sum_of(first, count), max_of(first, count), count_items(first, count, 2));
```

```output
1 2 9
7 is in 4
26 9 2
```

| הטיפוס צריך | פונקציות |
| --- | --- |
| `Ordered`: ‏`compare` ו-`equals` | `sort`, `sort_items`, `is_sorted`, `search`, `search_items`, `min_of`, `max_of` |
| `Equal`: `equals` | `place_of`, `has_item`, `count_items` |
| `Summed`: ‏`zero` ו-`plus` | `sum_of` |
| כלום | `reverse_items` |

למספרים יש את כולם, ולטקסטים, עם [text](stdlib/text), את כולם חוץ מ-`Summed`. ‏`search` צריך רשימה ממוינת. `sort_items` שומר על הסדר של פריטים שווים; `sort` לא, אבל אינו משתמש בזיכרון נוסף. `place_of` נותן את הכמות כשהפריט לא נמצא.

## טיפוס משלכם

תנו לו את ה-[concept](stdlib/concepts), ואותן פונקציות עובדות:

```carla
..@import("algo");

using Person = |int, c_strz|;
extend Ordered for Person {
    bool equals = fn(self, Person other) { let o := &other; self->0.* == o->0.* }
    int compare = fn(self, Person other) { let o := &other; self->0.* - o->0.* }
}
extend Person { c_strz name = fn(self) { self->1.* } }
Person person = fn(int age, c_strz name) { return age, name; }

-- in main
let people := alloc(3 * @sizeof(Person)) as Person*;
people[0] = person(31, "Ana"); people[1] = person(17, "Lucas"); people[2] = person(25, "Bia");

sort_items(people, 3 as ulong);
io.printf("% % %\n", people[0].name(), people[1].name(), people[2].name());
```

```output
Lucas Bia Ana
```

## References
- אותו דבר עם כל הליבות|stdlib/parallel

# memory {#memory}

שתי פונקציות, אחת לכל כיוון, ורואים את שתיהן בקוד. אין מקצה שרץ מאחורי התוכנית שלכם.

```carla
..@import("memory");

-- in main
let bytes := alloc(16 as ulong);
defer dump(bytes);
bytes[0] = 65 as byte;
bytes[1] = 66 as byte;
io.println(bytes as c_strz);
```

```output
AB
```

הזיכרון מגיע מאופס. מה שמאחורי `alloc` תלוי ביעד: `mmap` ב-Linux, ‏`VirtualAlloc` ב-Windows, ה-RAM הפנוי של STM32, הערימה של ESP-IDF ב-ESP32.

# mem {#mem}

העתקה, מילוי, השוואה וחיפוש של גושי בתים, 64 בכל פעם היכן שהמעבד יכול.

```carla
..@import("mem");

-- in main
let a := .[int; 4] { 1, 2, 3, 4 };
let b := .[int; 4] { 0, 0, 0, 0 };
memcpy(&b, &a, 32 as ulong);
io.printf("% %\n", b[3], memeq(&a, &b, 32 as ulong));

let name := .[byte; 16] {::};
let size := memcpy(&name, "Carla");          -- a text knows its size
io.printf("% %\n", &name as c_strz, size);
```

```output
4 1
Carla 5
```

| פונקציה | מה עושה |
| --- | --- |
| `memcpy`, `memmove` | העתקה; `memmove` כששני המקומות חופפים |
| `memset`, `memzero` | מילוי; הערך הוא `int`, `byte`, `char` או `uint8` |
| `memcmp`, `memeq` | השוואה: מי קודם, או רק אם הם שווים |
| `memchr`, `mem_find` | חיפוש של בית, או של קטע |
| `strlen` | הגודל של כל טקסט |
| `copy_items`, `move_items`, `fill_items`, `swap` | אותו דבר, בספירה של פריטים במקום בתים |

# מקצי זיכרון {#allocators}

`alloc` מבקש זיכרון מהמערכת בכל פעם. תוכנית שיוצרת אלפי דברים קטנים מהירה בהרבה עם אחד מאלה, ויש לה פחות מה לשחרר.

```carla
..@import("arena");

-- in main
let a := arena.init();                    -- things that end together
defer a.deinit();
let p := a.take(100 as ulong) as int*;
p[0] = 7;
io.printf("%\n", p[0]);
a.reset();                                -- all of them are gone, the memory stays

let nodes := pool.init(48 as ulong);      -- things of one size, that come and go
defer nodes.deinit();
let n := nodes.take();
nodes.give(n);
```

```output
7
```

| טיפוס | עבור | מתודות |
| --- | --- | --- |
| `arena` | הרבה דברים שמסתיימים באותו זמן | `init`, `take`, `reset`, `deinit` |
| `pool` | הרבה דברים באותו גודל | `init(size)`, `take`, `give`, `deinit` |
| `nashj` | כל מיני גדלים באזור אחד עם גבול | למטה |

## nashj

*Nashj* (אריגה) נותן מזהים במקום כתובות. כך הוא יכול להזיז את הגושים כדי לסגור את הרווחים ביניהם, ולומר לכם כשמזהה כבר שוחרר. אין לו כותרת לפני כל גוש.

```carla
..@import("nashj");

-- in main
let n := nashj.start(4096 as ulong);      -- how many bytes it can hold
let a := n.alloc(1000 as ulong);
let b := n.alloc(1000 as ulong);
let text := b.*.raw();
text[0] = 65 as byte;

n.dump(a);
io.printf("%\n", a.*.is_freed());
_ = n.coalesce();                         -- closes the gap: `b` moves
let now := b.*.raw();                     -- so ask for the address again
io.printf("%\n", now[0]);
n.destroy();
```

```output
1
65
```

`room` הוא מה שעדיין פנוי בסוף האזור, `capacity` הוא הגודל שלו, ו-`reset` משחרר הכול בבת אחת.

## Footer
באף אחד מהם אי אפשר להשתמש משני תהליכונים באותו זמן בלי `mutex`.

# concepts {#concepts}

השאלות שהספריות שואלות על טיפוס, מוכנות לפונקציות שלכם. טיפוס משלכם עונה כן ברגע שיש לו את המתודות.

```carla
..@import("concepts");
..@import("numbers");

T biggest = fn<T: Ordered>(T a, b) { if a.compare(b) > 0 { return a; } b }

T total = fn<T: Summed>(T* list, int count) {
    let sum := T.zero();
    let i := 0;
    while i < count { sum = sum.plus(list[i]); i++; }
    sum
}

-- in main
io.printf("% %\n", biggest(3, 8), biggest(2.5, 1.5));
let list := .[float64; 3] { 1.5, 2.0, 4.0 };
io.printf("%\n", total(&list as float64*, 3));
```

```output
8 2.5
7.5
```

| Concept | מה הוא מבקש |
| --- | --- |
| `Equal` | `equals` |
| `Ordered` | `equals` ו-`compare`, שנותנת פחות מ-0, 0 או יותר מ-0 |
| `Hashed` | `equals` ו-`hash` |
| `Summed` | `zero` ו-`plus` |
| `Any`, `Bytes` | כלום; `data` ו-`size`. הם נמצאים ב-[mem](stdlib/mem) |
| `Bounded` | `lowest`, `highest` |
| `Number`, `Signed`, `Integer`, `Unsigned` | המתודות של [numbers](stdlib/numbers) |
| `Text`, `Printable` | `data` ו-`size`; ‏`to_string` |
| `Reader`, `Writer` | `read`; `write` |

`numbers` נותן אותם לשלמים, ואת `Equal`, `Ordered` ו-`Summed` לנקודה צפה, שאת האחרים שלה יש ב-`math`. ‏`text` נותן אותם לטקסטים. לטיפוס משלכם, `extend Ordered for Point { }` בודק ששום דבר לא חסר: ראו [concepts](carla/concepts).

# errors {#errors}

שגיאה היא ערך שמחזירים לצד התוצאה. מי שקורא רואה אותה בטיפוס, ואין חריגות שצריך לגלגל.

```carla
..@import("errors");

|int, error| divide = fn(int a, int b) {
    if b == 0 { return 0, "division by zero"::err(); }
    a / b, nullptr
}

-- in main
if let r, e := divide(10, 2); e == nullptr { io.printf("%\n", r); }
if let r, e := divide(1, 0); e != nullptr { io.println(e.what()); }
```

```output
5
division by zero
```

`e.what()` הוא הטקסט של השגיאה, `string`. בפונקציה שמחזירה ערך או שגיאה, `@uncert(T)` הוא הצורה הקצרה של `|T, error|`:

```carla
..@import("errors");

@uncert(int) halve = fn(int x) {
    if x % 2 != 0 { return 0, "odd number"::err(); }
    x / 2, nullptr
}

-- in main
if let v, e := halve(8); e == nullptr { io.printf("%\n", v); }
if let _, e := halve(7); e != nullptr { io.println(e.what()); }
```

```output
4
odd number
```

# sys {#sys}

שתי הקריאות שכל השאר בנוי מהן, עם אותם שמות בכל מערכת. השתמשו בהן כשכבר יש לכם את המתאר ולא רוצים חוצץ.

```carla
..@import("sys");

-- in main
write(1, "to the terminal\n", 16);
let buffer := .[byte; 64] {::};
let count := read(0, &buffer as byte*, 64);      -- 0 is the standard input
io.printf("% bytes\n", count);
```

```output
to the terminal
0 bytes
```

`read(fd, buffer, size)` נותן את מספר הבתים, 0 בסוף ומספר שלילי עבור שגיאה. במיקרו-בקר, `write` הולך לפורט הטורי.

# net {#net}

לקוח TCP וחיפוש DNS בכ-200 שורות שאפשר לקרוא. זה מספיק כדי לדבר עם שרת ברשת שלכם בלי להביא ספרייה.

```carla
const net := @import("net/request");

-- in main
let client := net.http_client.init();
defer client.deinit();

let local := 0x0100007F as uint32;                 -- 127.0.0.1, in the order of the network
if let code, _ := client.connect(local, 1 as uint16); code < 0 { io.println("no server there"); }
```

```output
no server there
```

| פונקציה | שימוש |
| --- | --- |
| `http_client.init()` | פותח את השקע |
| `.connect(host, port)` | ה-host הוא כתובת, או שם לחיפוש (`c_strz` או `string`). נותן `\|int, error\|`, והמספר שלילי כשאיש לא עונה |
| `.send(text)` | שולח `string`. נותן `\|int, error\|`. |
| `buffer.read_http(&client)` | קורא לתוך `.[byte; N]`. נותן `\|int, error\|`, עם מספר הבתים |
| `.deinit()` | סוגר את השקע |
| `resolve_ipv4(name)` של `net/dns` | הכתובת של שם, או 0 |

## Footer
זה רק ל-Linux על x86_64, ובלי TLS. לשרת, ראו [carla-http](https://github.com/devlucasfs/carla-http).


# threads {#threads}

עשו יותר מדבר אחד בכל פעם, ב-Linux, ב-Windows, ב-macOS, ב-Android וב-ESP32, עם אותו קוד.

```carla
..@import("threads");

using Job = |int*, int|;                      -- the items, and the sum

void part = fn(Job* j, int from, int to) {
    let v := j->0.*;
    let sum := 0;
    let i := from;
    while i < to { sum += v[i]; i++; }
    _ = atomic! add(j->1, sum);                -- all of them change this one
}
Job job_of = fn(int* items) { return items, 0; }

void hello = fn(c_strz who) { io.printf("from %\n", who); }

-- in main
let items := alloc(80000 as ulong) as int*;
let i := 0;
while i < 10000 { items[i] = i; i++; }

let job := job_of(items);
let all := &job;
parallel(10000, ::part, all);                 -- pieces of 0..10000, in all the cores
io.printf("%\n", all->1.*);

let t := thread.start(::hello, "a thread");   -- or one thread, with any pointer
t.join();
```

```output
49995000
from a thread
```

| טיפוס | עבור |
| --- | --- |
| `thread` | `start(::f, pointer)`, `ok`, `join` כדי לחכות לסופו, `detach` כדי לשכוח ממנו |
| `parallel(count, ::f, pointer)` | קורא ל-`f(pointer, from, to)` בכל ליבה עד שכל `0..count` נעשה |
| `parallel_of(count, ::f<T>, @vtable(T), pointer)` | אותו דבר, עבור `f` עם [concept](carla/generics) |
| `workers` | תהליכונים שנשארים ולוקחים משימות: `init(n)`, `run(::f, pointer)`, `wait`, `deinit` |
| `mutex` | אחד בכל פעם: `lock`, `try_lock`, `unlock` |
| `rwlock` | רבים קוראים או אחד כותב: `read`, `done_reading`, `write`, `done_writing` |
| `semaphore` | לכל היותר `n` בפנים: `init(n)`, `take`, `try_take`, `give` |
| `signal` | שינה עד שמשהו משתנה: `wait(&mutex)`, `wait_ms`, `one`, `all` |
| `countdown` | המתנה להרבה דברים: `add(n)`, `done`, `wait` |
| `once` | `run(::f)` קורא לה רק בפעם הראשונה |
| `CHANNEL(Name, T)` | תור של פריטים בין תהליכונים: `init(room)`, `send`, `receive`, `try_receive`, `size`, `close`, `deinit` |
| `cores()`, `thread_id()`, `thread_yield()` | כמה ליבות, איזה תהליכון זה, לתת לאחר לעבוד |

## שיתוף בלי מרוץ

מה ששני תהליכונים משתמשים בו, כשאחד מהם משנה אותו, נכנס ל-[atomic!](carla/atomics) או מאחורי `mutex`:

```carla
..@import("threads");

using Account = |mutex, int, int|;
Account new_account = fn() { return mutex.init(), 0, 0; }

void deposits = fn(Account* a) {
    let door := a->0;
    let i := 0;
    while i < 1000 {
        door.*.lock();
        a->1.* += 10;                          -- the two change together
        a->2.* += 1;
        door.*.unlock();
        i++;
    }
}

-- in main
let account := new_account();
let p := &account;
let a := thread.start(::deposits, p);
let b := thread.start(::deposits, p);
a.join();
b.join();
io.printf("% in % deposits\n", p->1.*, p->2.*);
```

```output
20000 in 2000 deposits
```

## שליחת ערכים

ערוץ הוא לרוב קל יותר ממנעול: צד אחד יוצר, השני משתמש. `receive` ממתין, וה-`ok` שלו שגוי כשהערוץ סגור וריק.

```carla
..@import("threads");

CHANNEL(Numbers, int)

void makes = fn(Numbers* c) {
    let i := 1;
    while i <= 100 { _ = c.*.send(i); i++; }
    c.*.close();
}

-- in main
let line := Numbers.init(8 as uint);           -- room for 8: then who sends waits
let t := thread.start(::makes, &line);
let sum := 0;
let going := true;
while going {
    if let n, ok := line.receive(); ok { sum += n; } else { going = false; }
}
t.join();
line.deinit();
io.printf("%\n", sum);
```

```output
5050
```

## Footer
אל תעתיקו או תזיזו מנעול בזמן שתהליכון משתמש בו: תנו את הכתובת שלו. מה שתהליכון מקבל חייב לחיות עד שהתהליכון מסתיים. כש-`main` חוזר, כולם מסתיימים. ל-Arduino Uno ול-STM32 אין תהליכונים, רק `atomic!`.

## References
- פעולות אטומיות וסדר הזיכרון|carla/atomics
- מיון וחיפוש עם כל הליבות|stdlib/parallel

# parallel {#parallel}

מה ש-[algo](stdlib/algo) עושה, בכל הליבות. התשובות זהות לאלה של תהליכון אחד, גם בסכומים של נקודה צפה, שלא משתנים עם מספר הליבות.

```carla
..@import("parallel");
..@import("random");

-- in main
let count := 200000 as ulong;
let list := alloc(count * 8) as int*;
let dice := random.init(7 as uint64);
let i := 0 as ulong;
while i < count { list[i] = dice.between(0, 1000000); i++; }

par_sort(list, count);
io.printf("%\n", is_sorted(list, count));
```

```output
1
```

| פונקציה | עם תהליכון אחד | שיפור שנמדד |
| --- | --- | --- |
| `par_sort` | `sort` | פי 4 עם 4 מיליון מספרים |
| `par_sort_items` | `sort_items` | פי 4 עם 2 מיליון זוגות |
| `par_min_of`, `par_max_of` | `min_of`, `max_of` | פי 3.5 עם 32 MB |
| `par_sum_of` | `sum_of` | פי 4.5 עם 32 MB |
| `par_count_items`, `par_place_of` | `count_items`, `place_of` | פי 3 עם 32 MB |
| `par_mul(a, b)` של `parallel_math` | `a.mul(b)` | פי 5 עם מטריצות של 800 x 800 |

נמדד על Ryzen 5 4600G, עם 6 ליבות ו-12 תהליכונים. אלה שרק קוראות את הרשימה פעם אחת מגיעות למהירות הזיכרון, ועוד ליבות לא משנות זאת. ה-concepts שכל אחת מבקשת זהים לאלה שב-[algo](stdlib/algo).

התחלת התהליכונים לוקחת כרבע מילישנייה, ולכן רשימות קטנות עוברות מעצמן לגרסה עם תהליכון אחד: פחות מ-40 אלף פריטים במיונים, ו-12 MB באחרות.

## Footer
המיונים משתמשים בזיכרון לרשימה נוספת כמו זו שהם מקבלים. לכל דבר אחר יש `parallel` ב-[threads](stdlib/threads).

# files {#files}

קריאה, כתיבה והעברה של קבצים ותיקיות, עם אותן קריאות בכל מערכת.

```carla
..@import("files");
..@import("text");

-- in main
if !write_file("notes.txt", "one\ntwo\nthree\n") { io.println("can't write"); }

if let all, ok := read_file("notes.txt"); ok {
    io.printf("% bytes\n", all.size());
    all.deinit();
}

let f := file.open("notes.txt", .read);
if f.ok() {
    let r := reader.init(f);
    let line := ""::view();
    while r.read_line(&line) { io.println(line); }
    r.deinit();
    f.close();
}
io.printf("% %\n", remove_file("notes.txt"), file_exists("notes.txt"));
```

```output
14 bytes
one
two
three
1 0
```

| סוג | מה יש |
| --- | --- |
| קבצים שלמים | `read_file(name)` נותן `\|heap_string, bool\|`; ‏`write_file(name, text)` |
| שמות | `file_exists`, `remove_file`, `rename_file(from, to)`, `make_folder`, `remove_folder` |
| `file` | `open(name, mode)`, `ok`, `read`, `write`, `seek`, `seek_end`, `position`, `size`, `read_rest`, `close` |
| מצבים | [enum](carla/enum), ‏`file_mode`: ‏`.read`, `.write` (מאפס), `.append`, `.update`. השמות `FILE_READ`, `FILE_WRITE`... עדיין עובדים |
| `reader` | `init(file)`, `read_line`, `read_byte`, `read`, `deinit` |
| `writer` | `init(file)`, `write`, `write_line`, `write_byte`, `flush`, `deinit` |

`reader` ו-`writer` שומרים חלק מהקובץ בזיכרון, ולכן הרבה קריאות קטנות לא הופכות להרבה קריאות מערכת. `file.stdin()` ו-`file.stdout()` עובדים איתם גם כן.

# זמן ואקראיות {#time-and-random}

למדוד, לחכות ולהטיל קובייה.

```carla
..@import("clock");
..@import("random");

-- in main
let start := clock.now();
sleep_ms(20);
io.printf("%\n", start.elapsed_ms() >= 20);

let dice := random.init(42 as uint64);          -- the same seed, the same numbers
let roll := dice.between(1, 6);
io.printf("%\n", roll >= 1 && roll <= 6);
```

```output
1
1
```

| `clock` | תוצאה |
| --- | --- |
| `clock.now()` | התחלה, עם `elapsed_ns`, `elapsed_us`, `elapsed_ms` ו-`lap` |
| `sleep_ms(ms)`, `sleep_ns(ns)` | המתנה בלי להשתמש במעבד |
| `unix_seconds()`, `unix_ns()` | הזמן מאז 1970 |

| `random` | תוצאה |
| --- | --- |
| `random.init(seed)` | הקובייה |
| `.next()`, `.below(n)`, `.between(a, b)`, `.coin()` | 64 ביט, 0 עד `n` - 1, ‏`a` עד `b`, אמת או שקר |
| `shuffle(&dice, list, count)` | מערבב רשימה |

## Footer
`random` מהיר וחוזר על עצמו בכוונה: אל תשתמשו בו לסיסמאות או למפתחות.

# hal {#hal}

דרך אחת להשתמש בפינים ובאפיקים של Arduino Uno, של ESP32 ושל STM32F103 ("blue pill"). אותה תוכנית נבנית לשלושתם.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
..@import("hal");

@_start
int main = fn() {
    hal_start();                               -- first of all: the clock and the time
    let led := gpio.init(LED);
    led.output();
    let serial := uart.init(115200 as uint32);

    while true {
        led.toggle();
        serial.print("time ");
        serial.println(millis());
        delay_ms(500 as uint32);
    }
    0
}
```

| טיפוס | מתודות |
| --- | --- |
| `gpio` | `init(pin)`, `output`, `input`, `input_pullup`, `high`, `low`, `write`, `toggle`, `read`, `pulse(us)`, `start_pwm`, `pwm(0..255)`, `start_analog`, `analog` |
| `uart` | `init(baud)`, `print`, `println`, `put`, `write`, `flush`, `ready`, `get`, `read_line` |
| `spi` | `init(select, hz)`, `begin`, `end`, `swap`, `write`, `exchange` |
| `i2c` | `init(sda, scl, khz)`, `found`, `write`, `read`, `set`, `get`, עם כתובות של 7 ביט |
| `ticker` | `init(ms)`, `due`: משהו בכל כמה מילישניות, בלי לעצור את השאר |
| `button` | `init(pin)`, `pressed`: לאדמה, בלי הריטוטים |
| זמן | `millis`, `micros`, `delay_ms`, `delay_us` |

`LED`, `SDA` ו-`SCL` הם אלה של כל לוח, ו-`ANALOG_MAX` הוא הערך הגדול ביותר של `analog`. פין שידוע בזמן כתיבת התוכנית מהיר יותר לפי שמו, כמו ב-`pins.d13.high()`: ‏`d0` עד `d13` ו-`a0` עד `a5` ב-Uno, ‏`io2` ב-ESP32, ‏`pc13` ב-STM32. זו הוראה אחת.

```shell
carla build -t avr_atmega328p -M arduino
carla build -t xtensa_lx7 -M esp32
carla build -t llvm --larch:stm32f103
```

## Footer
נבדק על Uno אמיתי ועל ESP32 אמיתי. ה-STM32 נבדק באמולטור.

## References
- כתיבת דרייבר לכל לוח|stdlib/embedded
- אוגרים ביד|carla/registers

# embedded {#embedded}

כתבו דרייבר פעם אחת והשתמשו בו עם כל HAL: זה של Carla, אחד משלכם, או שניים באותו שבב. הדרייבר אומר אילו מתודות הוא צריך, ותו לא.

```carla
..@import("embedded");

void blink = fn<P: Output, C: Clock>(P* led, C* clock) {
    led.*.high();
    clock.*.delay_us(10);
    led.*.low();
}

-- a HAL of yours is a type with the methods. Here, one that only writes on the screen
const out := @import("stdio");
using FakePin = |int|;
extend FakePin {
    void high = fn(self) { out.printf("pin % on\n", self->0.*); }
    void low = fn(self) { out.printf("pin % off\n", self->0.*); }
}
using FakeClock = |uint32|;
extend FakeClock {
    uint32 micros = fn(self) { self->0.* }
    void delay_us = fn(self, int us) { self->0.* += us as uint32; }
}
FakePin make_pin = fn(int n) { return n,; }
FakeClock make_clock = fn() { return 0 as uint32,; }

-- in main
let led := make_pin(13);
let clock := make_clock();
blink(&led, &clock);
io.printf("% us\n", clock.micros());
```

```output
pin 13 on
pin 13 off
10 us
```

| Concept | מתודות |
| --- | --- |
| `Output`, `Input`, `Pin` | `high()`, `low()`; ‏`read() -> bool`; שניהם |
| `Wire` | אלה של `Pin`, כאשר `high` רק משחרר את החוט |
| `Pwm`, `Analog` | `pwm(uint8)`; `analog() -> int` |
| `Clock` | `micros() -> uint32`, `delay_us(int)` |
| `Serial` | `put(uint8)`, `ready() -> bool`, `get() -> uint8` |
| `SpiBus` | `begin()`, `end()`, `write(byte*, int)`, `exchange(byte*, int)` |
| `I2cBus` | `write(uint8, byte*, int) -> bool`, `read(uint8, byte*, int) -> bool` |

לטיפוסים של [hal](stdlib/hal) יש את כולם, ו-`chip_clock` הוא השעון שלו. הדרייבר מהודר פעם אחת, ומקבל את המתודות של כל פין ואפיק ב-[טבלה נסתרת](carla/generics): שני אפיקים לא לוקחים פי שניים פלאש.

אלה עובדות עם כל HAL:

| פונקציה | שימוש |
| --- | --- |
| `say`, `say_line`, `hear_line` | טקסט בכל `Serial` |
| `wait_ms` | המתנה, עם כל `Clock` |
| `i2c_found`, `i2c_set`, `i2c_get` | ההתקנים של `I2cBus` והאוגרים שלהם |
| `wire_write`, `wire_read` | I2C שעשוי משני `Wire` ומ-`Clock` |
| `pin_swap` | בית של SPI עם שלושה פינים כלשהם |
| `debounce`, `every` | כפתור בלי ריטוטים; משהו בכל כמה מיקרו-שניות |
