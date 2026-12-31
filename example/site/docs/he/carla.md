# מבוא {#introduction}

Carla נותנת לכם את השליטה של C בלי החלקים הנסתרים שלה: פריסת הנתונים, הקריאות למערכת ומה שרץ בזמן ההידור, הכול כתוב בקוד המקור.

זו שפת מערכת רב-פרדיגמטית עם backend משלה, Morgana. אין LLVM להתקין, אין libc לקשר ואין runtime להפעיל: hello world הוא קובץ בינארי סטטי של כ-14 KiB.

- **מפורשת.** בלי המרות מרומזות ובלי הקצאות נסתרות בליבת השפה.
- **מילה אחת, משמעות אחת**, בכל הקשר.
- **טאפלים במקום structs**, עם התנהגות שמצורפת על ידי `extend`.
- **רפלקציה בזמן ההידור.** שמות, גדלים והערות של טיפוס הופכים לערכים רגילים בתוכנית.
- **אותו קוד מקור ל-PC ולשבב.** `constexpr` בוחר את הבלוק שכל יעד צריך.

Carla נמצאת בשלב alpha: צפו לשינויים ששוברים קוד, וקראו את [המגבלות הידועות](carla/known-limitations) לפני פרויקט רציני.

## מקוד המקור לתוכנית

כל צעד הוא כלי נפרד עם תפקיד אחד, ואפשר להסתכל על מה שעובר מאחד לבא:

| צעד | מי עושה | מה הוא עושה |
| --- | --- | --- |
| 1 | [Norn](carla/macros) | חוזר על קוד ובוחר קוד: כל מה שמתחיל ב-`@define`, `@for`, `@if` ו-`@match`. הוא רואה רק אסימונים, אף פעם לא טיפוסים |
| 2 | המהדר של Carla | קורא את הטיפוסים, בודק אותם, בוחר את הבלוקים של [constexpr](carla/constexpr) עם Runa, וכותב Morgana |
| 3 | [Morgana](morgana/introduction) | ממטבת וכותבת את האסמבלי של היעד |
| 4 | [Sake](sake/overview) | קורא לאסמבלר ולמקשר, עם הפקודות מקובץ שאפשר לקרוא |

שגיאה אומרת מי מהם עצר: `Norn:` הוא הצעד הראשון, `Carla FAIL` עם שורה מהקובץ שלכם הוא השני, ו-`Comptime error` הוא השלישי או הרביעי.

## מה אין בה

לדעת מה לא קיים חוסך חיפוש. כל אחד מאלה הוא בכוונה:

- **אין איסוף זבל.** זיכרון שביקשתם עם `alloc` הוא שלכם עד שתקראו ל-`dump`. [Defer](carla/defer) שומר את שניהם יחד.
- **אין חריגות.** שגיאה היא ערך שהפונקציה מחזירה, ו-[panic](carla/panic) הוא רק למה שלא יכול להמשיך.
- **אין closures ואין פונקציות בלי שם.** כתובת של פונקציה לא נושאת נתונים, ולכן תנו את הנתונים כארגומנט.
- **אין ירושה.** [הרחבות](carla/extend) מוסיפות פונקציות לטיפוס, ו-[concepts](carla/concepts) אומרים מה טיפוס יודע לעשות.
- **אין משתנים מחוץ לפונקציות.** מה שפונקציות רבות צריכות עובר מאחת לשנייה כמצביע, ולכן חתימה מראה את כל מה שהפונקציה יכולה לשנות.

## References
- צעדים ראשונים|carla/getting-started
- קוד המקור|https://github.com/devlucasfs/carla

# צעדים ראשונים {#getting-started}

מכלום לקובץ בינארי מקורי בארבע פקודות, ובפרויקט יש רק קבצים שאפשר לקרוא.

התקינו את Carla עם הפקודה הזאת, ב-Linux. היא מהדרת הכול מקוד המקור אל `~/.carla`, ואומרת אם חסר כלי:

```shell
bash <(curl -fsSL https://raw.githubusercontent.com/devlucasfs/carla/main/install.sh)
```

ב-Windows, השתמשו ב-[תוכנית ההתקנה](https://github.com/devlucasfs/carla-windows-installer/releases).

## הפרויקט הראשון שלכם

שלוש פקודות לוקחות אתכם מתיקייה ריקה לקובץ בינארי מקורי:

```shell | run
mkdir hello && cd hello
carla init      # creates src/main.crl, target.eva, Sake and core/constexpr.lua
carla build     # the result goes to target/
```

תוכנית שלמה:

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

`@_start` מביא את נקודת הכניסה שקוראת ל-`main`. הביטוי האחרון, `0`, הוא קוד היציאה.

## איך לקרוא את הדוגמאות

כדי להישאר קצרות, הדוגמאות האחרות משמיטות את הייבוא של `basic` ושל `stdio` (בתור `io`) ואת הפונקציה `main`: השורות שאחרי `-- in main` נכנסות לתוך `main`. הכפתור **העתקה** של הדוגמאות האלה נותן את התוכנית השלמה, מוכנה להידור.

## מה כל שורה עושה

| שורה | משמעות |
| --- | --- |
| `const io := @import("stdio");` | מביא את הספרייה `stdio` וקורא לה `io`. השם הוא בחירה שלכם |
| `@_start` | כותב את נקודת הכניסה של היעד הזה. מופיע רק פעם אחת, בקובץ הראשי |
| `int main = fn() { ... }` | פונקציה בלי פרמטרים שנותנת `int` |
| `let language := "Carla";` | משתנה, שהטיפוס שלו מגיע מהערך |
| `io.printf("... %!\n", language);` | כל `%` הוא הארגומנט הבא, מכל טיפוס: אין `%d` או `%s` לטעות בהם |
| `0` | הביטוי האחרון, בלי `;`, הוא מה שהפונקציה מחזירה |

## קוד היציאה

מה ש-`main` מחזיר הוא קוד היציאה של התוכנית, ש-shell או סקריפט קוראים. לפי המנהג, 0 אומר שהכול הלך טוב:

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

`main` תמיד נותן `int`. ‏`void main` הוא רק ללוחות, שבהם אין מי שיקרא אותו.

## הקבצים של פרויקט

| קובץ | מה הוא |
| --- | --- |
| `src/main.crl` | התוכנית שלכם. קבצים אחרים באים לצידה, עם [ייבוא](carla/imports) |
| `target.eva` | הקובץ הראשי, [היעדים](carla/targets) ו[הפלטים](carla/build) |
| `core/constexpr.lua` | השמות ש-[constexpr](carla/constexpr) מכיר, כמו `Linux` |
| `Sake` | הפקודות של הבנייה. רוב הפרויקטים לא משנים אותו אף פעם |
| `target/` | מה שהבנייה יוצרת. אפשר למחוק בבטחה |

התוכנית נמצאת ב-`target/<target>/native-bin/bin`, כמו `target/x86_64-linux/native-bin/bin`.

`carla init` כותב את הקבצים האלה בתיקייה שבה אתם נמצאים, ולכן הריצו אותו בתיקייה חדשה: בתיקייה שכבר יש בה פרויקט הוא היה כותב על הקבצים.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# משתנים וקבועים {#variables-and-constants}

`:=` מסיק את הטיפוס ו-`const` נעלם בזמן ההידור, ולכן קוד קצר לא עולה לכם דבר בזמן הריצה.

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

לקבוע אין כתובת: כל שימוש בו הוא הערך עצמו, ולכן הוא יכול להיות גם הגודל של מערך (`.[int; limit]`).

קבוע יכול גם לומר את הטיפוס שלו, `const limit: uint8 = 200;`, ולחיות בתוך פונקציה. רק קבועים הם גלובליים: לתוכנית אין משתנים מחוץ לפונקציות.

`let` ו-`var` מצהירים על אותו משתנה. ההבדל ביניהם מופיע רק ב-[binding](carla/if), ולשניהם אפשר להשים שוב. לפרמטר אי אפשר: העתיקו אותו למשתנה כדי לשנות אותו.

## בלי המרות מרומזות

ליטרל מתאים את עצמו לטיפוס שמשתמשים בו. כל דבר אחר צריך `as`, ולכן חיתוך תמיד נראה בקוד:

```carla
-- in main
let big := 300;
let small := big as ubyte;
io.printf("%\n", small);
```

```output
44
```

## איפה שם קיים

משתנה קיים מהשורה שלו עד סוף הבלוק שבו הוא נמצא. בלוק הוא כל מה שבין סוגריים מסולסלים: הגוף של `if`, של לולאה, או זוג סוגריים לבדו, שאפשר להשתמש בו כדי ששם יחיה זמן קצר.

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

בלוק פנימי רואה את השמות של החיצוני, ולא יכול להצהיר שוב על אחד מהם עם `let`. בשפות רבות ה-`x` השני היה מסתיר את הראשון, ושינוי שהתכוונתם לעשות באחד היה הולך לאחר:

```carla | fails
-- in main
let x := 1;
if x == 1 { let x := 2; io.printf("%\n", x); }
```

```output
x is already known
```

כשבאמת רוצים אותו שם לערך אחר, כמו `err` שני, יש [var בתוך binding](carla/if).

## מה קבוע יכול להיות

הערך של `const` חייב להיות ידוע בזמן ההידור: ליטרל, או חישוב בין ליטרלים וקבועים אחרים.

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

טיפוס בקבוע הוא הבטחה שנבדקת ממש שם, ולא היכן שמישהו משתמש בו:

```carla | fails
const limit: uint8 = 300;

-- in main
io.printf("%\n", limit);
```

```output
the value 300 doesn't fit in `uint8` (compile-time overflow)
```

## מה נבדק

השמה חייבת להיות מהטיפוס של המשתנה. השגיאה אומרת את שני הטיפוסים:

```carla | fails
-- in main
let count := 5;
count = 2.5;
```

```output
can't assign a `float64` to `count`, which is a `int` (no implicit conversion; use `as`)
```

וכך גם פעולה בין שני משתנים: `int` ועוד `int32` היא שגיאה, גם אם שניהם שלמים. בחרו את הטיפוס של התוצאה עם `as`:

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
קבצו ביטויים עם `.( )`. ‏`as` קורא טיפוס שלם, ולכן כתבו `.(x as int) * 2`: בלי הקיבוץ, `int *` היה נקרא כטיפוס של מצביע.

# ליטרלים וטקסט {#literals}

מה שכותבים הוא מה שמקבלים: מספר שומר על כל הספרות שלו עד שיש לו טיפוס, ושני טקסטים זה לצד זה הם טקסט אחד, שמחובר בזמן ההידור.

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

| ליטרל | טיפוס |
| --- | --- |
| `12`, `0xFF`, `0o17`, `0b1010_0101` | `int`, או הטיפוס שמשתמשים בו. `_` מפריד את הספרות של אלה שיש להם קידומת |
| מספר שלא נכנס ב-64 ביט | השלם הרחב הקטן ביותר שמכיל אותו |
| `1.5`, `.5`, `1e3`, `1.5e-3` | `float64`, או הטיפוס שמשתמשים בו |
| `true`, `false` | `bool` |
| `"text"` | `c_strz` |
| `nil`, `nullptr` | הכתובת 0, `generic_ptr` שאפשר להשוות לכל מצביע |

ה-escapes הם `\n`, `\r`, `\t`, `\0`, `\\`, `\"` ו-`\xNN`. אין ליטרל לתו: `"a"[0]` הוא אחד.

## הערות

`--` מתחיל הערה שנמשכת עד סוף השורה. צמוד לשם ואחריו `;`, הוא ההפחתה:

```carla
-- in main
let x := 5;  -- a comment
x--;         -- a decrement, and a comment
io.printf("%\n", x);
```

```output
4
```

## טקסט הוא הבתים שלו ואפס

`c_strz` הוא הכתובת של הבית הראשון, והטקסט מסתיים בבית הראשון שהוא 0, כמו ב-C. הבתים הם UTF-8, ולכן אות עם ניקוד לועזי תופסת שניים מהם. אינדקס נותן בית, ש-`printf` כותב כמספר:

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

כדי לקבל את האורך בלי לספור, וכדי לחפש, לחתוך ולהשוות, הפכו אותו ל-[string](stdlib/strings).

`==` בין שני `c_strz` משווה את ה**כתובות**, ולא את האותיות. שני ליטרלים שווים באותה תוכנית הם אותה כתובת, ולכן זה יכול להיראות עובד עד שאחד מהם מגיע מקובץ:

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

## טקסטים ארוכים

אין ליטרל של שורות רבות. טקסטים זה לצד זה הם אחד, והם יכולים להיות בשורות שונות של הקובץ:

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

## מתי מספר מקבל את הטיפוס שלו

ליטרל לוקח את הטיפוס של המקום שאליו הוא הולך, ואחד שלא נכנס שם הוא שגיאה, אף פעם לא חיתוך. בשני מקומות שלם של עד 64 ביט הוא כבר `int`, וצריך את ה-`as` שלו:

| מקום | האם `5` לבדו מספיק? |
| --- | --- |
| `const size: uint8 = 5;` | כן |
| השמה: `size = 5;`, `size += 5;` | כן |
| פעולה עם משתנה: `size + 5`, `size == 5` | כן |
| ארגומנט: `f(5)` | כן |
| הצהרה על נקודה צפה או על יותר מ-64 ביט: `float x = 2.5;`, `int128 y = 5;` | כן |
| הצהרה על שלם אחר | לא: `let size := 5 as uint8;` |
| מה שפונקציה נותנת | לא: `return 5 as uint8;` |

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

# אופרטורים {#operators}

אלה של C, בלי ההפתעות: השוואה היא `bool`, אופרטורי הביטים קושרים חזק יותר ממנה, ושרשרת כמו `a < b < c` היא שגיאה ולא באג.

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

מאלה שקושרים פחות לאלה שקושרים יותר:

| אופרטורים | שימוש |
| --- | --- |
| `\|\|` | או; הצד הימני רץ רק כשצריך |
| `&&` | וגם; אותו דבר |
| `==` `!=` `<` `<=` `>` `>=` | השוואות, שנותנות `bool` ואי אפשר לשרשר אותן |
| `\|` | או של ביטים |
| `^` | או בלעדי של ביטים. `x ^ -1` הופך את כל הביטים: אין `~` |
| `&` | וגם של ביטים |
| `<<` `>>` | הזזות; `>>` שומר על הסימן של מספר עם סימן |
| `+` `-` | חיבור וחיסור |
| `*` `/` `%` | כפל, חילוק ושארית. בין שלמים החילוק חותך |
| `as` | המרה לטיפוס |
| `-x` `!x` `&x` `&&x` | שלילי, לא, כתובת, כתובת של ערך זמני |
| `x.*` `x->0` `x[i]` `x.f()` `x::f()` | גישה |

## השמה

`=`, `+=`, `-=`, `*=`, `/=`, `%=`, `&=`, `|=`, `^=`, `<<=`, `>>=`, `++` ו-`--` הם פקודות ולא ערכים, ולכן `=` אף פעם לא מסתתר בתוך תנאי.

אפשר לקרוא לפונקציה רק בשביל מה שהיא עושה. אם היא מחזירה משהו שאיש לא משתמש בו, המהדר נותן אזהרה, ו-`_ =` אומר שזה בכוונה:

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

`syscall!`, `atomic!` והמובנים, כמו `@setfield`, לא נותנים אזהרה.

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

## שלמים חוזרים מהצד השני

שלם שעובר את הגבול שלו חוזר לקצה השני, בכל יעד ובכל רמת מיטוב. זו לא שגיאה וזה לא בלתי מוגדר, כפי שזה ב-C עבור אלה עם סימן:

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

כשהגבול חשוב, השוו לפני החיבור, או עשו אותו בטיפוס גדול יותר והסתכלו על התוצאה.

## חילוק

בין שלמים התוצאה מאבדת את החלק העשרוני, כלומר הולכת לכיוון אפס, ולשארית יש את הסימן של המספר הראשון. `>>` שונה עם שלילי: הוא הולך למטה.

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

כדי לדעת אם מספר אי-זוגי, השוו לאפס, `n % 2 != 0`: עם `== 1` השליליים נשארים בחוץ.

שלם שמחולק באפס עוצר את התוכנית: המעבד מסרב, ואין הודעה. עם ליטרלים זה לא מהודר. נקודה צפה הולכת לפי IEEE 754 וממשיכה:

```carla
-- in main
let zero := 0.0;
io.printf("% %\n", 1.0 / zero, zero / zero);
```

```output
inf nan
```

## נקודה צפה ושוויון

נקודה צפה שומרת את המספר הקרוב ביותר שנכנס בה, ולכן שני חישובים שנותנים אותו דבר על הנייר עלולים לא להיות שווים. השוו את המרחק:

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

## רק מה שצריך רץ

הצד הימני של `&&` ושל `||` רץ רק כשהשמאלי לא הכריע. זו הבטחה, ולכן בדיקה יכולה להגן על מה שבא אחריה, כמו ב-`p != nil && p.* > 0`:

```carla
bool say = fn(c_strz name, bool answer) { io.printf("% ", name); answer }

-- in main
if say("a", false) && say("b", true) { io.print("never "); }
if say("c", true) || say("d", true) { io.println("done"); }
```

```output
a c done
```

## אי אפשר לשרשר השוואה

ב-C, ‏`0 < a < 3` משווה 0 או 1 ל-3, ותמיד נכון. כאן זה לא מהודר:

```carla | fails
-- in main
let a := 1;
if 0 < a < 3 { io.println("between"); }
```

```output
comparison operators can't be chained (use `a < b && b < c`)
```

## Footer
`.( )` מקבץ. סוגריים רגילים הם רק לקריאות ולפרמטרים, ולכן קיבוץ אף פעם לא מתבלבל איתם.

# טיפוסים {#types}

הרוחב של מספר הוא חלק מהשם שלו, מ-8 עד 2048 ביט, ולכן אותו קוד אומר אותו דבר בכל מכונה.

| טיפוסים | משמעות |
| --- | --- |
| `int`, `uint` | שלם בגודל המילה של היעד |
| `int8` `byte` `ibyte`, `uint8` `ubyte` `char` | 8 ביט |
| `int16` `short` `ishort`, `uint16` `ushort` | 16 ביט |
| `int32` `word` `iword`, `uint32` `uword` | 32 ביט |
| `int64` `long` `ilong`, `uint64` `ulong` | 64 ביט |
| `int128` עד `int2048`, `uint128` עד `uint2048` | שלמים רחבים, ביעדים שיש בהם |
| `float16` `half`, `float32` `float`, `float64` `double` | נקודה צפה לפי IEEE 754 |
| `float128` עד `float1024` | נקודה צפה עם 34, 71, 147 ו-300 ספרות |
| `bool` | `true` / `false` |
| `T*`, `generic_ptr`, `fn_ref` | מצביע עם טיפוס, מצביע בלי טיפוס, כתובת של פונקציה |
| `c_strz` | טקסט שמסתיים באפס, הטיפוס של `"..."` |
| `string`, `heap_string` | אורך ומצביע, מ-`basic` |

```carla
-- in main
let third := 1.0 / 3.0;
let small := third as float;
io.printf("% % %\n", third, small, .(third * 10.0) as int);
```

```output
0.3333333333333333 0.33333334 3
```

נקודה צפה מודפסת במספר הספרות הקטן ביותר שמחזיר את אותו מספר.

## הגבולות

| טיפוס | מ- | עד |
| --- | --- | --- |
| `int8` | -128 | 127 |
| `uint8` | 0 | 255 |
| `int16` | -32768 | 32767 |
| `uint16` | 0 | 65535 |
| `int32` | -2147483648 | 2147483647 |
| `uint32` | 0 | 4294967295 |
| `int64` | -9223372036854775808 | 9223372036854775807 |
| `uint64` | 0 | 18446744073709551615 |
| `float32` | שלמים מדויקים עד 16777216 | כ-7 ספרות |
| `float64` | שלמים מדויקים עד 9007199254740992 | כ-16 ספרות |

ל-`int` יש 64 ביט ב-PC ובטלפון, 32 ב-ESP32 וב-STM32, ו-16 ב-Arduino Uno. למספר שחייב להיות זהה בכולם, כמו אחד מקובץ או מהרשת, כתבו את הגודל: `int32`, `uint8`.

ל-`byte` יש סימן. עבור הבתים של קובץ, `uint8` או `char` הם מה שרוצים כשאחד מהם יכול לעבור את 127.

## מה כל המרה עושה

`as` אף פעם לא נכשל בזמן הריצה. כדאי לדעת מה הוא נותן:

| מ- | ל- | תוצאה |
| --- | --- | --- |
| שלם | קטן יותר | שומר את הביטים הנמוכים: `300 as uint8` הוא 44 |
| שלם | גדול יותר | אותו מספר. שלילי נשאר שלילי, אם לטיפוס החדש יש סימן |
| עם סימן | בלי סימן באותו גודל | אותם ביטים: -1 הוא המספר הגדול ביותר |
| נקודה צפה | שלם | חותך את החלק העשרוני, לכיוון אפס |
| שלם | נקודה צפה | הקרוב ביותר שנכנס |
| `bool` | שלם | 0 או 1 |
| מצביע | `int`, `uint`, או אחד של 64 ביט | הכתובת, ובחזרה |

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

ליטרל הוא שונה: המהדר יודע את הערך שלו, ולכן אחד שלא נכנס הוא שגיאה ולא חיתוך.

```carla | fails
-- in main
io.printf("%\n", -1 as uint8);
```

```output
the value -1 doesn't fit in `uint8` (compile-time overflow)
```

ממספר ל-`bool`, השוו ואל תמירו: כתבו `n != 0`. ‏`n as bool` משאיר את המספר כפי שהוא, ו-`bool` שיש בו 5 הוא נכון ב-`if` ושונה מ-`true` ב-`==`.

# שמות של טיפוסים {#using}

`using` נותן שם לטיפוס, והשם הוא טיפוס בפני עצמו: `Id` לא נשמר בטעות ב-`Price`.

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

מעבר מטיפוס לשם האחר שלו צריך `as`, שלא עולה דבר כשלשניהם יש אותה פריסה. `sizeof(T)` הוא הצורה הקצרה של `@sizeof`.

## טיפוסים בתוך טיפוסים

`using` בתוך `extend` שייך לטיפוס, ונקרא עם נקודה:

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

`ns_using` עושה אותו דבר כמו `using`.

## איפה השם מגן עליכם

משתנה, השמה ו-`return` מבקשים את השם המדויק, ורק `as` עובר מאחד לשני:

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

הארגומנטים של קריאה עדיין לא נבדקים באותה הקפדה: `Id` נכנס לפונקציה שמקבלת `Price`. זו אחת מ[המגבלות הידועות](carla/known-limitations).

## המספר שומר על האופרטורים שלו

שם של מספר עושה את כל מה שהמספר עושה, והתוצאה שומרת על השם:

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

## הסדר בקובץ

אפשר להשתמש בפונקציות לפני שהן נכתבות, ובטיפוסים לא: `using` בא מעל הפונקציה הראשונה שמזכירה אותו. כששני קבצים צריכים אותם טיפוסים, שימו אותם בשלישי ששניהם [מייבאים](carla/imports).

# מספרים רחבים {#wide-numbers}

שלמים של עד 2048 ביט הם מספרים רגילים ב-Carla. ב-C הייתם מביאים ספרייה כמו GMP ומוותרים על האופרטורים.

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

לכל יעד יש גבול משלו: x86_64 ו-LLVM מגיעים עד 2048 ביט, AVR ו-Xtensa עד 64. טיפוס שאין ליעד הוא שגיאת הידור, אף פעם לא תוצאה שגויה.

## דוגמה שצריכה אותם

העצרת של 20 היא האחרונה שנכנסת ב-64 ביט. עם `uint256` מגיעים עד זו של 57, והקוד לא משתנה:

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

## ירידה לגודל רגיל

`as` שומר את הביטים הנמוכים, כמו בכל שלם אחר. כדי לקבל חלק אחר, הזיזו קודם:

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

הם חוזרים מהצד השני בגבול שלהם, מועברים לפונקציות ומוחזרים מהן, חיים בטאפלים ובמערכים, ומודפסים עם כל הספרות. רק פונקציית C לא יכולה לקבל אחד.

## Footer
השלמים הם קוד מקורי (שרשראות של `adc`, `mul`, העתקות SSE2). העשרוניים הרחבים הם פונקציות של הספרייה `wide`, ואיטיים בהרבה מ-`float64`. תוכנית שלא משתמשת במספרים האלה לא נושאת אותם.

# פונקציות {#functions}

פונקציה היא הצהרה כמו כל אחרת, שהערך שלה הוא `fn`. לומדים צורה אחת והיא עובדת ברמה העליונה, בתוך `extend` ובתוך מרחב שמות.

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

פרמטרים מאותו טיפוס יכולים לחלוק אותו, `fn(int w, h)`. השתמשו ב-`return` ליציאה מוקדמת:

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

## כמה ערכים

פונקציה מחזירה כמה ערכים כטאפל. בלי מצביעי פלט ובלי struct שנוצר רק בשביל ההחזרה:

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

## כלום

פונקציית `void` מסתיימת מעצמה. `return;` יוצא ממנה לפני כן, ו-`_` הוא הצורה המרומזת: הדבר האחרון בבלוק, בלי `;`.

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

`void f = fn() -> _;` היא פונקציה שלא עושה כלום.

## הפרמטרים

פרמטר הוא שם לערך שהגיע, ואי אפשר להשים לו. כדי לשנות אותו, העתיקו אותו למשתנה:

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

מספרים, טאפלים ומצביעים עוברים לפי ערך: הפונקציה מקבלת עותק משלה, ומה שהיא עושה לו לא נראה בחוץ. כדי לשנות משהו של מי שקרא, קבלו מצביע. ה-`&` בקריאה מראה זאת למי שקורא את הקוד:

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

שם שמתחיל ב-`_` אומר שהפרמטר לא בשימוש, כמו ב-`fn(int _unused)`.

## הסוף של פונקציה

הביטוי האחרון בלי `;` הוא הערך. עם `if` או `switch` בסוף, זה הערך של הענף שרץ. `;` שם הופך אותו לפקודה, והערך אובד.

כל דרך יציאה צריכה לתת ערך. כשאחת מהן לא נותנת, הפונקציה נותנת **אפס**, בלי שגיאה:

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

לעומת זאת, ערך מהטיפוס הלא נכון לא מהודר:

```carla | fails
int answer = fn() { "42" }

-- in main
io.printf("%\n", answer());
```

```output
You can't return a c_strz, because the expected type is int
```

## קריאה לעצמה

פונקציה יכולה לקרוא לעצמה, ויכולה לקרוא לאחת שכתובה אחריה. לכל קריאה יש משתנים משלה:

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
- העברת פונקציה לפונקציה אחרת|carla/fn-ref
- שימוש בפונקציה של C|carla/unfold

# If ו-else {#if}

`if` יכול להיות פקודה, ערך או binding עם תנאי, כך שתוצאה והבדיקה שלה נשארות יחד.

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

תנאים חייבים להיות `bool`: כתבו `x != 0`, ולא `x`. זו משפחה שלמה של באגים של C שלא מהודרת כאן.

## בלי בלוק

`:` מחליף את הסוגריים כשהגוף הוא פקודה אחת. ב-`else` הוא אופציונלי:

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

## כערך

`if` עם `else` הוא ביטוי, ויכול להיות בכל מקום שבו ביטוי יכול. רק הענף שנבחר רץ.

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

שני הענפים צריכים ערך מאותו טיפוס. ליטרל לוקח את הטיפוס של הענף השני, ו-`nullptr` את הטיפוס של המצביע השני. הערך של `else` בתוך שורה נמשך כמה שהוא יכול, ולכן קבצו את ה-`if` עם `.( )` כדי להשתמש בו באמצע חישוב.

## עם binding

`let` משאיר את השמות בתוך ה-`if`; ‏`var` משאיר אותם בתחום שמסביב; `_` מתעלם מערך.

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

## אותו שם שוב

`var` יכול לקחת את השם של כל משתנה אחר בפונקציה, גם עם טיפוס אחר. שמות כמו `err` לא צריכים מספר בסוף.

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

- **זה משתנה אחר.** מצביע לישן עדיין מצביע לישן, ובבלוק פנימי הישן חוזר בסוף הבלוק.
- **ה-`defer`ים של הישן** שנמצאים באותו בלוק רצים מיד אחרי שלחדש יש ערך, ורק פעם אחת. ב-`while var` או ב-`for var` הם מחכים לסוף הבלוק.
- **זה נותן אזהרה,** שאומרת את הטיפוס לפני ואחרי. `unsafe!;` בראש קובץ מכבה אותה בקובץ הזה, ו-`fn() unsafe! { ... }` בפונקציה אחת. הוא לא מכבה שום דבר אחר.

`let` אף פעם לא לוקח שם שנמצא בשימוש.

## יחד עם nopanic!

`unsafe!`, [nopanic!](carla/panic) ו-[volatile!](carla/volatile) באים אחרי הפרמטרים, בכל סדר וכל אחד פעם אחת:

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

`nopanic!` עוצר את ה-panic, ולכן הקריאה השנייה נותנת אפס. `unsafe!` רק מכבה את האזהרה: הקוד שנוצר זהה.

## רק bool

מספר, מצביע או טקסט אינם תנאי. השגיאה אומרת מה לכתוב:

```carla | fails
-- in main
let left := 3;
if left { io.println("some"); }
```

```output
must be `bool`, found `int` (compare explicitly, e.g. `x != 0`)
```

הסוגריים סביב תנאי אינם נחוצים, וכדי לקבץ חלק ממנו השתמשו ב-`.( )`:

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

## יציאה מוקדמת

`if` עם `return` לכל דבר שיכול להשתבש שומר על שאר הפונקציה בלי מדרגות הצידה:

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
`if var ...; false {}` היא הדרך המקובלת לפרק טאפל לתוך התחום הנוכחי.

# Switch {#switch}

מקרים אף פעם לא נופלים לבא, ענף אחד יכול להתאים לכמה ערכים, ו-`where` מוסיף תנאי: ה-`break` ששוכחים ב-C לא יכול לקרות.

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

| צורה | מתאימה ל- |
| --- | --- |
| `case 1:` | ערך אחד. ליטרל לוקח את הטיפוס של מה שב-`switch`, כמו `char` |
| `case 1, 2, 3:` | כל אחד מהערכים |
| `case 1, 2 where cond:` | אחד מהערכים, אם גם התנאי נכון |
| `case let x:` | כל דבר, כשהערך קשור ל-`x` |
| `case let x where cond:` | כל דבר שעובר את התנאי |
| `default:` | מה שנשאר |

## כערך וכפקודה

בסוף פונקציה, או אחרי `return`, כל ה-`switch` הוא ערך, וכל ענף הוא ביטוי. בכל מקום אחר כל ענף הוא פקודה, עם ה-`;` או הסוגריים שלו:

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

לענף עם סוגריים יכולים להיות משתנים משלו, והביטוי האחרון שלו הוא הערך:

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

## הסדר חשוב

הענפים נקראים מלמעלה, והראשון שמתאים מנצח. תנאי רחב מדי מסתיר את מה שבא אחריו:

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

## בלי default

כששום דבר לא מתאים ואין `default`, פקודה לא עושה כלום וערך הוא **אפס**, כמו פונקציה בלי `return`. השמיטו את ה-`default` רק כשהמקרים הם כל מה שיכול להגיע, כמו ב-enum שיצרתם:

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

## מה יכול להיכנס אליו

שלמים, `char`, `bool`, נקודה צפה, enums ו-`c_strz`. טקסט מושווה לפי הכתובת שלו, ולכן `switch` על `c_strz` הוא רק לליטרלים של התוכנית שלכם. לטקסט שמגיע מבחוץ, השוו עם [string](stdlib/strings) ב-`if`.

`break` ו-`continue` בתוך `switch` שייכים ללולאה שסביבו, כי ענף מסתיים מעצמו:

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

ערך שהוא אחד מכמה שמות. במכונה הוא מספר, ובקוד שלכם הוא לא יכול להיות משהו אחר בטעות.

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

השם הראשון הוא 0, ואחד בלי מספר הוא הקודם ועוד 1. `.even` לוקח את הטיפוס של המקום שאליו הוא הולך: ארגומנט, `return`, השוואה, `case`. היכן ששום דבר לא אומר את הטיפוס, כמו ב-`let p := .even;`, כתבו `Parity.even`.

מספר אינו `Parity`, וגם לא להפך: `as` עובר מאחד לשני. הוא `uint8` בזיכרון אם הערכים נכנסים, ו-`enum[16] { ... }` מבקש גודל אחר.

## פונקציות משלו

עם [extend](carla/extend), מה ש-enum יודע לעשות נשאר איתו:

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

השמות מסודרים, ולכן גם `<` ו-`>` עובדים: `level > .low`.

## השם כטקסט

בתוכנית enum הוא רק המספר שלו, וזה מה ש-`printf` כותב. כדי לקבל את השמות, חזרו על הרשימה פעם אחת עם [@for](carla/norn-control): ‏`$n` הוא השם ו-`#$n` הוא הטקסט שלו.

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

## מה לא מהודר

מספר אינו שם, לשני שמות לא יכול להיות אותו ערך, ושם שאינו ברשימה הוא שגיאה בשורה שבה כתבתם אותו:

```carla | fails
using Level = enum { low = 1, mid = 1 };

-- in main
io.println("never here");
```

```output
`mid` and `low` of this `enum` have the same value
```

## Footer
`as` לא בודק אם למספר יש שם, וגם החומרה יכולה לתת אחד שאין לו: ל-`switch` עליו צריך להיות `default`.

## References
- אוגרים עם שדות|carla/register-types

# לולאות {#loops}

טווחים לספירה, `while let` כדי לקרוא עד שמשהו נגמר, והצורה של C כשצריך אותה. כולן מהודרות לאותו קוד מכונה כמו לולאה שנכתבה ביד.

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

`for ;; { ... }` אף פעם לא מסתיימת מעצמה. הצורה של C מקבלת גם binding, עם שם לכל ערך:

```carla
|int, int| limits = fn() { 1, 5 }

-- in main
for let low, high := limits(); low < high; low++ { io.printf("% ", low); }
```

```output
1 2 3 4
```

## While

`while` בודק את התנאי שלו לפני כל סיבוב, ולכן הגוף שלו עלול לא לרוץ אף פעם. עם binding, הביטוי רץ שוב בכל סיבוב:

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

הגוף רץ לפני הבדיקה, ולכן הוא תמיד רץ לפחות פעם אחת. ה-`;` בסוף הוא חובה.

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

`break` ו-`continue` עובדים בכל לולאה, וכולן מקבלות את הצורה עם `:`.

## מה קורה לטווח

שני הקצוות מחושבים רק פעם אחת, לפני הסיבוב הראשון, והסוף יכול להיות כל ביטוי. לטווח שמתחיל אחרי הסוף שלו אין סיבובים:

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

למשתנה של הטווח יש את הטיפוס של הקצוות, ולכן `for let i : 0..count` עם count מסוג `ulong` נותן `ulong`, שיכול להיות אינדקס בלי `as`. הוא קיים רק בתוך הלולאה: כדי לדעת איפה היא עצרה, שמרו את המספר במשתנה שהוצהר לפניה.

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

הוא הולך רק למעלה ואחד בכל פעם. כדי לרדת, או בקפיצות, השתמשו בצורה של C:

```carla
-- in main
for int i = 3; i > 0; i-- { io.printf("%... ", i); }
io.println("go");
```

```output
3... 2... 1... go
```

## יציאה מהלולאות

`break` מסיים את הלולאה שבה הוא נמצא, ו-`continue` עובר לסיבוב הבא; בצורה של C הצעד עדיין רץ. אין תוויות, ולכן כדי לצאת משתי לולאות בבת אחת שימו אותן בפונקציה והשתמשו ב-`return`:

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

# בלוקים של ערך {#value-blocks}

משתנה יכול להיות מחושב על ידי בלוק משלו. השמות הזמניים נשארים בתוכו, כך שהפונקציה שמסביב נשארת קריאה.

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

## הצורה

הטיפוס בא קודם, אחריו `->`, אחריו פקודות, והביטוי האחרון הוא הערך. אחרי הסוגר בא `;`, כי הכול יחד הוא הצהרה אחת. הבלוק רואה את המשתנים שסביבו, ומה שהוא מצהיר עליו מסתיים איתו.

הוא טוב לערך שצריך לולאה, שבשפות אחרות היה משתנה שמשתנה ונשאר פתוח לשינוי נוסף:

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

`return` בבלוק יוצא מכל ה**פונקציה**, ולא רק מהבלוק:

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

הוא נכנס רק בהצהרה. לארגומנט, תנו לו שם לפני הקריאה.

# Defer {#defer}

כתבו את הניקוי ליד ההקצאה. `defer` מריץ קריאה כשהפונקציה מסתיימת, לא משנה איזה `return` נלקח, והאחרון רץ ראשון.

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

אחד שימושי יותר, עם זיכרון:

```carla
-- in main
let text := io.sprintf("% + % = %", 2, 3, 2 + 3);
defer text.deinit();
io.println(text);
```

```output
2 + 3 = 5
```

בתוך הגוף של `if` או של לולאה, הוא רץ בסוף הגוף הזה.

## מתי הוא רץ

הערך של ה-`return` מחושב קודם, אחר כך רצים ה-`defer`ים, ואז הפונקציה נותנת את הערך. לכן `defer` יכול לשחרר את מה שממנו נוצר הערך:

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

רק אלה שהתוכנית עברה דרכם נחשבים. `return` מעל `defer` יוצא בלעדיו:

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

## מה הוא שומר

הוא שומר את הקריאה, ולא את הערכים: הארגומנטים נקראים **כשהוא רץ**. למשתנה שהשתנה אחרי ה-`defer` יש שם את הערך החדש:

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

זה מה שרוצים עבור חוצץ שגדל והחליף כתובת. כדי לשמור את הערך של עכשיו, העתיקו אותו למשתנה שאיש לא משנה.

## בלולאה

הוא רץ בסוף כל סיבוב, ולכן קובץ שנפתח בלולאה נסגר לפני הבא:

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

גם `return` מתוך הלולאה מריץ אותו. **`break` ו-`continue` לא, בינתיים**: בסיבוב שהם מסיימים, ה-`defer`ים של הגוף מדולגים. היכן שזה חשוב, שימו את הגוף בפונקציה, וצאו מהסיבוב עם `return`:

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

## מה יכול לבוא אחריו

קריאה אחת, או `_ = call();` כשהיא נותנת ערך שלא צריך. ליותר מדבר אחד, כתבו פונקציה או יותר מ-`defer` אחד. תוכנית שמסתיימת ב-[panic](carla/panic) לא מריצה אותם, אלא אם יש `nopanic!` בדרך.

# Panic {#panic}

למה שלא יכול להמשיך: אינדקס חסר היגיון, מצב שלא אמור להתקיים. `panic!` כותב את הסיבה ואת המקום, ומסיים את התוכנית עם הקוד 101. לשגיאה שמי שקורא יכול לטפל בה, [החזירו אותה](stdlib/errors).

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

ההודעה הולכת לפלט השגיאות, עם הקובץ, השורה והעמודה:

```text
panic at src/main.crl:5:19: percent of nothing
```

## פונקציה שאף פעם לא נכנסת ל-panic

פונקציית `nopanic!` תמיד חוזרת. אם היא נכנסת ל-panic, או כל דבר שהיא קוראת לו, ה-`defer`ים שבדרך רצים והיא מחזירה אפס:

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

זה נעשה בזמן ההידור, עם גרסה שנייה של הפונקציות שיכולות להיכנס ל-panic. אין טבלה לגלגל, זה עובד במיקרו-בקרים, ותוכנית בלי `nopanic!` לא משלמת כלום.

האפס לא אומר אם היה panic או שהתשובה באמת הייתה 0. כשזה חשוב, החזירו `|T, bool|`, עם `true` בדרך שהצליחה.

## לפני הסוף

פונקציה בשם `on_panic` מקבלת את הסיבה ואת המקום:

```carla
void on_panic = fn(c_strz why, c_strz place) { io.printf("saving everything: %\n", why); }

-- in main
panic!("no more memory");
```

```output
saving everything: no more memory
[exit 101]
```

## על לוח

| לוח | מה קורה |
| --- | --- |
| ESP32 | כותב את ההודעה ומאתחל |
| STM32 | כותב את ההודעה לפורט הטורי ועוצר שם |
| Arduino Uno | עוצר שם, עם הפסיקות כבויות ובלי הודעה. השתמשו ב-`on_panic` כדי לכתוב אותה |

## Panic או שגיאה?

| זה | השתמשו ב- |
| --- | --- |
| טעות של מי שכתב את התוכנית: אינדקס מחוץ לרשימה, מצב שלא יכול להיות | `panic!` |
| משהו שיכול לקרות ביום רגיל: קובץ שלא נמצא, טקסט שאינו מספר | [החזירו את השגיאה](stdlib/errors) |

מה שהשפה לא בודקת גם לא נכנס ל-panic. אינדקס מחוץ למערך וקריאה דרך `nil` לא נראים ל-Carla: המערכת עוצרת את התוכנית, או שהיא קוראת את מה שלא שלכם. בדקו קודם, היכן שהמספר מגיע מבחוץ:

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

הסיבה היא כל `c_strz`, גם אחד שנמצא במשתנה.

## Footer
panic בתוך ספרייה שכבר הודרה אי אפשר לעצור. פונקציה שנקראת לפי הכתובת שלה מתוך `nopanic!` חייבת להיות גם היא `nopanic!`, והמהדר אומר זאת.

# טאפלים {#tuples}

ב-Carla אין `struct` או `union`. טאפל מקבץ נתונים לפי סדר ההצהרה, עם פריסה שאפשר לחזות ולמדוד.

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

`p->0` הוא מצביע לאיבר 0 ו-`p->0.*` הוא האיבר עצמו, לקריאה או לכתיבה. הטיפוס לא צריך שם: `|int, bool| { 12, false }`.

## קריאה וכתיבה של האיברים

`->` צריך מצביע, ולכן במשתנה קחו קודם את הכתובת שלו. `p->1` הוא הכתובת של האיבר, ו-`p->1.*` הוא האיבר:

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

הצורה השנייה פותחת את הטאפל למשתנים חדשים, שהם עותקים. עם [הערות](carla/notes) לאיברים יש שמות, ו-`@destruct` נותן את כולם בבת אחת.

בלי המצביע זה לא מהודר:

```carla | fails
using Player = |c_strz, int|;

-- in main
let ana := Player { "Ana", 10 };
io.printf("%\n", ana->1.*);
```

```output
`->` needs a pointer to a tuple, found `Player`
```

## עותק הוא אחר

`let b := a;`, ארגומנט, `return` ו-`p.*` כולם מעתיקים את האיברים. שינוי בעותק לא נראה במקור:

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

רק האיברים מועתקים. אם אחד מהם הוא מצביע, שני הטאפלים מצביעים לאותו מקום.

## אחד בתוך השני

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

`io.printf("%:#\n", edge)` כותב כל טאפל עם כל מה שבתוכו, וזו הדרך המהירה ביותר להסתכל על אחד: ראו [stdio](stdlib/stdio).

## איך הוא נראה בזיכרון

האיברים בסדר שכתבתם, כל אחד בכתובת שהטיפוס שלו יכול להשתמש בה, כמו ב-struct של C. הסדר משנה את הגודל:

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

מהאיבר הגדול ביותר לקטן ביותר, אין חורים באמצע. המהדר אף פעם לא משנה את הסדר עבורכם, ולכן טאפל יכול להיות כותרת של קובץ או struct של C.

## עם איבר אחד בלבד

`return` צריך את הפסיק, כדי לומר שזה טאפל: `return value,;`. כשבונים אותו עם השם שלו אין שום דבר מיוחד: `Meters { 5 }`.

## References
- תנו שמות לאיברים|carla/notes
- הוסיפו לו פונקציות|carla/extend

# מערכים {#arrays}

מערך חי במקום שבו מצהירים עליו והגודל שלו נמצא בטיפוס. `{::}` רק שומר את המקום, לחוצץ שממילא תמלאו.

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

## מערכים של מערכים

הסוגריים הפנימיים לא חוזרים על הטיפוס. `.[T; N]*` הוא מצביע למערך:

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

אינדקס שהוא ליטרל נבדק: `list[5]` לא מהודר. אחד שידוע רק בזמן הריצה לא נבדק.

## מעבר על מערך

מערך לא יודע את הגודל שלו בזמן הריצה, כי הגודל נמצא בטיפוס. קבוע שומר את שניהם יחד:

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

`&sales as int*` היא הדרך הרגילה לתת מערך לפונקציה: הכתובת של הפריט הראשון, וכמה יש. הפונקציה הזאת עובדת לכל גודל, וגם לקטע באמצע: `total(&sales as int* + 1, 2)`.

## הערכים של ההתחלה

כל מקום צריך את הערך שלו: פחות או יותר הם שגיאה. כדי שכולם יהיו שווים, או מחושבים, חזרו עם [@for](carla/norn-control), ולאפסים יש `@zero`:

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

`{::}` לא שם אפסים: מה שיש שם הוא מה שהיה בזיכרון קודם. כתבו במקום לפני שאתם קוראים אותו.

## העתקות

`let b := a;` מעתיק את כל הפריטים, וגם `a = b;`:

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

פונקציה מקבלת מצביע, `.[int; 2]*` או `int*`, ולא את המערך עצמו.

## של טאפלים ושל טקסטים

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

## שורות ועמודות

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

השורות באות זו אחר זו בזיכרון, ולכן מעבר על העמודות בלולאה הפנימית הוא הדרך המהירה. לרשימה שגדלה, השתמשו ב-`VEC` של [containers](stdlib/containers).

# מצביעים וזיכרון {#pointers}

קריאה דרך מצביע היא `p.*`, אחרי השם, ולכן שרשרת נקראת משמאל לימין ולא מבפנים החוצה.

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

חיבור על מצביע סופר איברים, כמו ב-C, ו-`p[i]` הוא `.(p + i).*`:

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

`generic_ptr` הוא מצביע בלי טיפוס: תנו לו אחד עם `as` לפני שאתם קוראים אותו.

## הערימה

`alloc(size)` נותן זיכרון מאופס ו-`dump(ptr)` מחזיר אותו. ב-Linux אלה קריאות מערכת ישירות, בלי libc:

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

## מה כל אחד מהם

| צורה | תוצאה |
| --- | --- |
| `&x` | הכתובת של המשתנה `x`, מסוג `T*` |
| `&&value` | הכתובת של ערך בלי שם, שנשמר עד סוף הפונקציה |
| `p.*` | מה שיש שם, לקריאה או לכתיבה |
| `p[i]` | הפריט ה-`i` אחריו |
| `p + n`, `p - n`, `p += n` | הכתובת של `n` פריטים אחרי או לפני |
| `p->n` | הכתובת של האיבר `n` של הטאפל |
| `p as U*` | אותה כתובת, כשרואים אותה כטיפוס אחר |
| `p as int` | הכתובת כמספר |

## שינוי של מה ששייך לאחר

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

## הליכה על רשימה

`+=` מזיז מצביע, ו-`!=` אומר מתי הגיע לסוף. אין להם `++`, ואי אפשר לחסר שני מצביעים: למרחק, השתמשו במספרים שלהם.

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

## לראות את הבתים

המרה ל-`uint8*` מראה איך ערך נשמר. ב-PC הבית הנמוך ביותר בא ראשון:

```carla
-- in main
let color := 0x01020304 as uint32;
let bytes := &color as uint8*;
io.printf("% % % %\n", bytes[0], bytes[1], bytes[2], bytes[3]);
```

```output
4 3 2 1
```

## בלי טיפוס

```carla | fails
-- in main
let x := 5;
let anything := &x as generic_ptr;
io.printf("%\n", anything.*);
```

```output
cannot dereference `generic_ptr`: it is an untyped pointer (cast it first, e.g. `as T*`)
```

## מקום לרבים

הגודל הוא בבתים: כמה פריטים, כפול הגודל של אחד. מה ש-`alloc` נותן הוא כולו אפסים:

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

כל `alloc` מבקש מהמערכת לפחות דף, 4096 בתים ב-Linux, ולכן הוא לחתיכות גדולות ולא למספר אחד. להרבה קטנים יש [arena ומקצי הזיכרון](stdlib/allocators), ולרשימות [containers](stdlib/containers).

## מה שהמהדר לא רואה

אלה מהודרים, והם הטעויות לחפש כשקורה משהו מוזר:

- **הכתובת של משתנה שהסתיים.** `fn() { let x := 1; &x }` נותן כתובת שהקריאה הבאה כותבת עליה. תנו את הערך, או תנו למי שקורא להביא את המקום.
- **קריאה דרך `nil`.** התוכנית נעצרת עם אות מהמערכת, ובלי שורה. השוו ל-`nil` קודם.
- **שימוש בזיכרון אחרי `dump`**, או קריאה ל-`dump` פעמיים. שימו את ה-`dump` ב-`defer` מיד אחרי ה-`alloc`.
- **מעבר מעבר לסוף.** איש לא בודק את `p[i]`.

# הרחבות {#extend}

`extend` נותן מתודות לכל טיפוס, כולל `int`. מקבלים את הנוחות של אובייקטים בזמן שהנתונים נשארים טאפל רגיל, בלי vtable ובלי שדה נסתר.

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

## מערכים בכל אורך

`N` זמין בפנים:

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

## מה זה self

`self` הוא מצביע לערך, ולכן `self.*` הוא הערך ו-`self->0.*` הוא האיבר הראשון של טאפל. לכן מתודה יכולה לשנות אותו. מתודה קוראת לאחרת עם `self.*.name()`:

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

עם מצביע, הגיעו לערך לפני הנקודה: `p.*.up()`. ‏`p.up()` היה מתודה של טיפוס המצביע, שגם לו יכול להיות `extend` משלו.

## הנקודה והנקודתיים הכפולות

| צורה | עבור |
| --- | --- |
| `x.f()` | משתנה: המתודה מקבלת את הכתובת שלו, ויכולה לשנות אותו |
| `value::f()` | ליטרל, או מה שפונקציה נתנה: הוא נשמר במשתנה נסתר לקריאה הזאת |
| `T.f(...)` | פונקציה בלי `self`, ששייכת לטיפוס |
| `T.f(&x)` | המתודה, כתובה כפונקציה רגילה |

```carla | fails
extend int { int twice = fn(self) { self.* * 2 } }

-- in main
let y := 21.twice();
```

```output
cannot take a reference to a temporary value of type `int` to use as `self` with `.`; call it with `::`
```

## טיפוסים שאינם שלכם

`extend` מקבל את הטיפוסים של השפה ושל כל ספרייה. טקסט יכול לספור את האותיות שלו, ורשימה יכולה לסכם את עצמה:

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

לטיפוס יכולים להיות הרבה `extend`, בהרבה קבצים, ומתודות עם אותו שם ופרמטרים אחרים. שום דבר לא נוסף לערך: `@sizeof` זהה עם אפס ועם חמישים.

# Concepts {#concepts}

concept אומר מה טיפוס חייב לדעת לעשות. פונקציה נותנת שם לטיפוס עם `<T: Concept>` פעם אחת, וה-concept תקף בכולה. המהדר בודק אותו היכן שקוראים לפונקציה, ולכן השגיאה היא על הטיפוס שלכם, ולא על שורה 40 בתבנית של מישהו.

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

השמות שאחרי `where` הם המתודות, עם מה שהן מחזירות בסוגריים ומה שהן מקבלות אחר כך. הטיפוס יכול להיות בכל גודל, כולל טאפל.

## הרחבת concept לטיפוס

`extend Shape for Box { }` הוא [extend](carla/extend) שגם מבטיח משהו: כל מה ש-`Shape` מבקש חייב להיות שם, עם הטיפוסים הנכונים, ושום דבר נוסף. גם `extend Box { }` רגיל עם אותן מתודות מספיק כדי להיות `Shape`, אבל איש לא בודק זאת עד הקריאה הראשונה.

```carla | fails
concept Shape = T where (int) T.area();

extend Shape for int { int size = fn(self) { self.* } }

-- in main
io.println("never here");
```

```output
`.size` isn't of `Shape`: put it in an `extend int`
```

## יותר מאחד

`+` מחבר concepts, בפונקציה, ב-`extend` וב-concept משלו:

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

ה-concept יכול לבוא גם ליד הפרמטר, כמו ב-`both`. אמרו אותו באחד מהם, והוא תקף לכל `T` של הפונקציה.

## כלום, או רק סימן

`concept Any = T where _;` לא מבקש כלום, ולכן לכל טיפוס יש אותו. concept בלי `where` הוא סימן, כמו `Send` ו-`Sync` של Rust: יש אותו רק לטיפוס עם `extend` עבורו, גם אם הוא ריק.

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

## מה המהדר בודק, ומתי

בהצהרה של הפונקציה הוא בודק את הגוף שלה: רק במה שה-concepts מבטיחים אפשר להשתמש עם `T`. בכל קריאה הוא בודק את הטיפוס שהגיע. בשגיאה יש את שם הפונקציה, את הטיפוס ואת מה שחסר:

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

`extend` של כל אחד נחשב, גם של ספרייה שלא כתבתם, וגם לטיפוס של השפה. לכן פונקציה עם concepts עובדת עם טיפוסים שלא היו קיימים כשנכתבה.

## Footer
`&&` בא בין המתודות של `where`, ו-`+` בין concepts.

## References
- מה קורה בתוך הפונקציה|carla/generics
- ה-concepts שכבר קיימים|stdlib/concepts

# פונקציה אחת לכל טיפוס {#generics}

פונקציה עם `<T: Concept>` מהודרת פעם אחת, לא משנה אילו טיפוסים קוראים לה. מי שקורא שולח טבלה נסתרת עם הגודל של `T` והכתובות של המתודות שלו, ולכן עשרה טיפוסים לא מגדילים את התוכנית פי עשרה.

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

`T` מגיע מהארגומנטים, ולכן לפחות פרמטר אחד חייב להזכיר אותו. מספר בלי `as` לוקח את הטיפוס של הארגומנטים האחרים.

## מה T יכול לעשות

בתוך הפונקציה איש לא יודע איזה טיפוס הוא `T`. אפשר להעתיק אותו, להחזיר אותו, לשמור אותו במשתנה, ללכת על `T*`, לבקש `@sizeof(T)`, לקרוא למתודות של ה-concepts שלו ולהעביר אותו לפונקציה אחרת שמבקשת אותו דבר או פחות. מה שצריך את הטיפוס עצמו הוא שגיאה:

```carla | fails
concept Any = T where _;
bool less = fn<T: Any>(T a, b) { a < b }

-- in main
io.printf("%\n", less(1, 2));
```

```output
operator Lt doesn't apply to `T`: inside of the function only the methods of its concepts are known (e.g. `a.compare(b) < 0`, with `T: Ordered`)
```

כך גם `printf` של `T`, המרה כמו `0 as T`, ‏`@typename(T)`, וטאפל או מערך עם `T` בפנים. בקשו מתודה שעושה זאת: ל-`Summed` של [concepts](stdlib/concepts) יש `zero` ו-`plus`.

## מה זה עולה

קריאה דרך הטבלה לכל מתודה, ננו-שנייה או שתיים. לא מרגישים את זה במיון של טקסטים, ומרגישים בלולאה שרק מחברת מספרים. היכן שזה חשוב, כתבו את הפונקציה לטיפוס, או חזרו עליה עם [@for](carla/norn-control):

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

## הכתובת

בתוך פונקציה שיש לה את ה-`T`, ‏`::name<T>` היא הכתובת של אחרת. קריאה לפי כתובת לא מוסיפה את הטבלה הנסתרת, ולכן שלחו אותה ראשונה, עם `@vtable(T)`:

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

הטבלה חיה כל עוד הקריאה שהביאה אותה: אל תשמרו את הכתובת שלה.

## רשימות של כל דבר

עם `T*` ואינדקס, פונקציה אחת משרתת רשימה של טקסטים, של מספרים ושל טאפלים:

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

כל הפרמטרים של אותו `T` צריכים אותו טיפוס בקריאה:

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
למתודה לא יכולים להיות פרמטרי טיפוס משלה: כתבו אותה כפונקציה. לטיפוס שלם שמשתנה עם `T`, השתמשו ב-[מאקרו](carla/macros), כפי שעושים `VEC` ו-`MAP` של [containers](stdlib/containers).

## References
- אמרו מה `T` צריך לעשות|carla/concepts
- כתובות של פונקציות|carla/fn-ref

# העמסות {#overloads}

פונקציות יכולות לחלוק שם כשהפרמטרים שלהן שונים, ולכן מי שקורא לא צריך לזכור `show_int` ו-`show_text`. הבחירה נעשית בזמן ההידור.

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

## איך אחת נבחרת

קודם בא מספר הארגומנטים, ואחר כך הטיפוסים שלהם, שחייבים להיות מדויקים. גם למתודות של `extend` יכולות להיות העמסות:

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

מה שפונקציה מחזירה לא נחשב: שתיים ששונות רק בזה הן אותה פונקציה פעמיים, וזו שגיאה.

לפונקציה עם [concept](carla/generics) יכול להיות אותו שם כמו לרגילה. הרגילה, שאומרת את הטיפוס המדויק, מנצחת:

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

## כשאי אפשר לבחור

ליטרל מתאים להרבה טיפוסים. אם יותר מצורה אחת מקבלת אותו, אמרו איזו עם `as`:

```carla | fails
void show = fn(uint8 _n) { io.println("small"); }
void show = fn(int64 _n) { io.println("big"); }

-- in main
show(5);
```

```output
the call `show(int)` is ambiguous (use `as` to choose). Candidates:
```

וכשאף אחת לא מקבלת אותו, השגיאה מפרטת את כל אלה שקיימות:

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
כתבו את הצורות לפני הפונקציה הראשונה שקוראת להן, באותו קובץ. קריאה שנמצאת מעליהן יכולה להסתיים ב-`Function show__ov_... not found`, וזה באג של המהדר. גם הכתובת של שם מועמס, `::show`, לא קיימת: השתמשו בפונקציה עם שם משלה.

# פונקציות עם מספר משתנה של ארגומנטים {#variadics}

הפונקציה יודעת כמה ארגומנטים קיבלה, ועם `dyn` גם את הטיפוס של כל אחד. `va_arg` של C לא יודע אף אחד מהם.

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

`[]T` לוקח כל מספר של `T`. ‏`[]dyn` לוקח ערכים מכל טיפוס, עם שמות הטיפוסים שלהם. בלי שם, הפרמטר נקרא `varargs`.

## עם פרמטרים קבועים לפניו

המשתנה הוא תמיד האחרון. מה שבא לפניו נחוץ בכל קריאה:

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

הארגומנטים הופכים למערך בפונקציה שקוראת, ולכן `list` הוא מצביע אליו ותקף רק עד שהפונקציה מסתיימת. `count` הוא `ulong`.

כל ארגומנט נבדק. אחד מטיפוס אחר לא מהודר:

```carla | fails
int sum = fn([]int _nums) { 0 }

-- in main
_ = sum(1, "a");
```

```output
variadic argument 2 of `sum` must be a `int`, found `c_strz`
```

`printf` היא אחת מאלה, עם `[]dyn`: כך היא יודעת מה כל `%` הוא. ל-`nil` לבדו אין טיפוס, ולכן תנו לו אחד: `nil as byte*`.

# כתובות של פונקציות {#fn-ref}

פונקציה יכולה להיות ארגומנט, כמו ב-C, אבל הקריאה אומרת זאת: `fn f(...)` קורא לכתובת ו-`f(...)` קורא לשם, ולכן תמיד יודעים איזו מהן קוראים.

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

## רשימה של פונקציות

מכיוון שכתובת היא ערך, טבלה שלהן מחליפה `switch` ארוך:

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

`fn` צריך שם של משתנה אחריו, ולכן הוציאו את הכתובת מהמערך או מהטאפל לפני הקריאה.

## פונקציה עם הנתונים שלה

אין closures: מה שהפונקציה צריכה הולך איתה, בטאפל. כך כפתור או טיימר שומרים מה לעשות:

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

מה ש-`generic_ptr` מצביע עליו חייב להתקיים כל עוד מישהו יכול לקרוא לה.

## תשובה

קריאה לפי כתובת לא מחזירה כלום. תנו לה את המקום של התשובה:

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

איש לא בודק את הארגומנטים האלה, לא כמה ולא את הטיפוסים. הסתכלו עליהם קודם כשתוכנית עם callbacks עושה משהו מוזר.

## Footer
`fn_ref` הוא רק כתובת: הארגומנטים לא נבדקים והקריאה לא מחזירה ערך, ולכן כתבו את התוצאה דרך מצביע. אין closures ואין פונקציות בלי שם, ולשם מועמס אין כתובת יחידה. פונקציה עם [concept](carla/generics) נותנת את הכתובת שלה כ-`::name<T>`, בתוך אחרת שיש לה את ה-`T`.

# הצהרות {#unfold}

אפשר להשתמש בפונקציות לפני השורה שבה הן כתובות, כי הקדם-מהדר מצהיר עליהן עבורכם. `unfold` היא ההצהרה הזאת, למקרה שצריך אותה ביד.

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

| צורה | שימוש |
| --- | --- |
| `unfold T name = fn(...);` | הפונקציה באה מאוחר יותר באותה תוכנית |
| `extern T name = fn(...);` | הפונקציה מגיעה מתוכנית אחרת, כמו ספריית C |
| `export T name = fn(...) { ... }` | שומר את השם הגולמי של הסמל, כדי שאחרים יוכלו לקשר אותו. לא יכולות להיות לו העמסות |

## מ-C ואל C

```carla
export int triple = fn(int x) { x * 3 }   -- `long triple(long)`, for a header of C

-- in main
io.printf("%\n", triple(14));
```

```output
42
```

`extern` צריך את הספרייה שלו בזמן הקישור: `carla build -l shared:m`, או השדה `libs` של [תוצר הבנייה](carla/build).

## שלוש המילים

כולן אומרות ששם קיים, ונבדלות במקום שבו נמצא הקוד שלו:

- **`unfold`**: הוא כאן, בהמשך. הקדם-מהדר כותב אחד לכל פונקציה של הקובץ, ולכן כמעט אף פעם לא תצטרכו אותו.
- **`extern`**: הוא בתוכנית אחרת, שהמקשר מביא. השם הוא בדיוק זה שכתבתם, והטיפוסים הם הבטחה שאיש לא יכול לבדוק: אם פונקציית C מקבלת `int` של 32 ביט, כתבו `int32`.
- **`export`**: הוא כאן, ואחרים יכולים לחפש אותו בשם הזה.

אלה שבלי `export` מקבלות שם ארוך יותר בקובץ הבינארי, עם הטיפוסים של הפרמטרים. זה מה שמאפשר לשתיים מהן להיות באותו שם בקוד שלכם.

| C, ב-Linux x86_64 | Carla |
| --- | --- |
| `char`, `unsigned char` | `int8`, `uint8` |
| `short`, `int`, `long` | `int16`, `int32`, `int64` |
| `float`, `double` | `float32`, `float64` |
| `const char *` | `c_strz` |
| `void *`, מצביע לפונקציה | `generic_ptr`, `fn_ref` |
| `struct { int32_t a; double b; }` | `\|int32, float64\|`, עם אותה פריסה |

# מרחבי שמות וסמלים {#namespaces}

קבצו שמות בלי קידומות, ותנו לסמל שם שני בלי פונקציה עוטפת: `set_symbol!` לא עולה אף קריאה.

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

גם טיפוסים, קבועים ו-`extend` יכולים להיות במרחב שמות. אפשר לפתוח את אותו מרחב שמות יותר מפעם אחת, ובתוכו השמות שלו לא צריכים את הקידומת.

## עם טיפוסים וקבועים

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

בתוך מרחב השמות `tax` ו-`Item` הם שמות קצרים, ומבחוץ תמיד יש לפניהם `shop.`.

## מרחב שמות או ייבוא?

`const shapes := @import("./shapes.crl");` כבר שם את כל הקובץ מאחורי שם, שמי שמייבא בוחר. זה מספיק כמעט לכל ספרייה. `namespace` הוא למקרה שהשם חייב להיות זהה לכולם, או ליותר מקבוצה אחת בקובץ.

# מאקרואים {#macros}

הקדם-מהדר, Norn, חוזר על קוד עבורכם לפני שהמהדר רואה אותו. זו הדרך הקצרה ביותר לתת את אותה מתודה להרבה טיפוסים.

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

מאקרו הוא פרטי לקובץ שלו, ו-`our @define` או `our @match` נותנים אותו גם למי שמייבא את הקובץ.

## ערכים

ערך הוא ליטרל אחד: מספר, טקסט, `true`, `false` או `nil`. לכל קוד אחר השתמשו בסוגריים מסולסלים.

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

## פרמטרים

פרמטר יכול לומר מה הוא מקבל, ולכן טעות מופיעה בקריאה ולא בתוך המאקרו. לאותו שם יכולות להיות כמה צורות, שנבחרות לפי הארגומנטים.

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

| סוג | מקבל |
| --- | --- |
| `identifier` | שם |
| `literal`, `string`, `int` | כל ליטרל, טקסט, שלם |
| `expr` | ביטוי |
| `type` | טיפוס |
| `block` | `{ ... }` |
| `token`, `tt` | אסימון אחד; אסימון אחד או קבוצה שלמה |
| `any` | כל מה שבא, כמו בלי סוג |
| `\|a, b\|` | טאפל של סוגים: `p::0` ו-`p::1` הם הפריטים שלו |
| `[]kind` | כל מספר מהם: `list::len` סופר אותם |

## הוא חוזר על הטקסט

ארגומנט הולך לכל מקום שבו מופיע השם שלו, והוא לא ערך שחושב קודם. קריאה שמופיעה פעמיים רצה פעמיים:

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

השורה השנייה מראה את המלכודת האחרת: `3 * 2 + 2` הוא 8. שימו את הגוף של מאקרו שהוא חישוב בין `.( )`, כמו ב-`@define DOUBLE(a) { .(a + a) }`. וכשפונקציה יכולה לעשות את העבודה, השתמשו בפונקציה.

## פקודות

מאקרו יכול להיות כמה שורות של פונקציה. בקריאה אין `;`:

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

משתנה שהמאקרו מצהיר עליו נשאר בפונקציה שלכם, ולכן שתי קריאות באותו בלוק מצהירות עליו פעמיים, וזו שגיאה. זו עוד סיבה להעדיף פונקציה.

## טיפוס לכל טיפוס

מה שמאקרו עושה ושום דבר אחר לא יכול הוא לכתוב טיפוסים שלמים:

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

## ארגומנט מהסוג הלא נכון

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
מאקרו רץ לפני שהמהדר מכיר טיפוס כלשהו. כדי להחליט לפי טיפוס, השתמשו ב-[רפלקציה](carla/reflection); כדי להחליט לפי מכונה, השתמשו ב-[constexpr](carla/constexpr).

## References
- חזרה על קוד ובחירה שלו|carla/norn-control
- תחביר משלכם|carla/match
- Norn|https://github.com/devlucasfs/norn

# חזרה על קוד ובחירה שלו {#norn-control}

טבלת ערכים שנכתבת פעם אחת יכולה להפוך לקבועים, לפונקציות ולבדיקה שהם מסכימים. כשמוסיפים שורה לטבלה, שום דבר אחר לא נשכח.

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

| אחרי `in` | עובר על |
| --- | --- |
| `0..4`, `0..=4` | מספרים, בלי הסוף ואיתו |
| `range(0, 10, 2)` | מספרים עם צעד |
| `(a, b, c)` | רשימה של כל דבר |
| `(\|a, 1\|, \|b, 2\|)` | רשימה של טאפלים, עם שם לכל פריט: `@for \|k, v\| in ...` |
| `$name` | רשימה שנמצאת ב-`@define name { (a, b, c) }` |

`sep ", "` בא בין הסיבובים, ו-`$_index` הוא מספר הסיבוב, החל מ-0. `@zip` עובר על כמה רשימות באותו זמן:

```carla
@zip name, value in (one, two), (1, 2) { const $name := $value; }

-- in main
io.printf("% %\n", one, two);
```

```output
1 2
```

## תנאים

`@if` שומר בלוק וזורק את האחרים. `@assert` עוצר את הבנייה עם ההודעה שלכם.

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

ההשוואות הן `eq`, `ne`, `lt`, `le`, `gt` ו-`ge`, מחוברות עם `and`, `or` ו-`not`. שם לבדו נכון כשהוא מוגדר.

```carla | fails
@define WORD 2;
@assert WORD ge 4, "the word is too small";

-- in main
io.println("never built");
```

```output
Norn: @assert failed: the word is too small
```

## קובץ בתוך התוכנית

`@embed` הוא הטקסט של קובץ, ולכן הקובץ הבינארי לא צריך אותו בזמן הריצה:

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

## הרשימה עם שם

כשמשתמשים באותה רשימה בהרבה מקומות, כתבו אותה פעם אחת:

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

הוסיפו צבע לרשימה, והקבוע והטקסט מגיעים איתו.

## אחד בתוך השני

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

בקובץ הבינארי יש את תשע הקריאות, זו אחר זו, כי הקדם-מהדר כתב אותן. להרבה סיבובים השתמשו ב-[לולאה](carla/loops) של השפה, שהיא קטע קוד אחד שחוזר.

שגיאה בתוך `@for` מצביעה על השורה של ה-`@for`, כי השורות שהוא יצר אינן בקובץ שלכם.

# תחביר משלכם {#match}

`@match` מחליף תבנית של אסימונים בתבנית אחרת, בכל מקום שהיא מופיעה. בלוק כמו `unless`, או שפה קטנה לבדיקות שלכם, לא צריכים לחכות שיהיו במהדר.

```carla
@match { unless(cond:$expr) body:$block } { if !.($cond) $body }

-- in main
let ready := false;
unless(ready) { io.println("not ready"); }
```

```output
not ready
```

האסימון הראשון הוא העוגן וחייב להיות מילולי, כמו `unless`. ‏`name:$kind` לוכד קטע, עם [הסוגים של המאקרואים](carla/macros), ו-`$name` שם אותו בתבנית. `#$name` שם אותו כטקסט.

```carla
@match { show value:$expr; } { io.printf("% = %\n", #$value, $value); }

-- in main
let a := 2;
show a + 3;
```

```output
a + 3 = 5
```

## קטעים שחוזרים

`name..$( ... )` לוכד קבוצה פעמים רבות. אחריו באים המפריד וכמה: `*` לכל מספר, `+` ללפחות אחד.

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

בתבנית, `$items::v` הוא הקטע של הסיבוב הזה. `..$( ... )` חוזר עם אותו מפריד של התבנית, ו-`...$( ... )` בלי מפריד.

קטע שאולי לא יופיע הוא קבוצה עם `?`:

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

## האם זה שווה?

מי שקורא את הקוד שלכם מכיר Carla, ולא מכיר את התחביר שלכם. לפונקציה יש שם לחפש וטיפוס לבדוק, והעורך עוקב אחריה. שמרו את `@match` למה שפונקציה לא יכולה: לקבל בלוק, או צורה עם מילים משלה, כמו בטבלת בדיקות:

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
`$expr` נמשך עד האסימון הבא של התבנית, ולכן שימו אחד אחריו: `unless(cond:$expr)` עובד, ו-`unless cond:$expr body:$block` היה לוקח גם את הבלוק.

# הערות {#notes}

איבר של טאפל יכול לשאת מטא-נתונים בין גרשיים הפוכים. המהדר קורא אותם, התוכנית לא משלמת עליהם, והפריסה לא משתנה.

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;

-- in main
io.println(@note(Person, 1, "json"));
```

```output
years
```

הערות הן זוגות `key:"value"` מופרדים ברווחים, כמו ה-struct tags של Go. לפי המוסכמה, `id` הוא השם של האיבר ו-`json` הוא המפתח שלו ב-JSON. כל מפתח אחר הוא שלכם לשימוש.

## שמות לאיברים

`@destruct` מצהיר על משתנה לכל איבר, בשם של הערת ה-`id` שלו או של מפתח אחר:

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

## האיברים עצמם

מה ש-`@destruct` נותן תלוי במה שנותנים לו. מ**מצביע**, כל שם הוא האיבר עצמו: שינוי שלו משנה את הטאפל. מ**ערך**, כל שם הוא עותק.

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

זה לא עולה כלום, והמתודות של טאפל גדול נעשות קלות לקריאה כמו אלה של מחלקה. `&life` הוא הכתובת של האיבר. השמות חייבים להיות פנויים: פרמטר או משתנה בשם `life` באותה פונקציה היה שגיאה.

איברים בלי ההערה מדולגים, ועדיין יש להם את המספר שלהם.

## מה יכול להשתבש

ההערות נבדקות בזמן ההידור. ערך בלי מירכאות, מפתח פעמיים או רווח חסר הם שגיאות בשורה של הטיפוס, וכך גם בקשה למפתח שלא נמצא:

```carla | fails
using Player = |c_strz `id:"name"`|;

-- in main
io.println(@note(Player, 0, "json"));
```

```output
member 0 of `Player` has no note key `json`
```

כדי לשאול קודם, יש `@hasnote`.

## References
- קריאת ההערות|carla/reflection

# רפלקציה של טיפוסים {#reflection}

שאלו את המהדר על טיפוס וקבלו ערך רגיל. אין טבלה של טיפוסים בקובץ הבינארי, כמו שיש ב-Go או ב-Java.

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

`T / v` אומר שהמובנה מקבל טיפוס או ערך. אינדקסים ומפתחות חייבים להיות ליטרלים.

| מובנה | תוצאה |
| --- | --- |
| `@typeof(v)` | הטיפוס של `v`, שאפשר להשתמש בו היכן שבא טיפוס |
| `@typename(T / v)` | השם של הטיפוס |
| `@sizeof(T / v)`, `@alignof(T / v)` | גודל ויישור בבתים |
| `@offsetof(T / v, i)` | ההיסט של האיבר `i` בבתים |
| `@typeinfo(T / v)` | שם, גודל, יישור ומספר האיברים |
| `@fieldinfo(T / v, i)` | טיפוס, היסט, גודל והערה של איבר |
| `@note(T / v, i, "key")`, `@hasnote(...)` | הערך של מפתח; האם הוא קיים |
| `@fieldindex(T / v, "key", "value")` | האינדקס של האיבר עם ההערה הזאת |
| `@field(ptr, "key", "value")`, `@field(ptr, i)` | האיבר עצמו, לקריאה או לכתיבה |

## איבר לפי ההערה שלו

`@field` מוצא איבר לפי שם במקום לפי מיקום, ולכן הוספה של אחד בתחילת הטאפל לא שוברת כלום:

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

## מעבר על כל האיברים

האינדקס חייב להיות ליטרל, ו-[@for](carla/norn-control) כותב ליטרלים. יחד הם מבקרים בכל איבר של טיפוס:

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

כדי לכתוב ערך עם שמות האיברים שלו לא צריך את זה: `io.printf("%:#\n", player)` עושה זאת.

## מה שואלים, ומה לא נשמר

כל אלה נענים בזמן ההידור, והתשובה היא מספר או טקסט בתוכנית. לכן הטיפוס והאינדקס חייבים להיות ידועים שם. טיפוס שמגיע בזמן הריצה לא קיים ב-Carla: כדי לבחור לפיו, השתמשו ב-[enum](carla/enum) ששומרים ליד הערך.

## References
- טיפוסים ואיברים כערכים|carla/type-builtins

# טיפוסים כערכים {#type-builtins}

קוד לכל טיפוס צריך את הטיפוסים של החלקים שלו. המובנים האלה נותנים אותם, ואפשר להשתמש בהם היכן שבא טיפוס, ולכן מאקרו שיוצר מכל או סריאליזציה לא צריך רשימת מקרים. הם צריכים טיפוס אמיתי, ולא את ה-`T` של [concept](carla/generics).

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

`@kind` מסתכל דרך השמות האחרים של טיפוס ונותן `int`, `uint`, `float`, `bool`, `string`, `c_strz`, `tuple`, `array`, `pointer` או `void`.

## שם שמגיע בזמן הריצה

`@field` צריך את השם בקוד המקור. `@setfield` ו-`@getfield` מקבלים כל `c_strz`, כמו אחד מטופס או משורת פקודה, וצריכים את `reflect`:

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

גם הטיפוס של הערך בוחר את האיבר: התוצאה היא `false`, ושום דבר לא משתנה, כשלאף איבר **מהטיפוס הזה** אין את השם. כשהשם הוא ליטרל שני הדברים נבדקים בזמן ההידור, ומספר לוקח את הטיפוס של האיבר: `@setfield(&p, "id", "age", 30)`.

## מה @kind ו-@zero נותנים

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

`@zero` עובד עבור מספר, טאפל, מצביע ומערך: כל הבתים שלו הם אפס.

# JSON {#json}

קריאה אחת הופכת טיפוס ל-JSON, והמפתחות כבר בקובץ הבינארי: המהדר עובר על הטיפוס, ולכן שום דבר לא מתגלה בזמן הריצה.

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
| טאפל עם הערות `json` או `id` | אובייקט; המפתח הוא הערת ה-`json`, או אחרת ה-`id` |
| איבר עם `json:"-"` | מושמט |
| טאפל בלי ההערות האלה, מערך | מערך |
| שלמים בכל גודל, `char` | מספר, עם כל הספרות |
| נקודה צפה | מספר, או `null` עבור אינסוף או NaN |
| `string`, `heap_string`, `c_strz` | מחרוזת עם escapes, או `null` עבור מצביע ריק |

## רשימות ודברים בתוך דברים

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

זו תמיד שורה אחת, בלי רווחים. כדי שמישהו יקרא, `%:#` טוב יותר.

ב-JSON יש רק סוג אחד של מספר, ותוכניות רבות קוראות אותו כ-`float64`: שלם מעל 9007199254740992 עלול לאבד שם את הספרות האחרונות. אם לא Carla קוראת אותו, שלחו את הגדולים כטקסט.

## Footer
התוצאה מוקצית: שחררו אותה עם `.deinit()`. בתוך הרחבה, השתמשו ב-`@json(self)`. איברים שהם מצביעים ומפתחות חוזרים הם שגיאות הידור.

# קריאת JSON {#json-read}

עם ארגומנט שני `@json` הולך לכיוון השני: מטקסט לערך מהטיפוס שלכם, שכבר נבדק. לא הולכים על עץ של צמתים כדי לגלות שמספר היה מחרוזת.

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

הטקסט הוא `string`, `heap_string` או `c_strz`. התוצאה היא הערך, האם זה הצליח, השגיאה, והבית בטקסט שבו השגיאה.

- האיברים מגיעים בכל סדר. מפתח שאין לטיפוס מדולג, ואיבר שאין בטקסט נשאר אפס, כמו אחד שהוא `null`.
- מערך, או טאפל בלי הערות, צריך בדיוק את מספר הערכים שיש לו.
- שלמים נבדקים מול גודל הטיפוס, ונקודה צפה מעוגלת לקרוב ביותר.
- המחרוזות מוקצות. `@jsonfree(&p)` משחרר את כל אלה של ערך. אחרי שגיאה אין מה לשחרר: הערך הוא אפס.

## לתוך ערך שקיים

עם מצביע במקום הטיפוס, הוא ממלא את הערך ונותן רק את שלוש התוצאות האחרונות:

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

הוא מחליף את האיברים בלי לשחרר את המחרוזות הישנות, ולא נוגע באלה עם `json:"-"`.

## מה כל שגיאה אומרת

השגיאה היא טקסט קבוע והבית נספר מ-0. כך אפשר להראות את המקום למי שכתב את הקובץ:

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

אם מפתח מופיע פעמיים, האחרון מנצח. אי אפשר להבדיל בין איבר שחייב להיות שם לבין אחד שהוא אפס, ולכן בדקו אותו אחרי הקריאה.

## Footer
אי אפשר לקרוא נקודה צפה של יותר מ-64 ביט ומצביעים.

# ייבוא {#imports}

מודול הוא ערך עם שם שאתם בוחרים, ומה שהוא מראה לאחרים מסומן ב-`our`. שום דבר לא דולף בטעות, כמו מאקרו מ-header של C.

```carla
const io := @import("stdio");     -- everything under the name `io`
..@import("strings");             -- straight into this file, like a C #include

-- in main
io.println("imported");
```

```output
imported
```

שם הוא ספרייה של `~/.carla/libs`. נתיב שמתחיל ב-`./` הוא קובץ, יחסית לזה שמייבא אותו.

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

- קובץ מהודר רק פעם אחת, גם אם כמה קבצים מייבאים אותו. כדי לחזור עליו בכל `..@import`, התחילו את הקובץ ב-`@pragma always`.
- בתוך ספרייה, `@outside { ..@import("strings"); }` משאיר את הייבוא הזה מחוץ למרחב השמות שהספרייה מיובאת אליו.
- שני קבצים יכולים לייבא זה את זה עם `..@import`, אבל לא עם שם.

## מה קובץ מראה

פונקציות וטיפוסים גלויים למי שמייבא את הקובץ שלהם. קבועים, שמות של ייבוא ומאקרואים הם פרטיים, אלא אם יש להם `our`:

| צורה | השפעה |
| --- | --- |
| `our const sides := 4;` | הקבוע הולך עם הייבוא |
| `our const io := @import("stdio");` | וכך גם השם של מודול |
| `our ..@import("./colors.crl");` | מעביר הלאה את מה ש-`colors.crl` מראה |
| `our @define`, `our @redef`, `our @match` | המאקרו הולך עם הייבוא |

מאקרואים הולכים גם לכיוון השני: הקובץ המיובא מתחיל עם כל המאקרואים שיש למייבא באותה שורה, עם `our` או בלי. הוא יכול להגדיר משלו עם אותם שמות.

## איפה הוא מחפש

| ייבוא | קובץ |
| --- | --- |
| `@import("text")` | `~/.carla/libs/text.crl` |
| `@import("./shapes.crl")` | ליד הקובץ שבו השורה הזאת |
| `@import("./../libs/foo.h.crl")` | תיקייה מעליו: [חבילה](carla/packages) של הפרויקט |

קובץ שלא נמצא הוא שגיאה עם הנתיב המלא שבו חיפשו אותו:

```carla | fails
const x := @import("nothing_here");

-- in main
io.println("never here");
```

```output
can't import `nothing_here`: there is no
```

## עם שם או ישר?

| | `const io := @import("stdio");` | `..@import("strings");` |
| --- | --- | --- |
| בקוד שלכם | `io.println` | `string`, בלי כלום לפניו |
| שתי ספריות עם אותו שם | אין בעיה | שגיאה |
| `extend` של הספרייה | עובד בכל הקובץ | אותו דבר |

כלל טוב הוא לתת שם למה שיש בו פונקציות, כמו `io`, ולהביא ישר את מה שיש בו בעיקר טיפוסים ומתודות, כמו `strings` ו-`text`.

כל קובץ חייב לייבא את מה שהוא משתמש בו. מה שהקובץ שייבאתם הביא לעצמו נשאר שם, אלא אם הוא אומר `our`.

`@import` בא בראש קובץ, אף פעם לא בתוך פונקציה, ומה שלא בשימוש לא נכנס לתוכנית.

## References
- הספרייה הסטנדרטית|stdlib/overview

# יעדים בזמן ההידור {#constexpr}

`constexpr` כולל בלוק רק כשהתנאי שלו נכון עבור היעד. המימושים האחרים אף פעם לא מגיעים לתוכנית, ולכן קובץ אחד יכול להכיל Linux, ‏Windows ומיקרו-בקר.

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

התנאים הם ביטויי Lua, שמוערכים על ידי Runa עם ההגדרות של `core/constexpr.lua`, שכל פרויקט יכול לשנות.

| שם | מכיל |
| --- | --- |
| `arch` | `x86_64`, `aarch64`, `xtensa_lx7`, `avr`, `llvm`... |
| `os` | `Linux`, `Windows`, `Darwin`, `"android"`, `NO_OS`... |
| `larch` | עם `-t llvm`, המכונה שנבחרה על ידי `--larch` |
| `chip` | עם `--larch` ושבב, השם שלו |
| `libc` | `gnu` כשהתוכנית מקשרת את זו של המערכת, או אחרת `none` |
| `floats`, `wide`, `pretty` | 1 כשהתוכנית משתמשת בנקודה צפה, במספרים של יותר מ-64 ביט, או ב-`%:#` |

הוא בא גם סביב הצהרות, מחוץ לפונקציה: `constexpr(runa: os == Linux and arch == x86_64) { ... }`.

## קבועים וטיפוסים

סביב הצהרות, לכל יעד יכולים להיות משלו. שאר התוכנית משתמש בשם ולא יודע איזה מהם זה:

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

אין `else`. כתבו את התנאי ההפוך, או, בפונקציה, שימו `return` בבלוק ואת מה שנשאר אחריו.

## התנאים

אלה של Lua: ‏`==`, ‏`~=` עבור שונה, `and`, `or`, `not`.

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

שני דברים לדעת, כי הם לא נותנים שגיאה:

- **בלי סוגריים.** Runa עדיין לא מבינה אותם בתנאי: `arch == x86_64 and (os == Linux or os == Darwin)` תמיד שגוי. פתחו אותו: `arch == x86_64 and os == Linux or arch == x86_64 and os == Darwin`.
- **שם שלא קיים הוא `nil`.** ‏`os == Linus` שגוי בכל היעדים, והבלוק נעלם בשקט.

בבלוק שלא נבחר הסוגריים המסולסלים חייבים להיות תקינים, ותו לא: המהדר לא קורא את מה שבתוכו, ולכן שגיאה שם מופיעה רק ביעד השני. בנו לכולם מדי פעם.

## מה שאין ליעד

פונקציה עם `@error("why")` במקום הגוף שלה קיימת רק כדי להסביר את עצמה. מי שקורא לה מקבל את הטקסט שלכם, בשורה של הקריאה, ולא שגיאה מוזרה של המקשר:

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

אם איש לא קורא לה, אין שגיאה. לבדו בבלוק, `constexpr(runa: os == Windows) { @error("why"); }` עוצר את הבנייה של היעד הזה כשהקובץ מיובא.

## References
- הוסיפו הגדרות משלכם|runa/definitions

# רמה נמוכה {#low-level}

קריאות מערכת וכתובות של פונקציות הן חלק מהשפה. בלי תכונות של המהדר ובלי libc באמצע.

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

| מילה | שימוש |
| --- | --- |
| `syscall! 0xNN(...)` | קריאת מערכת ישירה, עם המספר של היעד שלכם. נותנת `int` |
| `extern T name = fn(...);` | פונקציה שמוגדרת במקום אחר, כמו ב-C |
| `export T name = fn(...) {...}` | שומר את שם הסמל הגולמי, כדי שאחרים יקשרו |
| `reg[...]` | [אוגר](carla/registers), פורט קלט-פלט או כתובת בזיכרון |
| `asm!("...")` | [הוראות של המעבד](carla/asm), עם המשתנים שלכם באוגרים שלו |

## מה קריאה נותנת

המספר של הקריאה והארגומנטים שלה הם של המערכת, ולא של ספריית C. ב-Linux תוצאה שלילית היא השגיאה, בסימן הפוך: אין `errno`.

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

-9 הוא `EBADF`, "bad file descriptor". לאותה קריאה יש מספר אחר בכל מכונה:

| קריאה | Linux x86_64 | Linux ARM64 |
| --- | --- | --- |
| `read` | `0x0` | `0x3f` |
| `write` | `0x1` | `0x40` |
| `close` | `0x3` | `0x39` |
| `getpid` | `0x27` | `0xac` |
| `exit_group` | `0xe7` | `0x5e` |

לכן `syscall!` נכנס ל-[constexpr](carla/constexpr), עם המכונה שהוא מיועד לה. לקבצים, לזמן ולזיכרון [הספרייה הסטנדרטית](stdlib/overview) כבר עשתה זאת, בכל המערכות.

# אוגרים וחומרה {#registers}

אוגר של שבב נכתב כמה שהוא: מקום, הרוחב שלו והביטים שלו. המדריך של השבב והקוד שלכם משתמשים באותם מספרים, בלי header של היצרן באמצע.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    reg[io, 0x04, 8, 5..6] = 0b1;      -- DDRB, bit 5: the LED pin is an output
    reg[io, 0x05, 8, 5..6] = 0b1;      -- PORTB, bit 5: LED on
    while true { }
}
```

החלקים הם הסוג, השם או הכתובת, הגודל בביטים ואז, תמיד אופציונלי, מה מותר לעשות איתו, נתיב או כמה ביטים.

| מקום | משמעות |
| --- | --- |
| `reg[reg, ax, 64]` | אוגר כללי |
| `reg[sreg, ccount, 32]` | אוגר מיוחד |
| `reg[vreg, xmm0, 128]` | אוגר SIMD |
| `reg[vreg, xmm0, 128, u32, 2]` | נתיב 2 שלו, כשרואים אותו כ-`uint32`: ‏`u8` עד `u128`, `i8` עד `i128`, `f16` עד `f64` |
| `reg[mem, 0x2000, 32]` | כתובת ממופה לזיכרון |
| `reg[io, 0x25, 8]` | פורט קלט-פלט |
| `reg[mem, 0x2000, 32, ro]` | קריאה בלבד; גם `wo`, כתיבה בלבד, ו-`rw` |
| `reg[io, 0x25, 8, 0..3]`, `0..=2` | רק הביטים האלה |

מקום שלם הוא ערך כמו כל אחר. ביטים נכתבים עם `=` וליטרל בינארי, ונקראים עם `.*` ו-`as`:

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

## האם הוא קיים?

`reg_ok[...]` הוא `bool` של זמן ההידור שאומר אם המקום תקין. `reg[...]` עם מקום לא תקין הוא שגיאת הידור.

```carla
-- in main
io.printf("% %\n", reg_ok[vreg, xmm0, 128, u32, 2], reg_ok[vreg, xmm0, 128, u32, 7]);
```

```output
1 0
```

## Footer
המהדר לא שומר את האוגרים שאתם נוקבים בשמם: בין שתי שורות שלכם גם הוא יכול להשתמש בהם. לפינים, לטורי, ל-SPI ול-I2C עם שמות, יש [hal](stdlib/hal).

## References
- אוגרים עם שדות|carla/register-types
- רכיבים היקפיים|carla/peripherals
- שבבים וליבות|morgana/microcontrollers

# אוגרים עם שדות {#register-types}

לביטים של אוגר יכולים להיות שמות וטיפוסים. כותבים פעם אחת את מה שהמדריך אומר, והמהדר עושה את ההזזות והמסכות, ודוחה את מה שהחומרה לא הייתה מקבלת.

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

שדה הוא הביטים שלו, השם שלו ואם רוצים, טיפוס: [enum](carla/enum), עם שם או כתוב במקום, או שלם בלי סימן. בלי טיפוס, ביט אחד הוא `bool` ויותר הם מספר.

הטיפוס בא במקום הגודל של [אוגר](carla/registers):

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

| לפני השם | משמעות |
| --- | --- |
| כלום, או `rw` | נקרא ונכתב |
| `ro` | רק נקרא: כתיבה אליו היא שגיאה |
| `wo` | רק נכתב: קריאה שלו היא שגיאה, וגם `..`, כי איש לא יודע מה היה שם |
| `w1c` | כתיבת 1 עושה משהו, כמו ניקוי דגל, ו-0 לא עושה כלום |

## הדגלים שלא מנקים בטעות

כדי לשנות שדה אחד, האוגר נקרא, משתנה ונכתב. אם דגל `w1c` היה 1, כתיבה חזרה שלו הייתה מנקה אותו, והייתם מאבדים אותו. כאן כתיבה שלא נוגעת לדגל הזה שמה שם 0: ‏`UCSR0A.double_speed = true;` לא נוגע ב-`sent`, ו-`UCSR0A.sent = true;` מנקה אותו.

אוגר שאין בו עוד משהו לשמור לא נקרא קודם, וביט אחד לבדו הוא `sbi` או `cbi` יחיד ב-Arduino Uno.

## פונקציות משלו

עם [extend](carla/extend), לטיפוס של אוגר יש פונקציות. `self` הוא האוגר עצמו, ולכן מה שהן כותבות הולך לחומרה, עם אותה זהירות לגבי `w1c`:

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

`self.* = { .., double_speed: true };` משנה כמה שדות בבת אחת. פונקציה בלי `self` שייכת לטיפוס: `Status.after_reset()`. כל `Status*` עובד באותה דרך, ו-`&UCSR0A` נותן אחד.

## עותק

`let r := UCSR0A;` הוא שם נוסף לאוגר: כל שימוש קורא אותו. `UCSR0A.*` הוא מה שיש בו עכשיו, כדי להסתכל על הרבה שדות בקריאה אחת.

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

## לנסות בלי לוח

ערך של הטיפוס הוא רק מספר, ולכן אפשר לבדוק את ההזזות ב-PC לפני שהחומרה מגיעה:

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

## מה הוא דוחה

ערך גדול מדי לביטים שלו, שדה שלא קיים וכתיבה במה שרק נקרא לא מהודרים:

```carla | fails
using Motor = reg[8] { 1..=2: speed uint8 };

-- in main
let motor := Motor { speed: 9 };
```

```output
9 doesn't fit in the 2 bit(s) of the field `speed`
```

מספר שידוע רק בזמן הריצה נחתך לביטים של השדה, בלי לגעת באלה שלידו.

## Footer
הערך של עותק, או של `Control { ... }`, הוא רק מספר בזיכרון: שם, ל-`ro` ול-`w1c` אין משמעות, אלא אם עוברים דרך מצביע אליו. פונקציה מקבלת את הכתובת, ולכן לאוגר שאינו `mem` אין אחת. כתיבה עם `..` או לשדה אחד אינה פעולה אחת: אם פסיקה משנה את אותו אוגר, כבו את הפסיקות סביבה.

## References
- רכיבים היקפיים|carla/peripherals
- Enums|carla/enum

# רכיבים היקפיים {#peripherals}

רכיב היקפי הוא הרבה אוגרים מכתובת אחת. `reg` בלי גודל אומר איפה כל אחד נמצא, בבתים מההתחלה.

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

`USART0` הוא `Usart*`: פונקציה מקבלת אותו כמו כל מצביע, ועובדת לכל אלה מאותו סוג. מה שמאחוריו הוא תמיד החומרה, ולכן כל קריאה וכל כתיבה מתבצעות, בסדר שכתבתם.

אוגר יכול להיות שלם, טיפוס עם [שדות](carla/register-types) או בלוק אחר, עם `ro` או `wo` לפני השם שלו. הרבה שווים הם רשימה, ו-`step` אומר את הבתים מאחד לבא:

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

## פונקציות משלו

`extend` נותן פונקציות לרכיב היקפי, ולכל אלה מאותו טיפוס יש אותן:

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

זה עובד גם לטיפוסים ש-`carla regs` כותב: `extend chip.USART0_REGS { ... }`.

## כתובת של זמן ריצה

הכתובת של `reg[mem, ...]` יכולה להיות כל ביטוי. עם בלוק, הוא נותן את המצביע:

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

## מתוך הקובץ של היצרן

לא חייבים לכתוב אותם. `carla regs` קורא את הקובץ שמתאר את השבב, SVD (‏ARM, ‏RISC-V, ‏ESP32) או ATDF (‏AVR), וכותב את קוד ה-Carla עם השמות של המדריך:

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

| דגל | מה הוא עושה |
| --- | --- |
| `--file`, `-f` | ה-SVD או ה-ATDF |
| `--only`, `-n` | רק הרכיבים האלה, עם פסיק ביניהם |
| `--output`, `-o` | לאן לכתוב. בלעדיו, הקוד הולך לטרמינל |

## Footer
הקוד טוב כמו הקובץ. הרבה מהם, כמו אלה של ST, לא אומרים אילו דגלים מתנקים בכתיבה: הסתכלו במדריך והוסיפו את ה-`w1c`. עבור AVR, ‏`carla regs` כבר מכיר את הדגלים של ה-ATmega הקלאסיים.

## References
- אוגרים עם שדות|carla/register-types
- שבבים וליבות|morgana/microcontrollers

# אסמבלי בתוך הקוד {#asm}

להוראה שאין לשפה. `asm!` לוקח את הטקסט, ואז את האופרנדים שאומרים אילו מהערכים שלכם נכנסים ויוצאים, ובאילו אוגרים. המהדר שומר ומשחזר סביבו את מה ששאר הפונקציה צריכה.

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

`{0}` הוא האופרנד הראשון, `{1}` השני, בסדר שכתבתם אותם.

| אופרנד | מה הוא עושה |
| --- | --- |
| `in(R) value` | הערך נמצא ב-`R` כשהטקסט מתחיל. הטקסט חייב להשאיר אותו כפי שהיה: כדי לשנות אותו יש `inout` |
| `out(R) place` | מה שהטקסט משאיר ב-`R` הולך למשתנה או ל-`p.*` |
| `out(R) type` | אותו דבר, אבל זה הערך של ה-`asm!`. רק אחד |
| `inout(R) place` | הערך נכנס, ומה שיש שם בסוף יוצא |
| `clobber(R, ...)` | אוגרים אחרים שהטקסט משנה. אין להם מספר בטקסט |

`R` הוא שם של אוגר, כמו `rax`, `xmm0`, `x3`, `r24` או `a8`. כשכל אחד יתאים, זה `reg`, או `vreg` לאוגר של נקודה צפה, והמהדר בוחר אחד פנוי. אופרנד הוא שלם של עד 64 ביט, מצביע, `float32` או `float64`.

## אוגרים עם שם

יש הוראות שבוחרות את האוגרים שלהן. נקבו בשמם, ושימו ב-`clobber` את אלה שמשתנים ושאתם לא רוצים. אם תשכחו אחד, ייתכן שלמהדר יש שם משהו שלכם. הדגלים והזיכרון תמיד נחשבים כאילו השתנו.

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

טקסטים עם פסיק ביניהם הם שורות נפרדות, וכך גם אלה עם `;` בתוך טקסט אחד.

## גדלים

לאוגר בטקסט יש את הגודל של הטיפוס: `uint32` ב-`rax` נכתב `eax`. מספר אחרי ה-`:` מבקש גודל אחר.

```carla
-- in main
let n := 0 as ulong;
asm!("mov {0:32}, 0x1234; mov {0:8}, 0xFF", out(reg) n);
io.printf("%\n", n == 0x12FF);
```

```output
1
```

| מעבד | `reg` | `vreg` |
| --- | --- | --- |
| x86_64 | `{0:8}`, `{0:16}`, `{0:32}`, `{0:64}` | `{0:128}`, `{0:256}` |
| ARM64 | `{0:32}`, `{0:64}` | `{0:32}`, `{0:64}`, `{0:128}`, `{0:v}` |
| AVR | `{0:0}`, `{0:1}`...: בית אחד של האופרנד, כל אחד באוגר שלו | אין |
| Xtensa | רק `{0}`, של עד 32 ביט | אין |

## תוויות

השתמשו בתווית שהיא רק מספר, וב-`b` (לפני) או `f` (אחרי) כדי לקפוץ אליה. תווית עם שם יכולה להופיע רק פעם אחת בתוכנית. ב-x86_64, הימנעו מ-`0:` ומ-`1:` בקפיצה, כי `0b` ו-`1b` יכולים להיקרא כמספרים בינאריים.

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

## טקסט אחד לכל מעבד

הטקסט הוא של מעבד אחד: התחביר של Intel ב-x86_64, ומה שהאסמבלר מקבל באחרים. סוגר מסולסל של הטקסט נכתב פעמיים, `{{`. ב-Arduino Uno:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    let n := 1000 as uint16;
    asm!("swap {0:0}; com {0:1}", inout(reg) n);     -- its two bytes
    asm!("sbi 0x04, 5; sbi 0x05, 5");                -- no operands: the LED
    while true { }
}
```

לספרייה שעובדת בהרבה מעבדים, בחרו עם [constexpr](carla/constexpr).

## Footer
האוגרים של המחסנית ושל המסגרת (`rsp` ו-`rbp` ב-x86_64) לא יכולים להיות אופרנדים. הוראה או אוגר שגויים הם שגיאה של האסמבלר או של Morgana, שלא מראה את השורה בקובץ שלכם.

## References
- אוגרים וחומרה|carla/registers
- מה Morgana עושה מזה|morgana/asm

# Volatile {#volatile}

לזיכרון שמשתנה בלי הקוד שלכם: אוגר של החומרה, או משתנה שפסיקה כותבת. בלי `volatile!` המהדר עלול לקרוא אותו פעם אחת ולשמור את הערך לתמיד.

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

כל קריאה וכל כתיבה דרך מצביע מתבצעת, פעם אחת, ובסדר שכתבתם. משתנה של הפונקציה נחשב כשלוקחים את הכתובת שלו עם `&`.

הוא בא אחרי הפרמטרים, ויכול לבוא יחד עם [nopanic!](carla/panic): ‏`fn() volatile! nopanic! { ... }`, ועם [unsafe!](carla/if). הפונקציות שהוא קורא להן אינן volatile, אלא אם הן אומרות זאת.

## האם אני צריך את זה?

| מקרה | השתמשו ב- |
| --- | --- |
| אוגר עם טיפוס, כמו `UCSR0A.can_send` | כלום: הוא תמיד נקרא ונכתב |
| `reg[mem, ...]` או `reg[io, ...]` | כלום |
| מצביע לכתובת של החומרה, כמו `0x40020014 as uint32*` | `volatile!` |
| משתנה שפסיקה משנה | `volatile!`, והפסיקות כבויות סביב מה שיש בו יותר מבית אחד ב-Uno |
| משתנה של שני תהליכונים | [פעולות אטומיות](carla/atomics) או mutex |

לולאה ריקה שממתינה היא המקום שבו רואים את זה: בלי `volatile!`, ‏`while ready.* == 0 {}` עלולה לקרוא פעם אחת ולא להסתיים לעולם.

## Footer
זה לא אומר דבר על תהליכונים או ליבות אחרים: המעבד עדיין יכול להראות להם את הכתיבות בסדר אחר. לשם כך יש [פעולות אטומיות](carla/atomics).

## References
- אוגרים וחומרה|carla/registers

# פעולות אטומיות {#atomics}

מספר ששני תהליכונים משנים באותו זמן מאבד שינויים, כי `n += 1` הוא קריאה, חיבור וכתיבה. `atomic!` הוא פעולה אחת שאיש לא רואה באמצע.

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

| פעולה | מה עושה |
| --- | --- |
| `atomic! load(p)` | קוראת |
| `atomic! store(p, v)` | כותבת. לא מחזירה כלום |
| `atomic! swap(p, v)` | כותבת, ונותנת את מה שהיה שם |
| `atomic! add(p, v)`, `sub`, `and`, `or`, `xor` | משנה, ונותנת את מה שהיה שם **לפני** |
| `atomic! cas(p, old, new)` | כותבת `new` רק אם היה שם `old`. היא כתבה כשמה שהיא נותנת שווה ל-`old` |
| `atomic! fence()` | מסדרת את הקריאות והכתיבות שסביבה |
| `atomic! pause()` | אומרת למעבד שהלולאה הזאת רק ממתינה |

`p` מצביע לשלם של עד 64 ביט, או למצביע אחר. היכן שלמעבד יש הוראה לכך, זה כל מה שיש: `lock xadd` ב-x86_64, ‏`ldadd` ב-ARM64.

`cas` עושה כל פעולה אחרת. זו שומרת את המספר הגדול ביותר:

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

## סדר הזיכרון

מעבד יכול לתת לליבות אחרות לראות את הכתיבות שלכם בסדר אחר. הארגומנט האחרון אומר כמה מזה אתם מקבלים. בלעדיו מקבלים `.seq_cst`, החזק ביותר, שתמיד נכון:

| סדר | מבטיח |
| --- | --- |
| `.monotonic` | רק המספר הזה בטוח. למונים שאיש לא מחכה להם. לא ב-`fence` |
| `.acquire` | מה שבא אחריו נשאר אחריו. לקריאת דגל, או ללקיחת מנעול. לא ב-`store` |
| `.release` | מה שבא לפניו נשאר לפניו. לכתיבת הדגל, או להחזרת המנעול. לא ב-`load` |
| `.acq_rel` | שניהם. לא ב-`load` ולא ב-`store` |
| `.seq_cst` | שניהם, וכל תהליכון רואה אותו סדר. ברירת המחדל |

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

סדר שאין לו היגיון עבור הפעולה לא מהודר.

## מה זה לא עושה

- **שתיים ברצף אינן אחת.** בין `load` ל-`store`, תהליכון אחר יכול להיכנס. השתמשו ב-`cas`, או ב-`mutex` של [threads](stdlib/threads).
- **זה לזיכרון, ולא לאוגרים של החומרה.** טיימר ממשיך לספור בין הקריאה לכתיבה של `add`. ב-Arduino Uno, ביט אחד של פורט בטוח (`atomic! or(port, 32);`), כי זה `sbi` או `cbi` יחיד. הפעולות האחרות מכבות את הפסיקות, וזה עוצר פסיקה ולא את החומרה.

## מה כל אחת נותנת

כולן, חוץ מ-`store`, `fence` ו-`pause`, נותנות את מה שהיה שם **לפני**:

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

אם צריך את הערך החדש של `add`, חברו שוב: `atomic! add(&n, 1) + 1`. קריאה של `n` אחריו היא פעולה אחרת, ומישהו יכול היה לעבור שם באמצע.

## Footer
ב-Uno, ‏`cas` מגיע עד 32 ביט, וב-ESP32 כל פעולה היא של 32 ביט. כשהתוצאה לא חשובה, `atomic! add(n, 1);` לבדו מספיק.

## References
- תהליכונים, מנעולים וערוצים|stdlib/threads
- מה Morgana עושה מזה|morgana/atomics

# פלטפורמות יעד {#targets}

מהדר אחד מכסה מחשב שולחני, טלפון ושבב עם 2 KiB של RAM. משנים דגל, ולא את ארגז הכלים שבראש.

```shell | run
carla build                                   # this machine
carla build -t aarch64-darwin                 # macOS, from Linux too
carla build -t llvm --larch:stm32f405         # a whole firmware: .elf, .bin and .hex
carla build -t llvm --larch:riscv64-linux     # cross compiling through LLVM
carla build -t llvm --larch:armv7em+fp -o static-archive   # any Cortex-M4F, to link with your startup
```

| יעד | מכונה | צריך |
| --- | --- | --- |
| `x86_64-linux` | PC | `as`, `ld` |
| `x86_64-windows` | PC | MinGW-w64 |
| `aarch64-linux` | שרתים ולוחות ARM64 | GNU binutils עבור AArch64 |
| `aarch64-android` | טלפונים | Android NDK, או Termux בטלפון |
| `aarch64-windows` | Windows על ARM | llvm-mingw |
| `aarch64-darwin` | Apple Silicon | clang ו-`ld64.lld`, או Xcode |
| `avr_atmega328p` | ATmega328P (`-M arduino`) | `avr-gcc` |
| `xtensa_lx6` | ESP32 | ESP-IDF |
| `xtensa_lx7` | ESP32-S3 (`-M esp32s3`) | ESP-IDF |
| `wasm64-web` | [דפדפן](carla/web), או Node | כלום |
| `llvm --larch:<chip>` | `stm32f103`, `stm32f205`, `stm32f405`, `esp32c3` | LLVM; ‏ESP-IDF עבור ה-C3 |
| `llvm --larch:<core>` | כל Cortex-M, כל RV32 | LLVM וקוד האתחול של השבב שלכם |

בשבבי STM32 ‏`write()` הולך ל-USART1 ו-`alloc()` לוקח מה-RAM הפנוי, ולכן ה-hello world של הדף הזה מודפס גם שם.

## בחירת המכונה

- **PC או שרת** צריך רק את היעד. זה של המכונה הזאת הוא `auto`, והידור לפלטפורמה אחרת צריך את הכלים מהעמודה האחרונה למעלה.
- **לוח עם יעד משלו** מקבל גם `-M`, השם של הלוח: הוא מחליט על הזיכרון, על האתחול ועל מה ש-`write` עושה.
- **כל שבב אחר** עובר דרך LLVM, עם השם של השבב, אם Carla מכירה את הלוח שלו, או של הליבה שלו. עם הליבה בלבד מקבלים ספרייה לקשר עם קוד האתחול של היצרן.

`int` משתנה עם המכונה, וכך גם הספריות שיש להן היגיון בה. תהליכונים וקבצים שייכים למערכת הפעלה; `hal` שייך ללוח. פונקציה שאינה מיועדת ליעד אומרת זאת [כשקוראים לה](carla/constexpr).

כדי לבנות להרבה מכונות בבת אחת, שימו אותן ב-[תוצרי הבנייה](carla/build) של `target.eva`.

## References
- ליבות ושבבים|morgana/microcontrollers

# האינטרנט {#web}

תוכנית של Carla רצה גם בדפדפן. ה-backend הוא של Morgana, ולכן אין מה להתקין: לא LLVM ולא Emscripten.

```shell
carla build -t wasm64-web
```

התוצאה נמצאת ב-`target/wasm64-web/native-bin/`:

| קובץ | מה הוא |
| --- | --- |
| `index.html` | דף עם הכול בפנים. פתחו בלחיצה כפולה, או שימו בכל שרת |
| `program.wasm` | רק התוכנית |
| `carla.js` | מה שהתוכנית מבקשת מהדפדפן, למי שכותב דף משלו |

`print` כותב בדף ובקונסולה של הדפדפן. עם [carla-ui](https://github.com/devlucasfs/carla-ui) לתוכנית יש חלונות וכפתורים, שהם אלמנטים של הדף: האתר הזה הוא אחת מהתוכניות האלה.

## ב-Node

אותה תוכנית רצה בלי דפדפן, עם הארגומנטים וקוד היציאה שלה. זה טוב לבדיקות:

```shell
node target/wasm64-web/native-bin/carla.js target/wasm64-web/native-bin/program.wasm
```

## מה משתנה שם

- **למצביעים ול-`int` יש 64 ביט**, כמו ב-PC. הדפדפן צריך את ה-`memory64` של WebAssembly.
- **קבצים** נשמרים ב-`localStorage` של הדף, שהוא קטן, וב-Node הם אלה של הדיסק.
- **אין תהליכונים**, ואיש לא יכול לישון: `sleep` ממתין בלי לעשות כלום, והדף נעצר איתו.
- **`syscall!` ו-`asm!`** לא קיימים שם, כי אין מתחת מערכת ואין מעבד.

למה שהוא רק של האינטרנט:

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
- פלטפורמות יעד|carla/targets
- קוד לכל יעד|carla/constexpr

# שליחה ללוח {#upload}

`carla upload` מוצא את מה שנבנה, את הלוח וכלי שיש לכם, וצורב את התוכנית. כשהוא לא יכול לבחור, הוא עוצר ואומר מה חסר.

```shell
carla build -t avr_atmega328p -M arduino        # Arduino Uno
carla build -t xtensa_lx6                       # ESP32
carla build -t llvm --larch:stm32f103           # STM32F103
carla upload
```

| הוא אומר ש- | עשו כך |
| --- | --- |
| יש תוכניות של יותר ממיקרו-בקר אחד | בחרו אחת: `carla upload -t avr_atmega328p` |
| יש יותר מפורט טורי אחד | בחרו אחד: `carla upload -d /dev/ttyUSB0` |
| אי אפשר לפתוח את הפורט | הוסיפו את המשתמש שלכם לקבוצה של הפורטים הטוריים. הפקודה נמצאת בהודעה |
| לא מותקנת אף תוכנית שכותבת לשבב | התקינו אחת מאלה שבהודעה |

`carla upload --list` מראה את הכלים של כל שבב ואת הפורטים הטוריים.

## הכלי

Carla לא כותבת לשבב בעצמה: היא קוראת לתוכנית שיודעת איך. היא מנסה אותן בסדר הזה, ומשתמשת בראשונה שמותקנת:

| שבב | כלים |
| --- | --- |
| AVR | `avrdude` |
| ESP32 | `esptool`, `espflash` |
| STM32 | `probe-rs`, `openocd`, `pyocd`, `st-flash`, `dfu-util`, `stm32flash` |
| כל אחר | `probe-rs`, `openocd`, `pyocd` |

```shell
carla upload --tool openocd --programmer cmsis-dap
carla upload --programmer usbasp                # an AVR without its bootloader
```

| דגל | שימוש |
| --- | --- |
| `-t`, `--target` | איזה מתוך `target/`, כשיש יותר מאחד |
| `-T`, `--tool` | מי כותב: אחד מהטבלה, `copy`, או אחד מה-Sake שלכם |
| `-p`, `--programmer` | הצורב: `usbasp`, `stlink`, `cmsis-dap`, `jlink`... |
| `-d`, `--device` | הפורט הטורי. בלעדיו, היחיד שיש |
| `-b`, `--baudrate` | המהירות של הפורט הטורי |
| `-m`, `--mcu` | השבב, בשם שהיצרן נותן |
| `-f`, `--file` | תוכנית שלא נבנתה כאן. צריך `-m` |
| `-l`, `--list` | הכלים והפורטים |

## שבב ש-Carla לא בונה עבורו

`--file` כותב תוכנית שקושרה במקום אחר. כל שם של שבב טוב, אם הכלי מכיר אותו:

```shell
carla upload -m stm32g431cb --file firmware.elf
carla upload -m rp2040 --file firmware.elf
```

## כלי משלכם

הוא נכנס ל-[Sake](sake/overview) של הפרויקט, במרחב השמות `flash`. עם השם של השבב משתמשים בו מעצמו, ועם כל שם אחר קראו לו עם `--tool`:

```sake
flash::rp2040 {
    dependencies { }
    runner upload { `picotool load {elf} || touch {failed}` }
}
```

Carla ממלאת את `{elf}`, `{hex}`, `{bin}`, `{device}`, `{baudrate}` ו-`{chip}`. השאירו את ה-`|| touch {failed}`: כך Carla יודעת שהפקודה נכשלה.

## References
- פלטפורמות יעד|carla/targets
- פינים, טורי וכל השאר|stdlib/hal

# פרויקטים וחבילות {#projects}

פרויקט הוא ארבעה קבצים קריאים, וחבילה היא מאגר Git. אין מרשם להתחבר אליו ואין מגבלה על איך שמארגנים את השאר.

```text
workspace/
├── src/main.crl          entry file
├── core/constexpr.lua    compile-time definitions
├── target.eva            entry file, targets, precompiler
├── Sake                  build operations
└── target/               generated files
```

| פקודה | תיאור |
| --- | --- |
| `carla init` | הופך את התיקייה הנוכחית לפרויקט Carla |
| `carla build` | מהדר, עם [הדגלים האלה](carla/build) |
| `carla upload` | [שולח את התוכנית ללוח](carla/upload) |
| `carla pkg` | [חבילות](carla/packages): ‏`-i author@lib` מתקין, `-u author@lib` מעדכן, `-g` משתמש בנתיב הגלובלי |
| `carla regs` | האוגרים של שבב, מהקובץ של היצרן שלו: [רכיבים היקפיים](carla/peripherals) |
| `carla lsp` | שרת השפה, עבור [העורכים](carla/editors) |
| `carla version`, `carla help` | גרסה; כל פקודה עם הדגלים שלה |

## יותר מקובץ אחד

`main` ב-`target.eva` אומר איפה התוכנית מתחילה, והשאר מגיע ב-[ייבוא](carla/imports): אין רשימת קבצים לתחזק. דרך נפוצה לארגן אותם:

```text
src/
├── main.crl          reads the options and calls the rest
├── game/
│   ├── board.crl     the types, and their extend
│   └── rules.crl     ..@import("./board.crl");
└── screen.crl        ..@import("./game/board.crl");
```

טיפוס ששני קבצים משתמשים בו נכנס לקובץ משלו, ששניהם מייבאים.

## תוכניות של אותו פרויקט

`-m` מחליף את הקובץ הראשי לבנייה אחת, ולכן תיקייה של כלים או של בדיקות יכולה לחיות ליד התוכנית: `carla build -m tests/board.crl`. כולן הולכות לאותו מקום ב-`target/`, ולכן העתיקו או הריצו אחת לפני שבונים את הבאה.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# פלטי בנייה {#build}

בנייה אחת יכולה לתת את התוכנית, ספרייה ל-C ואחת לכל מכונה שתומכים בה. הרשימה נמצאת ב-`target.eva`, ולכן כל מי שמשכפל את הפרויקט מקבל אותם קבצים.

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

תוצר בנייה הוא השם של יעד, או מפה עם השדות האלה:

| שדה | משמעות | ברירת מחדל |
| --- | --- | --- |
| `target` | [יעד](carla/targets), או `"auto"` למכונה הזאת | חובה |
| `outputs` | `native-bin`, `static-archive`, `shared-object` | `[ "native-bin" ]` |
| `libs` | ספריות לקשר, בצורה `"shared:name"` או `"static:name"` | אין |

כל תוצאה הולכת לתיקייה משלה: `target/<target>/<output>/`.

## דגלים

הדגלים גוברים על הקובץ, לבנייה אחת:

| דגל של `carla build` | שימוש |
| --- | --- |
| `-t`, `--target` | יעד |
| `-M`, `--mcu` | לוח, כמו `arduino` או `esp32` |
| `-m`, `--main` | קובץ הכניסה |
| `-C`, `--constexpr` | קובץ ה-Lua עם ההגדרות של `constexpr` |
| `-o`, `--output-format` | פלטים, מופרדים בפסיקים |
| `-l`, `--libs` | ספריות, כמו `shared:m,static:foo` |

הדגלים של `carla upload` נמצאים ב-[דף שלו](carla/upload).

## Tricks

trick הוא דגל לכל המהדר, ולא לפקודה אחת:

| Trick | שימוש |
| --- | --- |
| `--platform:<name>` | ברירות המחדל של הדגלים מגיעות מ-`@<name>` של `target.eva`, ולא מ-`@target` |
| `--larch:<machine>` | המכונה של `-t llvm`: ‏`x86_64-linux`, `riscv64-linux`, ליבה או שבב |
| `--libc` | עם `-t llvm` ב-Linux, מקשר את ה-glibc של המכונה הזאת. כברירת מחדל אין libc |

## ספרייה ל-C

עם `static-archive` או `shared-object`, הפרויקט נותן ספרייה. רק לפונקציות עם [export](carla/unfold) יש שם ש-C יכול למצוא:

```carla file:src/main.crl | save
export int32 add_numbers = fn(int32 a, int32 b) { a + b }
```

```shell
carla build -o static-archive,shared-object
```

בצד של C, כתבו את אותם טיפוסים ב-header: ‏`int32_t add_numbers(int32_t, int32_t);`.

לספרייה אין `main` ואין `@_start`.

## References
- target.eva|eva/project-files
- ליבות ושבבים|morgana/microcontrollers

# פרסום חבילה {#packages}

חבילה היא מאגר שיש בו header. מי שמתקין אותה מקליד שורה אחת, ועם הספריות כבר בנויות, שום דבר לא מהודר שם.

```shell
carla pkg -i author@lib        # into the project
carla pkg -i author@lib -g     # for all the projects
carla pkg -u author@lib        # update
```

הקבצים של המאגר:

- `include.h.crl`, בשורש, ב-`lib-binaries` או ב-`src`, הוא ה-header: פונקציות `extern` וטיפוסים. הוא מותקן כ-`<repository>.h.crl`.
- ב-`lib-binaries/`, אם היא קיימת, נמצאות הספריות המוכנות, כמו `libfoo-x86_64-linux.so` ו-`libfoo-x86_64-windows.dll`. זו של המכונה מותקנת כ-`libfoo.so`, יחד עם אלה של אותה ארכיטקטורה למערכות האחרות.
- בלי התיקייה הזאת, Carla בונה את הפרויקט של המאגר ולוקחת את הספריות שיוצאות, ולכן ה-`target.eva` שלו צריך `shared-object` ב-`outputs`.

| | הספריות הולכות ל- | ה-header הולך ל- | ייבוא |
| --- | --- | --- | --- |
| בפרויקט | `./libs` | `./libs` | `@import("./../libs/foo.h.crl")`, מתוך `src` |
| עם `-g` | `~/.carla/shared` | `~/.carla/libs` | `@import("foo.h")` |

אחר כך הוסיפו `"shared:foo"` ל-`libs` של [תוצר הבנייה](carla/build). חבילות מגיעות מ-GitHub, ו-`-p` בוחר ספק אחר.

## לפני הראשונה

- **ה-header הוא החבילה.** מי שמתקין אותה קורא את `include.h.crl` לפני כל דבר אחר: התחילו אותו בהערה שאומרת מה הוא עושה ובדוגמה קטנה.
- **תנו לשמות שלכם התחלה משלהם**, כמו `ui_` או `http_`. ה-header נכנס ישר לקובץ של מישהו, ליד השמות שלו.
- **רק `export` יוצא מספרייה.** פונקציה בלעדיו לא נמצאת על ידי מי שמקשר אותה.
- **אמרו לאילו מערכות** יש קובץ ב-`lib-binaries`. היכן שהוא חסר, `carla pkg` אומר שהחבילה אינה מיועדת למכונה הזאת.

עבור האינטרנט, `<repository>-web.js` ב-`lib-binaries` מותקן כ-`<repository>.js`, ונכנס לדף של מי שמשתמש בחבילה. ספרייה שנפתחת רק מאוחר יותר היא `lib<repository>-<part>-<target>`.

# עורכים {#editors}

העורך שואל את המהדר עצמו, ולכן שגיאה שרואים בזמן ההקלדה היא זו ש-`carla build` היה נותן, וטיפוס שמוצג הוא האמיתי.

```shell
carla lsp      # started by the editor, not by you
```

זה שרת שפה: שגיאות בזמן ההקלדה, השלמה, מידע במעבר עכבר, חתימות, מעבר להגדרה, הפניות, סמלים, הטיפוסים של המשתנים ומעצב קוד. הוא קורא את הטקסט שעוד לא נשמר.

## Zed

להרחבה [Carla](https://github.com/devlucasfs/carla-zed) יש את הצבעים של Carla, ‏Eva ו-Sake ואת שרת השפה, בחבילה אחת. היא משתמשת ב-`carla` של ה-`PATH`, או אחרת בזה שב-`~/.carla/bin`. לאחר, בהגדרות:

```json
{ "lsp": { "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } } } }
```

## עורכים אחרים

כל עורך עם LSP יכול להפעיל את `carla lsp` לקובצי `.crl`. בתיקייה עם `target.eva` התוכנית מתחילה ב-`main` שלו; קובץ ש-`main` לא מייבא נבדק לבדו. `constexpr` מוערך עבור המכונה שבה נמצא העורך.

## מעצב הקוד

הוא מסדר את ההזחה ואת הרווחים, משאיר לכל היותר שורה ריקה אחת ומיישר את ההערות שנמצאות יחד. טאפל עם הערות מקבל איבר אחד בכל שורה. בשאר, המקום שבו שורה נשברת והעמודות שיישרתם נשארים כפי שכתבתם. כל עוד סוגר, טקסט או הערה פתוחים הוא לא משנה כלום.

## מה שרת השפה עושה

מלבד השגיאות: `rename` משנה שם בכל הקבצים, או באף אחד אם אחד השימושים לא מובן; השימושים של השם שמתחת לסמן מודגשים; והצבעים נקבעים לפי מה שכל שם הוא, ולכן טיפוס ומשתנה אף פעם לא נראים אותו דבר.

# מגבלות ידועות {#known-limitations}

עדיף לקרוא אותן כאן מאשר לגלות אותן בחצות. אלה פערים של ה-alpha, ולא החלטות תכנון.

- **למתודות** לא יכולים להיות פרמטרי טיפוס. ל[פונקציה](carla/generics) כן.
- **מערכים בתוך טאפלים** אפשר למדוד, אבל לא לבנות. `@json(text, ptr)` יכול למלא אחד שנמצא בזיכרון מוקצה.
- **`@field(&p, ...)`** עובד רק עבור האיבר הראשון. שמרו את המצביע במשתנה קודם.
- **טיפוסי טאפל שכתובים ישר בתוך מובנה**, כמו ב-`@sizeof(|int, byte|)`, מתפצלים בפסיק. תנו שם לטיפוס עם `using`.
- **ביטים של אוגר** (`reg[mem, 0x2000, 32, 0..3]`) נכתבים רק עם `=` וליטרל בינארי, ונקראים עם `.*`. טיפוס עם [שדות](carla/register-types) מקבל כל ערך.
- **ביט אחד דרך מצביע**, כמו בפונקציה עם `self`, הוא קריאה וכתיבה, ולא הוראה אחת. `PORTB.led = true;`, לפי השם, הוא `sbi` יחיד ב-Arduino Uno.
- **`half` ו-`float16`**, כמו `short` ו-`int16`, הם שמות שונים: מעבר מאחד לשני צריך `as`.
- **קבצים שמייבאים זה את זה** חייבים לעשות זאת עם `..@import`, ולא עם שם.
- **נקודה צפה** עובדת ב-x86_64 ודרך LLVM, ולא ב-AVR או ב-Xtensa. ‏`float16` צריך מעבד עם F16C.
- **מספרים של יותר מ-64 ביט** לא יכולים להיות ארגומנטים של פונקציית C. ב-Windows הם עדיין לא נבדקו.
- **`nopanic!`** נותן אפס אחרי panic, בלי לומר שהיה אחד. החזירו `|T, bool|` כשזה חשוב.
- **`atomic!` באוגר של החומרה** מהודר, אבל בטוח רק כפי שמתואר ב-[פעולות אטומיות](carla/atomics).
- **`asm!`** בא רק בתוך פונקציה, לאופרנדים שלו יש עד 64 ביט (32 ב-ESP32), וארגומנט של הפונקציה לא יכול להיות `out`: העתיקו אותו ל-`let` קודם.
- **שמות גלובליים נפוצים** כמו `c`, `i` או `total` עלולים להתנגש עם משתנים מקומיים של הספרייה הסטנדרטית: השגיאה מצביעה על קובץ של `~/.carla/libs`.

- **הארגומנטים של פונקציה רגילה** נבדקים לפי איך שהמכונה שומרת אותם, ולא לפי השמות. `float64` במקום `int` הוא שגיאה, ו-`Id` במקום `Price`, ‏`int32` במקום `int`, או אפילו טקסט במקום `int` נכנסים. השמות, `return` ו[העמסות](carla/overloads) בודקים את הטיפוס המדויק.
- **`break` ו-`continue`** מדלגים על ה-`defer`ים של הסיבוב שהם מסיימים. `return` מריץ אותם: ראו [defer](carla/defer).
- **פונקציה שמסתיימת בלי ערך** נותנת אפס, ואין אזהרה.
- **סוגריים ב-`constexpr`** הופכים את התנאי לשגוי: ראו [יעדים בזמן ההידור](carla/constexpr).
- **פונקציה מועמסת שקוראים לה מעל ההצהרה שלה**, באותו קובץ, יכולה להסתיים ב-`Function ... not found`. שימו אותה לפני.

# לקרוא שגיאה {#errors}

שגיאה של המהדר מראה את המקום, ואז מה כל חלק שלו חשב על השורה הזאת. רק אחת מהסיבות היא שלכם, והיא זו שמדברת על השמות ועל הטיפוסים שלכם.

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

השורה הזאת יכלה להיות הצהרה, טיפוס או ביטוי, וכל מפענח אומר למה היא לא שלו. `Unknown type` ו-`Every declaration starts with a type` מופיעים כמעט בכל שגיאה: דלגו עליהם. האחרון הוא מה שקרה.

החץ נמצא בתחילת הפקודה, ולא במקום המדויק, ולכן בשורה ארוכה הסתכלו על כולה.

## אלה שמופיעות יותר

| היא אומרת | מה זה בדרך כלל |
| --- | --- |
| `Expected ; or , after an expression, found ...` | ה-`;` של השורה ה**קודמת** חסר |
| `Unclosed block(s) detected at end of input` | `{`, `(` או `[` שאף פעם לא נסגר. מעצב הקוד של העורך מראה איפה ההזחה משתבשת |
| `unknown symbol: 'x'` | שם שכתוב אחרת, `@import` חסר, או קבוע של קובץ אחר בלי `our` |
| `x is already known` | `let` עם שם שקיים בבלוק הזה או סביבו |
| `mismatched types in Add: ...` | שני טיפוסים בפעולה אחת: שימו `as` באחד מהם |
| `can't assign a ... to ...`, `You defined ... as a ... but was found ...` | לערך יש טיפוס אחר |
| `You can't return a ..., because the expected type is ...` | הביטוי האחרון, או `return`. ‏`void` שם הוא לעתים קרובות `;` מיותר |
| `-> needs a pointer to a tuple` | המשתנה הוא הטאפל: השתמשו ב-`let p := &x;` וב-`p->0.*` |
| `cannot take a reference to a temporary value` | קראו לו עם `::` במקום הנקודה |
| `has no extended function` | המתודה אינה של הטיפוס הזה, או שהקובץ שבו ה-`extend` לא יובא |
| `Syntax error: 'x' is not an allocation` | ניסו להשים לפרמטר. העתיקו אותו ל-`let` |
| `Norn: ...` | מאקרו, `@for` או `@match`, לפני המהדר |

## בלי שורה

`Comptime error when build` מגיע מ-Morgana, מהאסמבלר או מהמקשר. השמות הם של הקוד שנוצר, אבל סוף ההודעה עוזר:

| היא אומרת | מה זה בדרך כלל |
| --- | --- |
| `unknown name '...' in main` | משתנה מחוץ לפונקציות, שאין ב-Carla |
| `Was expected 1 arguments, but was received 2` | קריאה עם מספר לא נכון של ארגומנטים |
| `undefined reference to ...` | `extern` שהספרייה שלו לא נמצאת ב-`libs` של [תוצר הבנייה](carla/build) |

כששום דבר לא הגיוני, הסירו חצי מהפונקציה ובנו שוב. שגיאה שמצביעה על קובץ של `~/.carla/libs` היא כמעט תמיד שם שלכם שזהה לאחד משם.

## כשהיא רצה ועוצרת

| התוכנית מסתיימת ב- | מה זה היה |
| --- | --- |
| הקוד 101, ו-`panic at file:line` | [panic](carla/panic) |
| `Segmentation fault`, קוד 139 ב-shell | קריאה או כתיבה דרך `nil`, או מחוץ למה ששלכם |
| `Floating point exception`, קוד 136 | שלם שחולק באפס |

## References
- מה שעדיין לא מוכן|carla/known-limitations
- העורכים מראים את אלה בזמן ההקלדה|carla/editors

# כל המילים של השפה {#words}

כל אוצר המילים נכנס בדף אחד. אם מילה לא נמצאת כאן, היא השם של משהו שאתם או ספרייה כתבתם.

| מילה | איפה |
| --- | --- |
| `let`, `var`, `const`, `mut` | [משתנים וקבועים](carla/variables-and-constants); ‏`mut self` במתודה אומר למי שקורא שהיא משנה את הערך |
| `fn`, `return`, `dyn`, `varargs` | [פונקציות](carla/functions), [אחת לכל טיפוס](carla/generics), [מספר משתנה של ארגומנטים](carla/variadics) |
| `if`, `else`, `switch`, `case`, `default`, `where` | [If](carla/if), [switch](carla/switch), [concepts](carla/concepts) |
| `for`, `while`, `repeat`, `break`, `continue` | [לולאות](carla/loops) |
| `defer` | [Defer](carla/defer) |
| `using`, `ns_using`, `as`, `sizeof` | [שמות של טיפוסים](carla/using) |
| `extend`, `self` | [הרחבות](carla/extend); ‏`extend Concept for Type` ב-[concepts](carla/concepts) |
| `concept` | [Concepts](carla/concepts) |
| `namespace`, `set_symbol!` | [מרחבי שמות וסמלים](carla/namespaces) |
| `unfold`, `extern`, `export` | [הצהרות](carla/unfold) |
| `our` | [ייבוא](carla/imports) |
| `constexpr`, `runa` | [יעדים בזמן ההידור](carla/constexpr) |
| `reg`, `reg_ok` | [אוגרים וחומרה](carla/registers), [עם שדות](carla/register-types), [רכיבים היקפיים](carla/peripherals) |
| `ro`, `wo`, `rw`, `w1c`, `step` | רק בתוך `reg`: [שדות](carla/register-types), [רכיבים היקפיים](carla/peripherals) |
| `enum` | [Enums](carla/enum) |
| `syscall!` | [רמה נמוכה](carla/low-level) |
| `asm!` | [אסמבלי בתוך הקוד](carla/asm) |
| `panic!`, `nopanic!` | [Panic](carla/panic) |
| `unsafe!` | [אותו שם שוב](carla/if) |
| `volatile!` | [Volatile](carla/volatile) |
| `atomic!` | [פעולות אטומיות](carla/atomics) |
| `thread!` | ממה ש-[threads](stdlib/threads) עשוי ב-Linux: השתמשו בספרייה |
| `true`, `false`, `nil`, `nullptr`, `_` | [ליטרלים](carla/literals); ‏`_` מתעלם מערך, או לא מחזיר כלום |

| מובנה | איפה |
| --- | --- |
| `@import`, `@outside`, `@pragma` | [ייבוא](carla/imports) |
| `@_start` | [צעדים ראשונים](carla/getting-started) |
| `@typeof`, `@typename`, `@sizeof`, `@alignof`, `@offsetof`, `@typeinfo`, `@fieldinfo`, `@fieldindex`, `@field`, `@note`, `@hasnote` | [רפלקציה של טיפוסים](carla/reflection) |
| `@fieldtype`, `@elemtype`, `@fieldcount`, `@hasfield`, `@kind`, `@zero`, `@setfield`, `@getfield` | [טיפוסים כערכים](carla/type-builtins) |
| `@destruct` | [הערות](carla/notes) |
| `@json`, `@jsonfree` | [JSON](carla/json), [קריאת JSON](carla/json-read) |
| `@define`, `@redef`, `@undef` | [מאקרואים](carla/macros) |
| `@for`, `@zip`, `@if`, `@elseif`, `@else`, `@assert`, `@embed` | [חזרה על קוד ובחירה שלו](carla/norn-control) |
| `@match` | [תחביר משלכם](carla/match) |
| `@uncert` | [errors](stdlib/errors) |
| `@error` | [יעדים בזמן ההידור](carla/constexpr) |
| `@vtable` | [פונקציה אחת לכל טיפוס](carla/generics) |
