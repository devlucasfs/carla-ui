# نظرة عامة {#overview}

المكتبة الأساسية هي Carla عادية: تقدر تحل `~/.carla/libs` وتقراها كاملة. تقريبا كلشي خدام ف Linux و Windows و macOS و Android، بلا مكتبة ديال C، والبدية ديال كل فيشي فيها ليسطة ديال الفونكسيونات ديالو.

| النص والأعداد | شنو فيها |
| --- | --- |
| [stdio](stdlib/stdio) | `print` و `println` و `printf` و `sprintf`، خرجة ب buffer |
| [strings](stdlib/strings) | `string` و `heap_string` و `trim`، تحويلات |
| [text](stdlib/text) | تقلب، تقطع، تقسم وتبدل، فأي نوع ديال النص |
| [regex](stdlib/regex) | Regular expressions فوقت خطي |
| [numbers](stdlib/numbers) | الميطود ديال الأعداد الصحيحة، والترتيب ديال الـ floats |
| [math](stdlib/math) | Floats، معادلات، هندسة، إحصاء، polynomials، مصفوفات |
| [random](stdlib/time-and-random) | أعداد عشوائية |

| البيانات والميموار | شنو فيها |
| --- | --- |
| [containers](stdlib/containers) | Vectors و maps |
| [algo](stdlib/algo) | ترتب وتقلب |
| [memory](stdlib/memory)، ‏[mem](stdlib/mem) | `alloc` و `dump`؛ تكوبي، تعمر، تقارن |
| [arena, nashj](stdlib/allocators) | ميموار سرع لبزاف ديال الحوايج الصغار |
| [concepts](stdlib/concepts) | `Ordered`, `Summed`, `Hashed`, `Text`, `Writer`... |
| [errors](stdlib/errors) | النوع `error`، ‏`err()` و `what()` |
| `json` | النص ديال [@json](carla/json) اللي كيخدم مع البروغرام |

| السيستيم | شنو فيها |
| --- | --- |
| [threads](stdlib/threads) | Threads، قفولة، قنوات، workers |
| [parallel, parallel_math](stdlib/parallel) | ترتب، تقلب وتضرب المصفوفات فكاع الـ cores |
| [files](stdlib/files) | فيشيات ودوسيات، ب buffer |
| [clock](stdlib/time-and-random) | الوقت والنعاس |
| [sys](stdlib/sys) | `read`, `write` |
| [net/request, net/dns](stdlib/net) | كليان TCP وتقليب ديال DNS |
| [hal](stdlib/hal)، ‏[embedded](stdlib/embedded) | الـ pins والـ buses ديال البوردات، و drivers لأي وحدة فيهم |

`basic` كتجيب `strings`، و `utils` فيها `bswap16` و `bswap32`. الآخرين (`floats` و `json_read` و `wide` و `wide_text` و `reflect` و `panic` و `entry`) هما أجزاء من اللغة اللي كيجيو بوحدهم.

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
- كيفاش كيخدم الـ import|carla/imports

# stdio {#stdio}

`printf` كتعرف النوع ديال كل argument، إذن ما كاين لا `%d` ولا `%s` اللي تغلط فيه: `%` كافية لكاملين.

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

| فالنص | شنو كتطبع |
| --- | --- |
| `%` | الـ argument الجاي |
| `%:N` | الـ argument ‏`N`، من 0 |
| `%:#` | الـ argument الجاي، من أي نوع، كيفما كتكتبو Carla |
| `%%` | علامة ديال فالمية |

## أي قيمة

`%:#` كتطبع حتى الطوبلات والـ arrays، إذن ما كتكتبش فونكسيون باش تشوف البيانات ديالك. كل عضو عندو السطر ديالو، بالسمية ملي تكون عندو ملاحظة `id`:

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

الـ array كيمشي ك `&list`. بوينتور لطوبل ولا array كيطبع اللي كيشير ليه، وأي بوينتور آخر هو العنوان ديالو، ولا `nil`. البروغرام اللي ما كيخدمش ب `%:#` ما كيهزش الكود اللي كيطبعهم.

## النص فالميموار

`sprintf` كتعطي `heap_string`، اللي عليك نتا تحررو:

```carla
-- in main
let line := io.sprintf("%-%", "stm32", 405);
defer line.deinit();
io.println(line);
```

```output
stm32-405
```

## خرجة ب buffer

كل `print` هو نداء ديال السيستيم. الـ buffer كيجمع الآلاف منهم فواحد، وهو اللي كتبغي وسط لوب سخونة:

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

`print` و `println` و `printf` كياخدو الـ buffer كأول argument. الـ argument الثاني ديال `init` كيقول واش يكتب فآخر كل نداء؛ بلا بيه، `.flush()` كتكتب اللي كيتسنى، و `.deinit()` كتكتبو وكتحرر الميموار.

## قرا سطر

`read_until(buffer, size, end)` كتقرا الدخلة العادية حتى لبايت، وكتعطي شحال قرات:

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

`string` هي طول وبوينتور، إذن `len()` فابور وملي كتقطع طرف ما كيتكوبا والو.

| الفونكسيون | شنو كتعطي |
| --- | --- |
| `"text"::to_string()` | `string` فوق `c_strz`، بلا كوبي |
| `string.init(size, ptr)`, `string.init_heap(size, ptr)` | `string` فوق ميموار عندك؛ `heap_string`، اللي كتحررها ب `deinit` |
| `.len()` | الطول بالبايتات |
| `.as_cstr()` | البوينتور، ك `c_strz` |
| `.trim()`, `.trim_left()`, `.trim_right()` | كتحيد الفراغات من الطراف، فبلاصتها |
| `.deinit()` | كتحرر `heap_string` |
| `strcmp_z(a, b)` | 0 ملي جوج `c_strz` متساويين |
| `c.is_space()` | واش `char` هو فراغ |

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

`string` و `heap_string` و `c_strz` عندهم نفس الميطود، إذن عمرك ما كتحول نص غير باش تقلب فيه. فين الميطود كتاخد نص آخر، يقدر يكون أي واحد من الثلاثة، ولا بايت واحد.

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

| النوع | الميطود |
| --- | --- |
| الشوفان | `is_empty`, `at`, `first`, `last`, `equals`, `equals_ignore_case`, `compare`, `hash`, `index_of`, `last_index_of`, `contains`, `count_of`, `starts_with`, `ends_with`, `is_ascii`, `is_utf8`, `letters`, `is_integer` |
| القطيع | `view`, `substring`, `take`, `skip`, `take_last`, `skip_last`, `trimmed`, `trimmed_start`, `trimmed_end`, `before`, `after`, `without_prefix`, `without_suffix`, `split`, `lines`, `words` |
| الصنيع | `copy`, `plus`, `upper`, `lower`, `reversed`, `repeated`, `replaced`, `pad_start`, `pad_end` |
| القراية | `to_int` و `to_uint` و `to_bool`، اللي كيعطيو `\|value, ok\|` |

اللي كي**قطعو** كيعطيو `string` اللي كتشوف فنفس البايتات: ما كيكلفو والو وكيعيشو قد النص. اللي كي**صاوبو** كيعطيو `heap_string`، وعليك نتا دير ليها `deinit`.

## صاوب نص

`text_buf` كيكبر ملي كتكتب فيه:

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

Regular expressions اللي حتى pattern وحتى نص ما يقدر يثقلهم: الوقت كيكبر مع الحجم ديال النص، وصافي.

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

| الميطود | شنو كتعطي |
| --- | --- |
| `regex.init(pattern)`, `.ok()` | العبارة، وواش الـ pattern صحيح |
| `.matches(text)`, `.matches_all(text)` | واش كاينة فشي بلاصة فالنص، ولا هي النص كامل |
| `.find(text)` | `\|string, bool\|` فيها اللول |
| `.group(n)`, `.has_group(n)` | الطرف ديال آخر نتيجة فالقواس `n` |
| `.find_all(text)` | دورة عليهم كاملين: `while it.next(&found) { ... }` |
| `.count_of(text)` | شحال كاينين |
| `.replaced(text, with)` | `heap_string`، فين `$1` هو الگروب اللول |

| ف الـ pattern | المعنى |
| --- | --- |
| `a.c`, `[a-z_]`, `[^...]` | أي حرف، واحد من هادو، حتى واحد من هادو |
| `a\|b`, `(a)`, `(?:a)` | هادا ولا هادا، گروب، گروب اللي ما كيتخباش |
| `\d` `\w` `\s`, `\D` `\W` `\S` | رقم، كلمة، فراغ، والعكس ديالهم |
| `a*` `a+` `a?` `a{2,5}` | شحال. ب `?` من بعدها، أقل ما يمكن |
| `^` `$` `\b` `\B` | البدية، اللخر، طرف ديال كلمة ولا لا |
| `(?i)`, `(?m)` | فالبدية: ما يفرقش بين الحروف الكبار والصغار، `^` و `$` فكل سطر |

## Footer
النص هو UTF-8، إذن `.` كتاخد حرف كامل. ما كاينش مراجع لگروب وسط الـ pattern. ما تخدمش بنفس `regex` فجوج threads.

# numbers {#numbers}

الأعداد الصحيحة من كل حجم عندهم نفس الميطود، بالعلامة ولا بلا. الـ floats عندهم `equals` و `compare` و `zero` و `plus` هنا، والباقي ف [math](stdlib/math).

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

| النوع | الميطود |
| --- | --- |
| الترتيب | `min`, `max`, `clamp`, `compare`, `equals`, `abs_diff`, `lowest`, `highest` |
| الحساب | `plus`, `zero`, `pow`, `gcd`, `lcm`, `sqrt`, `log2`, `log10`, `div_ceil`, `is_even`, `is_odd` |
| البيتات | `count_ones`, `leading_zeros`, `trailing_zeros`, `rotate_left`, `rotate_right`, `swap_bytes`, `reverse_bits`, `bit`, `set_bit`, `clear_bit`, `flip_bit`, `size_bits` |
| الفيضان | `add_checked` و `sub_checked` و `mul_checked` كيعطيو `\|value, ok\|`؛ `add_capped` و `sub_capped` كيوقفو فالحد |
| النص | `to_hex`, `to_binary`, `to_base`, `digits` |
| بالعلامة | `abs`, `sign`, `is_negative`, `unsigned_abs` |
| بلا علامة | `is_power_of_two`, `next_power_of_two` |
| `char` و `byte` و `uint8` | `is_digit` و `is_letter` و `upper` وأخرين |

# math {#math}

الرياضيات ديال الـ floats ب Carla صافية، بلا مكتبة ديال C: نفس الأرقام فكل سيستيم.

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

| النوع | شنو كاين |
| --- | --- |
| الميطود ديال float | `abs`, `sign`, `floor`, `ceil`, `round`, `trunc`, `fract`, `min`, `max`, `clamp`, `lerp`, `is_nan`, `is_infinite`, `sqrt`, `cbrt`, `root(n)`, `hypot`, `exp`, `exp2`, `ln`, `log2`, `log10`, `pow`, `powi`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `to_degrees`, `to_radians` |
| ديال نص | `to_float`، اللي كتعطي `\|value, ok\|` |
| الجذور | `square(x, n)`، الجذر من أي درجة |
| المعادلات | `linear`, `bhaskara`, `bhaskara_complex`, `cubic`, `zero_of` |
| الهندسة | `thales`, `hypotenuse`, `leg`, `heron`, `law_of_cosines`, `law_of_sines`, `angle_between`, `distance`, `slope` |
| العد | `factorial`, `arrangements`, `combinations`, `fibonacci`, `is_prime`, `ap_term`, `ap_sum`, `gp_term`, `gp_sum` |
| الإحصاء | `sum` و `mean` و `variance` و `deviation`، ديال `float64*` وشحال |
| الدوال | `derivative_at`, `integral_of` |

`thales(a, b, c)` هي `d` ديال `a / b = c / d`، القاعدة الثلاثية.

## Polynomials

`poly` كياخد الأعداد من القوة الكبيرة. القسمة كتعطي الناتج، الباقي، وواش كانت ممكنة:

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

عندو `add` و `sub` و `mul` و `div` و `value` و `derivative` و `integral` و `scaled` و `power` و `roots`.

## المصفوفات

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

عندها `identity` و `add` و `sub` و `mul` و `scaled` و `transposed` و `det` و `inverse` و `solve`. للكبار، [par_mul](stdlib/parallel) كتخدم بكاع الـ cores.

## Footer
الغلط كيكون فآخر رقم ولا آخر جوج. الزوايا ب radians، ومن بعد مليون دورة `sin` والآخرين كيضيعو أرقام.

# containers {#containers}

Vectors و maps من أي نوع. كل واحد هو ماكرو اللي كيصاوب النوع بالميطود ديالو، إذن كتبو برا الفونكسيونات.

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

| النوع | الميطود |
| --- | --- |
| `VEC(Name, T)` | `init`, `deinit`, `size`, `is_empty`, `items`, `clear`, `reserve`, `push`, `push_all`, `pop`, `at`, `set`, `insert`, `remove`, `swap_remove` |
| `MAP(Name, K, V)` | `init`, `deinit`, `size`, `clear`, `has`, `get`, `set`, `slot`, `remove`, `next`, `key`, `value` |

`get` كتعطي `\|value, ok\|`. ‏`swap_remove` كتحط آخر عنصر فالحفرة، إذن ما كتحركش الآخرين.

## Footer
الساروت ديال map محتاج `hash` و `equals`. الأعداد والنصوص عندهم، من `numbers` و `text`؛ لنوع ديالك، [زيدهم ليه](carla/extend). النصوص اللي وسط map ما كيتكوباوش: خاصهم يعيشو قدها.

# algo {#algo}

رتب وقلب فأي ليسطة: بوينتور لأول عنصر، وشحال كاينين.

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

| النوع محتاج | الفونكسيونات |
| --- | --- |
| `Ordered`: ‏`compare` و `equals` | `sort`, `sort_items`, `is_sorted`, `search`, `search_items`, `min_of`, `max_of` |
| `Equal`: ‏`equals` | `place_of`, `has_item`, `count_items` |
| `Summed`: ‏`zero` و `plus` | `sum_of` |
| والو | `reverse_items` |

الأعداد عندهم كلشي، والنصوص، مع [text](stdlib/text)، كلشي من غير `Summed`. ‏`search` محتاجة ليسطة مرتبة. `sort_items` كتحافظ على الترتيب ديال العناصر المتساويين؛ `sort` لا، ولكن ما كتخدمش بميموار أخرى. `place_of` كتعطي العدد كامل ملي العنصر ما كيكونش تما.

## نوع ديالك

عطيه الـ [concept](stdlib/concepts)، ونفس الفونكسيونات كيخدمو:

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
- نفس الشي بكاع الـ cores|stdlib/parallel

# memory {#memory}

جوج فونكسيونات، وحدة لكل جهة، وكتشوفهم بجوج فالكود. ما كاينش allocator خدام مورا البروغرام ديالك.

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

الميموار كتجي فيها الأصفار. اللي مورا `alloc` كيتعلق بالجهاز: `mmap` ف Linux، ‏`VirtualAlloc` ف Windows، الرام الخاوية ديال STM32، الـ heap ديال ESP-IDF ف ESP32.

# mem {#mem}

كوبي، عمر، قارن وقلب فبلوكات ديال البايتات، 64 فالمرة فين البروسيسور كيقدر.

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

| الفونكسيون | شنو كتدير |
| --- | --- |
| `memcpy`, `memmove` | كتكوبي؛ `memmove` ملي الجوج بلايص كيتلاقاو |
| `memset`, `memzero` | كتعمر؛ القيمة هي `int` ولا `byte` ولا `char` ولا `uint8` |
| `memcmp`, `memeq` | كتقارن: شكون اللي قبل، ولا غير واش متساويين |
| `memchr`, `mem_find` | كتقلب على بايت، ولا على طرف |
| `strlen` | الحجم ديال أي نص |
| `copy_items`, `move_items`, `fill_items`, `swap` | نفس الشي، كيحسبو العناصر فبلاصة البايتات |

# الـ Allocators {#allocators}

`alloc` كتطلب الميموار من السيستيم كل مرة. البروغرام اللي كيصاوب آلاف الحوايج الصغار كيكون سرع بزاف بواحد من هادو، وعندو قل ما يحرر.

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

| النوع | لاش | الميطود |
| --- | --- | --- |
| `arena` | بزاف ديال الحوايج اللي كيساليو فنفس الوقت | `init`, `take`, `reset`, `deinit` |
| `pool` | بزاف ديال الحوايج بنفس الحجم | `init(size)`, `take`, `give`, `deinit` |
| `nashj` | أحجام من كل نوع فمنطقة وحدة عندها حد | لتحت |

## nashj

*Nashj* (النسيج) كيعطي handles فبلاصة العناوين. هكا يقدر يحرك البلوكات باش يسد الفراغات اللي بيناتهم، ويقول ليك ملي handle تحرر من قبل. ما عندوش header قبل كل بلوك.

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

`room` هي اللي مازال خاوي فآخر المنطقة، `capacity` الحجم ديالها، و `reset` كتحرر كلشي فمرة وحدة.

## Footer
حتى واحد فيهم ما يمكن تخدم بيه من جوج threads فنفس الوقت بلا `mutex`.

# concepts {#concepts}

الأسئلة اللي كيسولوهم المكتبات على النوع، واجدين للفونكسيونات ديالك. النوع ديالك كيجاوب بإيه غير تكون عندو الميطود.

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

| Concept | شنو كيطلب |
| --- | --- |
| `Equal` | `equals` |
| `Ordered` | `equals` و `compare`، اللي كتعطي قل من 0، ‏0 ولا كثر من 0 |
| `Hashed` | `equals` و `hash` |
| `Summed` | `zero` و `plus` |
| `Any` و `Bytes` | والو؛ `data` و `size`. كاينين ف [mem](stdlib/mem) |
| `Bounded` | `lowest`, `highest` |
| `Number` و `Signed` و `Integer` و `Unsigned` | الميطود ديال [numbers](stdlib/numbers) |
| `Text` و `Printable` | `data` و `size`؛ `to_string` |
| `Reader`, `Writer` | `read`; `write` |

`numbers` كتعطيهم للأعداد الصحيحة، و `Equal` و `Ordered` و `Summed` لـ floats، اللي عندهم الآخرين ف `math`. ‏`text` كتعطيهم للنصوص. لنوع ديالك، `extend Ordered for Point { }` كتشوف واش والو ما ناقص: شوف [concepts](carla/concepts).

# errors {#errors}

الغلط هو قيمة اللي كترجعها حدا النتيجة. اللي كيعيط كيشوفو فالنوع، وما كاينش exceptions.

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

`e.what()` هو النص ديال الغلط، `string`. ففونكسيون اللي كترجع قيمة ولا غلط، `@uncert(T)` هي الكتابة القصيرة ديال `|T, error|`:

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

الجوج نداءات اللي منهم مصاوب كلشي الآخر، بنفس السميات فكل سيستيم. خدم بيهم ملي عندك من قبل الـ descriptor وما بغيتيش buffer.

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

`read(fd, buffer, size)` كتعطي شحال من بايت، 0 فاللخر وعدد سالب ملي كيكون غلط. فالميكروكونطرولور، `write` كتمشي للبور السيري.

# net {#net}

كليان TCP وتقليب ديال DNS فتقريبا 200 سطر اللي تقدر تقراهم. كافي باش تهضر مع سيرفور فالريزو ديالك بلا ما تجيب مكتبة.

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

| الفونكسيون | لاش كتصلح |
| --- | --- |
| `http_client.init()` | كتحل الـ socket |
| `.connect(host, port)` | الـ host هو عنوان، ولا سمية كتتقلب (`c_strz` ولا `string`). كتعطي `\|int, error\|`، والعدد كيكون سالب ملي حتى واحد ما كيجاوب |
| `.send(text)` | كتصيفط `string`. كتعطي `\|int, error\|`. |
| `buffer.read_http(&client)` | كتقرا ف `.[byte; N]`. كتعطي `\|int, error\|`، فيها شحال من بايت |
| `.deinit()` | كتسد الـ socket |
| `resolve_ipv4(name)` ديال `net/dns` | العنوان ديال سمية، ولا 0 |

## Footer
هي غير ل Linux على x86_64، وما فيهاش TLS. لسيرفور، شوف [carla-http](https://github.com/devlucasfs/carla-http).


# threads {#threads}

دير كثر من حاجة وحدة فنفس الوقت، ف Linux و Windows و macOS و Android و ESP32، بنفس الكود.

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

| النوع | لاش |
| --- | --- |
| `thread` | `start(::f, pointer)` و `ok` و `join` باش تتسنى حتى يسالي، `detach` باش تنساه |
| `parallel(count, ::f, pointer)` | كتعيط ل `f(pointer, from, to)` فكل core حتى يسالي `0..count` كامل |
| `parallel_of(count, ::f<T>, @vtable(T), pointer)` | نفس الشي، ل `f` عندها [concept](carla/generics) |
| `workers` | Threads اللي كيبقاو وكياخدو الخدمات: `init(n)` و `run(::f, pointer)` و `wait` و `deinit` |
| `mutex` | واحد فالمرة: `lock` و `try_lock` و `unlock` |
| `rwlock` | بزاف كيقراو ولا واحد كيكتب: `read` و `done_reading` و `write` و `done_writing` |
| `semaphore` | فالأكثر `n` لداخل: `init(n)` و `take` و `try_take` و `give` |
| `signal` | نعس حتى تتبدل شي حاجة: `wait(&mutex)` و `wait_ms` و `one` و `all` |
| `countdown` | تسنى بزاف ديال الحوايج: `add(n)` و `done` و `wait` |
| `once` | `run(::f)` كتعيط ليها غير فالمرة اللولة |
| `CHANNEL(Name, T)` | صف ديال العناصر بين الـ threads: ‏`init(room)` و `send` و `receive` و `try_receive` و `size` و `close` و `deinit` |
| `cores()`, `thread_id()`, `thread_yield()` | شحال من core، أشمن thread هادا، خلي واحد آخر يخدم |

## شارك بلا تسابق

اللي كيخدمو بيه جوج threads، ملي واحد فيهم كيبدلو، كيمشي ف [atomic!](carla/atomics) ولا مورا `mutex`:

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

## صيفط القيم

القناة غالبا ساهلة من القفل: جهة كتصاوب، لاخرا كتخدم. `receive` كتتسنى، و `ok` ديالها ما كيكونش صحيح ملي القناة مسدودة وخاوية.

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
ما تكوبيش ولا تحرك قفل ملي thread خدام بيه: عطي العنوان ديالو. اللي كياخد thread خاصو يعيش حتى يسالي الـ thread. ملي `main` كترجع، كاملين كيساليو. Arduino Uno و STM32 ما عندهمش threads، غير `atomic!`.

## References
- الذري والترتيب ديال الميموار|carla/atomics
- رتب وقلب بكاع الـ cores|stdlib/parallel

# parallel {#parallel}

اللي كتدير [algo](stdlib/algo)، فكاع الـ cores. الأجوبة هما نفسهم ديال thread واحد، حتى فالجمع ديال floats، اللي ما كيتبدلش مع العدد ديال الـ cores.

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

| الفونكسيون | ب thread واحد | الربح اللي تقاس |
| --- | --- | --- |
| `par_sort` | `sort` | 4x ب 4 مليون عدد |
| `par_sort_items` | `sort_items` | 4x ب 2 مليون زوج |
| `par_min_of`, `par_max_of` | `min_of`, `max_of` | 3.5x ب 32 MB |
| `par_sum_of` | `sum_of` | 4.5x ب 32 MB |
| `par_count_items`, `par_place_of` | `count_items`, `place_of` | 3x ب 32 MB |
| `par_mul(a, b)` ديال `parallel_math` | `a.mul(b)` | 5x بمصفوفات ديال 800 x 800 |

تقاس على Ryzen 5 4600G، ب 6 cores و 12 threads. اللي كيقراو الليسطة غير مرة وحدة كيوصلو للسرعة ديال الميموار، و cores كثر ما كيبدلو هادشي. الـ concepts اللي كتطلب كل وحدة هما نفسهم ديال [algo](stdlib/algo).

باش يبداو الـ threads كياخد تقريبا ربع ديال milliseconde، إذن الليسطات الصغار كيمشيو بوحدهم للنسخة ديال thread واحد: قل من 40 ألف عنصر فالترتيب، و 12 MB فالآخرين.

## Footer
الترتيب كيخدم بميموار ديال ليسطة أخرى بحال اللي كياخد. لأي حاجة أخرى، كاينة `parallel` ف [threads](stdlib/threads).

# files {#files}

قرا، كتب وحرك الفيشيات والدوسيات، بنفس النداءات فكل سيستيم.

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

| النوع | شنو كاين |
| --- | --- |
| فيشيات كاملين | `read_file(name)` كتعطي `\|heap_string, bool\|`؛ `write_file(name, text)` |
| السميات | `file_exists`, `remove_file`, `rename_file(from, to)`, `make_folder`, `remove_folder` |
| `file` | `open(name, mode)`, `ok`, `read`, `write`, `seek`, `seek_end`, `position`, `size`, `read_rest`, `close` |
| الـ modes | [enum](carla/enum)، ‏`file_mode`: ‏`.read` و `.write` (من الصفر) و `.append` و `.update`. السميات `FILE_READ` و `FILE_WRITE`... باقين خدامين |
| `reader` | `init(file)`, `read_line`, `read_byte`, `read`, `deinit` |
| `writer` | `init(file)`, `write`, `write_line`, `write_byte`, `flush`, `deinit` |

`reader` و `writer` كيخليو طرف ديال الفيشي فالميموار، إذن بزاف ديال القرايات الصغار ما كيوليوش بزاف ديال نداءات السيستيم. `file.stdin()` و `file.stdout()` كيخدمو معاهم حتى هما.

# الوقت والعشوائي {#time-and-random}

قيس، تسنى ولعب بالزهر.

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

| `clock` | شنو كتعطي |
| --- | --- |
| `clock.now()` | بدية، فيها `elapsed_ns` و `elapsed_us` و `elapsed_ms` و `lap` |
| `sleep_ms(ms)`, `sleep_ns(ns)` | تسنى بلا ما تخدم البروسيسور |
| `unix_seconds()`, `unix_ns()` | الوقت من 1970 |

| `random` | شنو كتعطي |
| --- | --- |
| `random.init(seed)` | الزهر |
| `.next()`, `.below(n)`, `.between(a, b)`, `.coin()` | 64 بيت، من 0 ل `n` - 1، من `a` ل `b`، صحيح ولا غالط |
| `shuffle(&dice, list, count)` | كتخلط ليسطة |

## Footer
`random` سريع وكيعاود نفس الشي بالعاني: ما تخدمش بيه للمودباسات ولا للسوارت.

# hal {#hal}

طريقة وحدة باش تخدم بالـ pins والـ buses ديال Arduino Uno و ESP32 و STM32F103 ‏("blue pill"). نفس البروغرام كيتبنى لثلاثة.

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

| النوع | الميطود |
| --- | --- |
| `gpio` | `init(pin)`, `output`, `input`, `input_pullup`, `high`, `low`, `write`, `toggle`, `read`, `pulse(us)`, `start_pwm`, `pwm(0..255)`, `start_analog`, `analog` |
| `uart` | `init(baud)`, `print`, `println`, `put`, `write`, `flush`, `ready`, `get`, `read_line` |
| `spi` | `init(select, hz)`, `begin`, `end`, `swap`, `write`, `exchange` |
| `i2c` | `init(sda, scl, khz)` و `found` و `write` و `read` و `set` و `get`، بعناوين ديال 7 بيت |
| `ticker` | `init(ms)` و `due`: شي حاجة كل شحال من ms، بلا ما توقف الباقي |
| `button` | `init(pin)` و `pressed`: للأرض، بلا التنقاز |
| الوقت | `millis`, `micros`, `delay_ms`, `delay_us` |

`LED` و `SDA` و `SCL` هما ديال كل بورد، و `ANALOG_MAX` هي أكبر قيمة ديال `analog`. الـ pin اللي كتعرفو ملي كتكتب البروغرام كيكون سرع بالسمية ديالو، بحال `pins.d13.high()`: من `d0` ل `d13` ومن `a0` ل `a5` ف Uno، ‏`io2` ف ESP32، ‏`pc13` ف STM32. هي تعليمة وحدة.

```shell
carla build -t avr_atmega328p -M arduino
carla build -t xtensa_lx7 -M esp32
carla build -t llvm --larch:stm32f103
```

## Footer
تجرب على Uno حقيقي و ESP32 حقيقي. STM32 تجرب ف émulateur.

## References
- كتب driver لأي بورد|stdlib/embedded
- الـ registers باليد|carla/registers

# embedded {#embedded}

كتب driver مرة وحدة وخدم بيه مع أي HAL: ديال Carla، ديالك، ولا جوج فنفس الشيب. الـ driver كيقول أشمن ميطود محتاج، وصافي.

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

| Concept | الميطود |
| --- | --- |
| `Output` و `Input` و `Pin` | `high()` و `low()`؛ `read() -> bool`؛ بجوج |
| `Wire` | ديال `Pin`، فين `high` غير كتطلق الخيط |
| `Pwm`, `Analog` | `pwm(uint8)`; `analog() -> int` |
| `Clock` | `micros() -> uint32`, `delay_us(int)` |
| `Serial` | `put(uint8)`, `ready() -> bool`, `get() -> uint8` |
| `SpiBus` | `begin()`, `end()`, `write(byte*, int)`, `exchange(byte*, int)` |
| `I2cBus` | `write(uint8, byte*, int) -> bool`, `read(uint8, byte*, int) -> bool` |

الأنواع ديال [hal](stdlib/hal) عندهم كلشي، و `chip_clock` هي الساعة ديالها. الـ driver كيتكومبيلا مرة وحدة، وكياخد الميطود ديال كل pin و bus ف [طابلو مخبي](carla/generics): جوج buses ما كياخدوش دوبل ديال الفلاش.

هادو كيخدمو مع أي HAL:

| الفونكسيون | لاش كتصلح |
| --- | --- |
| `say`, `say_line`, `hear_line` | نص فأي `Serial` |
| `wait_ms` | تسنى، بأي `Clock` |
| `i2c_found`, `i2c_set`, `i2c_get` | الأجهزة ديال `I2cBus` والـ registers ديالهم |
| `wire_write`, `wire_read` | I2C مصاوب من جوج `Wire` و `Clock` |
| `pin_swap` | بايت ديال SPI بأي ثلاثة pins |
| `debounce`, `every` | بوطونة بلا تنقاز؛ شي حاجة كل شحال من us |
