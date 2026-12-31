# مقدمة {#introduction}

Carla كتعطيك التحكم ديال C بلا الأجزاء المخبيين ديالها: الترتيب ديال البيانات ديالك، النداءات للسيستيم واللي كيخدم وقت الكومبيلاسيون كلشي مكتوب فالسورس.

هي لغة ديال السيستيم فيها بزاف ديال الأساليب وعندها الباكاند ديالها، Morgana. ما كاينش LLVM تإنسطاليه، ما كاينش libc تلينكيه وما كاينش runtime يبدا: hello world هو باينري سطاتيك فيه تقريبا 14 KiB.

- **صريحة.** بلا تحويلات مخبيين وبلا حجز مخبي فالقلب ديال اللغة.
- **كلمة وحدة، معنى واحد**، فأي سياق.
- **طوبلات فبلاصة structs**، والسلوك كيتزاد ب `extend`.
- **Reflection وقت الكومبيلاسيون.** السميات، الأحجام والملاحظات ديال النوع كيوليو قيم عاديين فالبروغرام ديالك.
- **نفس السورس ل PC ولشيب.** `constexpr` كتختار البلوك اللي محتاج كل جهاز.

Carla باقا ف alpha: تسنى تبديلات اللي كيهرسو الكود، وقرا [الحدود المعروفة](carla/known-limitations) قبل شي مشروع كبير.

## من السورس للبروغرام

كل خطوة هي أداة بوحدها عندها خدمة وحدة، وتقدر تشوف شنو كيدوز من وحدة للي من بعدها:

| الخطوة | شكون كيديرها | شنو كيدير |
| --- | --- | --- |
| 1 | [Norn](carla/macros) | كيعاود وكيختار الكود: كلشي اللي كيبدا ب `@define` و `@for` و `@if` و `@match`. كيشوف غير tokens، عمرو ما كيشوف الأنواع |
| 2 | الكومبيلاتور ديال Carla | كيقرا الأنواع، كيشوف واش صحاح، كيختار البلوكات ديال [constexpr](carla/constexpr) ب Runa، وكيكتب Morgana |
| 3 | [Morgana](morgana/introduction) | كتحسن وكتكتب الـ assembly ديال الجهاز |
| 4 | [Sake](sake/overview) | كيعيط لـ assembler واللينكر، بالكوموندات ديال فيشي اللي تقدر تقراه |

الغلط كيقول شكون اللي وقف: `Norn:` هي الخطوة اللولة، `Carla FAIL` بسطر من الفيشي ديالك هي الثانية، و `Comptime error` هي الثالثة ولا الرابعة.

## شنو ما فيهاش

ملي كتعرف شنو ما كاينش كتوفر التقليب. كل وحدة من هادو بالعاني:

- **بلا garbage collector.** الميموار اللي كتطلب ب `alloc` ديالك حتى تعيط ل `dump`. [Defer](carla/defer) كتخليهم بجوج مجموعين.
- **بلا exceptions.** الغلط هو قيمة اللي كترجعها الفونكسيون، و [panic](carla/panic) هو غير للي ما يقدرش يكمل.
- **بلا closures وبلا فونكسيونات بلا سمية.** العنوان ديال فونكسيون ما كيهزش معاه بيانات، إذن عطي البيانات ك argument.
- **بلا وراثة.** [الإضافات](carla/extend) كيزيدو فونكسيونات لنوع، و [concepts](carla/concepts) كيقولو شنو يقدر يدير النوع.
- **بلا variables برا الفونكسيونات.** اللي محتاجينو بزاف ديال الفونكسيونات كيدوز من وحدة لوحدة كبوينتور، إذن الـ signature كتبين كلشي اللي تقدر تبدلو الفونكسيون.

## References
- الخطوات اللولين|carla/getting-started
- السورس كود|https://github.com/devlucasfs/carla

# الخطوات اللولين {#getting-started}

من والو لباينري فأربعة ديال الكوموندات، والمشروع فيه غير فيشيات اللي تقدر تقراهم.

إنسطالي Carla بهاد الكوموند، ف Linux. كتكومبيلي كلشي من السورس ف `~/.carla`، وكتقول ليك إلا كانت شي أداة ناقصة:

```shell
bash <(curl -fsSL https://raw.githubusercontent.com/devlucasfs/carla/main/install.sh)
```

ف Windows، خدم ب [الأنسطالاتور](https://github.com/devlucasfs/carla-windows-installer/releases).

## المشروع اللول ديالك

ثلاثة ديال الكوموندات كيديوك من دوسي خاوي لباينري:

```shell | run
mkdir hello && cd hello
carla init      # creates src/main.crl, target.eva, Sake and core/constexpr.lua
carla build     # the result goes to target/
```

بروغرام كامل:

```carla file:src/main.crl
const io := @import("stdio");

@_start
int main = fn() {
    let language := "Carla";
    io.printf("Hello, World in %!\n", language);
    0
}
```

```output
Hello, World in Carla!
```

`@_start` كتجيب نقطة البدية اللي كتعيط ل `main`. العبارة اللخرة، `0`، هي كود الخروج.

## كيفاش تقرا الأمثلة

باش يبقاو قصار، الأمثلة الأخرين كيخليو الـ imports ديال `basic` و `stdio` (بسمية `io`) والفونكسيون `main`: السطورة اللي من بعد `-- in main` كيمشيو وسط `main`. البوطونة **كوبي** ديال هاد الأمثلة كتعطيك البروغرام كامل، واجد باش يتكومبيلا.

## شنو كيدير كل سطر

| السطر | المعنى |
| --- | --- |
| `const io := @import("stdio");` | كيجيب المكتبة `stdio` وكيسميها `io`. السمية نتا اللي كتختارها |
| `@_start` | كيكتب نقطة البدية ديال هاد الجهاز. كيتكتب غير مرة وحدة، فالفيشي الرئيسي |
| `int main = fn() { ... }` | فونكسيون بلا باراميطرات اللي كتعطي `int` |
| `let language := "Carla";` | variable، النوع ديالو كيجي من القيمة |
| `io.printf("... %!\n", language);` | كل `%` هي الـ argument الجاي، كيفما كان النوع ديالو: ما كاين لا `%d` ولا `%s` اللي تغلط فيه |
| `0` | العبارة اللخرة، بلا `;`، هي اللي كترجعها الفونكسيون |

## كود الخروج

اللي كترجع `main` هو كود الخروج ديال البروغرام، اللي كيقراه shell ولا سكريبت. فالعادة، 0 كيعني كلشي داز مزيان:

```carla
int check = fn(int found) { if found == 3 { 0 } else { 2 } }

-- in main
io.println("checking");
return check(2);
```

```output
checking
[exit 2]
```

`main` ديما كتعطي `int`. ‏`void main` هي غير للبوردات، فين ما كاين حتى واحد يقراها.

## الفيشيات ديال مشروع

| الفيشي | شنو هو |
| --- | --- |
| `src/main.crl` | البروغرام ديالك. الفيشيات الأخرين كيمشيو حداه، ب [imports](carla/imports) |
| `target.eva` | الفيشي الرئيسي، [الأجهزة](carla/targets) و[الخرجات](carla/build) |
| `core/constexpr.lua` | السميات اللي كتعرفهم [constexpr](carla/constexpr)، بحال `Linux` |
| `Sake` | الكوموندات ديال البيلد. أغلب المشاريع عمرهم ما كيبدلوه |
| `target/` | اللي كيصاوب البيلد. تقدر تمسحو بلا خوف |

البروغرام كاين ف `target/<target>/native-bin/bin`، بحال `target/x86_64-linux/native-bin/bin`.

`carla init` كتكتب هاد الفيشيات فالدوسي اللي نتا فيه، إذن خدمها فواحد جديد: فدوسي فيه مشروع غادي تكتب فوق الفيشيات ديالو.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# الـ variables والثوابت {#variables-and-constants}

`:=` كتستنتج النوع و `const` كتختفي وقت الكومبيلاسيون، إذن الكود القصير ما كيكلفك والو ملي كيخدم.

```carla
const limit := 4 * 1024;      -- compile-time constant

-- in main
let a := 5;                   -- inferred type
int b = 6;                    -- explicit type
int c;                        -- declared now, assigned later
c = a + b;
c += 1;
c++;
io.printf("% %\n", c, limit);
```

```output
13 4096
```

الثابت ما عندوش عنوان: كل مرة كتخدم بيه هو القيمة نيت، إذن يقدر يكون حتى الحجم ديال array ‏(`.[int; limit]`).

الثابت يقدر حتى يقول النوع ديالو، `const limit: uint8 = 200;`، ويعيش وسط فونكسيون. غير الثوابت اللي عامين: البروغرام ما عندوش variables برا الفونكسيونات.

`let` و `var` كيصرحو بنفس الـ variable. الفرق بيناتهم كيبان غير ف [binding](carla/if)، وبجوج تقدر تعطيهم قيمة أخرى. الباراميطر لا: كوبيه ف variable باش تبدلو.

## بلا تحويلات مخبيين

القيمة المكتوبة كتتأقلم مع النوع اللي كتخدم معاه. أي حاجة أخرى محتاجة `as`، إذن القطيع ديما كيبان فالكود:

```carla
-- in main
let big := 300;
let small := big as ubyte;
io.printf("%\n", small);
```

```output
44
```

## فين كتكون السمية

الـ variable كاين من السطر ديالو حتى لآخر البلوك اللي هو فيه. البلوك هو أي حاجة بين الأقواس: الـ body ديال `if`، ديال لوب، ولا جوج أقواس بوحدهم، اللي تقدر تخدم بيهم باش السمية تعيش غير شوية.

```carla
-- in main
let total := 1;
{
    let extra := total + 1;       -- only exists in here
    total += extra;
}
io.printf("%\n", total);
```

```output
3
```

البلوك الداخلي كيشوف السميات ديال البراني، وما يقدرش يعاود يصرح بواحد فيهم ب `let`. فبزاف ديال اللغات `x` الثانية كانت غادي تخبي اللولة، والتبديل اللي بغيتيه لوحدة كان غادي يمشي للأخرى:

```carla | fails
-- in main
let x := 1;
if x == 1 { let x := 2; io.printf("%\n", x); }
```

```output
x is already known
```

ملي كتبغي بصح نفس السمية لقيمة أخرى، بحال `err` ثانية، كاينة [var ف binding](carla/if).

## شنو يقدر يكون الثابت

القيمة ديال `const` خاصها تكون معروفة وقت الكومبيلاسيون: قيمة مكتوبة، ولا حساب بين قيم مكتوبين وثوابت أخرين.

```carla
const width := 4;
const height := width * 2 + 1;
const ratio := 3.5;
const debug := true;
const limit: uint8 = 200;

-- in main
io.printf("% % % %\n", height, ratio, debug, limit);
const area := width * height;       -- in a function, only for this function
io.printf("%\n", area);
```

```output
9 3.5 1 200
36
```

النوع فالثابت هو وعد اللي كيتشاف تما نيت، ماشي فين شي واحد كيخدم بيه:

```carla | fails
const limit: uint8 = 300;

-- in main
io.printf("%\n", limit);
```

```output
the value 300 doesn't fit in `uint8` (compile-time overflow)
```

## شنو كيتشاف

العطا ديال القيمة خاصو يكون بالنوع ديال الـ variable. الغلط كيقول الجوج أنواع:

```carla | fails
-- in main
let count := 5;
count = 2.5;
```

```output
can't assign a `float64` to `count`, which is a `int` (no implicit conversion; use `as`)
```

وحتى العملية بين جوج variables: ‏`int` مع `int32` هو غلط، واخا بجوجهم أعداد صحيحة. ختار النوع ديال النتيجة ب `as`:

```carla
-- in main
let total := 5;
let part := 2 as int32;
io.printf("%\n", total + part as int);
```

```output
7
```

## Footer
جمع العبارات ب `.( )`. ‏`as` كتقرا نوع كامل، إذن كتب `.(x as int) * 2`: بلا الجمع، `int *` غادي تتقرا كنوع ديال بوينتور.

# القيم المكتوبين والنص {#literals}

اللي كتكتب هو اللي كتاخد: العدد كيخلي كاع الأرقام ديالو حتى يكون عندو نوع، وجوج نصوص حدا بعضهم هما نص واحد، كيتجمعو وقت الكومبيلاسيون.

```carla
const name := "Carla";

-- in main
io.printf("% % % %\n", 255, 0xFF, 0o377, 0b1111_1111);
io.printf("% % %\n", 1e3, .5, 1.5e-3);
io.println("Hello, " name "!" " One text, no call.");
io.println("tab:\there, quote: \", backslash: \\, byte: \x41");
```

```output
255 255 255 255
1000.0 0.5 0.0015
Hello, Carla! One text, no call.
tab:	here, quote: ", backslash: \, byte: A
```

| القيمة | النوع |
| --- | --- |
| `12`, `0xFF`, `0o17`, `0b1010_0101` | `int`، ولا النوع اللي كتخدم معاه. `_` كتفرق الأرقام ديال اللي عندهم prefix |
| عدد اللي ما كيدخلش ف 64 بيت | أصغر عدد عريض اللي كيهزو |
| `1.5`, `.5`, `1e3`, `1.5e-3` | `float64`، ولا النوع اللي كتخدم معاه |
| `true`, `false` | `bool` |
| `"text"` | `c_strz` |
| `nil`, `nullptr` | العنوان 0، ‏`generic_ptr` اللي كيتقارن مع أي بوينتور |

الـ escapes هما `\n` و `\r` و `\t` و `\0` و `\\` و `\"` و `\xNN`. ما كايناش كتابة خاصة بحرف واحد: `"a"[0]` هي وحدة.

## التعليقات

`--` كتبدا تعليق كيمشي حتى لآخر السطر. لاصقة فسمية ومن بعدها `;`، هي النقيص:

```carla
-- in main
let x := 5;  -- a comment
x--;         -- a decrement, and a comment
io.printf("%\n", x);
```

```output
4
```

## النص هو البايتات ديالو وصفر

`c_strz` هو العنوان ديال أول بايت، والنص كيسالي فأول بايت اللي هو 0، بحال C. البايتات هما UTF-8، إذن حرف فيه accent كياخد جوج. الـ index كيعطي بايت، اللي `printf` كتكتبو كعدد:

```carla
-- in main
let name := "Olá";
let size := 0;
while name[size] != 0 { size++; }
io.printf("% bytes, the first one is %\n", size, name[0]);
```

```output
4 bytes, the first one is 79
```

باش تاخد الطول بلا ما تحسبو، وباش تقلب، تقطع وتقارن، ردو [string](stdlib/strings).

`==` بين جوج `c_strz` كتقارن **العناوين**، ماشي الحروف. جوج نصوص مكتوبين متساويين فنفس البروغرام عندهم نفس العنوان، إذن يقدر يبان خدام حتى يجي واحد فيهم من فيشي:

```carla
..@import("strings");
..@import("text");

-- in main
let letters := .[byte; 2] { 98, 0 };        -- "b", made by hand
let made := &letters as c_strz;
io.printf("% %\n", made == "b", made.to_string()::equals("b"::to_string()));
```

```output
0 1
```

## النصوص الطوال

ما كايناش كتابة ديال بزاف ديال السطورة. النصوص اللي حدا بعضهم هما واحد، ويقدرو يكونو فسطورة مختلفين ديال الفيشي:

```carla
-- in main
io.print("usage: tool [options]\n"
         "  -v   says what it does\n"
         "  -h   shows this\n");
```

```output
usage: tool [options]
  -v   says what it does
  -h   shows this
```

## فوقاش العدد كياخد النوع ديالو

القيمة المكتوبة كتاخد النوع ديال البلاصة اللي ماشية ليها، واللي ما كتدخلش تما هي غلط، عمرها ما كتتقطع. فجوج بلايص عدد صحيح حتى ل 64 بيت هو من قبل `int`، وكيحتاج `as` ديالو:

| البلاصة | واش `5` بوحدها كافية؟ |
| --- | --- |
| `const size: uint8 = 5;` | إيه |
| عطا: `size = 5;` و `size += 5;` | إيه |
| عملية مع variable: ‏`size + 5` و `size == 5` | إيه |
| Argument: ‏`f(5)` | إيه |
| تصريح ديال float ولا ديال كثر من 64 بيت: `float x = 2.5;` و `int128 y = 5;` | إيه |
| تصريح ديال عدد صحيح آخر | لا: `let size := 5 as uint8;` |
| اللي كتعطي فونكسيون | لا: `return 5 as uint8;` |

```carla
uint8 half_of = fn(uint8 n) { return n / 2; }
uint8 first = fn() { return 5 as uint8; }

-- in main
let size := first();
size += 5;
io.printf("% %\n", size, half_of(200));

let precise := 123456789012345678901234567890;      -- too big for 64 bits
io.printf("% is an %\n", precise, @typename(precise));
```

```output
10 100
123456789012345678901234567890 is an int128
```

# العمليات {#operators}

هما ديال C، بلا المفاجآت: المقارنة هي `bool`، العمليات ديال البيتات كيشدو كثر منها، وسلسلة بحال `a < b < c` هي غلط ماشي bug.

```carla
-- in main
let a := 17;
let b := 5;
io.printf("% % % % %\n", a + b, a - b, a * b, a / b, a % b);
io.printf("% % % % %\n", a & b, a | b, a ^ b, a << 2, a >> 2);
io.printf("% % %\n", a > b && b > 0, a < b || b == 5, !true);
io.printf("%\n", .(a + b) * 2);
```

```output
22 12 85 3 2
1 21 20 68 4
1 1 0
44
```

من اللي كيشدو قل حتى للي كيشدو كثر:

| العمليات | لاش كتصلح |
| --- | --- |
| `\|\|` | ولا؛ الجهة ديال ليمن كتخدم غير ملي كتكون محتاجة |
| `&&` | و؛ نفس الشي |
| `==` `!=` `<` `<=` `>` `>=` | مقارنات، كيعطيو `bool` وما يمكنش يتسلسلو |
| `\|` | ولا ديال البيتات |
| `^` | xor ديال البيتات. `x ^ -1` كتقلب كاع البيتات: ما كايناش `~` |
| `&` | و ديال البيتات |
| `<<` `>>` | الإزاحة؛ `>>` كتحافظ على العلامة ديال عدد عندو علامة |
| `+` `-` | الجمع والطرح |
| `*` `/` `%` | الضرب، القسمة والباقي. بين الأعداد الصحيحة القسمة كتقطع |
| `as` | التحويل لنوع |
| `-x` `!x` `&x` `&&x` | السالب، لا، العنوان، العنوان ديال حاجة مؤقتة |
| `x.*` `x->0` `x[i]` `x.f()` `x::f()` | الدخلة |

## العطا

`=` و `+=` و `-=` و `*=` و `/=` و `%=` و `&=` و `|=` و `^=` و `<<=` و `>>=` و `++` و `--` هما تعليمات ماشي قيم، إذن `=` عمرها ما كتتخبا وسط شرط.

الفونكسيون تقدر تعيط ليها غير على ود اللي كتدير. إلا رجعات شي حاجة اللي حتى واحد ما خدم بيها، الكومبيلاتور كيعطي تنبيه، و `_ =` كتقول بلي هادشي بالعاني:

```carla
int save = fn(c_strz name) { io.printf("saved %\n", name); 0 }

-- in main
_ = save("notes");
defer _ = save("the end");
```

```output
saved notes
saved the end
```

`syscall!` و `atomic!` والـ builtins، بحال `@setfield`، ما كيعطيوش تنبيه.

```carla
-- in main
let flags := 0b0001;
flags |= 0b0100;
flags <<= 1;
flags++;
io.printf("%\n", flags);
```

```output
11
```

## الأعداد كيدورو

العدد اللي كيفوت الحد ديالو كيرجع من الجهة الأخرى، فكل جهاز وفكل درجة ديال التحسين. ماشي غلط وماشي undefined، كيفما هو ف C للي عندهم علامة:

```carla
-- in main
let a := 255 as uint8;
let b := 127 as int8;
let c := 0 as uint8;
a += 1; b += 1; c -= 1;
io.printf("% % %\n", a, b, c);
```

```output
0 -128 255
```

ملي الحد كيكون مهم، قارن قبل الجمع، ولا ديرو فنوع كبر وشوف النتيجة.

## القسمة

بين الأعداد الصحيحة النتيجة كتضيع الجزء العشري، إذن كتمشي جهة الصفر، والباقي عندو العلامة ديال العدد اللول. `>>` مختلفة مع السالب: كتمشي لتحت.

```carla
-- in main
let n := -7;
io.printf("% % %\n", n / 2, n % 2, n >> 1);
io.printf("% %\n", 7 / 2, 7.0 / 2.0);
```

```output
-3 -1 -4
3 3.5
```

باش تعرف واش العدد فردي، قارن مع الصفر، `n % 2 != 0`: ب `== 1` السالبين كيبقاو برا.

عدد صحيح مقسوم على صفر كيوقف البروغرام: البروسيسور كيرفض، وما كاين حتى رسالة. بقيم مكتوبين ما كيتكومبيلاش. الـ float كيتبع IEEE 754 وكيكمل:

```carla
-- in main
let zero := 0.0;
io.printf("% %\n", 1.0 / zero, zero / zero);
```

```output
inf nan
```

## الـ floats والمساواة

الـ float كيخلي أقرب عدد اللي كيدخل فيه، إذن جوج حسابات اللي كيعطيو نفس الشي فالورقة يقدرو ما يكونوش متساويين. قارن المسافة:

```carla
..@import("math");

-- in main
let sum := 0.1 + 0.2;
io.printf("% %\n", sum, sum == 0.3);
let far := sum - 0.3;
io.printf("%\n", far < 0.000001 && far > -0.000001);
```

```output
0.30000000000000004 0
1
```

## كيخدم غير اللي محتاج

الجهة ديال ليمن ديال `&&` و `||` كتخدم غير ملي ديال ليسر ما حسمات. هادا ضمان، إذن واحد التشييك يقدر يحمي اللي من بعدو، بحال `p != nil && p.* > 0`:

```carla
bool say = fn(c_strz name, bool answer) { io.printf("% ", name); answer }

-- in main
if say("a", false) && say("b", true) { io.print("never "); }
if say("c", true) || say("d", true) { io.println("done"); }
```

```output
a c done
```

## المقارنة ما كتتسلسلش

ف C، ‏`0 < a < 3` كتقارن 0 ولا 1 مع 3، وديما صحيحة. هنا ما كتتكومبيلاش:

```carla | fails
-- in main
let a := 1;
if 0 < a < 3 { io.println("between"); }
```

```output
comparison operators can't be chained (use `a < b && b < c`)
```

## Footer
`.( )` كتجمع. الأقواس العاديين هما غير للنداءات والباراميطرات، إذن الجمع عمرو ما كيتخلط معاهم.

# الأنواع {#types}

العرض ديال العدد هو جزء من السمية ديالو، من 8 حتى ل 2048 بيت، إذن نفس الكود كيعني نفس الشي فكل ماشين.

| الأنواع | المعنى |
| --- | --- |
| `int`, `uint` | عدد صحيح بالقياس ديال الكلمة ديال الجهاز |
| `int8` `byte` `ibyte`, `uint8` `ubyte` `char` | 8 بيت |
| `int16` `short` `ishort`, `uint16` `ushort` | 16 بيت |
| `int32` `word` `iword`, `uint32` `uword` | 32 بيت |
| `int64` `long` `ilong`, `uint64` `ulong` | 64 بيت |
| `int128` حتى ل `int2048`، ‏`uint128` حتى ل `uint2048` | أعداد عريضة، فالأجهزة اللي عندها |
| `float16` `half`, `float32` `float`, `float64` `double` | الفاصلة العائمة ديال IEEE 754 |
| `float128` حتى ل `float1024` | الفاصلة العائمة ب 34 و 71 و 147 و 300 رقم |
| `bool` | `true` / `false` |
| `T*`, `generic_ptr`, `fn_ref` | بوينتور بنوع، بوينتور بلا نوع، عنوان ديال فونكسيون |
| `c_strz` | نص كيسالي بصفر، النوع ديال `"..."` |
| `string`, `heap_string` | طول وبوينتور، من `basic` |

```carla
-- in main
let third := 1.0 / 3.0;
let small := third as float;
io.printf("% % %\n", third, small, .(third * 10.0) as int);
```

```output
0.3333333333333333 0.33333334 3
```

الـ floats كيتطبعو بأقل أرقام اللي كيرجعو نفس العدد.

## الحدود

| النوع | من | حتى ل |
| --- | --- | --- |
| `int8` | -128 | 127 |
| `uint8` | 0 | 255 |
| `int16` | -32768 | 32767 |
| `uint16` | 0 | 65535 |
| `int32` | -2147483648 | 2147483647 |
| `uint32` | 0 | 4294967295 |
| `int64` | -9223372036854775808 | 9223372036854775807 |
| `uint64` | 0 | 18446744073709551615 |
| `float32` | أعداد صحيحة مضبوطة حتى ل 16777216 | تقريبا 7 أرقام |
| `float64` | أعداد صحيحة مضبوطة حتى ل 9007199254740992 | تقريبا 16 رقم |

`int` فيه 64 بيت ف PC وفالتيليفون، 32 ف ESP32 و STM32، و 16 ف Arduino Uno. لعدد اللي خاصو يكون نفسو فكاملين، بحال واحد من فيشي ولا من الريزو، كتب الحجم: `int32` و `uint8`.

`byte` عندو علامة. للبايتات ديال فيشي، `uint8` ولا `char` هو اللي بغيتي ملي واحد فيهم يقدر يفوت 127.

## شنو كيدير كل تحويل

`as` عمرها ما كتفشل ملي البروغرام خدام. مزيان تعرف شنو كتعطي:

| من | ل | النتيجة |
| --- | --- | --- |
| عدد صحيح | واحد صغر | كيخلي البيتات اللي لتحت: `300 as uint8` هي 44 |
| عدد صحيح | واحد كبر | نفس العدد. السالب كيبقى سالب، إلا كانت عند النوع الجديد علامة |
| بالعلامة | بلا علامة بنفس الحجم | نفس البيتات: ‎-1 هو أكبر عدد |
| Float | عدد صحيح | كيقطع الجزء العشري، جهة الصفر |
| عدد صحيح | Float | أقرب واحد اللي كيدخل |
| `bool` | عدد صحيح | 0 ولا 1 |
| بوينتور | `int` ولا `uint` ولا واحد ديال 64 بيت | العنوان، والرجوع |

```carla
-- in main
let minus := -1;
let price := -3.99;
let yes := true;
let high := 200 as uint8;
io.printf("% %\n", minus as uint8, minus as ulong);
io.printf("% % %\n", price as int, yes as int, high as int8);
io.printf("%\n", 9007199254740993 as float64);
```

```output
255 18446744073709551615
-3 1 -56
9007199254740992.0
```

القيمة المكتوبة مختلفة: الكومبيلاتور كيعرفها، إذن اللي ما كتدخلش هي غلط ماشي قطيع.

```carla | fails
-- in main
io.printf("%\n", -1 as uint8);
```

```output
the value -1 doesn't fit in `uint8` (compile-time overflow)
```

من عدد ل `bool`، قارن وما تحولش: كتب `n != 0`. ‏`n as bool` كتخلي العدد كيفما هو، و `bool` اللي فيه 5 هو صحيح ف `if` ومختلف على `true` ف `==`.

# سميات ديال الأنواع {#using}

`using` كتعطي سمية لنوع، والسمية هي نوع بوحدو: `Id` ما كيتخباش بالغلط ف `Price`.

```carla
using Id = int;
using Point = |int, int|;

Id next_id = fn(Id last) { .(last as int + 1) as Id }

-- in main
let id := next_id(41 as Id);
let p := Point { 3, 4 };
io.printf("% %, % bytes\n", @typename(id), id as int, @sizeof(Point));
io.printf("%\n", sizeof(int32));
```

```output
Id 42, 16 bytes
4
```

باش تمشي من نوع للسمية الأخرى ديالو خاصك `as`، اللي ما كتكلف والو ملي بجوجهم عندهم نفس الترتيب. `sizeof(T)` هي الكتابة القصيرة ديال `@sizeof`.

## أنواع وسط الأنواع

`using` وسط `extend` كتكون ديال النوع، وكتتقرا بنقطة:

```carla
using Buffer = |generic_ptr, uint|;
extend Buffer { using Size = uint16; }

-- in main
Buffer.Size n = 512 as Buffer.Size;
io.printf("%\n", n as int);
```

```output
512
```

`ns_using` كتدير نفس الشي بحال `using`.

## فين كتحميك السمية

Variable، عطا و `return` كيطلبو السمية بالضبط، وغير `as` كتمشي من وحدة لوحدة:

```carla | fails
using Id = int;
using Price = int;

-- in main
let id := 4 as Id;
Price price = id;
```

```output
You defined price as a Price but was found Id
```

الـ arguments ديال النداء مازال ما كيتشافوش بنفس العناية: `Id` كيدخل لفونكسيون اللي كتاخد `Price`. هادي وحدة من [الحدود المعروفة](carla/known-limitations).

## العدد كيخلي العمليات ديالو

السمية ديال عدد كتدير كلشي اللي كيدير العدد، والنتيجة كتخلي السمية:

```carla
using Meters = float64;
using Seconds = float64;

float64 speed = fn(Meters distance, Seconds time) { distance as float64 / time as float64 }

-- in main
let far := 100.0 as Meters;
far += 50.0;
far = far * 2.0;
io.printf("% %, % a second\n", far as float64, @typename(far), speed(far, 20.0 as Seconds));
```

```output
300.0 Meters, 15.0 a second
```

## الترتيب فالفيشي

الفونكسيونات تقدر تخدم بيهم قبل ما يتكتبو، والأنواع لا: `using` كتجي فوق أول فونكسيون اللي كتذكرها. ملي جوج فيشيات محتاجين نفس الأنواع، حطهم فثالث اللي بجوجهم كي[جيبوه](carla/imports).

# الأعداد العريضة {#wide-numbers}

الأعداد الصحيحة حتى ل 2048 بيت هما أعداد عاديين ف Carla. ف C كنتي غادي تجيب مكتبة بحال GMP وتسمح فالعمليات.

```carla
-- in main
let big := .(1 as uint256) << 200;
int1024 debt = -5;
float128 third = .(1 as float128) / 3;
io.printf("%\n%\n%\n", big + 1, debt * 1000000007, third);
```

```output
1606938044258990275541962092341162602522202993782792835301377
-5000000035
0.3333333333333333333333333333333333
```

كل جهاز عندو الحد ديالو: x86_64 و LLVM كيوصلو ل 2048 بيت، AVR و Xtensa ل 64. النوع اللي ما كاينش فالجهاز هو غلط ديال الكومبيلاسيون، عمرو ما كيكون نتيجة غالطة.

## مثال محتاجهم

الـ factorial ديال 20 هو آخر واحد كيدخل ف 64 بيت. ب `uint256` كتوصل حتى ل 57، والكود ما كيتبدلش:

```carla
uint256 factorial = fn(int n) {
    let all := 1 as uint256;
    for let i : 2..n + 1 { all *= i as uint256; }
    all
}

-- in main
io.printf("%\n", factorial(20));
io.printf("%\n", factorial(50));
```

```output
2432902008176640000
30414093201713378043612608166064768844377641568960512000000000000
```

## الهبوط لحجم عادي

`as` كتخلي البيتات اللي لتحت، بحال فأي عدد صحيح آخر. باش تاخد جزء آخر، زحزح قبل:

```carla
-- in main
let big := .(5 as uint128) << 100;
io.printf("% %\n", big as ulong, .(big >> 100) as int);
io.printf("% bytes\n", @sizeof(int2048));
```

```output
0 5
256 bytes
```

كيدورو فالحد ديالهم، كيدوزو لفونكسيونات وكيرجعو منهم، كيعيشو فالطوبلات والـ arrays، وكيتطبعو بكاع الأرقام. غير فونكسيون ديال C اللي ما تقدرش تاخد واحد.

## Footer
الأعداد الصحيحة هما كود ديال الماشين (سلاسل ديال `adc` و `mul`، كوبي ب SSE2). الـ floats العراض هما فونكسيونات ديال المكتبة `wide`، وثقال بزاف على `float64`. البروغرام اللي ما كيخدمش بهاد الأعداد ما كيهزهمش.

# الفونكسيونات {#functions}

الفونكسيون هي تصريح بحال أي واحد آخر، القيمة ديالو هي `fn`. كتتعلم شكل واحد وكيخدم فالمستوى الفوقاني، وسط `extend` ووسط namespace.

```carla
int implicit = fn(int x) { x + 1 }            -- last expression, no `;`
int explicit = fn(int x) { return x + 2; }    -- keyword, always with `;`
int one_line = fn(int x) -> x + 3;            -- single expression

-- in main
io.printf("% % %\n", implicit(1), explicit(1), one_line(1));
```

```output
2 3 4
```

الباراميطرات من نفس النوع يقدرو يشاركوه، `fn(int w, h)`. خدم ب `return` باش تخرج بكري:

```carla
int clamp = fn(int x) {
    if x > 100 : return 100;
    if x < 0 : return 0;
    x
}

-- in main
io.printf("% % %\n", clamp(500), clamp(-3), clamp(42));
```

```output
100 0 42
```

## بزاف ديال القيم

الفونكسيون كترجع بزاف ديال القيم كطوبل. بلا بوينتورات ديال الخرجة وبلا struct مصاوب غير على ود الرجوع:

```carla
|int, bool| find = fn(int x) {
    if x > 2 { return x * 2, true; }
    0, false
}

-- in main
if let value, ok := find(4); ok { io.printf("%\n", value); }
```

```output
8
```

## والو

الفونكسيون `void` كتسالي بوحدها. `return;` كتخرج منها قبل، و `_` هي الشكل المخبي: آخر حاجة ف بلوك، بلا `;`.

```carla
void countdown = fn(int n) {
    if n < 0 { io.println("negative"); return; }
    if n == 0 { io.println("liftoff"); _ }
    io.printf("%\n", n);
    countdown(n - 1);
}

-- in main
countdown(2);
countdown(-1);
```

```output
2
1
liftoff
negative
```

`void f = fn() -> _;` هي فونكسيون اللي ما كتدير والو.

## الباراميطرات

الباراميطر هو سمية للقيمة اللي جات، وما يمكنش تعطيه قيمة أخرى. باش تبدلو، كوبيه ف variable:

```carla
int count_digits = fn(int n) {
    let left := n;
    let digits := 1;
    while left >= 10 { left /= 10; digits++; }
    digits
}

-- in main
io.printf("% %\n", count_digits(7), count_digits(12345));
```

```output
1 5
```

الأعداد، الطوبلات والبوينتورات كيمشيو بالقيمة: الفونكسيون كتاخد الكوبي ديالها، واللي كتدير فيها ما كيبانش برا. باش تبدل شي حاجة ديال اللي عيط، خود بوينتور. `&` فالنداء كتبينها للي كيقرا:

```carla
void add_to = fn(int* total, int n) { total.* += n; }

-- in main
let total := 10;
add_to(&total, 5);
io.printf("%\n", total);
```

```output
15
```

السمية اللي كتبدا ب `_` كتقول بلي الباراميطر ما خدامش، بحال ف `fn(int _unused)`.

## اللخر ديال فونكسيون

العبارة اللخرة بلا `;` هي القيمة. ملي كتكون `if` ولا `switch` فاللخر، هي القيمة ديال الفرع اللي خدم. `;` تما كترد العبارة تعليمة، والقيمة كتضيع.

كل طريق ديال الخروج خاصها تعطي قيمة. ملي وحدة فيهم ما كتعطيش، الفونكسيون كتعطي **صفر**، بلا غلط:

```carla
int price_of = fn(int size) {
    if size > 1 { return 7; }
    io.println("nobody returned here");
}

-- in main
io.printf("%\n", price_of(1));
```

```output
nobody returned here
0
```

أما القيمة من النوع الغالط فما كتتكومبيلاش:

```carla | fails
int answer = fn() { "42" }

-- in main
io.printf("%\n", answer());
```

```output
You can't return a c_strz, because the expected type is int
```

## كتعيط لراسها

الفونكسيون تقدر تعيط لراسها، وتقدر تعيط لوحدة مكتوبة من بعدها. كل نداء عندو الـ variables ديالو:

```carla
int power = fn(int base, int times) {
    if times == 0 : return 1;
    let half_way := power(base, times / 2);
    if times % 2 == 0 { half_way * half_way } else { half_way * half_way * base }
}

-- in main
io.printf("% %\n", power(2, 10), power(3, 5));
```

```output
1024 243
```

## References
- دوّز فونكسيون لوحدة أخرى|carla/fn-ref
- خدم بفونكسيون ديال C|carla/unfold

# If و else {#if}

`if` تقدر تكون تعليمة، قيمة ولا binding بشرط، إذن النتيجة والتشييك ديالها كيبقاو مجموعين.

```carla
c_strz size_of = fn(int x) {
    if x > 100 { "big" } else if x > 10 { "medium" } else { "small" }
}

-- in main
io.println(size_of(50));
```

```output
medium
```

الشروط خاصهم يكونو `bool`: كتب `x != 0`، ماشي `x`. هادا صنف كامل ديال الـ bugs ديال C اللي ما كيتكومبيلاش هنا.

## بلا بلوك

`:` كتعوض الأقواس ملي الـ body يكون تعليمة وحدة. ف `else` هي اختيارية:

```carla
-- in main
let x := 5;
if x > 9 : io.println("huge"); else : io.println("not huge");
if x == 1 : io.println("one"); else if x == 5 : io.println("five"); else : io.println("other");
```

```output
not huge
five
```

## كقيمة

`if` مع `else` هي عبارة، وتقدر تمشي فأي بلاصة كتقبل عبارة. كيخدم غير الفرع اللي تختار.

```carla
int sign = fn(int n) { return if n < 0 : -1 else if n == 0 : 0 else 1; }

-- in main
let age := 17;
let kind := if age >= 18 : "adult" else "minor";
io.printf("% %\n", kind, sign(-9));

let total := 100 + if age > 12 { let extra := age * 2; extra } else { 0 };
io.printf("% %\n", total, .(if age > 12 : 1 else 2) + 10);
```

```output
minor -1
134 11
```

الفروع بجوج محتاجين قيمة من نفس النوع. القيمة المكتوبة كتاخد النوع ديال الفرع الآخر، و `nullptr` النوع ديال البوينتور الآخر. القيمة ديال `else` فنفس السطر كتكمل قد ما تقدر، إذن جمع `if` ب `.( )` باش تخدم بيها فوسط حساب.

## ب binding

`let` كتخلي السميات وسط `if`؛ `var` كتخليهم فالـ scope اللي داير بيها؛ `_` كتتجاهل القيمة.

```carla
|int, c_strz| parse = fn(int x) {
    if x < 0 { return -1, "negative number"; }
    x, nullptr
}

-- in main
if let value, err := parse(-4); err != nullptr { io.println(err); }

if var n, _ := parse(8); false {}
io.printf("%\n", n);
```

```output
negative number
8
```

## نفس السمية مرة أخرى

`var` تقدر تاخد السمية ديال أي variable آخر فالفونكسيون، حتى بنوع آخر. سميات بحال `err` ما محتاجينش رقم فاللخر.

```carla
using File = |int|;
extend File { void close = fn(self) { io.printf("closed %\n", self->0.*); } }

|File, c_strz| open = fn(int id) { return File { id }, "ok"; }
|int, bool| size_of = fn(File* f) { return f->0.* * 100, true; }

void work = fn() unsafe! {
    if var file, err := open(1); false {}
    defer file.close();
    if var size, err := size_of(&file); false {}      -- `err` was a `c_strz`, now it's a `bool`
    io.printf("% %\n", size, err);

    if var file, err := open(2); false {}             -- the first file is closed here
    defer file.close();
    io.println(err);
}

-- in main
work();
```

```output
100 1
closed 1
ok
closed 2
```

- **هو variable آخر.** بوينتور للقديم باقي كيشير للقديم، وفبلوك داخلي القديم كيرجع فآخر البلوك.
- **الـ `defer` ديال القديم** اللي فنفس البلوك كيخدمو نيشان من بعد ما الجديد ياخد القيمة ديالو، وغير مرة وحدة. ف `while var` ولا `for var` كيتسناو حتى لآخر البلوك.
- **كيعطي تنبيه،** اللي كيقول النوع قبل ومن بعد. `unsafe!;` فراس الفيشي كتطفيه فداك الفيشي، و `fn() unsafe! { ... }` ففونكسيون وحدة. ما كتطفي حتى حاجة أخرى.

`let` عمرها ما كتاخد سمية اللي خدامة.

## مع nopanic!

`unsafe!` و [nopanic!](carla/panic) و [volatile!](carla/volatile) كيجيو من بعد الباراميطرات، بأي ترتيب وكل واحد مرة وحدة:

```carla
|int, bool| half_of = fn(int x) { if x < 0 { panic!("negative"); } x / 2, true }
|int, c_strz| read = fn(int x) { x, "ok" }

int safe_half = fn(int n) nopanic! unsafe! {
    if var value, err := read(n); false {}
    if var value, err := half_of(value); false {}     -- no warning
    value
}

-- in main
io.printf("% %\n", safe_half(8), safe_half(-8));
```

```output
4 0
```

`nopanic!` كتوقف الـ panic، إذن النداء الثاني كيعطي صفر. `unsafe!` غير كتطفي التنبيه: الكود اللي كيخرج هو نفسو.

## غير bool

عدد، بوينتور ولا نص ماشي شرط. الغلط كيقول شنو تكتب:

```carla | fails
-- in main
let left := 3;
if left { io.println("some"); }
```

```output
must be `bool`, found `int` (compare explicitly, e.g. `x != 0`)
```

الأقواس على الشرط ما محتاجينهمش، وباش تجمع جزء منو خدم ب `.( )`:

```carla
-- in main
let age := 30;
let member := false;
let invited := true;
if age >= 18 && .(member || invited) { io.println("come in"); }
```

```output
come in
```

## خرج بكري

`if` مع `return` لكل حاجة تقدر تمشي غالطة كتخلي الباقي ديال الفونكسيون بلا دروج على الجنب:

```carla
c_strz check = fn(int age, bool has_ticket) {
    if age < 0 : return "that isn't an age";
    if age < 18 : return "too young";
    if !has_ticket : return "no ticket";
    "welcome"
}

-- in main
io.println(check(-1, true));
io.println(check(20, false));
io.println(check(20, true));
```

```output
that isn't an age
no ticket
welcome
```

## Footer
`if var ...; false {}` هي الطريقة المعتادة باش تفتح طوبل ف الـ scope ديال دابا.

# Switch {#switch}

الـ cases عمرهم ما كيطيحو فاللي من بعدهم، فرع واحد يقدر يقبل بزاف ديال القيم، و `where` كتزيد شرط: `break` المنسية ديال C ما يمكنش توقع.

```carla
c_strz describe = fn(int status) {
    switch status {
        case 200: "ok"
        case 301, 302: "redirect"
        case let code where code >= 500: "server error"
        default: "unknown"
    }
}

-- in main
io.println(describe(200));
io.println(describe(302));
io.println(describe(503));
io.println(describe(404));
```

```output
ok
redirect
server error
unknown
```

| الشكل | شنو كيقبل |
| --- | --- |
| `case 1:` | قيمة وحدة. القيمة المكتوبة كتاخد النوع ديال اللي ف `switch`، بحال `char` |
| `case 1, 2, 3:` | أي وحدة من القيم |
| `case 1, 2 where cond:` | وحدة من القيم، إلا كان الشرط صحيح حتى هو |
| `case let x:` | أي حاجة، والقيمة كتولي سميتها `x` |
| `case let x where cond:` | أي حاجة كتدوز من الشرط |
| `default:` | كلشي اللي بقا |

## كقيمة وكتعليمة

فآخر الفونكسيون، ولا من بعد `return`، ‏`switch` كاملة هي قيمة، وكل فرع هو عبارة. فأي بلاصة أخرى كل فرع هو تعليمة، ب `;` ديالو ولا الأقواس ديالو:

```carla
-- in main
let door := 2;
switch door {
    case 1: io.println("a goat");
    case 2: {
        io.print("a ");
        io.println("car");
    }
    default: io.println("nothing");
}
```

```output
a car
```

الفرع اللي عندو أقواس يقدر يكونو عندو variables ديالو، والعبارة اللخرة ديالو هي القيمة:

```carla
int cost = fn(int size) {
    switch size {
        case 1: 10
        case 2, 3: {
            let base := size * 8;
            base + 1
        }
        default: 0
    }
}

-- in main
io.printf("% % %\n", cost(1), cost(3), cost(9));
```

```output
10 25 0
```

## الترتيب مهم

الفروع كيتقراو من الفوق، وأول واحد كيقبل كيربح. شرط واسع بزاف كيخبي اللي من بعدو:

```carla
c_strz kind = fn(int n) {
    switch n {
        case let x where x > 10: "more than ten"
        case 50: "never reached"
        default: "small"
    }
}

-- in main
io.printf("% / %\n", kind(50), kind(3));
```

```output
more than ten / small
```

## بلا default

ملي والو ما كيقبل وما كاينش `default`، التعليمة ما كتدير والو والقيمة هي **صفر**، بحال فونكسيون بلا `return`. ما تكتبش `default` غير ملي الـ cases هما كلشي اللي يقدر يجي، بحال ف enum اللي صاوبتيه نتا:

```carla
using Light = enum { red, yellow, green };
int seconds = fn(Light now) {
    switch now {
        case .red: 30
        case .yellow: 3
        case .green: 25
    }
}

-- in main
io.printf("% %\n", seconds(.red), seconds(.green));
```

```output
30 25
```

## شنو يقدر يدخل فيها

أعداد صحيحة، `char` و `bool` و floats و enums و `c_strz`. النص كيتقارن بالعنوان ديالو، إذن `switch` على `c_strz` هي غير للنصوص المكتوبين فالبروغرام ديالك. لنص جاي من برا، قارن ب [string](stdlib/strings) ف `if`.

`break` و `continue` وسط `switch` هما ديال اللوب اللي داير بيها، حيت الفرع كيسالي بوحدو:

```carla
-- in main
for let i : 0..9 {
    switch i {
        case 1: continue;
        case 4: break;
        default: io.printf("% ", i);
    }
}
io.println("end");
```

```output
0 2 3 end
```

# Enums {#enum}

قيمة اللي هي وحدة من شي سميات قلال. فالماشين هي عدد، وفالكود ديالك ما تقدرش تكون حاجة أخرى بالغلط.

```carla
using Parity = enum { none, even = 2, odd };

Parity other = fn(Parity p) {
    switch p {
        case .none: .none
        case .even: .odd
        default: .even
    }
}

-- in main
let p := Parity.even;
if other(p) == .odd { io.println("odd"); }
io.printf("% %\n", p as int, p != .none);
```

```output
odd
2 1
```

السمية اللولة هي 0، واللي بلا عدد عندها اللي قبل منها زائد 1. `.even` كتاخد النوع ديال البلاصة اللي ماشية ليها: argument، ‏`return`، مقارنة، `case`. فين والو ما كيقول النوع، بحال `let p := .even;`، كتب `Parity.even`.

العدد ماشي `Parity`، ولا العكس: `as` كتمشي من واحد لواحد. هو `uint8` فالميموار إلا دخلو القيم ديالو، و `enum[16] { ... }` كتطلب حجم آخر.

## فونكسيونات ديالو

ب [extend](carla/extend)، اللي كيعرف enum يدير كيبقى معاه:

```carla
using Day = enum { monday, tuesday, friday = 4, sunday = 6 };

extend Day {
    bool is_free = fn(self) { self.* == .sunday }
    Day after = fn(self) {
        if self.* == .sunday : return .monday;
        .(self.* as int + 1) as Day
    }
}

-- in main
let day := Day.monday;
io.printf("% %\n", day.is_free(), day.after() == .tuesday);
let last := Day.sunday;
io.printf("% %\n", last.is_free(), last.after() == .monday);
```

```output
0 1
1 1
```

السميات مرتبين، إذن حتى `<` و `>` كيخدمو: `level > .low`.

## السمية كنص

فالبروغرام enum هو غير العدد ديالو، وهو اللي كتكتب `printf`. باش يكونو عندك السميات، عاود الليسطة مرة وحدة ب [@for](carla/norn-control): ‏`$n` هي السمية و `#$n` هي النص ديالها.

```carla
using Color = enum { red, green, blue };

c_strz name_of = fn(Color color) {
    @for n in (red, green, blue) {
        if color == Color.$n : return #$n;
    }
    "unknown"
}

-- in main
let color := Color.green;
io.printf("% %\n", color, name_of(color));
```

```output
1 green
```

## شنو ما كيتكومبيلاش

العدد ماشي سمية، جوج سميات ما يقدروش تكون عندهم نفس القيمة، والسمية اللي ما كايناش فالليسطة هي غلط فالسطر اللي كتبتيها فيه:

```carla | fails
using Level = enum { low = 1, mid = 1 };

-- in main
io.println("never here");
```

```output
`mid` and `low` of this `enum` have the same value
```

## Footer
`as` ما كتشوفش واش العدد عندو سمية، وحتى الهاردوير يقدر يعطي واحد اللي ما عندوش: `switch` عليه خاصها تكون فيها `default`.

## References
- Registers بالخانات|carla/register-types

# اللوبات {#loops}

مجالات باش تحسب، `while let` باش تقرا حتى تسالي شي حاجة، والشكل ديال C ملي تحتاجو. كاملين كيتكومبيلاو لنفس كود الماشين بحال لوب مكتوبة باليد.

```carla
-- in main
for let i : 0..3 { io.printf("% ", i); }             -- range, end not included
for 0..2 { io.print("x "); }                          -- no variable
for int i = 0; i < 6; i += 2 { io.printf("% ", i); }  -- C style
for uint8 i : 1..=3 { io.printf("% ", i); }           -- end included, and a type
io.println("");
```

```output
0 1 2 x x 0 2 4 1 2 3
```

`for ;; { ... }` عمرها ما كتسالي بوحدها. الشكل ديال C كياخد حتى binding، بسمية لكل قيمة:

```carla
|int, int| limits = fn() { 1, 5 }

-- in main
for let low, high := limits(); low < high; low++ { io.printf("% ", low); }
```

```output
1 2 3 4
```

## While

`while` كتشوف الشرط ديالها قبل كل دورة، إذن الـ body يقدر عمرو ما يخدم. ب binding، العبارة كتعاود تخدم فكل دورة:

```carla
int next = fn(int x) { x + 1 }

-- in main
let i := 0;
while i < 3 { i++; }
while let n := next(i); n < 8 { i = n; }
io.printf("%\n", i);
```

```output
7
```

## Repeat

الـ body كيخدم قبل التيست، إذن ديما كيخدم على الأقل مرة وحدة. `;` فاللخر ضرورية.

```carla
-- in main
let i := 10;
repeat {
    io.printf("i is %\n", i);
    i++;
} while i < 3;
```

```output
i is 10
```

`break` و `continue` كيخدمو فكل لوب، وكاملين كيقبلو الشكل ب `:`.

## شنو كيوقع للمجال

الطراف بجوج كيتحسبو غير مرة وحدة، قبل الدورة اللولة، واللخر يقدر يكون أي عبارة. المجال اللي كيبدا من بعد اللخر ديالو ما فيه حتى دورة:

```carla
int limit = fn() { io.print("asked once: "); 3 }

-- in main
for let i : 0..limit() { io.printf("% ", i); }
for let i : 5..2 { io.print("never"); }
for let i : -2..=0 { io.printf("% ", i); }
io.println("");
```

```output
asked once: 0 1 2 -2 -1 0
```

الـ variable ديال المجال عندو النوع ديال الطراف ديالو، إذن `for let i : 0..count` ب count نوعو `ulong` كتعطي `ulong`، اللي يقدر يكون index بلا `as`. كاين غير وسط اللوب: باش تعرف فين وقفات، خلي العدد ف variable اللي صرحتي بيه قبل.

```carla
-- in main
let list := .[int; 5] { 4, 8, 15, 16, 23 };
let where_ := -1;
for let i : 0..5 { if list[i] == 15 { where_ = i; break; } }
io.printf("%\n", where_);
```

```output
2
```

كيطلع غير للفوق وواحد بواحد. باش تهبط، ولا تمشي بخطوات، خدم بالشكل ديال C:

```carla
-- in main
for int i = 3; i > 0; i-- { io.printf("%... ", i); }
io.println("go");
```

```output
3... 2... 1... go
```

## الخروج من اللوبات

`break` كتسالي اللوب اللي هي فيها، و `continue` كتمشي للدورة الجاية؛ فالشكل ديال C الخطوة كتبقى تخدم. ما كاينش labels، إذن باش تخرج من جوج لوبات فمرة وحدة حطهم ففونكسيون وخدم ب `return`:

```carla
|int, int| find = fn(int wanted) {
    for let a : 1..10 {
        for let b : a..10 { if a * b == wanted : return a, b; }
    }
    0, 0
}

-- in main
if let a, b := find(42); a != 0 { io.printf("% x %\n", a, b); }
```

```output
6 x 7
```

# بلوكات ديال القيمة {#value-blocks}

Variable يقدر يتحسب ببلوك ديالو. السميات المؤقتين كيبقاو وسطو، إذن الفونكسيون اللي دايرة بيه كتبقى مقروءة.

```carla
-- in main
let age := 20;

let next_decade := { int ->
    let tens := age / 10;
    tens * 10 + 10
};

let label := { c_strz ->
    switch age {
        case let n where n < 18: "minor"
        default: "adult"
    }
};

io.printf("% %\n", next_decade, label);
```

```output
30 adult
```

## الشكل

النوع كيجي اللول، من بعد `->`، من بعد التعليمات، والعبارة اللخرة هي القيمة. من بعد القوس اللي كيسد كتجي `;`، حيت كلشي هو تصريح واحد. البلوك كيشوف الـ variables اللي دايرين بيه، واللي كيصرح بيه كيسالي معاه.

مزيان لقيمة محتاجة لوب، اللي فلغات أخرين كانت غادي تكون variable كيتبدل وكيبقى محلول باش يتبدل مرة أخرى:

```carla
-- in main
let list := .[int; 4] { 3, 9, 4, 1 };

let biggest := { int ->
    let best := list[0];
    for let i : 1..4 { if list[i] > best { best = list[i]; } }
    best
};
io.printf("%\n", biggest);
```

```output
9
```

`return` فالبلوك كتخرج من **الفونكسيون** كاملة، ماشي غير من البلوك:

```carla
int price = fn(int age) {
    let discount := { int ->
        if age < 3 : return 0;              -- the price, and not the discount
        if age < 12 { 50 } else { 0 }
    };
    100 - discount
}

-- in main
io.printf("% % %\n", price(1), price(8), price(30));
```

```output
0 50 100
```

كيمشي غير فتصريح. ل argument، عطيه سمية قبل النداء.

# Defer {#defer}

كتب التنقية حدا الحجز. `defer` كتخدم نداء ملي الفونكسيون كتسالي، كيفما كان `return` اللي تاخد، واللخر كيخدم هو اللول.

```carla
void bye = fn(c_strz who) { io.println(who); }

-- in main
defer bye("first deferred");
defer bye("second deferred");
io.println("body");
```

```output
body
second deferred
first deferred
```

واحد نافع كثر، بالميموار:

```carla
-- in main
let text := io.sprintf("% + % = %", 2, 3, 2 + 3);
defer text.deinit();
io.println(text);
```

```output
2 + 3 = 5
```

وسط الـ body ديال `if` ولا ديال لوب، كتخدم فآخر داك الـ body.

## فوقاش كتخدم

القيمة ديال `return` كتتحسب اللولة، من بعد كيخدمو الـ `defer`، ومن بعد الفونكسيون كتعطي القيمة. إذن `defer` تقدر تحرر اللي منو تصاوبات القيمة:

```carla
int say = fn(c_strz text, int n) { io.println(text); n }
int work = fn() {
    defer io.println("the defer");
    return say("the value", 3);
}

-- in main
io.printf("%\n", work());
```

```output
the value
the defer
3
```

كيتحسبو غير اللي داز منهم البروغرام. `return` فوق `defer` كتخرج بلا بيها:

```carla
void open = fn(int n) {
    defer io.println("close the door");
    if n == 0 : return;
    defer io.println("turn off the light");
    io.println("inside");
}

-- in main
open(0);
open(1);
```

```output
close the door
inside
turn off the light
close the door
```

## شنو كتخلي

كتخلي النداء، ماشي القيم: الـ arguments كيتقراو **ملي كتخدم**. الـ variable اللي تبدل من بعد `defer` عندو تما القيمة الجديدة:

```carla
-- in main
let step := 1;
defer io.printf("the defer sees %\n", step);
step = 2;
io.printf("now it is %\n", step);
```

```output
now it is 2
the defer sees 2
```

هادشي هو اللي بغيتي ل buffer اللي كبر وبدل العنوان ديالو. باش تخلي القيمة ديال دابا، كوبيها ف variable اللي حتى واحد ما كيبدلو.

## ف لوب

كتخدم فآخر كل دورة، إذن الفيشي اللي كيتحل ف لوب كيتسد قبل اللي من بعدو:

```carla
void close = fn(int i) { io.printf("close %\n", i); }

-- in main
for let i : 0..3 {
    defer close(i);
    io.printf("use %\n", i);
}
```

```output
use 0
close 0
use 1
close 1
use 2
close 2
```

`return` من وسط اللوب كتخدمها حتى هي. **`break` و `continue` لا، دابا**: فالدورة اللي كيساليوها، الـ `defer` ديال الـ body كيتنقزو. فين هادشي مهم، حط الـ body ففونكسيون، وخرج من الدورة ب `return`:

```carla
void close = fn(int i) { io.printf("close %\n", i); }

void turn = fn(int i) {
    defer close(i);
    if i == 1 : return;
    io.printf("use %\n", i);
}

-- in main
for let i : 0..3 { turn(i); }
```

```output
use 0
close 0
close 1
use 2
close 2
```

## شنو يقدر يجي من بعدها

نداء واحد، ولا `_ = call();` ملي كيعطي قيمة اللي ما محتاجهاش. لكثر من حاجة وحدة، كتب فونكسيون ولا كثر من `defer`. البروغرام اللي كيسالي ب [panic](carla/panic) ما كيخدمهمش، إلا إلا كانت `nopanic!` فالطريق.

# Panic {#panic}

للي ما يقدرش يكمل: index اللي ما عندو معنى، حالة اللي ما خاصهاش تكون. `panic!` كتكتب السبب والبلاصة، وكتسالي البروغرام بالكود 101. لغلط اللي يقدر يتعامل معاه اللي عيط، [رجعو](stdlib/errors).

```carla
int percent = fn(int part, int all) {
    if all == 0 { panic!("percent of nothing"); }
    part * 100 / all
}

-- in main
io.printf("%\n", percent(1, 4));
io.printf("%\n", percent(1, 0));
```

```output
25
[exit 101]
```

الرسالة كتمشي للخرجة ديال الأغلاط، بالفيشي والسطر والعمود:

```text
panic at src/main.crl:5:19: percent of nothing
```

## فونكسيون اللي عمرها ما كتدير panic

الفونكسيون `nopanic!` ديما كترجع. إلا دارت panic، ولا دارها أي حاجة عيطات ليها، الـ `defer` اللي فالطريق كيخدمو وكترجع صفر:

```carla
void closing = fn(c_strz what) { io.printf("closing %\n", what); }

int read_all = fn(int size) {
    defer closing("the file");
    if size > 100 { panic!("too big"); }
    size * 2
}

int safe_read = fn(int size) nopanic! { read_all(size) + 1 }

-- in main
io.printf("%\n", safe_read(10));
io.printf("%\n", safe_read(500));
io.println("still here");
```

```output
closing the file
21
closing the file
0
still here
```

هادشي كيتدار وقت الكومبيلاسيون، بنسخة ثانية ديال الفونكسيونات اللي يقدرو يديرو panic. ما كاين حتى طابلو، كيخدم فالميكروكونطرولور، والبروغرام بلا `nopanic!` ما كيخلص والو.

الصفر ما كيقولش واش كان panic ولا الجواب كان بصح 0. ملي هادشي مهم، رجع `|T, bool|`، ب `true` فالطريق اللي داز مزيان.

## قبل اللخر

فونكسيون سميتها `on_panic` كتاخد السبب والبلاصة:

```carla
void on_panic = fn(c_strz why, c_strz place) { io.printf("saving everything: %\n", why); }

-- in main
panic!("no more memory");
```

```output
saving everything: no more memory
[exit 101]
```

## ف بورد

| البورد | شنو كيوقع |
| --- | --- |
| ESP32 | كيكتب الرسالة وكيعاود يبدا |
| STM32 | كيكتب الرسالة فالبور السيري وكيوقف تما |
| Arduino Uno | كيوقف تما، بالـ interrupts طافيين وبلا رسالة. خدم ب `on_panic` باش تكتبها |

## Panic ولا غلط؟

| إلا كان | خدم ب |
| --- | --- |
| غلط ديال اللي كتب البروغرام: index برا الليسطة، حالة اللي ما يمكنش تكون | `panic!` |
| شي حاجة تقدر توقع فنهار عادي: فيشي ما كاينش، نص اللي ماشي عدد | [رجع الغلط](stdlib/errors) |

اللي ما كتشوفوش اللغة حتى هو ما كيديرش panic. ‏index برا array والقراية من `nil` ما كتشوفهمش Carla: السيستيم كيوقف البروغرام، ولا كيقرا اللي ماشي ديالك. شيّك قبل، فين العدد كيجي من برا:

```carla
int at = fn(int* list, int size, int i) {
    if i < 0 || i >= size { panic!("out of the list"); }
    list[i]
}

-- in main
let list := .[int; 3] { 7, 8, 9 };
io.printf("%\n", at(&list as int*, 3, 2));
io.printf("%\n", at(&list as int*, 3, 3));
```

```output
9
[exit 101]
```

السبب هو أي `c_strz`، حتى واحد اللي ف variable.

## Footer
Panic وسط مكتبة اللي تكومبيلات من قبل ما يمكنش يتوقف. الفونكسيون اللي كتعيط ليها بالعنوان من `nopanic!` خاصها تكون `nopanic!` حتى هي، والكومبيلاتور كيقولها.

# الطوبلات {#tuples}

Carla ما عندها لا `struct` لا `union`. الطوبل كيجمع البيانات بالترتيب ديال التصريح، بترتيب فالميموار اللي تقدر تتوقعو وتقيسو.

```carla
using Person = |int, c_strz|;

Person make = fn() { 7, "Lucas" }
void birthday = fn(Person* p) { p->0.* += 1; }

-- in main
let p := make();
birthday(&p);

let q := Person { 30, "Ana" };         -- built in place

if let age, name := p; true { io.printf("% %\n", name, age); }
if let age, name := q; true { io.printf("% %\n", name, age); }
```

```output
Lucas 8
Ana 30
```

`p->0` هو بوينتور للعضو 0 و `p->0.*` هو العضو نيت، للقراية ولا للكتابة. النوع ما محتاجش سمية: `|int, bool| { 12, false }`.

## قرا وكتب الأعضاء

`->` محتاجة بوينتور، إذن ف variable خود العنوان ديالو قبل. `p->1` هو العنوان ديال العضو، و `p->1.*` هو العضو:

```carla
using Player = |c_strz, int, float64|;

-- in main
let ana := Player { "Ana", 10, 1.5 };
let p := &ana;
p->1.* -= 3;
p->2.* = 2.0;
io.printf("% % %\n", p->0.*, p->1.*, p->2.*);

if let name, life, _ := ana; true { io.printf("% %\n", name, life); }
```

```output
Ana 7 2.0
Ana 7
```

الشكل الثاني كيفتح الطوبل ف variables جداد، اللي هما كوبيات. ب [الملاحظات](carla/notes) الأعضاء عندهم سميات، و `@destruct` كتعطيهم كاملين فمرة وحدة.

بلا البوينتور ما كيتكومبيلاش:

```carla | fails
using Player = |c_strz, int|;

-- in main
let ana := Player { "Ana", 10 };
io.printf("%\n", ana->1.*);
```

```output
`->` needs a pointer to a tuple, found `Player`
```

## الكوبي هي وحدة أخرى

`let b := a;` و argument و `return` و `p.*` كاملين كيكوبيو كاع الأعضاء. التبديل فالكوبي ما كيبانش فاللولة:

```carla
using Point = |int, int|;
void try_to_move = fn(Point point) { let p := &point; p->0.* = 99; }
void move = fn(Point* p) { p->0.* = 99; }

-- in main
let a := Point { 1, 2 };
let b := a;
let first := &a;
let second := &b;
second->0.* = 5;
try_to_move(a);
io.printf("% %\n", first->0.*, second->0.*);

move(&a);
io.printf("%\n", first->0.*);

a = Point { 7, 8 };                 -- all the members at once
io.printf("% %\n", first->0.*, first->1.*);
```

```output
1 5
99
7 8
```

كيتكوباو غير الأعضاء. إلا كان واحد فيهم بوينتور، الطوبلات بجوج كيشيرو لنفس البلاصة.

## واحد وسط لاخر

```carla
using Point = |int, int|;
using Line = |Point, Point, c_strz|;

-- in main
let edge := Line { Point { 1, 2 }, Point { 3, 4 }, "edge" };
let p := &edge;
p->0->1.* = 8;                       -- the second member of the first one
io.printf("% % %\n", p->0->1.*, p->1->0.*, p->2.*);
```

```output
8 3 edge
```

`io.printf("%:#\n", edge)` كتكتب أي طوبل بكلشي اللي لداخل، وهي أسرع طريقة باش تشوف واحد: شوف [stdio](stdlib/stdio).

## كيفاش كيكون فالميموار

الأعضاء بالترتيب اللي كتبتي، كل واحد فعنوان اللي النوع ديالو يقدر يخدم بيه، بحال struct ديال C. الترتيب كيبدل الحجم:

```carla
using Loose = |byte, int, byte|;
using Tight = |int, byte, byte|;

-- in main
io.printf("% %\n", @sizeof(Loose), @sizeof(Tight));
io.printf("% %\n", @offsetof(Loose, 1), @offsetof(Loose, 2));
```

```output
24 16
8 16
```

من العضو الكبير للعضو الصغير، ما كاينش حفاري فالوسط. الكومبيلاتور عمرو ما كيبدل الترتيب فبلاصتك، إذن الطوبل يقدر يكون header ديال فيشي ولا struct ديال C.

## بعضو واحد بوحدو

`return` محتاجة الفاصلة، باش تقول بلي هادا طوبل: `return value,;`. ملي كتصاوبو بالسمية ديالو ما كاين والو خاص: `Meters { 5 }`.

## References
- عطي سميات للأعضاء|carla/notes
- زيد ليه فونكسيونات|carla/extend

# Arrays {#arrays}

الـ array كيعيش فين كتصرح بيه وعندو الحجم ديالو فالنوع. `{::}` غير كتحجز البلاصة، ل buffer اللي غادي تعمرو فكل حال.

```carla
-- in main
let a := .[int32; 3] { 1, 2, 3 };
a[1] = 20;

let sum := 0 as int32;
for let i : 0..3 { sum += a[i]; }

let buffer := .[ubyte; 16] {::};      -- only reserves the space
buffer[0] = 9;

io.printf("% %\n", sum, buffer[0]);
```

```output
24 9
```

## Arrays ديال arrays

الأقواس الداخليين ما كيعاودوش النوع. `.[T; N]*` هو بوينتور ل array:

```carla
int last = fn(.[int; 3]* list) { list.*[2] }

-- in main
let grid := .[.[int; 2]; 2] { { 1, 2 }, { 3, 4 } };
let list := .[int; 3] { 7, 8, 9 };
io.printf("% %\n", grid[1][0], last(&list));
```

```output
3 9
```

الـ index اللي مكتوب كيتشاف: `list[5]` ما كيتكومبيلاش. اللي معروف غير ملي البروغرام خدام لا.

## دوز على واحد

الـ array ما كيعرفش الحجم ديالو ملي البروغرام خدام، حيت الحجم فالنوع. ثابت كيخليهم بجوج مجموعين:

```carla
const DAYS := 4;

int total = fn(int* list, int count) {
    let sum := 0;
    for let i : 0..count { sum += list[i]; }
    sum
}

-- in main
let sales := .[int; DAYS] { 10, 0, 25, 7 };
io.printf("% in % days, % bytes\n", total(&sales as int*, DAYS), DAYS, @sizeof(sales));
```

```output
42 in 4 days, 32 bytes
```

`&sales as int*` هي الطريقة المعتادة باش تعطي array لفونكسيون: العنوان ديال أول عنصر، وشحال كاينين. هاد الفونكسيون كتخدم لأي حجم، ولطرف فالوسط: `total(&sales as int* + 1, 2)`.

## القيم ديال البدية

كل بلاصة محتاجة القيمة ديالها: قل ولا كثر هو غلط. باش يكونو كاملين متساويين، ولا محسوبين، عاود ب [@for](carla/norn-control)، وللأصفار كاينة `@zero`:

```carla
-- in main
let sevens := .[int; 5] { @for i in 0..5 sep ", " { 7 } };
let squares := .[int; 5] { @for i in 0..5 sep ", " { $i * $i } };
let empty := @zero(.[int; 3]);
io.printf("%:# %:# %:#\n", &sevens, &squares, &empty);
```

```output
{ 7, 7, 7, 7, 7 } { 0, 1, 4, 9, 16 } { 0, 0, 0 }
```

`{::}` ما كتحطش أصفار: اللي تما هو اللي كان فالميموار قبل. كتب فالبلاصة قبل ما تقراها.

## الكوبيات

`let b := a;` كتكوبي كاع العناصر، وحتى `a = b;`:

```carla
-- in main
let a := .[int; 2] { 1, 2 };
let b := a;
b[0] = 9;
io.printf("% %\n", a[0], b[0]);
```

```output
1 9
```

الفونكسيون كتاخد بوينتور، `.[int; 2]*` ولا `int*`، ماشي الـ array نيت.

## ديال طوبلات وديال نصوص

```carla
using Item = |c_strz, int|;

-- in main
let cart := .[Item; 2] { Item { "tea", 12 }, Item { "cake", 30 } };
let first := &cart as Item*;
for let i : 0..2 {
    let item := first + i;
    io.printf("% costs %\n", item->0.*, item->1.*);
}
```

```output
tea costs 12
cake costs 30
```

## السطورة والعواميد

```carla
const ROWS := 2;
const COLUMNS := 3;

-- in main
let grid := .[.[int; COLUMNS]; ROWS] { { 1, 2, 3 }, { 4, 5, 6 } };
grid[1][2] = 60;
for let row : 0..ROWS {
    for let column : 0..COLUMNS { io.printf("% ", grid[row][column]); }
    io.println("");
}
```

```output
1 2 3
4 5 60
```

السطورة كيجيو واحد مورا واحد فالميموار، إذن الدوران على العواميد فاللوب الداخلية هي الطريقة السريعة. لليسطة كتكبر، خدم ب `VEC` ديال [containers](stdlib/containers).

# البوينتورات والميموار {#pointers}

القراية من بوينتور هي `p.*`، من بعد السمية، إذن السلسلة كتتقرا من ليسر لليمن ماشي من لداخل لبرا.

```carla
-- in main
let x := 1;
let p := &x;        -- address of a variable
p.* = 10;           -- write through it
let t := &&5;       -- address of a temporary
io.printf("% %\n", x, t.*);
```

```output
10 5
```

الجمع على بوينتور كيحسب العناصر، بحال C، و `p[i]` هي `.(p + i).*`:

```carla
-- in main
let list := .[int; 4] { 1, 2, 3, 4 };
let first := &list as int*;
let last := first + 3;
io.printf("% %\n", first[1], last.*);

let nothing := nil as int*;
if nothing == nil : io.println("null");
```

```output
2 4
null
```

`generic_ptr` هو بوينتور بلا نوع: عطيه واحد ب `as` قبل ما تقراه.

## الـ heap

`alloc(size)` كتعطي ميموار فيها الأصفار و `dump(ptr)` كترجعها. ف Linux هما نداءات نيشان للسيستيم، بلا libc:

```carla
..@import("memory");

-- in main
let squares := alloc(32 as ulong) as int*;
defer dump(squares as byte*);

for let i : 0..4 { squares[i] = i * i; }
io.printf("% % %\n", squares[1], squares[2], squares[3]);
```

```output
1 4 9
```

## شنو هو كل واحد

| الشكل | شنو كيعطي |
| --- | --- |
| `&x` | العنوان ديال الـ variable ‏`x`، نوعو `T*` |
| `&&value` | العنوان ديال قيمة بلا سمية، كتبقى حتى لآخر الفونكسيون |
| `p.*` | اللي كاين تما، للقراية ولا للكتابة |
| `p[i]` | العنصر `i` من بعدو |
| `p + n`, `p - n`, `p += n` | العنوان ديال `n` عناصر من بعد ولا قبل |
| `p->n` | العنوان ديال العضو `n` ديال الطوبل |
| `p as U*` | نفس العنوان، كيتشاف كنوع آخر |
| `p as int` | العنوان كعدد |

## بدّل اللي ديال واحد آخر

```carla
void swap_ints = fn(int* a, int* b) {
    let old := a.*;
    a.* = b.*;
    b.* = old;
}

-- in main
let x := 1;
let y := 2;
swap_ints(&x, &y);
io.printf("% %\n", x, y);

let p := &x;
let q := &p;                         -- a pointer to a pointer
q.*.* = 50;
io.printf("%\n", x);
```

```output
2 1
50
```

## تمشى على ليسطة

`+=` كتحرك البوينتور، و `!=` كتقول فوقاش وصل لللخر. ما كايناش `++` ليهم، وجوج بوينتورات ما يمكنش يتطرحو: للمسافة، خدم بالأعداد ديالهم.

```carla
-- in main
let list := .[int; 4] { 10, 20, 30, 40 };
let now := &list as int*;
let end := now + 4;
while now != end {
    io.printf("% ", now.*);
    now += 1;
}
let start := &list as int*;
io.printf("- % items\n", .(end as int - start as int) / @sizeof(int));
```

```output
10 20 30 40 - 4 items
```

## شوف البايتات

التحويل ل `uint8*` كيبين كيفاش مخبية القيمة. ف PC البايت الصغير كيجي هو اللول:

```carla
-- in main
let color := 0x01020304 as uint32;
let bytes := &color as uint8*;
io.printf("% % % %\n", bytes[0], bytes[1], bytes[2], bytes[3]);
```

```output
4 3 2 1
```

## بلا نوع

```carla | fails
-- in main
let x := 5;
let anything := &x as generic_ptr;
io.printf("%\n", anything.*);
```

```output
cannot dereference `generic_ptr`: it is an untyped pointer (cast it first, e.g. `as T*`)
```

## بلاصة لبزاف

الحجم بالبايتات: شحال من عنصر، مضروب فالحجم ديال واحد. اللي كتعطي `alloc` كامل أصفار:

```carla
..@import("memory");
using Player = |c_strz, int|;

-- in main
let count := 100;
let players := alloc(.(count * @sizeof(Player)) as ulong) as Player*;
defer dump(players as byte*);

let tenth := players + 9;
tenth->0.* = "Ana";
tenth->1.* = 30;
io.printf("% % %\n", tenth->0.*, tenth->1.*, players->1.*);
```

```output
Ana 30 0
```

كل `alloc` كتطلب من السيستيم على الأقل صفحة، 4096 بايت ف Linux، إذن هي للأطراف الكبار ماشي لعدد واحد. لبزاف ديال الصغار كاينة [arena والـ allocators](stdlib/allocators)، ولليسطات [containers](stdlib/containers).

## شنو ما كيشوفش الكومبيلاتور

هادو كيتكومبيلاو، وهما الأغلاط اللي تقلب عليهم ملي توقع شي حاجة غريبة:

- **العنوان ديال variable اللي سالا.** `fn() { let x := 1; &x }` كتعطي عنوان اللي النداء الجاي كيكتب فوقو. عطي القيمة، ولا خلي اللي كيعيط يجيب البلاصة.
- **القراية من `nil`.** البروغرام كيوقف ب signal ديال السيستيم، وبلا سطر. قارن مع `nil` قبل.
- **تخدم بالميموار من بعد `dump`**، ولا تعيط ل `dump` جوج مرات. حط `dump` ف `defer` نيشان من بعد `alloc`.
- **تفوت اللخر.** حتى واحد ما كيشوف `p[i]`.

# الإضافات {#extend}

`extend` كتعطي الميطود لأي نوع، حتى `int`. كتاخد الراحة ديال الـ objects والبيانات كيبقاو طوبل عادي، بلا vtable وبلا خانة مخبية.

```carla
using Person = |int, c_strz|;

extend Person {
    Person make = fn(int age, c_strz name) { age, name }
    void birthday = fn(self) { self->0.* += 1; }
    void show = fn(self) {
        if let age, name := self.*; true { io.printf("% is %\n", name, age); }
    }
}

extend int {
    int twice = fn(self) { self.* * 2 }
}

-- in main
let p := Person.make(17, "Lucas");     -- no self: called on the type
p.birthday();
p.show();
Person.show(&p);                        -- the same call, written out
Person.make(3, "Ana")::show();          -- `::` accepts a temporary
io.printf("%\n", 21::twice());
```

```output
Lucas is 18
Lucas is 18
Ana is 3
42
```

## Arrays من أي طول

`N` كاينة لداخل:

```carla
extend .[int32; N] {
    int32 sum = fn(self) {
        let total := 0 as int32;
        for let i : 0 as ulong..N { total += self.*[i]; }
        total
    }
}

-- in main
let a := .[int32; 3] { 1, 2, 3 };
io.printf("%\n", a.sum());
```

```output
6
```

## شنو هي self

`self` هو بوينتور للقيمة، إذن `self.*` هي القيمة و `self->0.*` هو أول عضو ديال طوبل. هادشي علاش الميطود تقدر تبدلو. الميطود كتعيط لوحدة أخرى ب `self.*.name()`:

```carla
using Counter = |int|;
extend Counter {
    void up = fn(self) { self->0.* += 1; }
    void up_twice = fn(self) { self.*.up(); self.*.up(); }
    Counter* and_up = fn(self) { self.*.up(); self }       -- gives itself back
}

-- in main
let counter := Counter { 0 };
counter.up_twice();
let same := counter.and_up();
same.*.up();
io.printf("%\n", same->0.*);
```

```output
4
```

ببوينتور، وصل للقيمة قبل النقطة: `p.*.up()`. ‏`p.up()` كانت غادي تكون ميطود ديال النوع بوينتور، اللي حتى هو يقدر يكون عندو `extend` ديالو.

## النقطة والجوج نقط

| الشكل | لاش |
| --- | --- |
| `x.f()` | variable: الميطود كتاخد العنوان ديالو، وتقدر تبدلو |
| `value::f()` | قيمة مكتوبة، ولا اللي عطات فونكسيون: كتتخبا ف variable مخبي لهاد النداء |
| `T.f(...)` | فونكسيون بلا `self`، ديال النوع |
| `T.f(&x)` | الميطود، مكتوبة كفونكسيون عادية |

```carla | fails
extend int { int twice = fn(self) { self.* * 2 } }

-- in main
let y := 21.twice();
```

```output
cannot take a reference to a temporary value of type `int` to use as `self` with `.`; call it with `::`
```

## أنواع اللي ماشي ديالك

`extend` كتقبل الأنواع ديال اللغة وديال أي مكتبة. النص يقدر يحسب الحروف ديالو، والليسطة تقدر تجمع راسها:

```carla
extend c_strz {
    int count = fn(self) {
        let text := self.*;
        let n := 0;
        while text[n] != 0 { n++; }
        n
    }
}

using Node = |int, generic_ptr|;               -- a value, and the next one
extend Node {
    int total = fn(self) {
        let sum := 0;
        let now := self;
        while now != nil { sum += now->0.*; now = now->1.* as Node*; }
        sum
    }
}

-- in main
let word := "hello";
io.printf("% %\n", word.count(), "ab"::count());
let last := Node { 2, nil };
let first := Node { 1, &last as generic_ptr };
io.printf("%\n", first.total());
```

```output
5 2
3
```

النوع يقدر يكونو عندو بزاف ديال `extend`، فبزاف ديال الفيشيات، وميطود بنفس السمية وباراميطرات أخرين. والو ما كيتزاد للقيمة: `@sizeof` هي نفسها بلا حتى وحدة وبخمسين.

# Concepts {#concepts}

الـ concept كيقول شنو خاص النوع يقدر يدير. الفونكسيون كتسمي نوع ب `<T: Concept>` مرة وحدة، والـ concept كيبقى صالح فيها كاملة. الكومبيلاتور كيشوفو فين كتعيط للفونكسيون، إذن الغلط على النوع ديالك، ماشي على السطر 40 ديال template ديال شي واحد.

```carla
concept Shape = T where (int) T.area() && (bool) T.fits_in(T);

using Box = |int, int, int|;
extend Shape for Box {
    int area = fn(self) { self->0.* * self->1.* }
    bool fits_in = fn(self, Box other) { let o := &other; self->0.* <= o->0.* && self->1.* <= o->1.* }
}
extend Shape for int {                        -- a square with this side
    int area = fn(self) { self.* * self.* }
    bool fits_in = fn(self, int other) { self.* <= other }
}
Box make_box = fn(int w, h) { return w, h, 0; }

T biggest = fn<T: Shape>(T a, T* b, T c) {
    let best := a;
    if b.*.area() > best.area() { best = b.*; }
    if c.area() > best.area() { best = c; }
    best
}

-- in main
let big := make_box(4, 5);
let box := biggest(make_box(2, 3), &big, make_box(1, 1));
let side := 8;
io.printf("% %\n", box.area(), biggest(3, &side, 5));
```

```output
20 8
```

السميات من بعد `where` هما الميطود، باللي كيرجعو بين الأقواس واللي كياخدو من بعد. النوع يقدر يكون من أي حجم، حتى طوبل.

## زيد concept لنوع

`extend Shape for Box { }` هي [extend](carla/extend) اللي حتى كتوعد بشي حاجة: كلشي اللي كيطلب `Shape` خاصو يكون تما، بالأنواع الصحاح، وبلا والو آخر. ‏`extend Box { }` عادية بنفس الميطود حتى هي كافية باش يكون `Shape`، ولكن حتى واحد ما كيشوفها حتى لأول نداء.

```carla | fails
concept Shape = T where (int) T.area();

extend Shape for int { int size = fn(self) { self.* } }

-- in main
io.println("never here");
```

```output
`.size` isn't of `Shape`: put it in an `extend int`
```

## كثر من واحد

`+` كتجمع الـ concepts، ففونكسيون، ف `extend` وف concept ديالو:

```carla
concept Shape = T where (int) T.area();
concept Named = T where (c_strz) T.name();
concept Solid = Shape + Named;

using Square = |int|;
extend Shape + Named for Square {
    int area = fn(self) { self->0.* * self->0.* }
    c_strz name = fn(self) { "square" }
}
extend Shape for int { int area = fn(self) { self.* } }
Square square_of = fn(int side) { return side,; }

void show = fn<T: Solid>(T* it) { io.printf("% %\n", it.*.name(), it.*.area()); }
int both = fn<A, B>(A: Shape a, B: Shape + Named b) { a.area() + b.area() }

-- in main
let s := square_of(3);
show(&s);
io.printf("%\n", both(1, s));
```

```output
square 9
10
```

الـ concept يقدر يجي حتى حدا الباراميطر، بحال ف `both`. قولو فواحد فيهم، وكيولي صالح لكل `T` ديال الفونكسيون.

## والو، ولا غير علامة

`concept Any = T where _;` ما كيطلب والو، إذن كل نوع عندو. ‏concept بلا `where` هو علامة، بحال `Send` و `Sync` ديال Rust: عندو غير النوع اللي عندو `extend` ليه، واخا تكون خاوية.

```carla | fails
concept Send = T;
extend Send for int { }

void give = fn<T: Send>(T _v) { io.println("given"); }

-- in main
give(5);
give(2.5);
```

```output
Type `float64` does not satisfy concept `Send`: there is no `extend Send for float64 {}`
```

## شنو كيشوف الكومبيلاتور، وفوقاش

فالتصريح ديال الفونكسيون كيشوف الـ body ديالها: غير اللي كيوعدو بيه الـ concepts تقدر تخدم بيه مع `T`. فكل نداء كيشوف النوع اللي جا. الغلط فيه السمية ديال الفونكسيون، النوع واللي ناقص:

```carla | fails
concept Shape = T where (int) T.area();
int double_area = fn<T: Shape>(T* shape) { shape.*.area() * 2 }

-- in main
let number := 2.5;
io.printf("%\n", double_area(&number));
```

```output
Type `float64` does not satisfy concept `Shape`: missing extended method `.area`
```

كيتحسب `extend` ديال أي واحد، حتى ديال مكتبة اللي ما كتبتيهاش، وحتى لنوع ديال اللغة. إذن فونكسيون ب concepts كتخدم مع أنواع اللي ما كانوش ملي تكتبات.

## Footer
`&&` كتجي بين الميطود ديال `where`، و `+` بين الـ concepts.

## References
- شنو كيوقع وسط الفونكسيون|carla/generics
- الـ concepts اللي كاينين من قبل|stdlib/concepts

# فونكسيون وحدة لكل نوع {#generics}

الفونكسيون ب `<T: Concept>` كتتكومبيلا مرة وحدة، كيفما كانو الأنواع اللي كيعيطو ليها. اللي كيعيط كيصيفط طابلو مخبي فيه الحجم ديال `T` والعناوين ديال الميطود ديالو، إذن عشرة ديال الأنواع ما كيكبروش البروغرام عشرة ديال المرات.

```carla
concept Any = T where _;
concept Order = T where (int) T.compare(T);
extend Order for int { int compare = fn(self, int other) { self.* - other } }

void swap_them = fn<T: Any>(T* a, T* b) { let old := a.*; a.* = b.*; b.* = old; }

int bytes_of = fn<T: Any, U: Any>(T* _a, U* _b) { @sizeof(T) + @sizeof(U) }

T most = fn<T: Order>(T* list, int count) {
    let best := list[0];
    let i := 1;
    while i < count { if list[i].compare(best) > 0 { best = list[i]; } i++; }
    best
}

-- in main
let x := 1 as int8; let y := 2 as int8;
swap_them(&x, &y);
io.printf("% %\n", x, y);

let wide := 5.0;
io.printf("%\n", bytes_of(&x, &wide));

let list := .[int; 4] { 3, 9, 4, 1 };
io.printf("%\n", most(&list as int*, 4));
```

```output
2 1
9
9
```

`T` كيجي من الـ arguments، إذن على الأقل باراميطر واحد خاصو يذكرو. العدد بلا `as` كياخد النوع ديال الـ arguments الأخرين.

## شنو يقدر يدير T

وسط الفونكسيون حتى واحد ما كيعرف أشمن نوع هو `T`. تقدر تكوبيه، ترجعو، تخليه ف variable، تتمشى على `T*`، تطلب `@sizeof(T)`، تعيط للميطود ديال الـ concepts ديالو وتدوزو لفونكسيون أخرى كتطلب نفس الشي ولا قل. اللي محتاج النوع نيت هو غلط:

```carla | fails
concept Any = T where _;
bool less = fn<T: Any>(T a, b) { a < b }

-- in main
io.printf("%\n", less(1, 2));
```

```output
operator Lt doesn't apply to `T`: inside of the function only the methods of its concepts are known (e.g. `a.compare(b) < 0`, with `T: Ordered`)
```

نفس الشي ل `printf` ديال `T`، تحويل بحال `0 as T`، ‏`@typename(T)`، وطوبل ولا array فيه `T`. طلب ميطود اللي كتديرها: `Summed` ديال [concepts](stdlib/concepts) عندو `zero` و `plus`.

## شحال كيكلف

نداء من الطابلو لكل ميطود، nanoseconde وحدة ولا جوج. ما كيبانش فترتيب ديال النصوص، وكيبان ف لوب اللي غير كتجمع الأعداد. فين هادشي مهم، كتب الفونكسيون للنوع، ولا عاودها ب [@for](carla/norn-control):

```carla
@for t in (int, float64) {
    $t sum_all = fn($t* list, int count) {
        let sum := 0 as $t;
        let i := 0;
        while i < count { sum += list[i]; i++; }
        sum
    }
}

-- in main
let list := .[float64; 3] { 1.5, 2.0, 4.0 };
io.printf("%\n", sum_all(&list as float64*, 3));
```

```output
7.5
```

## العنوان

وسط فونكسيون اللي عندها `T`، ‏`::name<T>` هو العنوان ديال وحدة أخرى. النداء بالعنوان ما كيزيدش الطابلو المخبي، إذن صيفطو هو اللول، ب `@vtable(T)`:

```carla
concept Shape = T where (int) T.area();
extend Shape for int { int area = fn(self) { self.* * self.* } }

void show_area = fn<T: Shape>(T* v) { io.printf("%\n", v.*.area()); }

void later = fn<T: Shape>(T* v) {
    let f := ::show_area<T>;
    fn f(@vtable(T), v);
}

-- in main
let side := 4;
later(&side);
```

```output
16
```

الطابلو كيعيش قد النداء اللي جابو: ما تخليش العنوان ديالو.

## ليسطات ديال أي حاجة

ب `T*` و index، فونكسيون وحدة كتصلح لليسطة ديال النصوص، ديال الأعداد وديال الطوبلات:

```carla
concept Any = T where _;
using Point = |int, int|;

void put = fn<T: Any>(T* list, int at, T value) { list[at] = value; }
T last = fn<T: Any>(T* list, int count) { list[count - 1] }

-- in main
let names := .[c_strz; 2] { "Ana", "Bia" };
put(&names as c_strz*, 1, "Zoe");
io.println(names[1]);

let path := .[Point; 2] { Point { 1, 2 }, Point { 3, 4 } };
let end := last(&path as Point*, 2);
let p := &end;
io.printf("% %\n", p->0.*, p->1.*);
```

```output
Zoe
3 4
```

كاع الباراميطرات ديال نفس `T` محتاجين نفس النوع فالنداء:

```carla | fails
concept Any = T where _;
T pick = fn<T: Any>(T a, T _b) { a }

-- in main
io.printf("%\n", pick(1, "a"));
```

```output
can't call `pick`
```

## Footer
الميطود ما تقدرش يكونو عندها باراميطرات ديال النوع: كتبها كفونكسيون. لنوع كامل اللي كيتبدل مع `T`، خدم ب [ماكرو](carla/macros)، بحال `VEC` و `MAP` ديال [containers](stdlib/containers).

## References
- قول شنو خاص `T` يدير|carla/concepts
- العناوين ديال الفونكسيونات|carla/fn-ref

# نفس السمية لبزاف {#overloads}

الفونكسيونات يقدرو يشاركو سمية ملي الباراميطرات ديالهم مختلفين، إذن اللي كيعيط ما محتاجش يعقل على `show_int` و `show_text`. الاختيار كيتدار وقت الكومبيلاسيون.

```carla
void show = fn(c_strz text) { io.println(text); }
void show = fn(int n) { io.printf("number %\n", n); }

-- in main
show("text");
show(5);
```

```output
text
number 5
```

## كيفاش كتتختار وحدة

العدد ديال الـ arguments كيجي اللول، ومن بعد الأنواع ديالهم، اللي خاصهم يكونو بالضبط. حتى الميطود ديال `extend` يقدرو يديروها:

```carla
using Basket = |int|;
extend Basket {
    void add = fn(self) { self->0.* += 1; }
    void add = fn(self, int many) { self->0.* += many; }
    void add = fn(self, c_strz what) { io.printf("a %\n", what); self.*.add(); }
}

-- in main
let basket := Basket { 0 };
basket.add();
basket.add(5);
basket.add("cake");
let p := &basket;
io.printf("%\n", p->0.*);
```

```output
a cake
7
```

اللي كترجع الفونكسيون ما كيتحسبش: جوج اللي مختلفين غير فيه هما نفس الفونكسيون جوج مرات، وهادا غلط.

الفونكسيون ب [concept](carla/generics) تقدر تكون عندها نفس السمية بحال وحدة عادية. العادية، اللي كتقول النوع بالضبط، هي اللي كتربح:

```carla
concept Any = T where _;
void show = fn(int n) { io.printf("the number %\n", n); }
void show = fn<T: Any>(T _value) { io.println("something else"); }

-- in main
show(1);
show(true);
```

```output
the number 1
something else
```

## ملي ما يقدرش يختار

القيمة المكتوبة كتدخل فبزاف ديال الأنواع. إلا كثر من شكل واحد كيقبلها، قول أشمن واحد ب `as`:

```carla | fails
void show = fn(uint8 _n) { io.println("small"); }
void show = fn(int64 _n) { io.println("big"); }

-- in main
show(5);
```

```output
the call `show(int)` is ambiguous (use `as` to choose). Candidates:
```

وملي حتى واحد ما كيقبلها، الغلط كيبين كاع اللي كاينين:

```carla | fails
void show = fn(c_strz text) { io.println(text); }
void show = fn(int n) { io.printf("%\n", n); }

-- in main
show(2.5);
```

```output
no overload of `show` accepts (float64)
```

## Footer
كتب الأشكال قبل أول فونكسيون اللي كتعيط ليهم، فنفس الفيشي. النداء اللي فوق منهم يقدر يسالي ب `Function show__ov_... not found`، وهادا bug ديال الكومبيلاتور. حتى العنوان ديال السمية المشاركة، `::show`، ما كاينش: خدم بفونكسيون عندها سمية ديالها.

# فونكسيونات بعدد متغير {#variadics}

الفونكسيون كتعرف شحال من argument خدات و، ب `dyn`، النوع ديال كل واحد. `va_arg` ديال C ما كتعرف حتى وحدة فيهم.

```carla
int sum = fn([]int nums) {
    if var count, list := nums; false {}
    let total := 0;
    for let i : 0 as ulong..count { total += list[i]; }
    total
}

void kinds = fn([]dyn) {
    if var count, types, values := varargs; false {}
    for let i : 0 as ulong..count { io.println(types[i]); }
}

-- in main
io.printf("% %\n", sum(1, 2, 3), sum());
kinds(1, "a", true);
```

```output
6 0
int
c_strz
bool
```

`[]T` كتاخد أي عدد ديال `T`. ‏`[]dyn` كتاخد قيم من أي نوع، بالسميات ديال الأنواع ديالهم. بلا سمية، الباراميطر كيتسمى `varargs`.

## بباراميطرات ثابتين قبل

المتغير ديما هو اللخر. اللي كيجي قبل منو ضروري فكل نداء:

```carla
void log = fn(c_strz who, []int nums) {
    if var count, list := nums; false {}
    io.printf("%: % numbers", who, count);
    if count > 0 as ulong : io.printf(", the first is %", list[0]);
    io.println("");
}

-- in main
log("Ana");
log("Bia", 4, 5);
```

```output
Ana: 0 numbers
Bia: 2 numbers, the first is 4
```

الـ arguments كيوليو array فالفونكسيون اللي كتعيط، إذن `list` هو بوينتور ليه وصالح غير حتى تسالي الفونكسيون. `count` هو `ulong`.

كل argument كيتشاف. اللي من نوع آخر ما كيتكومبيلاش:

```carla | fails
int sum = fn([]int _nums) { 0 }

-- in main
_ = sum(1, "a");
```

```output
variadic argument 2 of `sum` must be a `int`, found `c_strz`
```

`printf` هي وحدة من هادو، ب `[]dyn`: هكا كتعرف شنو هي كل `%`. ‏`nil` بوحدها ما عندهاش نوع، إذن عطيها واحد: `nil as byte*`.

# العناوين ديال الفونكسيونات {#fn-ref}

الفونكسيون تقدر تكون argument، بحال C، ولكن النداء كيقولها: `fn f(...)` كتعيط لعنوان و `f(...)` كتعيط لسمية، إذن ديما كتعرف أشمن وحدة كتقرا.

```carla
extend int { void show = fn(self) { io.printf("int %\n", self.*); } }

void greet = fn(c_strz who, int times) { io.printf("% x%\n", who, times); }
void apply = fn(fn_ref f) { fn f("Ana", 2); }

-- in main
apply(::greet);                 -- `::name` is the address

let g := ::greet;               -- it can be in a variable
fn g("Lucas", 1);

let show := ::int.show;         -- a method takes a pointer to its value
let n := 5;
fn show(&n);
```

```output
Ana x2
Lucas x1
int 5
```

## ليسطة ديال الفونكسيونات

حيت العنوان هو قيمة، طابلو منهم كيعوض `switch` طويلة:

```carla
void add_one = fn(int* n) { n.* += 1; }
void times_two = fn(int* n) { n.* *= 2; }

-- in main
let steps := .[fn_ref; 3] { ::add_one, ::times_two, ::times_two };
let n := 1;
for let i : 0..3 {
    let step := steps[i];
    fn step(&n);
}
io.printf("%\n", n);
```

```output
8
```

`fn` محتاجة سمية ديال variable من بعدها، إذن خرج العنوان من الـ array ولا من الطوبل قبل ما تعيط ليه.

## فونكسيون بالبيانات ديالها

ما كاينش closures: اللي محتاجة الفونكسيون كيمشي معاها، ف طوبل. هكا بوطونة ولا timer كيخليو شنو يديرو:

```carla
using Button = |c_strz, fn_ref, generic_ptr|;

void count_up = fn(int* clicks) { clicks.* += 1; }
void press = fn(Button* button) {
    let action := button->1.*;
    fn action(button->2.*);
}

-- in main
let clicks := 0;
let ok := Button { "Ok", ::count_up, &clicks as generic_ptr };
press(&ok);
press(&ok);
io.printf("%\n", clicks);
```

```output
2
```

اللي كيشير ليه `generic_ptr` خاصو يبقى كاين طالما شي واحد يقدر يعيط ليها.

## جواب

النداء بالعنوان ما كيرجع والو. عطيه البلاصة ديال الجواب:

```carla
void square = fn(int n, int* answer) { answer.* = n * n; }

-- in main
let f := ::square;
let answer := 0;
fn f(7, &answer);
io.printf("% %\n", answer, f == ::square);
```

```output
49 1
```

حتى واحد ما كيشوف هاد الـ arguments، لا شحال ولا الأنواع ديالهم. شوف فيهم اللولين ملي بروغرام ب callbacks يدير شي حاجة غريبة.

## Footer
`fn_ref` هو غير عنوان: الـ arguments ما كيتشافوش والنداء ما كيرجعش قيمة، إذن كتب النتيجة من بوينتور. ما كاينش closures ولا فونكسيونات بلا سمية، والسمية المشاركة ما عندهاش عنوان واحد. الفونكسيون ب [concept](carla/generics) كتعطي العنوان ديالها ك `::name<T>`، وسط وحدة أخرى اللي عندها `T`.

# التصريحات {#unfold}

الفونكسيونات تقدر تخدم بيهم قبل السطر اللي مكتوبين فيه، حيت البريكومبيلاتور كيصرح بيهم فبلاصتك. `unfold` هي داك التصريح، ملي تحتاجو باليد.

```carla
unfold int is_odd = fn(int n);

int is_even = fn(int n) { if n == 0 { 1 } else { is_odd(n - 1) } }
int is_odd  = fn(int n) { if n == 0 { 0 } else { is_even(n - 1) } }

-- in main
io.printf("% %\n", is_even(10), is_odd(10));
```

```output
1 0
```

| الشكل | لاش كيصلح |
| --- | --- |
| `unfold T name = fn(...);` | الفونكسيون كتجي من بعد فنفس البروغرام |
| `extern T name = fn(...);` | الفونكسيون كتجي من بروغرام آخر، بحال مكتبة ديال C |
| `export T name = fn(...) { ... }` | كتخلي السمية الأصلية ديال الـ symbol، باش الآخرين يقدرو يلينكيوه. ما تقدرش تكون مشاركة |

## من C ول C

```carla
export int triple = fn(int x) { x * 3 }   -- `long triple(long)`, for a header of C

-- in main
io.printf("%\n", triple(14));
```

```output
42
```

`extern` محتاجة المكتبة ديالها وقت اللينك: `carla build -l shared:m`، ولا الخانة `libs` ديال [artifact](carla/build).

## الثلاثة ديال الكلمات

كاملين كيقولو بلي سمية كاينة، وكيختلفو ففين كاين الكود ديالها:

- **`unfold`**: كاينة هنا، لتحت. البريكومبيلاتور كيكتب وحدة لكل فونكسيون ديال الفيشي، إذن تقريبا عمرك ما غادي تحتاجها.
- **`extern`**: كاينة فبروغرام آخر، اللي كيجيبو اللينكر. السمية هي بالضبط اللي كتبتي، والأنواع هما وعد اللي حتى واحد ما يقدر يشوفو: إلا كانت الفونكسيون ديال C كتاخد `int` ديال 32 بيت، كتب `int32`.
- **`export`**: كاينة هنا، والآخرين يقدرو يقلبو عليها بهاد السمية.

اللي بلا `export` كياخدو سمية طول فالباينري، بالأنواع ديال الباراميطرات ديالهم. هادشي هو اللي كيخلي جوج منهم تكون عندهم نفس السمية فالكود ديالك.

| C، ف Linux x86_64 | Carla |
| --- | --- |
| `char`, `unsigned char` | `int8`, `uint8` |
| `short`, `int`, `long` | `int16`, `int32`, `int64` |
| `float`, `double` | `float32`, `float64` |
| `const char *` | `c_strz` |
| `void *`، بوينتور لفونكسيون | `generic_ptr`, `fn_ref` |
| `struct { int32_t a; double b; }` | `\|int32, float64\|`، بنفس الترتيب |

# Namespaces و symbols {#namespaces}

جمع السميات بلا prefix، وعطي ل symbol سمية ثانية بلا فونكسيون دايرة بيه: `set_symbol!` ما كتكلف حتى نداء.

```carla
namespace math {
    int twice = fn(int x) { x * 2 }
    int four_times = fn(int x) { twice(twice(x)) }
    namespace deep { int thrice = fn(int x) { x * 3 } }
}

set_symbol! dup = math.twice;        -- another name for the same symbol
set_symbol! m = math;                -- works for namespaces too

-- in main
io.printf("% % % %\n", math.four_times(2), math.deep.thrice(2), dup(4), m.twice(5));
```

```output
8 6 8 10
```

حتى الأنواع، الثوابت و `extend` يقدرو يكونو ف namespace. نفس الـ namespace يقدر يتحل كثر من مرة، ولداخل السميات ديالو ما محتاجينش الـ prefix.

## بالأنواع والثوابت

```carla
namespace shop {
    const tax := 10;
    using Item = |c_strz, int|;
    int with_tax = fn(Item* item) { item->1.* + item->1.* * tax / 100 }
}

namespace shop {                                   -- opened again, here or in another file
    Item make = fn(c_strz name, int price) { return name, price; }
}

-- in main
let tea := shop.make("tea", 200);
io.printf("% %\n", shop.with_tax(&tea), shop.tax);
let cake := shop.Item { "cake", 5 };
let p := &cake;
io.println(p->0.*);
```

```output
220 10
cake
```

وسط الـ namespace، ‏`tax` و `Item` هما سميات قصار، وبرا ديما عندهم `shop.` قبل منهم.

## Namespace ولا import؟

`const shapes := @import("./shapes.crl");` من قبل كتحط فيشي كامل مورا سمية، اللي كيختارها اللي كيجيبو. هادشي كافي تقريبا لكل مكتبة. ‏`namespace` هي ملي السمية خاصها تكون نفسها لكلشي، ولا لكثر من گروب واحد ففيشي.

# الماكرو {#macros}

البريكومبيلاتور، Norn، كيعاود الكود فبلاصتك قبل ما يشوفو الكومبيلاتور. هي أقصر طريقة باش تعطي نفس الميطود لبزاف ديال الأنواع.

```carla
@define SQUARE(T) {
    extend T { T square = fn(self) { self.* * self.* } }
}

@for t in (int, int32) { SQUARE($t) }

-- in main
let x := 5;
io.printf("%\n", x.square());
```

```output
25
```

الماكرو خاص بالفيشي ديالو، و `our @define` ولا `our @match` كتعطيه حتى للي كيجيب الفيشي.

## القيم

القيمة هي حاجة مكتوبة وحدة: عدد، نص، `true` ولا `false` ولا `nil`. لأي كود آخر خدم بالأقواس.

```carla
@define SIZE 4;
@define NAME "Carla";
@define DEBUG;                  -- it exists, without a value

const first := SIZE;
@redef SIZE 8;                  -- changes it from here on
const second := SIZE;
@undef SIZE;                    -- `SIZE` is a common name again

-- in main
io.printf("% % %\n", first, second, "I am " NAME);
```

```output
4 8 I am Carla
```

## الباراميطرات

الباراميطر يقدر يقول شنو كياخد، إذن الغلط كيبان فالنداء ماشي وسط الماكرو. نفس السمية تقدر يكونو عندها بزاف ديال الأشكال، كيتختارو بالـ arguments.

```carla
int max_of = fn(int a, b) { if a > b { a } else { b } }

@define MAX(a) { a }
@define MAX(a, b) { max_of(a, b) }

@define GETTER(name: identifier, value: int) {
    int get_ ## name = fn() { value }      -- `##` joins two names
    c_strz name ## _text = fn() { #name }  -- `#` makes a text
}
GETTER(age, 17)

@define CONST(p: |identifier, literal|) { const p::0 := p::1; }
CONST(|answer, 42|)

@define COUNT(list: []expr) { list::len }

-- in main
io.printf("% %\n", MAX(3), MAX(3, 8));
io.printf("% % % %\n", get_age(), age_text(), answer, COUNT(1, 2, 3));
```

```output
3 8
17 age 42 3
```

| الصنف | شنو كياخد |
| --- | --- |
| `identifier` | سمية |
| `literal`, `string`, `int` | أي قيمة مكتوبة، نص، عدد صحيح |
| `expr` | عبارة |
| `type` | نوع |
| `block` | `{ ... }` |
| `token`, `tt` | token واحد؛ token واحد ولا گروب كامل |
| `any` | اللي جا، نفس الشي بحال بلا صنف |
| `\|a, b\|` | طوبل ديال الأصناف: `p::0` و `p::1` هما العناصر ديالو |
| `[]kind` | أي عدد منهم: `list::len` كتحسبهم |

## كيعاود النص

الـ argument كيمشي لكل بلاصة فيها السمية ديالو، وماشي قيمة اللي تحسبات قبل. النداء اللي كاين جوج مرات كيخدم جوج مرات:

```carla
@define DOUBLE(a) { a + a }
int ask = fn() { io.print("asked "); 4 }

-- in main
io.printf("%\n", DOUBLE(ask()));
io.printf("% %\n", 3 * DOUBLE(2), 3 * .(DOUBLE(2)));
```

```output
asked asked 8
8 12
```

السطر الثاني كيبين الفخ الآخر: `3 * 2 + 2` هي 8. حط الـ body ديال ماكرو اللي هو حساب بين `.( )`، بحال ف `@define DOUBLE(a) { .(a + a) }`. وملي فونكسيون تقدر تدير الخدمة، خدم بفونكسيون.

## التعليمات

الماكرو يقدر يكون شي سطورة ديال فونكسيون. فالنداء ما كايناش `;`:

```carla
@define CLAMP(value, low, high) {
    if value < low { value = low; }
    if value > high { value = high; }
}

-- in main
let volume := 50;
CLAMP(volume, 0, 11)
io.printf("%\n", volume);
```

```output
11
```

الـ variable اللي كيصرح بيه الماكرو كيبقى فالفونكسيون ديالك، إذن جوج نداءات فنفس البلوك كيصرحو بيه جوج مرات، وهادا غلط. هادا سبب آخر باش تخدم بفونكسيون.

## نوع لكل نوع

اللي كيدير الماكرو وحتى حاجة أخرى ما تقدر هو يكتب أنواع كاملين:

```carla
@define PAIR(Name: identifier, T: type) {
    using Name = |T, T|;
    extend Name { T first = fn(self) { self->0.* } }
}

PAIR(Numbers, int)
PAIR(Texts, c_strz)

-- in main
let a := Numbers { 1, 2 };
let b := Texts { "left", "right" };
io.printf("% %\n", a.first(), b.first());
```

```output
1 left
```

## Argument من الصنف الغالط

```carla | fails
@define GETTER(name: identifier) { const name := 1; }
GETTER(5)

-- in main
io.println("never here");
```

```output
Norn: @define GETTER: argument 1 ('name') doesn't match its type
```

## Footer
الماكرو كيخدم قبل ما يعرف الكومبيلاتور أي نوع. باش تقرر بالنوع، خدم ب [reflection](carla/reflection)؛ باش تقرر بالماشين، خدم ب [constexpr](carla/constexpr).

## References
- عاود وختار الكود|carla/norn-control
- كتابة ديالك|carla/match
- Norn|https://github.com/devlucasfs/norn

# عاود وختار الكود {#norn-control}

طابلو ديال القيم مكتوب مرة وحدة يقدر يولي ثوابت، فونكسيونات والتشييك بلي متافقين. ملي كيتزاد سطر للطابلو، والو آخر ما كيتنسى.

```carla
@for |name, value| in (|red, 1|, |green, 2|, |blue, 4|) {
    const $name := $value;
}
@for i in 1..=3 { int square_$i = fn() { $i * $i } }

-- in main
let powers := .[int; 4] { @for i in 0..4 sep ", " { $i * $i * $i } };
io.printf("% % %\n", red | blue, square_3(), powers[3]);
```

```output
5 9 27
```

| من بعد `in` | على شنو كيدوز |
| --- | --- |
| `0..4`, `0..=4` | أعداد، بلا اللخر ومعاه |
| `range(0, 10, 2)` | أعداد بخطوة |
| `(a, b, c)` | ليسطة ديال أي حاجة |
| `(\|a, 1\|, \|b, 2\|)` | ليسطة ديال الطوبلات، بسمية لكل عنصر: `@for \|k, v\| in ...` |
| `$name` | ليسطة اللي كاينة ف `@define name { (a, b, c) }` |

`sep ", "` كتجي بين الدورات، و `$_index` هو الرقم ديال الدورة، من 0. ‏`@zip` كتدوز على بزاف ديال الليسطات فنفس الوقت:

```carla
@zip name, value in (one, two), (1, 2) { const $name := $value; }

-- in main
io.printf("% %\n", one, two);
```

```output
1 2
```

## الشروط

`@if` كتخلي بلوك وكترمي الآخرين. `@assert` كتوقف البيلد بالرسالة ديالك.

```carla
@define WORD 8;
@define FAST;

@assert WORD ge 4, "the word is too small";

@if WORD eq 8 and FAST { const mode := "fast, 64 bits"; }
@elseif WORD eq 4      { const mode := "32 bits"; }
@else                  { const mode := "slow"; }

-- in main
io.println(mode);
```

```output
fast, 64 bits
```

المقارنات هما `eq` و `ne` و `lt` و `le` و `gt` و `ge`، مجموعين ب `and` و `or` و `not`. السمية بوحدها صحيحة ملي تكون معرفة.

```carla | fails
@define WORD 2;
@assert WORD ge 4, "the word is too small";

-- in main
io.println("never built");
```

```output
Norn: @assert failed: the word is too small
```

## فيشي وسط البروغرام

`@embed` هي النص ديال فيشي، إذن الباينري ما محتاجوش ملي كيخدم:

```carla file:src/motto.txt | save
small and explicit
```

```carla
-- in main
io.print(@embed("./motto.txt"));
```

```output
small and explicit
```

## الليسطة بسمية

ملي نفس الليسطة كتخدم فبزاف ديال البلايص، كتبها مرة وحدة:

```carla
@define colors { (red, green, blue) }

@for c in $colors { const id_ ## $c := $_index; }

-- in main
io.printf("% %\n", id_red, id_blue);
@for c in $colors { io.printf("% ", #$c); }
io.println("");
```

```output
0 2
red green blue 
```

زيد لون لليسطة، والثابت والنص كيجيو معاه.

## وحدة وسط وحدة

```carla
-- in main
@for a in 1..=3 {
    @for b in 1..=3 { io.printf("% ", $a * $b); }
    io.println("");
}
```

```output
1 2 3 
2 4 6 
3 6 9 
```

الباينري فيه تسعود ديال النداءات، واحد مورا واحد، حيت البريكومبيلاتور كتبهم. لبزاف ديال الدورات خدم ب [لوب](carla/loops) ديال اللغة، اللي هي طرف واحد ديال الكود اللي كيتعاود.

الغلط وسط `@for` كيشير للسطر ديال `@for`، حيت السطورة اللي صاوبات ما كاينينش فالفيشي ديالك.

# كتابة ديالك {#match}

`@match` كتبدل pattern ديال tokens ب template، فين ما بان. بلوك بحال `unless`، ولا لغة صغيرة للتيستات ديالك، ما محتاجينش يتسناو حتى يكونو فالكومبيلاتور.

```carla
@match { unless(cond:$expr) body:$block } { if !.($cond) $body }

-- in main
let ready := false;
unless(ready) { io.println("not ready"); }
```

```output
not ready
```

الـ token اللول هو المرساة وخاصو يكون مكتوب، بحال `unless`. ‏`name:$kind` كيشد طرف، ب [الأصناف ديال الماكرو](carla/macros)، و `$name` كيحطو ف الـ template. ‏`#$name` كيحطو كنص.

```carla
@match { show value:$expr; } { io.printf("% = %\n", #$value, $value); }

-- in main
let a := 2;
show a + 3;
```

```output
a + 3 = 5
```

## أطراف كيتعاودو

`name..$( ... )` كيشد گروب بزاف ديال المرات. من بعدو كيجي الفاصل وشحال: `*` لأي عدد، `+` لواحد على الأقل.

```carla
@match { print_all[items..$(v:$expr),*]; } { ...$(io.println($items::v);) }
@match { numbers[items..$(v:$expr),+] }    { .[int; 3] { ..$($items::v) } }

-- in main
print_all["a", "b"];
let list := numbers[4, 5, 6];
io.printf("%\n", list[2]);
```

```output
a
b
6
```

ف الـ template، ‏`$items::v` هو الطرف ديال هاد الدورة. `..$( ... )` كيعاود بنفس الفاصل ديال الـ pattern، و `...$( ... )` بلا فاصل.

الطرف اللي يقدر ما يكونش هو گروب ب `?`:

```carla
@match { log text:$literal $(at line:$int)?; } { io.printf("% [%]\n", $text, #$line); }

-- in main
log "saved" at 12;
log "closed";
```

```output
saved [12]
closed []
```

## واش كتستاهل؟

اللي كيقرا الكود ديالك كيعرف Carla، وما كيعرفش الكتابة ديالك. الفونكسيون عندها سمية تقلب عليها ونوع يتشاف، والـ editor كيتبعها. خلي `@match` للي ما تقدرش عليه فونكسيون: تاخد بلوك، ولا شكل بكلمات ديالو، بحال طابلو ديال التيستات:

```carla
@match { expect value:$expr => wanted:$expr; } {
    if .($value) == .($wanted) { io.printf("ok    %\n", #$value); }
    else { io.printf("WRONG % gives %\n", #$value, $value); }
}

int twice = fn(int n) { n * 2 }

-- in main
expect twice(4) => 8;
expect twice(5) => 11;
```

```output
ok    twice(4)
WRONG twice(5) gives 10
```

## Footer
`$expr` كتكمل حتى للـ token الجاي ديال الـ pattern، إذن حط واحد من بعدها: `unless(cond:$expr)` كتخدم، و `unless cond:$expr body:$block` غادي تاكل البلوك حتى هو.

# الملاحظات {#notes}

العضو ديال طوبل يقدر يهز معلومات بين الـ backticks. الكومبيلاتور كيقراهم، البروغرام ديالك ما كيخلصش عليهم، والترتيب ما كيتبدلش.

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;

-- in main
io.println(@note(Person, 1, "json"));
```

```output
years
```

الملاحظات هما أزواج `key:"value"` مفرقين بالفراغات، بحال struct tags ديال Go. بالعادة، `id` هي السمية ديال العضو و `json` هو الساروت ديالو ف JSON. أي ساروت آخر ديالك تخدم بيه.

## سميات للأعضاء

`@destruct` كتصرح ب variable لكل عضو، بالسمية ديال الملاحظة `id` ديالو ولا ديال ساروت آخر:

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;
Person make = fn() { 7, 17 as byte }

-- in main
let p := make();

@destruct(p);
io.printf("% %\n", id, age);

@destruct(p, "json");
io.printf("% %\n", user_id, years);
```

```output
7 17
7 17
```

## الأعضاء نيت

اللي كتعطي `@destruct` كيتعلق باللي كتعطيها. من **بوينتور**، كل سمية هي العضو نيت: إلا بدلتيها كيتبدل الطوبل. من **قيمة**، كل سمية هي كوبي.

```carla
using Player = |c_strz `id:"name"`, int `id:"life"`|;

extend Player {
    void hurt = fn(self, int by) {
        @destruct(self);                -- `self` is a pointer
        life -= by;
        if life < 0 { life = 0; }
        io.printf("% has %\n", name, life);
    }
}

-- in main
let ana := Player { "Ana", 10 };
ana.hurt(3);
ana.hurt(9);

@destruct(ana);                         -- a value: a copy
life = 99;
let p := &ana;
io.printf("% %\n", life, p->1.*);
```

```output
Ana has 7
Ana has 0
99 0
```

ما كيكلف والو، والميطود ديال طوبل كبير كيوليو ساهلين فالقراية بحال ديال class. ‏`&life` هو العنوان ديال العضو. السميات خاصهم يكونو خاويين: باراميطر ولا variable سميتو `life` فنفس الفونكسيون غادي يكون غلط.

الأعضاء اللي بلا الملاحظة كيتنقزو، وباقي عندهم الرقم ديالهم.

## شنو يقدر يمشي غالط

الملاحظات كيتشافو وقت الكومبيلاسيون. قيمة بلا علامات التنصيص، ساروت جوج مرات ولا فراغ ناقص هما أغلاط فالسطر ديال النوع، وحتى ملي تطلب ساروت اللي ما كاينش:

```carla | fails
using Player = |c_strz `id:"name"`|;

-- in main
io.println(@note(Player, 0, "json"));
```

```output
member 0 of `Player` has no note key `json`
```

باش تسول قبل، كاينة `@hasnote`.

## References
- قرا الملاحظات|carla/reflection

# Reflection ديال الأنواع {#reflection}

سول الكومبيلاتور على نوع وخود قيمة عادية. ما كاينش طابلو ديال الأنواع فالباينري، كيفما كاين ف Go ولا Java.

```carla
using Person = |int `id:"id"`, byte `id:"age" json:"years"`|;

-- in main
io.printf("% % %\n", @sizeof(Person), @alignof(Person), @offsetof(Person, 1));

if let name, size, align, fields := @typeinfo(Person); true {
    io.printf("%: size %, align %, % fields\n", name, size, align, fields);
}

if let type, offset, size, note := @fieldinfo(Person, 1); true {
    io.printf("% at %, % byte, %\n", type, offset, size, note);
}

if @hasnote(Person, 0, "xml") : io.println("has xml"); else : io.println("no xml");
```

```output
16 8 8
Person: size 16, align 8, 2 fields
byte at 8, 1 byte, id:"age" json:"years"
no xml
```

`T / v` كتعني بلي الـ builtin كياخد نوع ولا قيمة. الـ indexes والسوارت خاصهم يكونو مكتوبين.

| Builtin | شنو كيعطي |
| --- | --- |
| `@typeof(v)` | النوع ديال `v`، كيصلح فين كيجي نوع |
| `@typename(T / v)` | السمية ديال النوع |
| `@sizeof(T / v)`, `@alignof(T / v)` | الحجم والـ alignment بالبايتات |
| `@offsetof(T / v, i)` | البلاصة ديال العضو `i` بالبايتات |
| `@typeinfo(T / v)` | السمية، الحجم، الـ alignment وشحال من عضو |
| `@fieldinfo(T / v, i)` | النوع، البلاصة، الحجم والملاحظة ديال عضو |
| `@note(T / v, i, "key")`, `@hasnote(...)` | القيمة ديال ساروت؛ واش كاين |
| `@fieldindex(T / v, "key", "value")` | الرقم ديال العضو اللي عندو هاد الملاحظة |
| `@field(ptr, "key", "value")`, `@field(ptr, i)` | العضو نيت، للقراية ولا للكتابة |

## عضو بالملاحظة ديالو

`@field` كتلقى عضو بالسمية فبلاصة الرقم، إذن ملي كتزيد واحد فالبدية ديال الطوبل ما كيتهرس والو:

```carla
using Person = |int `id:"id"`, byte `id:"age"`|;
Person make = fn() { 7, 17 as byte }

byte age_of = fn(Person* p) { return @field(p, "id", "age"); }
void set_age = fn(Person* p) { @field(p, "id", "age") = 30; }

-- in main
let p := make();
set_age(&p);
io.printf("%\n", age_of(&p));
```

```output
30
```

## دوز على كاع الأعضاء

الـ index خاصو يكون مكتوب، و [@for](carla/norn-control) كتكتبهم. مجموعين كيزورو كل عضو ديال نوع:

```carla
using Player = |c_strz `id:"name"`, int `id:"life"`, bool `id:"alive"`|;

-- in main
@for i in 0..3 {
    io.printf("% is a % in the byte %\n", @note(Player, $i, "id"), @typename(@fieldtype(Player, $i)), @offsetof(Player, $i));
}
```

```output
name is a c_strz in the byte 0
life is a int in the byte 8
alive is a bool in the byte 16
```

باش تكتب قيمة بالسميات ديال الأعضاء ديالها ما محتاجش هادشي: `io.printf("%:#\n", player)` كتديرها.

## شنو كيتسول، وشنو ما كيتخباش

هادو كاملين كيتجاوبو وقت الكومبيلاسيون، والجواب هو عدد ولا نص فالبروغرام. هادشي علاش النوع والـ index خاصهم يكونو معروفين تما. النوع اللي كيجي ملي البروغرام خدام ما كاينش ف Carla: باش تختار بيه، خدم ب [enum](carla/enum) اللي تخليه حدا القيمة.

## References
- الأنواع والأعضاء كقيم|carla/type-builtins

# الأنواع كقيم {#type-builtins}

الكود لأي نوع محتاج الأنواع ديال الأجزاء ديالو. هاد الـ builtins كيعطيوهم، وكيصلحو فين كيجي نوع، إذن ماكرو اللي كيصاوب container ولا serializer ما محتاجش ليسطة ديال الحالات. محتاجين نوع بصح، ماشي `T` ديال [concept](carla/generics).

```carla
using Person = |int `id:"id"`, byte `id:"age"`|;

-- in main
let p := Person { 7, 17 };
@typeof(p) copy = p;
@fieldtype(Person, 1) age = 30 as byte;
@elemtype(int32*) n = 5 as int32;
io.printf("% % %\n", @typename(copy), @typename(age), @typename(n));

io.printf("% members\n", @fieldcount(Person));
if @hasfield(Person, "id", "age") : io.println("has an age");
io.printf("% % %\n", @kind(Person), @kind(byte*), @kind(1.5));

let empty := @zero(Person);
io.printf("%:#\n", empty);
```

```output
Person byte int32
2 members
has an age
tuple pointer float
Person {
    id: 0,
    age: 0
}
```

`@kind` كتشوف من مورا السميات الأخرين ديال نوع وكتعطي `int` ولا `uint` ولا `float` ولا `bool` ولا `string` ولا `c_strz` ولا `tuple` ولا `array` ولا `pointer` ولا `void`.

## سمية كتجي ملي البروغرام خدام

`@field` محتاجة السمية فالسورس. `@setfield` و `@getfield` كياخدو أي `c_strz`، بحال وحدة من فورميلير ولا من سطر ديال الكوموندات، ومحتاجين `reflect`:

```carla
..@import("reflect");
using Person = |int `id:"id"`, byte `id:"age"`|;

-- in main
let p := Person { 7, 17 };
let name := "age";

let set  := @setfield(&p, "id", name, 30 as byte);
let miss := @setfield(&p, "id", "a" as c_strz, 30 as byte);

let age := 0 as byte;
let got := @getfield(&p, "id", name, &age);
io.printf("% % % %\n", set, miss, got, age as int);
```

```output
1 0 1 30
```

حتى النوع ديال القيمة كيختار العضو: النتيجة هي `false`، ووالو ما كيتبدل، ملي حتى عضو **من داك النوع** ما عندو السمية. ملي السمية تكون مكتوبة الجوج حوايج كيتشافو وقت الكومبيلاسيون، والعدد كياخد النوع ديال العضو: `@setfield(&p, "id", "age", 30)`.

## شنو كيعطيو @kind و @zero

```carla
using Id = int;
using Color = enum { red, green };

-- in main
io.printf("% %, % %\n", @typename(Id), @kind(Id), @kind(Color), @kind(.[int; 2]));
io.printf("% % %\n", @zero(int), @zero(float64), @zero(bool));
let text := @zero(c_strz);
io.printf("%\n", text == nil);
```

```output
Id int, uint array
0 0.0 0
1
```

`@zero` كتخدم لعدد، طوبل، بوينتور و array: كاع البايتات ديالو أصفار.

# JSON {#json}

نداء واحد كيرد النوع JSON، والسوارت من قبل فالباينري: الكومبيلاتور كيدوز على النوع، إذن والو ما كيتكتشف ملي البروغرام خدام.

```carla
..@import("json");

using Address = |string `json:"street"`, uint16 `json:"number"`|;
using Person = |int `id:"id" json:"user_id"`, byte `id:"age"`,
                Address `json:"address"`, int `json:"-"`|;

Person make = fn() {
    7, 17 as byte, Address { "Main \"St\""::to_string(), 12 as uint16 }, 999
}

-- in main
let p := make();
let text := @json(p);
defer text.deinit();
io.println(text);

let nums := .[int32; 3] { 1, -2, 3 };
let list := @json(nums);
defer list.deinit();
io.println(list);
```

```output
{"user_id":7,"age":17,"address":{"street":"Main \"St\"","number":12}}
[1,-2,3]
```

| Carla | JSON |
| --- | --- |
| طوبل فيه ملاحظات `json` ولا `id` | Object؛ الساروت هو الملاحظة `json`، ولا `id` إلا ما كانتش |
| عضو فيه `json:"-"` | كيبقى برا |
| طوبل بلا هاد الملاحظات، array | Array |
| أعداد صحيحة من أي حجم، `char` | عدد، بكاع الأرقام |
| Floats | عدد، ولا `null` لللانهاية ولا NaN |
| `string`, `heap_string`, `c_strz` | نص بالـ escapes، ولا `null` لبوينتور خاوي |

## ليسطات وحوايج وسط حوايج

```carla
..@import("json");

using Item = |c_strz `json:"name"`, float64 `json:"price"`|;
using Order = |Item `json:"item"`, bool `json:"paid"`, c_strz `json:"note"`|;

-- in main
let orders := .[Order; 2] {
    Order { Item { "tea", 2.5 }, true, nil },
    Order { Item { "cake", 4.0 }, false, "no\nsugar" }
};
let text := @json(orders);
defer text.deinit();
io.println(text);
```

```output
[{"item":{"name":"tea","price":2.5},"paid":true,"note":null},{"item":{"name":"cake","price":4.0},"paid":false,"note":"no\nsugar"}]
```

ديما سطر واحد، بلا فراغات. باش يقراه شي واحد، `%:#` حسن.

JSON عندو غير نوع واحد ديال الأعداد، وبزاف ديال البروغرامات كيقراوه ك `float64`: عدد صحيح فوق 9007199254740992 يقدر يضيع آخر أرقام ديالو تما. إلا ما كانتش Carla هي اللي كتقراه، صيفط الكبار كنصوص.

## Footer
النتيجة محجوزة: حررها ب `.deinit()`. وسط إضافة، خدم ب `@json(self)`. الأعضاء اللي هما بوينتورات والسوارت المعاودين هما أغلاط ديال الكومبيلاسيون.

# قرا JSON {#json-read}

ب argument ثاني `@json` كتمشي فالجهة الأخرى: من نص لقيمة من النوع ديالك، مشيكية من قبل. ما كتتمشاش على شجرة ديال nodes باش تكتشف بلي عدد كان نص.

```carla
..@import("json");

using Address = |string `json:"street"`, uint16 `json:"number"`|;
using Person = |int `json:"user_id"`, byte `id:"age"`, Address `json:"address"`|;

-- in main
let text := "{\"age\": 17, \"address\": {\"street\": \"Main St\", \"number\": 12}, \"user_id\": 7}";

if let p, ok, error, at := @json(text, Person); ok {
    let again := @json(p);
    io.println(again);
    again.deinit();
    @jsonfree(&p);
}

if let _, ok, error, at := @json("{\"age\": 300}", Person); !ok {
    io.printf("byte %: %\n", at, error);
}
```

```output
{"user_id":7,"age":17,"address":{"street":"Main St","number":12}}
byte 8: the number doesn't fit in the type
```

النص هو `string` ولا `heap_string` ولا `c_strz`. النتيجة هي القيمة، واش نجحات، الغلط، والبايت ديال النص فين كاين الغلط.

- الأعضاء كيجيو بأي ترتيب. الساروت اللي ما عندوش النوع كيتنقز، والعضو اللي ما كاينش فالنص كيبقى صفر، بحال اللي هو `null`.
- ‏Array، ولا طوبل بلا ملاحظات، محتاج بالضبط العدد ديال القيم اللي عندو.
- الأعداد الصحيحة كيتشافو مع الحجم ديال النوع، والـ floats كيتقربو لأقرب واحد.
- النصوص محجوزين. `@jsonfree(&p)` كتحرر كاع ديال قيمة. من بعد غلط ما كاين والو يتحرر: القيمة صفر.

## ل قيمة اللي كاينة

ببوينتور فبلاصة النوع، كتعمر القيمة وكتعطي غير آخر ثلاثة ديال النتائج:

```carla
..@import("json");
using Config = |int `id:"port"`, bool `id:"debug"`|;

-- in main
let config := @zero(Config);
if let ok, error, at := @json("{\"debug\": true, \"port\": 8080}", &config); ok {
    io.printf("%:#\n", config);
}
```

```output
Config {
    port: 8080,
    debug: true
}
```

كتبدل الأعضاء بلا ما تحرر النصوص القدام، وما كتقيسش اللي عندهم `json:"-"`.

## شنو كيقول كل غلط

الغلط هو نص ثابت والبايت كيتحسب من 0. إذن تقدر توري البلاصة للي كتب الفيشي:

```carla
..@import("json");
using Config = |int `id:"port"`, bool `id:"debug"`|;

void try_it = fn(c_strz text) {
    if let config, ok, error, at := @json(text, Config); ok {
        let c := &config;
        io.printf("ok, port %\n", c->0.*);
    } else { io.printf("byte %: %\n", at, error); }
}

-- in main
try_it("{");
try_it("{\"port\": \"80\"}");
try_it("{\"port\": 1.5}");
try_it("[80]");
try_it("{\"port\": 80} and more");
try_it("{\"port\": null, \"other\": [1, {}]}");
```

```output
byte 1: expected a key
byte 9: expected a number
byte 9: expected an integer
byte 0: expected {
byte 13: there is more text after the value
ok, port 0
```

إلا كان ساروت جوج مرات، اللخر كيربح. العضو اللي ضروري يكون ما يمكنش تفرقو على واحد اللي صفر، إذن شيّك عليه من بعد القراية.

## Footer
الـ floats ديال كثر من 64 بيت والبوينتورات ما يمكنش يتقراو.

# Imports {#imports}

الـ module هو قيمة بسمية نتا اللي كتختارها، واللي كيبين للآخرين معلم ب `our`. والو ما كيتسرب بالغلط، بحال ماكرو ديال header ديال C.

```carla
const io := @import("stdio");     -- everything under the name `io`
..@import("strings");             -- straight into this file, like a C #include

-- in main
io.println("imported");
```

```output
imported
```

السمية هي مكتبة ديال `~/.carla/libs`. الطريق اللي كتبدا ب `./` هي فيشي، بالنسبة للي كيجيبو.

```carla file:src/shapes.crl
const half_turn := 180;           -- only for this file
our const sides := 4;             -- also `shapes.sides` outside
our @define AREA(a, b) { a * b }  -- can be used by who imports this file
```

```carla file:src/main.crl
const io := @import("stdio");
const shapes := @import("./shapes.crl");

@_start
int main = fn() {
    io.printf("% sides, area %\n", shapes.sides, AREA(3, 5));
    0
}
```

```output
4 sides, area 15
```

- الفيشي كيتكومبيلا غير مرة وحدة، واخا يجيبوه بزاف ديال الفيشيات. باش تعاودو فكل `..@import`، بدا الفيشي ب `@pragma always`.
- وسط مكتبة، `@outside { ..@import("strings"); }` كتخلي هاد الـ imports برا الـ namespace اللي كتدخل فيه المكتبة.
- جوج فيشيات يقدرو يجيبو بعضهم ب `..@import`، ولكن ماشي بسمية.

## شنو كيبين فيشي

الفونكسيونات والأنواع كيشوفهم اللي كيجيب الفيشي ديالهم. الثوابت، السميات ديال imports والماكرو خاصين، إلا إلا كانت عندهم `our`:

| الشكل | شنو كيدير |
| --- | --- |
| `our const sides := 4;` | الثابت كيمشي مع الـ import |
| `our const io := @import("stdio");` | وحتى السمية ديال module |
| `our ..@import("./colors.crl");` | كتدوز اللي كيبين `colors.crl` |
| `our @define`, `our @redef`, `our @match` | الماكرو كيمشي مع الـ import |

الماكرو كيمشي حتى فالجهة الأخرى: الفيشي اللي كيتجاب كيبدا بكاع الماكرو اللي عند اللي كيجيبو فداك السطر، ب `our` ولا بلا. يقدر يعرف ديالو بنفس السميات.

## فين كيقلب

| Import | الفيشي |
| --- | --- |
| `@import("text")` | `~/.carla/libs/text.crl` |
| `@import("./shapes.crl")` | حدا الفيشي اللي فيه هاد السطر |
| `@import("./../libs/foo.h.crl")` | دوسي فوق منو: [package](carla/packages) ديال المشروع |

الفيشي اللي ما كاينش هو غلط بالطريق كاملة فين تقلب عليه:

```carla | fails
const x := @import("nothing_here");

-- in main
io.println("never here");
```

```output
can't import `nothing_here`: there is no
```

## بسمية ولا نيشان؟

| | `const io := @import("stdio");` | `..@import("strings");` |
| --- | --- | --- |
| فالكود ديالك | `io.println` | `string`، بلا والو قبل |
| جوج مكتبات بنفس السمية | ما كاين مشكل | غلط |
| `extend` ديال المكتبة | خدامة فالفيشي كامل | نفس الشي |

قاعدة مزيانة هي تعطي سمية للي فيه فونكسيونات، بحال `io`، وتجيب نيشان اللي فيه كثر أنواع وميطود، بحال `strings` و `text`.

كل فيشي خاصو يجيب اللي كيخدم بيه. اللي جاب الفيشي اللي جبتي لراسو كيبقى تما، إلا إلا قال `our`.

`@import` كتجي فراس الفيشي، عمرها ما كتكون وسط فونكسيون، واللي ما كتخدمش بيه ما كيدخلش للبروغرام.

## References
- المكتبة الأساسية|stdlib/overview

# الأجهزة وقت الكومبيلاسيون {#constexpr}

`constexpr` كتدخل بلوك غير ملي الشرط ديالها صحيح للجهاز. الآخرين عمرهم ما كيوصلو للبروغرام، إذن فيشي واحد يقدر يهز Linux و Windows وميكروكونطرولور.

```carla
c_strz platform = fn() {
    constexpr(runa: os == Linux) { return "linux"; }
    constexpr(runa: os == Windows) { return "windows"; }
    "other"
}

-- in main
io.println(platform());
```

```output
linux
```

الشروط هما عبارات ديال Lua، كتحسبهم Runa بالتعريفات ديال `core/constexpr.lua`، اللي كل مشروع يقدر يبدلو.

| السمية | شنو فيها |
| --- | --- |
| `arch` | `x86_64`, `aarch64`, `xtensa_lx7`, `avr`, `llvm`... |
| `os` | `Linux`, `Windows`, `Darwin`, `"android"`, `NO_OS`... |
| `larch` | مع `-t llvm`، الماشين اللي ختارت `--larch` |
| `chip` | مع `--larch` وشيب، السمية ديالو |
| `libc` | `gnu` ملي البروغرام كيلينكي ديال السيستيم، ولا `none` |
| `floats`, `wide`, `pretty` | 1 ملي البروغرام كيخدم ب floats، بأعداد ديال كثر من 64 بيت، ولا ب `%:#` |

كتجي حتى دايرة بالتصريحات، برا الفونكسيون: `constexpr(runa: os == Linux and arch == x86_64) { ... }`.

## الثوابت والأنواع

دايرة بالتصريحات، كل جهاز يقدر يكون عندو ديالو. الباقي ديال البروغرام كيخدم بالسمية وما كيعرفش أشمن واحد هو:

```carla
constexpr(runa: os == Linux) {
    const newline := "one byte";
    using Handle = int32;
}
constexpr(runa: os == Windows) {
    const newline := "two bytes";
    using Handle = generic_ptr;
}

-- in main
io.printf("% %\n", newline, @sizeof(Handle));
```

```output
one byte 4
```

ما كايناش `else`. كتب الشرط المعاكس، ولا، ففونكسيون، حط `return` فالبلوك واللي بقا من بعدو.

## الشروط

هما ديال Lua: ‏`==`، ‏`~=` للمختلف، `and` و `or` و `not`.

```carla
-- in main
constexpr(runa: os == Linux or os == Darwin) { io.println("a kind of Unix"); }
constexpr(runa: os ~= Windows) { io.println("not Windows"); }
constexpr(runa: not os == Windows) { io.println("the same"); }
```

```output
a kind of Unix
not Windows
the same
```

جوج حوايج خاصك تعرفهم، حيت ما كيعطيوش غلط:

- **بلا أقواس.** Runa مازال ما كتفهمهمش فالشرط: `arch == x86_64 and (os == Linux or os == Darwin)` ديما ماشي صحيح. فتحو: `arch == x86_64 and os == Linux or arch == x86_64 and os == Darwin`.
- **السمية اللي ما كايناش هي `nil`.** ‏`os == Linus` ماشي صحيحة فكاع الأجهزة، والبلوك كيختفي بلا حس.

البلوك اللي ما تختارش خاصو يكونو الأقواس ديالو مرتبين، وصافي: الكومبيلاتور ما كيقراش اللي فيه، إذن الغلط تما كيبان غير فالجهاز الآخر. بني لكاملين مرة مرة.

## شنو ما عندوش جهاز

فونكسيون فيها `@error("why")` فبلاصة الـ body ديالها كاينة غير باش تشرح راسها. اللي كيعيط ليها كياخد النص ديالك، فالسطر ديال النداء، ماشي غلط غريب ديال اللينكر:

```carla | fails
constexpr(runa: os ~= NO_OS) {
    void wifi_on = fn() @error("this machine has no radio: it is only for the ESP32");
}

-- in main
wifi_on();
```

```output
`wifi_on` can't be used here: this machine has no radio: it is only for the ESP32
```

إلا حتى واحد ما عيط ليها، ما كاين حتى غلط. بوحدها فبلوك، `constexpr(runa: os == Windows) { @error("why"); }` كتوقف البيلد ديال داك الجهاز ملي كيتجاب الفيشي.

## References
- زيد التعريفات ديالك|runa/definitions

# المستوى التحتاني {#low-level}

النداءات ديال السيستيم والعناوين ديال الفونكسيونات هما جزء من اللغة. بلا attribute ديال الكومبيلاتور وبلا libc فالوسط.

```carla
void hello = fn() { io.println("called through a fn_ref"); }
void run = fn(fn_ref callback) { fn callback(); }

-- in main
syscall! 0x1(1, "straight from the kernel\n", 25);     -- Linux x86_64 `write`
run(::hello);                                           -- `::name` is a function's address
```

```output
straight from the kernel
called through a fn_ref
```

| الكلمة | لاش كتصلح |
| --- | --- |
| `syscall! 0xNN(...)` | نداء نيشان للسيستيم، بالرقم ديال الجهاز ديالك. كيعطي `int` |
| `extern T name = fn(...);` | فونكسيون معرفة فبلاصة أخرى، بحال ف C |
| `export T name = fn(...) {...}` | كتخلي السمية الأصلية ديال الـ symbol، باش الآخرين يلينكيو |
| `reg[...]` | [register](carla/registers)، بور ديال I/O ولا عنوان ديال الميموار |
| `asm!("...")` | [تعليمات ديال البروسيسور](carla/asm)، بالـ variables ديالك فالـ registers ديالو |

## شنو كيعطي النداء

الرقم ديال النداء والـ arguments ديالو هما ديال السيستيم، ماشي ديال مكتبة ديال C. ف Linux النتيجة السالبة هي الغلط، بالعلامة مقلوبة: ما كايناش `errno`.

```carla
-- in main
let wrote := syscall! 0x1(1, "kernel\n", 7);      -- write(1, "kernel\n", 7)
let closed := syscall! 0x3(999);                   -- close(999), that isn't open
io.printf("% %\n", wrote, closed);
```

```output
kernel
7 -9
```

‎-9 هي `EBADF`، ‏"bad file descriptor". نفس النداء عندو رقم آخر فكل ماشين:

| النداء | Linux x86_64 | Linux ARM64 |
| --- | --- | --- |
| `read` | `0x0` | `0x3f` |
| `write` | `0x1` | `0x40` |
| `close` | `0x3` | `0x39` |
| `getpid` | `0x27` | `0xac` |
| `exit_group` | `0xe7` | `0x5e` |

إذن `syscall!` كتمشي ف [constexpr](carla/constexpr)، بالماشين اللي هي ليها. للفيشيات، الوقت والميموار [المكتبة الأساسية](stdlib/overview) من قبل دارتها، فكاع الأنظمة.

# الـ registers والهاردوير {#registers}

الـ register ديال شيب كيتكتب كيفما هو: بلاصة، العرض ديالو والبيتات ديالو. الكتاب ديال الشيب والكود ديالك كيخدمو بنفس الأرقام، بلا header ديال الشركة فالوسط.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    reg[io, 0x04, 8, 5..6] = 0b1;      -- DDRB, bit 5: the LED pin is an output
    reg[io, 0x05, 8, 5..6] = 0b1;      -- PORTB, bit 5: LED on
    while true { }
}
```

الأجزاء هما الصنف، السمية ولا العنوان، الحجم بالبيتات ومن بعد، ديما اختياري، شنو تقدر دير بيه، lane ولا شي بيتات.

| البلاصة | المعنى |
| --- | --- |
| `reg[reg, ax, 64]` | register عام |
| `reg[sreg, ccount, 32]` | register خاص |
| `reg[vreg, xmm0, 128]` | register ديال SIMD |
| `reg[vreg, xmm0, 128, u32, 2]` | الـ lane ‏2 ديالو، كيتشاف ك `uint32`: من `u8` ل `u128`، من `i8` ل `i128`، من `f16` ل `f64` |
| `reg[mem, 0x2000, 32]` | عنوان مربوط بالميموار |
| `reg[io, 0x25, 8]` | بور ديال I/O |
| `reg[mem, 0x2000, 32, ro]` | غير للقراية؛ حتى `wo`، غير للكتابة، و `rw` |
| `reg[io, 0x25, 8, 0..3]`, `0..=2` | غير هاد البيتات |

البلاصة كاملة هي قيمة بحال أي وحدة أخرى. البيتات كيتكتبو ب `=` وعدد binary مكتوب، وكيتقراو ب `.*` و `as`:

```carla
-- in main
reg[reg, r12, 64] = 0b1000;
reg[reg, r12, 64] += 2;
let all := reg[reg, r12, 64];
let some := reg[reg, r12, 64, 1..=3].* as int;
io.printf("% %\n", all, some);

reg[vreg, xmm9, 128, u32, 2] = 7;
let lane := reg[vreg, xmm9, 128, u32, 2];
io.printf("%\n", lane);
```

```output
10 5
7
```

## واش كاين؟

`reg_ok[...]` هو `bool` ديال وقت الكومبيلاسيون اللي كيقول واش البلاصة صالحة. `reg[...]` بوحدة ماشي صالحة هو غلط ديال الكومبيلاسيون.

```carla
-- in main
io.printf("% %\n", reg_ok[vreg, xmm0, 128, u32, 2], reg_ok[vreg, xmm0, 128, u32, 7]);
```

```output
1 0
```

## Footer
الكومبيلاتور ما كيحجزش الـ registers اللي كتسمي: بين جوج سطورة ديالك يقدر يخدم بيهم حتى هو. لـ pins، السيري، SPI و I2C بالسميات، كاينة [hal](stdlib/hal).

## References
- Registers بالخانات|carla/register-types
- الـ peripherals|carla/peripherals
- الشيبات والـ cores|morgana/microcontrollers

# Registers بالخانات {#register-types}

البيتات ديال register يقدرو يكونو عندهم سميات وأنواع. كتكتب مرة وحدة اللي كيقول الكتاب، والكومبيلاتور كيدير الإزاحات والـ masks، وكيرفض اللي ما غاديش يقبلو الهاردوير.

```carla
using Parity = enum { none, even = 2, odd };

using Control = reg[8] {
    0:     clock_edge,                                     -- one bit: a bool
    1..=2: size { five, six, seven, eight } = .eight,      -- what it has after a reset
    3:     stop { one, two },
    4..=5: parity Parity,
};

-- in main
let made := Control { parity: .odd, stop: .two };
io.printf("% % %\n", made as uint8, made.parity == .odd, made.clock_edge);
```

```output
62 1 0
```

الخانة هي البيتات ديالها، السمية ديالها و، إلا بغيتي، نوع: [enum](carla/enum)، بسمية ولا مكتوب تما، ولا عدد صحيح بلا علامة. بلا نوع، بيت واحد هو `bool` وكثر هما عدد.

النوع كيجي فبلاصة الحجم ديال [register](carla/registers):

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status = reg[8] { 1: double_speed, 5: ro can_send, 6: w1c sent, 7: ro received };
using Control = reg[8] {
    1..=2: size { five, six, seven, eight } = .eight,
    3:     stop { one, two },
    4..=5: parity { none, even = 2, odd },
};

const UCSR0A := reg[mem, 0xC0, Status];
const UCSR0C := reg[mem, 0xC2, Control];

@_start
void main = fn() {
    UCSR0C = { size: .eight, parity: .even };       -- one write: the others go to their reset
    UCSR0C = { .., stop: .two };                    -- `..`: the others stay as they are
    UCSR0C.parity = .none;                          -- only this one
    UCSR0A.double_speed = true;
    while !UCSR0A.can_send {}
    while true {}
}
```

| قبل السمية | المعنى |
| --- | --- |
| والو، ولا `rw` | كيتقرا وكيتكتب |
| `ro` | غير كيتقرا: الكتابة فيه غلط |
| `wo` | غير كيتكتب: القراية ديالو غلط، وحتى `..`، حيت حتى واحد ما كيعرف شنو كان تما |
| `w1c` | كتابة 1 كتدير شي حاجة، بحال تنقي flag، و 0 ما كتدير والو |

## الـ flags اللي ما كتنقيهمش بالغلط

باش تبدل خانة وحدة، الـ register كيتقرا، كيتبدل وكيتكتب. إلا كان flag ديال `w1c` هو 1، ملي كيرجع يتكتب غادي يتنقا، وغادي تضيعو. هنا الكتابة اللي ماشي على داك الـ flag كتحط 0 تما: `UCSR0A.double_speed = true;` ما كتقيسش `sent`، و `UCSR0A.sent = true;` كتنقيه.

الـ register اللي ما فيه والو آخر يتخلى ما كيتقراش قبل، وبيت واحد بوحدو هو `sbi` ولا `cbi` وحدة ف Arduino Uno.

## فونكسيونات ديالو

ب [extend](carla/extend)، النوع ديال register عندو فونكسيونات. `self` هو الـ register نيت، إذن اللي كيكتبو كيمشي للهاردوير، بنفس العناية ب `w1c`:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status = reg[8] { 1: double_speed, 5: ro can_send, 6: w1c sent };
const UCSR0A := reg[mem, 0xC0, Status];

extend Status {
    void wait = fn(self) { while !self.can_send {} }
    void fast = fn(self) {
        self.double_speed = true;
        self.wait();
    }
    Status after_reset = fn() { return Status { double_speed: true }; }
}

@_start
void main = fn() {
    UCSR0A.fast();
    UCSR0A = Status.after_reset();
    while true {}
}
```

`self.* = { .., double_speed: true };` كتبدل بزاف ديال الخانات فمرة وحدة. الفونكسيون بلا `self` ديال النوع: `Status.after_reset()`. أي `Status*` كيخدم بنفس الطريقة، و `&UCSR0A` كتعطي واحد.

## كوبي

`let r := UCSR0A;` هي سمية أخرى ديال الـ register: كل مرة كتخدم بيها كتقراه. `UCSR0A.*` هو اللي فيه دابا، باش تشوف بزاف ديال الخانات بقراية وحدة.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status = reg[8] { 4: ro frame_error, 5: ro can_send, 7: ro received };
const UCSR0A := reg[mem, 0xC0, Status];

@_start
void main = fn() {
    while true {
        let now := UCSR0A.*;
        if now.received && !now.frame_error {}
    }
}
```

## جرب بلا بورد

القيمة ديال النوع هي غير عدد، إذن الإزاحات تقدر تيستيهم ف PC قبل ما يكون الهاردوير:

```carla
using Motor = reg[8] {
    0:     on,
    1..=3: speed uint8,
    4..=5: mode enum { off, slow, fast },
};

-- in main
let motor := Motor { on: true, speed: 5, mode: .fast };
io.printf("% % %\n", motor as uint8, motor.speed, motor.mode as int);
motor.speed = 2;
io.printf("%\n", motor as uint8);

let read := 0b101011 as Motor;                 -- what the board said
io.printf("% %\n", read.on, read.speed);
```

```output
43 5 2
37
1 5
```

## شنو كيرفض

قيمة كبيرة على البيتات ديالها، خانة اللي ما كايناش وكتابة فاللي غير كيتقرا ما كيتكومبيلاوش:

```carla | fails
using Motor = reg[8] { 1..=2: speed uint8 };

-- in main
let motor := Motor { speed: 9 };
```

```output
9 doesn't fit in the 2 bit(s) of the field `speed`
```

العدد اللي معروف غير ملي البروغرام خدام كيتقطع على قد البيتات ديال الخانة، بلا ما يقيس اللي حداها.

## Footer
القيمة ديال كوبي، ولا ديال `Control { ... }`، هي غير عدد فالميموار: تما، `ro` و `w1c` ما كيعنيو والو، إلا إلا دزتي من بوينتور ليها. الفونكسيون كتاخد العنوان، إذن register اللي ماشي `mem` ما عندوش واحد. الكتابة ب `..` ولا فخانة وحدة ماشي عملية وحدة: إلا كان interrupt كيبدل نفس الـ register، طفي الـ interrupts من جنابها.

## References
- الـ peripherals|carla/peripherals
- Enums|carla/enum

# الـ peripherals {#peripherals}

الـ peripheral هو بزاف ديال registers من عنوان واحد. `reg` بلا حجم كتقول فين كاين كل واحد، بالبايتات من البدية.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Status  = reg[8] { 1: double_speed, 5: ro can_send, 6: w1c sent, 7: ro received };
using Control = reg[8] { 3: send, 4: receive };

using Usart = reg {
    0x0: status Status,
    0x1: control Control,
    0x4: baud uint16,
    0x6: data uint8,
};

const USART0 := reg[mem, 0xC0, Usart];

void open = fn(Usart* port, uint16 baud) {
    port.baud = baud;
    port.control = { send: true, receive: true };
}

void put = fn(Usart* port, uint8 c) {
    while !port.status.can_send {}
    port.data = c;
}

@_start
void main = fn() {
    open(USART0, 103);
    put(USART0, 65);
    while true {}
}
```

`USART0` هو `Usart*`: الفونكسيون كتاخدو بحال أي بوينتور، وكتخدم لكاع اللي من داك الصنف. اللي موراه ديما الهاردوير، إذن كل قراية وكل كتابة كتتدار، بالترتيب اللي كتبتي.

الـ register يقدر يكون عدد صحيح، نوع فيه [خانات](carla/register-types) ولا بلوك آخر، ب `ro` ولا `wo` قبل السمية ديالو. بزاف متشابهين هما ليسطة، و `step` كتقول شحال من بايت من واحد لواحد:

```carla
using Channel = reg { 0x0: control reg[32] { 0: enabled, 4: circular }, 0x4: count uint32 };
using Dma = reg { 0x0: status uint32, 0x8: channels .[Channel; 7] step 0x14 };

void start = fn(Dma* dma, uint n, uint32 count) {
    dma.channels[n].count = count;
    dma.channels[n].control.enabled = true;
}

-- in main
let dma := reg[mem, 0x40020000, Dma];      -- only its address: nothing is read here
io.printf("%\n", dma != nullptr as Dma*);
```

```output
1
```

## فونكسيونات ديالو

`extend` كتعطي فونكسيونات ل peripheral، وكاع اللي من داك النوع كيكونو عندهم:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
using Usart = reg {
    0x0: status reg[8] { 5: ro can_send },
    0x1: control reg[8] { 3: send, 4: receive },
    0x4: baud uint16,
    0x6: data uint8,
};
const USART0 := reg[mem, 0xC0, Usart];

extend Usart {
    void open = fn(self, uint16 baud) {
        self.baud = baud;
        self.control = { send: true, receive: true };
    }
    void put = fn(self, uint8 c) {
        while !self.status.can_send {}
        self.data = c;
    }
}

@_start
void main = fn() {
    USART0.open(103);
    USART0.put(65);
    while true {}
}
```

كتخدم حتى للأنواع اللي كتكتب `carla regs`: ‏`extend chip.USART0_REGS { ... }`.

## عنوان ديال وقت الخدمة

العنوان ديال `reg[mem, ...]` يقدر يكون أي عبارة. ببلوك، كيعطي البوينتور:

```carla
using Port = reg { 0x0: mode uint32, 0x14: output uint32 };

-- in main
let n := 2;
let port := reg[mem, 0x40020000 + n * 0x400, Port];     -- GPIOC of an STM32F4
io.printf("%\n", port == reg[mem, 0x40020800, Port]);
```

```output
1
```

## من الفيشي ديال الشركة

ما خاصكش تكتبهم. `carla regs` كتقرا الفيشي اللي كيوصف الشيب، SVD ‏(ARM و RISC-V و ESP32) ولا ATDF ‏(AVR)، وكتكتب الكود ديال Carla بالسميات ديال الكتاب:

```shell
carla regs --file ATmega328P.atdf --output src/chip.crl
carla regs --file STM32F103xx.svd --only USART1,GPIOA --output src/chip.crl
```

```carla file:src/main.crl | save
const chip := @import("./chip.crl");

void open = fn() {
    chip.USART0.UBRR0 = 103;
    chip.USART0.UCSR0C = { UCSZ0: 3, UPM0: .DISABLED };
    chip.USART0.UCSR0B = { TXEN0: true };
}
```

| Flag | شنو كيدير |
| --- | --- |
| `--file`, `-f` | الـ SVD ولا الـ ATDF |
| `--only`, `-n` | غير هاد الـ peripherals، بفاصلة بيناتهم |
| `--output`, `-o` | فين يتكتب. بلا بيه، الكود كيمشي للتيرمينال |

## Footer
الكود مزيان قد الفيشي. بزاف منهم، بحال ديال ST، ما كيقولوش أشمن flags كيتنقاو بالكتابة: شوف الكتاب وزيد `w1c`. ل AVR، ‏`carla regs` من قبل كتعرف الـ flags ديال ATmega الكلاسيكيين.

## References
- Registers بالخانات|carla/register-types
- الشيبات والـ cores|morgana/microcontrollers

# Assembly وسط الكود {#asm}

للتعليمة اللي ما عندهاش اللغة. `asm!` كتاخد النص، ومن بعد الـ operands اللي كيقولو أشمن قيم ديالك كيدخلو وكيخرجو، وفأشمن registers. الكومبيلاتور كيخبي وكيرجع من جنابها اللي محتاج الباقي ديال الفونكسيون ديالك.

```carla
int ones = fn(ulong x) {
    asm!("popcnt {0}, {1}", out(reg) int, in(reg) x)      -- a type in `out`: it's the value
}

-- in main
let total := 40;
asm!("add {0}, {1}", inout(reg) total, in(reg) 2);
io.printf("% %\n", total, ones(0xFF00FF));
```

```output
42 16
```

`{0}` هو أول operand، ‏`{1}` الثاني، بالترتيب اللي كتبتيهم.

| Operand | شنو كيدير |
| --- | --- |
| `in(R) value` | القيمة كاينة ف `R` ملي كيبدا النص. النص خاصو يخليها كيفما كانت: باش تبدلها كاينة `inout` |
| `out(R) place` | اللي كيخلي النص ف `R` كيمشي ل variable ولا ل `p.*` |
| `out(R) type` | نفس الشي، ولكن هو القيمة ديال `asm!`. غير واحد |
| `inout(R) place` | القيمة كتدخل، واللي كاين تما فاللخر كيخرج |
| `clobber(R, ...)` | registers أخرين اللي كيبدلهم النص. ما عندهمش رقم فالنص |

`R` هي السمية ديال register، بحال `rax` و `xmm0` و `x3` و `r24` و `a8`. ملي أي واحد كيصلح، هي `reg`، ولا `vreg` لواحد ديال floats، والكومبيلاتور كيختار واحد خاوي. الـ operand هو عدد صحيح حتى ل 64 بيت، بوينتور، `float32` ولا `float64`.

## Registers بالسمية

شي تعليمات كيختارو الـ registers ديالهم. سميهم، وحط ف `clobber` اللي كيتبدلو وما بغيتيهمش. إلا نسيتي واحد، الكومبيلاتور يقدر تكون عندو شي حاجة ديالك تما. الـ flags والميموار ديما كيتحسبو تبدلو.

```carla
ulong cycles = fn() {
    asm!("rdtsc",
         "shl rdx, 32",
         "or rax, rdx",
         out(rax) ulong, clobber(rdx))
}

-- in main
let before := cycles();
io.printf("%\n", cycles() > before);

let leaf := 0 as uint32;
let vendor := 0 as uint32;
asm!("cpuid", inout(eax) leaf, out(ebx) vendor, clobber(ecx, edx));
io.printf("%\n", vendor != 0);
```

```output
1
1
```

النصوص اللي بيناتهم فاصلة هما سطورة مفرقين، وحتى اللي فيهم `;` وسط نص واحد.

## الأحجام

الـ register فالنص عندو الحجم ديال النوع: `uint32` ف `rax` كيتكتب `eax`. الرقم من بعد `:` كيطلب واحد آخر.

```carla
-- in main
let n := 0 as ulong;
asm!("mov {0:32}, 0x1234; mov {0:8}, 0xFF", out(reg) n);
io.printf("%\n", n == 0x12FF);
```

```output
1
```

| البروسيسور | `reg` | `vreg` |
| --- | --- | --- |
| x86_64 | `{0:8}`, `{0:16}`, `{0:32}`, `{0:64}` | `{0:128}`, `{0:256}` |
| ARM64 | `{0:32}`, `{0:64}` | `{0:32}`, `{0:64}`, `{0:128}`, `{0:v}` |
| AVR | `{0:0}` و `{0:1}`...: بايت واحد ديال الـ operand، كل واحد ف الـ register ديالو | والو |
| Xtensa | غير `{0}`، حتى ل 32 بيت | والو |

## Labels

خدم ب label اللي هو غير رقم، و `b` (قبل) ولا `f` (من بعد) باش تنقز ليه. الـ label بسمية يقدر يكون غير مرة وحدة فالبروغرام. ف x86_64، بعد من `0:` و `1:` فالنقزة، حيت `0b` و `1b` يقدرو يتقراو كأعداد binary.

```carla
-- in main
let sum := 0;
let turns := 100;
asm!("2: add {0}, {1}; dec {1}; jnz 2b", inout(reg) sum, inout(reg) turns);
io.printf("%\n", sum);
```

```output
5050
```

## نص واحد لكل بروسيسور

النص ديال بروسيسور واحد: الكتابة ديال Intel ف x86_64، واللي كيقبل الـ assembler فالآخرين. القوس ديال النص كيتكتب جوج مرات، `{{`. ف Arduino Uno:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    let n := 1000 as uint16;
    asm!("swap {0:0}; com {0:1}", inout(reg) n);     -- its two bytes
    asm!("sbi 0x04, 5; sbi 0x05, 5");                -- no operands: the LED
    while true { }
}
```

لمكتبة كتخدم فبزاف، ختار ب [constexpr](carla/constexpr).

## Footer
الـ registers ديال الـ stack وديال الـ frame ‏(`rsp` و `rbp` ف x86_64) ما يقدروش يكونو operands. تعليمة ولا register غالط هو غلط ديال الـ assembler ولا ديال Morgana، اللي ما كتبينش السطر ديال الفيشي ديالك.

## References
- الـ registers والهاردوير|carla/registers
- شنو كتدير منو Morgana|morgana/asm

# Volatile {#volatile}

للميموار اللي كتتبدل بلا الكود ديالك: register ديال الهاردوير، ولا variable اللي كيكتب فيه interrupt. بلا `volatile!` الكومبيلاتور يقدر يقراه مرة وحدة ويخلي القيمة ديما.

```carla
void wait_ready = fn(uint8* status) volatile! {
    while status.* == 0 {}                -- read again in each turn
}

int read_twice = fn(int* sensor) {
    let first := 0;
    let second := 0;
    volatile! {                            -- or only a piece of the function
        first = sensor.*;
        second = sensor.*;
    }
    first + second
}

-- in main
let status := 1 as uint8;
wait_ready(&status);
let sensor := 21;
io.printf("%\n", read_twice(&sensor));
```

```output
42
```

كل قراية وكل كتابة من بوينتور كتتدار، مرة وحدة، وبالترتيب اللي كتبتيها. الـ variable ديال الفونكسيون كيتحسب ملي كتاخد العنوان ديالو ب `&`.

كتجي من بعد الباراميطرات، وتقدر تكون مع [nopanic!](carla/panic): ‏`fn() volatile! nopanic! { ... }`، ومع [unsafe!](carla/if). الفونكسيونات اللي كتعيط ليهم ماشي volatile، إلا إلا قالوها.

## واش محتاجها؟

| الحالة | خدم ب |
| --- | --- |
| Register بنوع، بحال `UCSR0A.can_send` | والو: ديما كيتقرا وكيتكتب |
| `reg[mem, ...]` ولا `reg[io, ...]` | والو |
| بوينتور لعنوان ديال الهاردوير، بحال `0x40020014 as uint32*` | `volatile!` |
| Variable اللي كيبدلو interrupt | `volatile!`، والـ interrupts طافيين من جناب اللي فيه كثر من بايت ف Uno |
| Variable ديال جوج threads | [الذري](carla/atomics) ولا mutex |

لوب خاوية اللي كتتسنى هي فين كيبان: بلا `volatile!`، ‏`while ready.* == 0 {}` تقدر تقرا مرة وحدة وعمرها ما تسالي.

## Footer
هادشي ما كيقول والو على threads ولا cores أخرين: البروسيسور باقي يقدر يوريهم الكتابات بترتيب آخر. لهادشي كاين [الذري](carla/atomics).

## References
- الـ registers والهاردوير|carla/registers

# الذري {#atomics}

العدد اللي كيبدلوه جوج threads فنفس الوقت كيضيع تبديلات، حيت `n += 1` هي قراية، جمع وكتابة. `atomic!` هي عملية وحدة اللي حتى واحد ما كيشوفها فالنص.

```carla
..@import("threads");

void work = fn(int* n) {
    let i := 0;
    while i < 100000 { _ = atomic! add(n, 1); i++; }
}

-- in main
let total := 0;
let a := thread.start(::work, &total);
let b := thread.start(::work, &total);
a.join();
b.join();
io.printf("%\n", total);
```

```output
200000
```

| العملية | شنو كتدير |
| --- | --- |
| `atomic! load(p)` | كتقرا |
| `atomic! store(p, v)` | كتكتب. ما كترجع والو |
| `atomic! swap(p, v)` | كتكتب، وكتعطي اللي كان تما |
| `atomic! add(p, v)`, `sub`, `and`, `or`, `xor` | كتبدل، وكتعطي اللي كان تما **قبل** |
| `atomic! cas(p, old, new)` | كتكتب `new` غير إلا كان تما `old`. دارتها ملي اللي كتعطي كيساوي `old` |
| `atomic! fence()` | كترتب القرايات والكتابات اللي دايرين بيها |
| `atomic! pause()` | كتقول للبروسيسور بلي هاد اللوب غير كتتسنى |

`p` كيشير لعدد صحيح حتى ل 64 بيت، ولا لبوينتور آخر. فين البروسيسور عندو تعليمة ليها، هي كلشي اللي كاين: `lock xadd` ف x86_64، ‏`ldadd` ف ARM64.

`cas` كتدير أي عملية أخرى. هادي كتخلي أكبر عدد:

```carla
void biggest = fn(int* p, int v) {
    let was := atomic! load(p);
    while v > was {
        let now := atomic! cas(p, was, v);
        if now == was { return; }          -- it was us
        was = now;                          -- somebody else changed it: look again
    }
}

-- in main
let top := 5;
biggest(&top, 9);
biggest(&top, 7);
io.printf("%\n", top);
```

```output
9
```

## الترتيب ديال الميموار

البروسيسور يقدر يخلي cores أخرين يشوفو الكتابات ديالك بترتيب آخر. الـ argument اللخر كيقول شحال كتقبل من هادشي. بلا بيه كتاخد `.seq_cst`، أقوى واحد، اللي ديما صحيح:

| الترتيب | شنو كيضمن |
| --- | --- |
| `.monotonic` | غير هاد العدد آمن. للكونطورات اللي حتى واحد ما كيتسناهم. ماشي ف `fence` |
| `.acquire` | اللي كيجي من بعدو كيبقى من بعد. باش تقرا flag، ولا تاخد قفل. ماشي ف `store` |
| `.release` | اللي كيجي قبل منو كيبقى قبل. باش تكتب الـ flag، ولا ترجع القفل. ماشي ف `load` |
| `.acq_rel` | بجوج. ماشي ف `load` ولا `store` |
| `.seq_cst` | بجوج، وكل thread كيشوف نفس الترتيب. هو الافتراضي |

```carla
..@import("threads");
using Post = |int, int|;                       -- a value, and whether it's ready

void writer = fn(Post* p) {
    p->0.* = 42;
    atomic! store(p->1, 1, .release);          -- who sees the 1 also sees the 42
}

Post empty = fn() { return 0, 0; }

-- in main
let post := empty();
let p := &post;
let t := thread.start(::writer, p);
while atomic! load(p->1, .acquire) == 0 { atomic! pause(); }
io.printf("%\n", p->0.*);
t.join();
```

```output
42
```

الترتيب اللي ما عندوش معنى للعملية ما كيتكومبيلاش.

## شنو ما كيديرش

- **جوج مورا بعضهم ماشي وحدة.** بين `load` و `store`، ‏thread آخر يقدر يدخل. خدم ب `cas`، ولا ب `mutex` ديال [threads](stdlib/threads).
- **هو للميموار، ماشي ل registers ديال الهاردوير.** الـ timer كيبقى يحسب بين القراية والكتابة ديال `add`. ف Arduino Uno، بيت واحد ديال بور آمن (`atomic! or(port, 32);`)، حيت هو `sbi` ولا `cbi` وحدة. العمليات الأخرين كيطفيو الـ interrupts، وهادشي كيوقف interrupt ماشي الهاردوير.

## شنو كتعطي كل وحدة

كاملين، من غير `store` و `fence` و `pause`، كيعطيو اللي كان تما **قبل**:

```carla
-- in main
let n := 10;
io.printf("% ", atomic! add(&n, 5));       -- 10, and now it is 15
io.printf("% ", atomic! swap(&n, 1));      -- 15, and now it is 1
io.printf("% ", atomic! cas(&n, 1, 9));    -- 1: it was equal, so now it is 9
io.printf("% ", atomic! cas(&n, 1, 7));    -- 9: it wasn't, so nothing changed
io.printf("%\n", atomic! load(&n));

let flags := 0b0001;
let was := atomic! or(&flags, 0b0100);     -- turns a bit on, and says if it was
io.printf("% %\n", was, flags);
```

```output
10 15 1 9 9
1 5
```

إلا محتاج القيمة الجديدة ديال `add`، جمع مرة أخرى: `atomic! add(&n, 1) + 1`. القراية ديال `n` من بعدها هي عملية أخرى، وشي واحد يقدر يكون داز تما فالوسط.

## Footer
ف Uno، ‏`cas` كتوصل ل 32 بيت، وف ESP32 كل عملية هي ديال 32 بيت. ملي النتيجة ما كتهمش، `atomic! add(n, 1);` بوحدها كافية.

## References
- Threads، القفولة والقنوات|stdlib/threads
- شنو كتدير منو Morgana|morgana/atomics

# الأجهزة {#targets}

كومبيلاتور واحد كيكفي لبيسي، تيليفون وشيب فيه 2 KiB ديال الرام. كتبدل flag، ماشي الأدوات اللي فراسك.

```shell | run
carla build                                   # this machine
carla build -t aarch64-darwin                 # macOS, from Linux too
carla build -t llvm --larch:stm32f405         # a whole firmware: .elf, .bin and .hex
carla build -t llvm --larch:riscv64-linux     # cross compiling through LLVM
carla build -t llvm --larch:armv7em+fp -o static-archive   # any Cortex-M4F, to link with your startup
```

| الجهاز | الماشين | شنو محتاج |
| --- | --- | --- |
| `x86_64-linux` | PC | `as`, `ld` |
| `x86_64-windows` | PC | MinGW-w64 |
| `aarch64-linux` | سيرفورات وبوردات ARM64 | GNU binutils ديال AArch64 |
| `aarch64-android` | التيليفونات | Android NDK، ولا Termux فالتيليفون |
| `aarch64-windows` | Windows على ARM | llvm-mingw |
| `aarch64-darwin` | Apple Silicon | clang و `ld64.lld`، ولا Xcode |
| `avr_atmega328p` | ATmega328P (`-M arduino`) | `avr-gcc` |
| `xtensa_lx6` | ESP32 | ESP-IDF |
| `xtensa_lx7` | ESP32-S3 (`-M esp32s3`) | ESP-IDF |
| `wasm64-web` | [نافيگاتور](carla/web)، ولا Node | والو |
| `llvm --larch:<chip>` | `stm32f103`, `stm32f205`, `stm32f405`, `esp32c3` | LLVM؛ ‏ESP-IDF ل C3 |
| `llvm --larch:<core>` | أي Cortex-M، أي RV32 | LLVM والـ startup ديال الشيب ديالك |

فالشيبات STM32 ‏`write()` كتمشي ل USART1 و `alloc()` كتاخد من الرام الخاوية، إذن hello world ديال هاد الصفحة كيتطبع حتى تما.

## ختار الماشين

- **PC ولا سيرفور** محتاج غير الجهاز. ديال هاد الماشين هو `auto`، وباش تكومبيلي لماشين أخرى محتاج الأدوات ديال العمود اللخر اللي الفوق.
- **بورد عندو الجهاز ديالو** كياخد حتى `-M`، السمية ديال البورد: كتقرر الميموار، البدية وشنو كتدير `write`.
- **أي شيب آخر** كيدوز من LLVM، بالسمية ديال الشيب، إلا كانت Carla كتعرف البورد ديالو، ولا ديال الـ core ديالو. بالـ core بوحدو كتاخد مكتبة تلينكيها مع الـ startup ديال الشركة.

`int` كيتبدل مع الماشين، وحتى المكتبات اللي عندهم معنى فيها. الـ threads والفيشيات ديال سيستيم؛ `hal` ديال بورد. الفونكسيون اللي ماشي لجهاز كتقولها [ملي كتعيط ليها](carla/constexpr).

باش تبني لبزاف ديال الماشينات فمرة وحدة، حطهم ف [artifacts](carla/build) ديال `target.eva`.

## References
- الـ cores والشيبات|morgana/microcontrollers

# الويب {#web}

البروغرام ديال Carla كيخدم حتى فالنافيگاتور. الباكاند ديال Morgana، إذن ما كاين والو تإنسطاليه: لا LLVM لا Emscripten.

```shell
carla build -t wasm64-web
```

النتيجة كاينة ف `target/wasm64-web/native-bin/`:

| الفيشي | شنو هو |
| --- | --- |
| `index.html` | صفحة فيها كلشي لداخل. حلها بجوج كليكات، ولا حطها فأي سيرفور |
| `program.wasm` | غير البروغرام |
| `carla.js` | اللي كيطلب البروغرام من النافيگاتور، للي كيكتب صفحة ديالو |

`print` كتكتب فالصفحة وف الـ console ديال النافيگاتور. ب [carla-ui](https://github.com/devlucasfs/carla-ui) البروغرام عندو فينيطرات وبوطونات، اللي هما عناصر ديال الصفحة: هاد السيت هو واحد من هاد البروغرامات.

## ف Node

نفس البروغرام كيخدم بلا نافيگاتور، بالـ arguments وكود الخروج ديالو. مزيان للتيستات:

```shell
node target/wasm64-web/native-bin/carla.js target/wasm64-web/native-bin/program.wasm
```

## شنو كيتبدل تما

- **البوينتورات و `int` فيهم 64 بيت**، بحال ف PC. النافيگاتور محتاج `memory64` ديال WebAssembly.
- **الفيشيات** كيتخباو ف `localStorage` ديال الصفحة، اللي صغير، وف Node هما ديال الديسك.
- **ما كاينش threads**، وحتى واحد ما يقدر ينعس: `sleep` كتتسنى بلا ما تدير والو، والصفحة كتوقف معاها.
- **`syscall!` و `asm!`** ما كاينينش تما، حيت ما كاين لا سيستيم لا بروسيسور لتحت.

للي هو غير ديال الويب:

```carla
int cores = fn() {
    constexpr(runa: arch == "wasm64") { return 1; }
    8
}

-- in main
io.printf("%\n", cores());
```

```output
8
```

## References
- الأجهزة|carla/targets
- كود لكل جهاز|carla/constexpr

# صيفطو لبورد {#upload}

`carla upload` كتلقى اللي تبنى، البورد وأداة عندك، وكتكتب البروغرام. ملي ما تقدرش تختار، كتوقف وكتقول شنو ناقص.

```shell
carla build -t avr_atmega328p -M arduino        # Arduino Uno
carla build -t xtensa_lx6                       # ESP32
carla build -t llvm --larch:stm32f103           # STM32F103
carla upload
```

| كتقول بلي | دير هادشي |
| --- | --- |
| كاينين بروغرامات ديال كثر من ميكروكونطرولور | ختار واحد: `carla upload -t avr_atmega328p` |
| كاين كثر من بور سيري | ختار واحد: `carla upload -d /dev/ttyUSB0` |
| ما تقدرش تحل البور | زيد اليوزر ديالك للگروب ديال البورات السيري. الرسالة فيها الكوموند |
| ما كاين حتى بروغرام اللي كيكتب فالشيب منسطالي | إنسطالي واحد من اللي فالرسالة |

`carla upload --list` كتبين الأدوات ديال كل شيب والبورات السيري.

## الأداة

Carla ما كتكتبش فالشيب بوحدها: كتعيط لبروغرام اللي كيعرف كيفاش. كتجربهم بهاد الترتيب، وكتخدم بأول واحد منسطالي:

| الشيب | الأدوات |
| --- | --- |
| AVR | `avrdude` |
| ESP32 | `esptool`, `espflash` |
| STM32 | `probe-rs`, `openocd`, `pyocd`, `st-flash`, `dfu-util`, `stm32flash` |
| أي واحد آخر | `probe-rs`, `openocd`, `pyocd` |

```shell
carla upload --tool openocd --programmer cmsis-dap
carla upload --programmer usbasp                # an AVR without its bootloader
```

| Flag | لاش كيصلح |
| --- | --- |
| `-t`, `--target` | أشمن واحد من `target/`، ملي كاين كثر من واحد |
| `-T`, `--tool` | شكون اللي يكتبو: واحد من الطابلو، `copy`، ولا واحد من Sake ديالك |
| `-p`, `--programmer` | الـ probe: ‏`usbasp`, `stlink`, `cmsis-dap`, `jlink`... |
| `-d`, `--device` | البور السيري. بلا بيه، الوحيد اللي كاين |
| `-b`, `--baudrate` | السرعة ديال البور السيري |
| `-m`, `--mcu` | الشيب، بالسمية اللي كتعطيه الشركة |
| `-f`, `--file` | بروغرام اللي ما تبناش هنا. محتاج `-m` |
| `-l`, `--list` | الأدوات والبورات |

## شيب اللي ما كتبنيش ليه Carla

`--file` كتكتب بروغرام اللي تلينكا فبلاصة أخرى. أي سمية ديال شيب مزيانة، إلا كانت الأداة كتعرفها:

```shell
carla upload -m stm32g431cb --file firmware.elf
carla upload -m rp2040 --file firmware.elf
```

## الأداة ديالك

كتمشي ف [Sake](sake/overview) ديال المشروع، ف الـ namespace ‏`flash`. بالسمية ديال الشيب كتخدم بوحدها، وبأي سمية أخرى عيط ليها ب `--tool`:

```sake
flash::rp2040 {
    dependencies { }
    runner upload { `picotool load {elf} || touch {failed}` }
}
```

Carla كتعمر `{elf}` و `{hex}` و `{bin}` و `{device}` و `{baudrate}` و `{chip}`. خلي `|| touch {failed}`: هكا كتعرف Carla بلي الكوموند فشلات.

## References
- الأجهزة|carla/targets
- الـ pins، السيري والباقي|stdlib/hal

# المشاريع والـ packages {#projects}

المشروع هو أربعة ديال الفيشيات مقروئين، والـ package هو repository ديال Git. ما كاينش registry تدخل ليه وما كاين حتى قيد على كيفاش ترتب الباقي.

```text
workspace/
├── src/main.crl          entry file
├── core/constexpr.lua    compile-time definitions
├── target.eva            entry file, targets, precompiler
├── Sake                  build operations
└── target/               generated files
```

| الكوموند | الوصف |
| --- | --- |
| `carla init` | كترد الدوسي اللي نتا فيه مشروع ديال Carla |
| `carla build` | كتكومبيلي، ب [هاد الـ flags](carla/build) |
| `carla upload` | [كتصيفط البروغرام لبورد](carla/upload) |
| `carla pkg` | [Packages](carla/packages): ‏`-i author@lib` كتإنسطالي، `-u author@lib` كتحدث، `-g` كتخدم بالطريق العامة |
| `carla regs` | الـ registers ديال شيب، من الفيشي ديال الشركة: [peripherals](carla/peripherals) |
| `carla lsp` | الـ language server، لـ [editors](carla/editors) |
| `carla version`, `carla help` | النسخة؛ كل كوموند بالـ flags ديالها |

## كثر من فيشي واحد

`main` ف `target.eva` كتقول فين كيبدا البروغرام، والباقي كيجي ب [imports](carla/imports): ما كايناش ليسطة ديال الفيشيات تبقا تتبعها. طريقة معتادة باش ترتبهم:

```text
src/
├── main.crl          reads the options and calls the rest
├── game/
│   ├── board.crl     the types, and their extend
│   └── rules.crl     ..@import("./board.crl");
└── screen.crl        ..@import("./game/board.crl");
```

النوع اللي كيخدمو بيه جوج فيشيات كيمشي ففيشي ديالو، اللي بجوجهم كيجيبوه.

## بروغرامات ديال نفس المشروع

`-m` كتبدل الفيشي الرئيسي ل بيلد واحد، إذن دوسي ديال الأدوات ولا ديال التيستات يقدر يعيش حدا البروغرام: `carla build -m tests/board.crl`. كاملين كيمشيو لنفس البلاصة ف `target/`، إذن كوبي ولا خدم واحد قبل ما تبني اللي من بعدو.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# الخرجات ديال البيلد {#build}

بيلد واحد يقدر يعطي البروغرام، مكتبة ل C وواحد لكل ماشين كتدعمها. الليسطة ساكنة ف `target.eva`، إذن كل واحد كيكلوني المشروع كياخد نفس الفيشيات.

```eva file:target.eva
@target
main: "src/main.crl"
constexpr: "core/constexpr.lua"
artifacts: [
    "auto",
    {
        target: "aarch64-linux"
        outputs: [ "static-archive", "shared-object" ]
        libs: [ "shared:m" ]
    }
]
```

الـ artifact هو السمية ديال جهاز، ولا map بهاد الخانات:

| الخانة | المعنى | الافتراضي |
| --- | --- | --- |
| `target` | [جهاز](carla/targets)، ولا `"auto"` لهاد الماشين | ضروري |
| `outputs` | `native-bin`, `static-archive`, `shared-object` | `[ "native-bin" ]` |
| `libs` | المكتبات اللي يتلينكاو، ك `"shared:name"` ولا `"static:name"` | والو |

كل نتيجة كتمشي للدوسي ديالها: `target/<target>/<output>/`.

## Flags

الـ flags كيغلبو الفيشي، ل بيلد واحد:

| Flag ديال `carla build` | لاش كيصلح |
| --- | --- |
| `-t`, `--target` | الجهاز |
| `-M`, `--mcu` | البورد، بحال `arduino` ولا `esp32` |
| `-m`, `--main` | الفيشي ديال البدية |
| `-C`, `--constexpr` | الفيشي ديال Lua بالتعريفات ديال `constexpr` |
| `-o`, `--output-format` | الخرجات، مفرقين بالفاصلات |
| `-l`, `--libs` | المكتبات، بحال `shared:m,static:foo` |

الـ flags ديال `carla upload` كاينين ف [الصفحة ديالها](carla/upload).

## Tricks

الـ trick هو flag للكومبيلاتور كامل، ماشي لكوموند وحدة:

| Trick | لاش كيصلح |
| --- | --- |
| `--platform:<name>` | القيم الافتراضية ديال الـ flags كيجيو من `@<name>` ديال `target.eva`، ماشي من `@target` |
| `--larch:<machine>` | الماشين ديال `-t llvm`: ‏`x86_64-linux`, `riscv64-linux`، ‏core ولا شيب |
| `--libc` | مع `-t llvm` ف Linux، كيلينكي glibc ديال داك الماشين. فالعادة ما كاينش libc |

## مكتبة ل C

ب `static-archive` ولا `shared-object`، المشروع كيعطي مكتبة. غير الفونكسيونات اللي عندهم [export](carla/unfold) عندهم سمية اللي تقدر تلقاها C:

```carla file:src/main.crl | save
export int32 add_numbers = fn(int32 a, int32 b) { a + b }
```

```shell
carla build -o static-archive,shared-object
```

من جهة C، كتب نفس الأنواع ف header: ‏`int32_t add_numbers(int32_t, int32_t);`.

المكتبة ما فيها لا `main` لا `@_start`.

## References
- target.eva|eva/project-files
- الـ cores والشيبات|morgana/microcontrollers

# نشر package {#packages}

الـ package هو repository اللي فيه header. اللي كيإنسطاليه كيكتب سطر واحد، وبالمكتبات مبنيين من قبل، والو ما كيتكومبيلا تما.

```shell
carla pkg -i author@lib        # into the project
carla pkg -i author@lib -g     # for all the projects
carla pkg -u author@lib        # update
```

الفيشيات ديال الـ repository:

- `include.h.crl`، فالجذر، ف `lib-binaries` ولا ف `src`، هو الـ header: فونكسيونات `extern` وأنواع. كيتإنسطالا ك `<repository>.h.crl`.
- `lib-binaries/`، إلا كان، فيه المكتبات واجدين، بحال `libfoo-x86_64-linux.so` و `libfoo-x86_64-windows.dll`. ديال الماشين كتتإنسطالا ك `libfoo.so`، مع ديال نفس المعمارية للأنظمة الأخرين.
- بلا داك الدوسي، Carla كتبني المشروع ديال الـ repository وكتاخد المكتبات اللي كيخرجو، إذن `target.eva` ديالو محتاج `shared-object` ف `outputs`.

| | المكتبات كيمشيو ل | الـ header كيمشي ل | Import |
| --- | --- | --- | --- |
| فالمشروع | `./libs` | `./libs` | `@import("./../libs/foo.h.crl")`، من `src` |
| ب `-g` | `~/.carla/shared` | `~/.carla/libs` | `@import("foo.h")` |

من بعد زيد `"shared:foo"` ل `libs` ديال [artifact](carla/build). الـ packages كيجيو من GitHub، و `-p` كتختار مزود آخر.

## قبل اللول

- **الـ header هو الـ package.** اللي كيإنسطاليه كيقرا `include.h.crl` قبل أي حاجة أخرى: بداه بتعليق كيقول شنو كيدير ومثال صغير.
- **عطي للسميات ديالك بدية ديالهم**، بحال `ui_` ولا `http_`. الـ header كيدخل نيشان لفيشي ديال شي واحد، حدا السميات ديالو.
- **غير `export` كيخرج من مكتبة.** الفونكسيون بلا بيها ما كيلقاهاش اللي كيلينكيها.
- **قول الأنظمة** اللي عندهم فيشي ف `lib-binaries`. فين كيكون ناقص، `carla pkg` كتقول بلي الـ package ماشي لداك الماشين.

للويب، `<repository>-web.js` ف `lib-binaries` كيتإنسطالا ك `<repository>.js`، وكيدخل للصفحة ديال اللي كيخدم بالـ package. المكتبة اللي كتتحل غير من بعد هي `lib<repository>-<part>-<target>`.

# Editors {#editors}

الـ editor كيسول الكومبيلاتور نيت، إذن الغلط اللي كتشوف ملي كتكتب هو اللي كانت غادي تعطي `carla build`، والنوع اللي كيبان هو الحقيقي.

```shell
carla lsp      # started by the editor, not by you
```

هو language server: أغلاط ملي كتكتب، إكمال، معلومات ملي تدوز بالماوس، signatures، سير للتعريف، المراجع، symbols، الأنواع ديال الـ variables و formatter. كيقرا النص اللي مازال ما تسجلش.

## Zed

الـ extension ‏[Carla](https://github.com/devlucasfs/carla-zed) فيها الألوان ديال Carla و Eva و Sake والـ language server، ف package واحد. كتخدم ب `carla` ديال `PATH`، ولا باللي ف `~/.carla/bin`. لواحد آخر، فالإعدادات:

```json
{ "lsp": { "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } } } }
```

## Editors أخرين

أي editor فيه LSP يقدر يخدم `carla lsp` للفيشيات `.crl`. فدوسي فيه `target.eva` البروغرام كيبدا من `main` ديالو؛ الفيشي اللي ما كيجيبوش `main` كيتشاف بوحدو. `constexpr` كتتحسب للماشين اللي فيها الـ editor.

## الـ formatter

كيرتب الفراغات والبدية ديال السطورة، كيخلي فالأكثر سطر خاوي واحد وكيقاد الملاحظات والتعليقات اللي مجموعين. الطوبل اللي فيه ملاحظات كياخد عضو واحد فكل سطر. فالباقي، فين كيتقسم السطر والعواميد اللي قاديتي كيبقاو كيفما كتبتيهم. طالما قوس، نص ولا ملاحظة محلولين ما كيبدل والو.

## شنو كيدير الـ language server

من غير الأغلاط: `rename` كتبدل سمية فكاع الفيشيات، ولا فحتى واحد إلا كانت وحدة من الاستعمالات ما كتتفهمش؛ الاستعمالات ديال السمية اللي تحت الـ cursor كيشعلو؛ والألوان كيجيو من شنو هي كل سمية، إذن نوع و variable عمرهم ما كيبانو بحال بحال.

# الحدود المعروفة {#known-limitations}

حسن تقرا هادو هنا من أنك تلقاهم فنص الليل. هما نقايص ديال alpha، ماشي قرارات ديال التصميم.

- **الميطود** ما يقدروش يكونو عندهم باراميطرات ديال النوع. [الفونكسيون](carla/generics) تقدر.
- **الـ arrays وسط الطوبلات** يقدرو يتقاسو، ولكن ما يتبناوش. `@json(text, ptr)` تقدر تعمر واحد اللي فميموار محجوزة.
- **`@field(&p, ...)`** كتخدم غير لأول عضو. خلي البوينتور ف variable قبل.
- **أنواع ديال طوبل مكتوبين نيشان ف builtin**، بحال ف `@sizeof(|int, byte|)`، كيتقسمو فالفاصلة. عطي سمية للنوع ب `using`.
- **البيتات ديال register** ‏(`reg[mem, 0x2000, 32, 0..3]`) كيتكتبو غير ب `=` وعدد binary مكتوب، وكيتقراو ب `.*`. النوع اللي فيه [خانات](carla/register-types) كيقبل أي قيمة.
- **بيت واحد من بوينتور**، بحال ففونكسيون فيها `self`، هو قراية وكتابة، ماشي تعليمة وحدة. `PORTB.led = true;`، بالسمية، هي `sbi` وحدة ف Arduino Uno.
- **`half` و `float16`**، بحال `short` و `int16`، هما سميات مختلفين: باش تمشي من وحدة لوحدة خاصك `as`.
- **الفيشيات اللي كيجيبو بعضهم** خاصهم يديروها ب `..@import`، ماشي بسمية.
- **الفاصلة العائمة** خدامة ف x86_64 ومن LLVM، ماشي ف AVR ولا Xtensa. ‏`float16` محتاج بروسيسور فيه F16C.
- **الأعداد ديال كثر من 64 بيت** ما يقدروش يكونو arguments ديال فونكسيون ديال C. ف Windows مازال ما تيستاوش.
- **`nopanic!`** كتعطي صفر من بعد panic، بلا ما تقول بلي كان واحد. رجع `|T, bool|` ملي هادشي مهم.
- **`atomic!` ف register ديال الهاردوير** كتتكومبيلا، ولكن آمنة غير كيفما موصوف ف [الذري](carla/atomics).
- **`asm!`** كتمشي غير وسط فونكسيون، الـ operands ديالها فيهم حتى ل 64 بيت (32 ف ESP32)، والـ argument ديال الفونكسيون ما يقدرش يكون `out`: كوبيه ف `let` قبل.
- **السميات العامين المعتادين** بحال `c` و `i` و `total` يقدرو يتصادمو مع variables محليين ديال المكتبة الأساسية: الغلط كيشير لفيشي ديال `~/.carla/libs`.

- **الـ arguments ديال فونكسيون عادية** كيتشافو بكيفاش كتخليهم الماشين، ماشي بالسميات ديالهم. ‏`float64` فبلاصة `int` هو غلط، و `Id` فبلاصة `Price`، ‏`int32` فبلاصة `int`، ولا حتى نص فبلاصة `int` كيدخلو. العطا، `return` و[السمية المشاركة](carla/overloads) كيشوفو النوع بالضبط.
- **`break` و `continue`** كينقزو الـ `defer` ديال الدورة اللي كيساليو. `return` كتخدمهم: شوف [defer](carla/defer).
- **الفونكسيون اللي كتسالي بلا قيمة** كتعطي صفر، وما كاين حتى تنبيه.
- **الأقواس ف `constexpr`** كيردو الشرط ماشي صحيح: شوف [الأجهزة وقت الكومبيلاسيون](carla/constexpr).
- **الفونكسيون بسمية مشاركة اللي كتعيط ليها فوق التصريح ديالها**، فنفس الفيشي، تقدر تسالي ب `Function ... not found`. حطها قبل.

# قرا غلط {#errors}

الغلط ديال الكومبيلاتور كيبين البلاصة، ومن بعد شنو بان لكل جزء منو على داك السطر. غير واحد من هاد الأسباب هو ديالك، وهو اللي كيهضر على السميات والأنواع ديالك.

```text
[Carla FAIL]: error: unknown pattern
 --> src/main.crl:6:5
  |
5 | int main = fn() {
6 |     io.printf("%\n", 5 / 0);
  |     ^^ token: Identifier("io")
  |
  = all parsers tried:
    └─ Every declaration starts with a type. (Unknown type: io.printf) - (By. Declaration parser)
    └─ Unknown type: io.printf - (By. Type parser)
    └─ compile-time division by zero - (By. Expressions parser)
```

هاد السطر كان يقدر يكون تصريح، نوع ولا عبارة، وكل parser كيقول علاش ماشي ديالو. `Unknown type` و `Every declaration starts with a type` كيبانو تقريبا فكل غلط: نقزهم. اللخر هو اللي وقع.

السهم كاين فالبدية ديال التعليمة، ماشي فالبلاصة بالضبط، إذن فسطر طويل شوف فيه كامل.

## اللي كيجيو كثر

| كيقول | شنو كيكون فالغالب |
| --- | --- |
| `Expected ; or , after an expression, found ...` | `;` ديال السطر اللي **قبل** ناقصة |
| `Unclosed block(s) detected at end of input` | `{` ولا `(` ولا `[` اللي عمرها ما تسدات. الـ formatter ديال الـ editor كيبين فين كيتلف الترتيب |
| `unknown symbol: 'x'` | سمية مكتوبة بطريقة أخرى، `@import` ناقصة، ولا ثابت ديال فيشي آخر بلا `our` |
| `x is already known` | `let` بسمية اللي كاينة ف هاد البلوك ولا دايرة بيه |
| `mismatched types in Add: ...` | جوج أنواع فعملية وحدة: حط `as` فواحد فيهم |
| `can't assign a ... to ...`, `You defined ... as a ... but was found ...` | القيمة عندها نوع آخر |
| `You can't return a ..., because the expected type is ...` | العبارة اللخرة، ولا `return`. ‏`void` تما غالبا هي `;` زايدة |
| `-> needs a pointer to a tuple` | الـ variable هو الطوبل: خدم ب `let p := &x;` و `p->0.*` |
| `cannot take a reference to a temporary value` | عيط ليها ب `::` فبلاصة النقطة |
| `has no extended function` | الميطود ماشي ديال هاد النوع، ولا الفيشي اللي فيه `extend` ما تجابش |
| `Syntax error: 'x' is not an allocation` | باراميطر تعطاتو قيمة. كوبيه ف `let` |
| `Norn: ...` | ماكرو، `@for` ولا `@match`، قبل الكومبيلاتور |

## بلا سطر

`Comptime error when build` كيجي من Morgana، من الـ assembler ولا من اللينكر. السميات هما ديال الكود اللي خرج، ولكن آخر الرسالة كيعاون:

| كيقول | شنو كيكون فالغالب |
| --- | --- |
| `unknown name '...' in main` | variable برا الفونكسيونات، اللي ما كاينش ف Carla |
| `Was expected 1 arguments, but was received 2` | نداء بعدد غالط ديال الـ arguments |
| `undefined reference to ...` | `extern` اللي المكتبة ديالها ما كايناش ف `libs` ديال [artifact](carla/build) |

ملي والو ما عندو معنى، حيد النص ديال الفونكسيون وبني مرة أخرى. الغلط اللي كيشير لفيشي ديال `~/.carla/libs` تقريبا ديما هو سمية ديالك اللي كتساوي وحدة من تما.

## ملي كيخدم وكيوقف

| البروغرام كيسالي ب | شنو كان |
| --- | --- |
| الكود 101، و `panic at file:line` | [panic](carla/panic) |
| `Segmentation fault`، كود 139 ف shell | قراية ولا كتابة من `nil`، ولا برا اللي ديالك |
| `Floating point exception`، كود 136 | عدد صحيح مقسوم على صفر |

## References
- شنو مازال ماشي واجد|carla/known-limitations
- الـ editors كيبينو هادو ملي كتكتب|carla/editors

# كاع الكلمات ديال اللغة {#words}

الكلمات كاملين كيدخلو فصفحة وحدة. إلا كانت شي كلمة ما كايناش هنا، راها السمية ديال شي حاجة كتبتيها نتا ولا مكتبة.

| الكلمة | فين |
| --- | --- |
| `let`, `var`, `const`, `mut` | [الـ variables والثوابت](carla/variables-and-constants)؛ `mut self` ف ميطود كتقول للي كيقرا بلي كتبدل القيمة |
| `fn`, `return`, `dyn`, `varargs` | [الفونكسيونات](carla/functions)، [وحدة لكل نوع](carla/generics)، [بعدد متغير](carla/variadics) |
| `if`, `else`, `switch`, `case`, `default`, `where` | [If](carla/if), [switch](carla/switch), [concepts](carla/concepts) |
| `for`, `while`, `repeat`, `break`, `continue` | [اللوبات](carla/loops) |
| `defer` | [Defer](carla/defer) |
| `using`, `ns_using`, `as`, `sizeof` | [سميات ديال الأنواع](carla/using) |
| `extend`, `self` | [الإضافات](carla/extend)؛ `extend Concept for Type` ف [concepts](carla/concepts) |
| `concept` | [Concepts](carla/concepts) |
| `namespace`, `set_symbol!` | [Namespaces و symbols](carla/namespaces) |
| `unfold`, `extern`, `export` | [التصريحات](carla/unfold) |
| `our` | [Imports](carla/imports) |
| `constexpr`, `runa` | [الأجهزة وقت الكومبيلاسيون](carla/constexpr) |
| `reg`, `reg_ok` | [الـ registers والهاردوير](carla/registers)، [بالخانات](carla/register-types)، [peripherals](carla/peripherals) |
| `ro`, `wo`, `rw`, `w1c`, `step` | غير وسط `reg`: [الخانات](carla/register-types)، [peripherals](carla/peripherals) |
| `enum` | [Enums](carla/enum) |
| `syscall!` | [المستوى التحتاني](carla/low-level) |
| `asm!` | [Assembly وسط الكود](carla/asm) |
| `panic!`, `nopanic!` | [Panic](carla/panic) |
| `unsafe!` | [نفس السمية مرة أخرى](carla/if) |
| `volatile!` | [Volatile](carla/volatile) |
| `atomic!` | [الذري](carla/atomics) |
| `thread!` | اللي منو مصاوبة [threads](stdlib/threads) ف Linux: خدم بالمكتبة |
| `true`, `false`, `nil`, `nullptr`, `_` | [القيم المكتوبين](carla/literals)؛ `_` كتتجاهل قيمة، ولا ما كترجع والو |

| Builtin | فين |
| --- | --- |
| `@import`, `@outside`, `@pragma` | [Imports](carla/imports) |
| `@_start` | [الخطوات اللولين](carla/getting-started) |
| `@typeof`, `@typename`, `@sizeof`, `@alignof`, `@offsetof`, `@typeinfo`, `@fieldinfo`, `@fieldindex`, `@field`, `@note`, `@hasnote` | [Reflection ديال الأنواع](carla/reflection) |
| `@fieldtype`, `@elemtype`, `@fieldcount`, `@hasfield`, `@kind`, `@zero`, `@setfield`, `@getfield` | [الأنواع كقيم](carla/type-builtins) |
| `@destruct` | [الملاحظات](carla/notes) |
| `@json`, `@jsonfree` | [JSON](carla/json)، [قرا JSON](carla/json-read) |
| `@define`, `@redef`, `@undef` | [الماكرو](carla/macros) |
| `@for`, `@zip`, `@if`, `@elseif`, `@else`, `@assert`, `@embed` | [عاود وختار الكود](carla/norn-control) |
| `@match` | [كتابة ديالك](carla/match) |
| `@uncert` | [errors](stdlib/errors) |
| `@error` | [الأجهزة وقت الكومبيلاسيون](carla/constexpr) |
| `@vtable` | [فونكسيون وحدة لكل نوع](carla/generics) |
