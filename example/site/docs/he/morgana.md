# מבוא {#introduction}

Morgana הופכת שפת טקסט קטנה לקוד מכונה. בזכותה Carla נבנית בשבריר שנייה, בלי ג׳יגה-בתים של LLVM בדיסק, ואפשר להשתמש בה גם עבור שפה משלכם.

- **קטנה.** כל השפה נמצאת בדף הזה: כ-60 הוראות, בצורה אחת, `name = instruction operands`.
- **טקסט נכנס, קובץ בינארי יוצא.** צרו אותו עם `printf`, קראו אותו בעיניים, נפו אותו עם עורך טקסט.
- **עם טיפוסים.** המפענח דוחה מצביע שגוי, טאפל בצורה לא נכונה או מספר עשרוני במקום שלם, ואומר לכם באיזו שורה.
- **ממוטבת.** יש לה אופטימייזר ומקצה אוגרים משלה. מדדי הביצועים בדף הבית הם הפלט שלה.
- **הפריסה אינה הבעיה שלכם.** אתם נותנים טיפוסים; הגדלים, הריפוד, תאי המחסנית ומוסכמות הקריאה הם באחריות ה-backend.

```morgana file:main.morg
# Write to the terminal and leave, with two system calls
export void _start() {
  msg = str h48656c6c6f2c204d6f7267616e61210a
  n = syscall 1, 1, msg, 16
  r = syscall 60, 0
}
```

```output
Hello, Morgana!
```

## References
- שימוש במהדר שלכם|morgana/c-api
- כל ההוראות|morgana/instructions
- קוד המקור|https://github.com/devlucasfs/morgana

# איך נראית תוכנית {#structure}

יש כל כך מעט תחביר שמחולל קוד בשבילה נכנס באחר צהריים אחד: הצהרות, פונקציות, תוויות והוראה אחת בכל שורה.

```morgana file:main.morg
unfold i32 answer()              # declared now, defined below
extern i32 puts(ptr)             # defined somewhere else: here, in libc

i32 answer() {
  slot = alloc i32               # a slot on the stack
  store slot 42                  # write to it
  value = load slot              # read it
  ret value
}

export void _start() {           # `export` keeps the name for the linker
  code = call answer()
  r = syscall 60, code
}
```

```output
[exit 42]
```

- `unfold` מצהיר על פונקציה של הקובץ הזה לפני הגוף שלה. אם איש לא משתמש בה, לא נפלט כלום.
- `extern` מצהיר על פונקציה שהמקשר ימצא.
- `export` שומר על השם הגולמי של פונקציה.
- הערות מתחילות ב-`#`.

שם הוא רק שם: השימו לו שוב ויש לכם ערך חדש. מה שצריך לשרוד קפיצה גר ב-`alloc`.

# טיפוסים {#types}

הטיפוסים הם אלה של המכונה, ובנוסף טאפלים. צד קדמי של מהדר ממפה אליהם את הטיפוסים שלו ושוכח מיישור.

| טיפוס | משמעות |
| --- | --- |
| `i8` `i16` `i32` `i64`, `u8` `u16` `u32` `u64` | מספרים שלמים |
| `i128` עד `i2048`, `u128` עד `u2048` | שלמים רחבים, ביעדים שיש בהם |
| `int`, `uint` | שלם בגודל המילה של היעד |
| `f16` `f32` `f64` | נקודה צפה |
| `ptr` | מצביע, בלי הטיפוס שאליו הוא מצביע |
| `void` | אין ערך, רק כטיפוס החזרה |
| `{ T, T, ... }` | טאפל, שיכול להכיל אחרים |

ערכים של יותר מ-64 ביט וטאפלים מועברים ומוחזרים לפי הפניה, וה-backend עושה זאת עבורכם.

```morgana file:main.morg | libs:shared:c
extern i32 printf(ptr, i32, i64)
extern void exit(i32)

{ i32, i64 } pair(i32, i64) {
  @_ : a, b                      # names for the parameters
  t = pack { i32, i64 } a, b     # build a tuple
  ret t
}

export void _start() {
  t = call pair(7, 1000)
  p = ptr_to t
  first = deref i32 p            # member 0
  q = add p, 8                   # an i64 is aligned to 8 bytes
  second = deref i64 q           # member 1
  fmt = str h256420256c640a00
  w = call printf(fmt, first, second)
  call exit(0)
}
```

```output
7 1000
```

## Footer
`second = extract i64 t, 1` קורא איבר בלי מצביע. ל-backend הנוכחי של x86_64 עדיין אין את זה; ל-AArch64, ל-Xtensa ול-LLVM יש.

# פונקציות ופרמטרים {#functions}

בחתימה יש רק טיפוסים. `@_ :` נותן שם לפרמטרים, כך שפונקציה שמתעלמת מהם לא ממציאה שמות.

```morgana file:main.morg
i64 factorial(i64) {
  @_ : n
  small = sle n, 1
  brez small, recurse            # jump if `small` is zero
  ret 1

  ::recurse::
  m = sub n, 1
  rest = call factorial(m)
  out = mul n, rest
  ret out
}

export void _start() {
  code = call factorial(5)
  r = syscall 60, code
}
```

```output
[exit 120]
```

פונקציה שמחזירה משהו חייבת להיאסף (`x = call f()`), ופונקציית `void` אי אפשר לאסוף. המפענח בודק את המספר ואת הסוג של הארגומנטים.

## מצביעים לפונקציות

`ptr_to` לוקח את הכתובת של פונקציה, גם של אחת שעד כה רק הוצהרה עם `unfold`. בקריאה עקיפה החתימה לא ידועה, ולכן טיפוס ההחזרה נכתב בה:

```morgana file:main.morg
i64 twice(i64) {
  @_ : x
  y = mul x, 2
  ret y
}

export void _start() {
  f = ptr_to twice
  code = call_indirect i64 f(21)
  r = syscall 60, code
}
```

```output
[exit 42]
```

# זרימת בקרה {#control-flow}

שלוש קפיצות ותוויות מספיקות לכל `if`, `switch` ולולאה. בלי צומתי phi: ערך שמשתנה גר ב-`alloc`, והאופטימייזר שם אותו באוגר.

```morgana file:main.morg | libs:shared:c
extern i32 printf(ptr, i64)
extern void exit(i32)

export void _start() {
  fmt = str h73756d203d20256c640a00
  i = alloc i64
  total = alloc i64
  store i 1
  store total 0

  ::loop::
  n = load i
  done = sgt n, 10
  brnz done, end                 # leave when n > 10
  t = load total
  t2 = add t, n
  store total t2
  n2 = add n, 1
  store i n2
  br loop

  ::end::
  result = load total
  w = call printf(fmt, result)
  call exit(0)
}
```

```output
sum = 55
```

| הוראה | מתי קופצת |
| --- | --- |
| `br label` | תמיד |
| `brez cond, label` | אם `cond` הוא אפס |
| `brnz cond, label` | אם `cond` אינו אפס |

# זיכרון ומצביעים {#memory}

יש שני רעיונות ללמוד: `alloc` הוא תא, ו-`ptr` הוא כתובת. `load` ו-`store` עובדים על הראשון, `deref` ו-`storep` על השני.

```morgana file:main.morg
void increment(ptr) {
  @_ : p
  v = deref i32 p                # v = *(int32_t *)p
  v2 = add v, 1
  storep i32 p, v2               # *(int32_t *)p = v2
}

export void _start() {
  counter = alloc i32
  store counter 9
  address = ptr_to counter       # &counter
  call increment(address)
  code = load counter
  r = syscall 60, code
}
```

```output
[exit 10]
```

הטיפוס נכתב ב-`deref` וב-`storep` כי `ptr` לא יודע לאן הוא מצביע. הוא גם אומר מה רוחב הגישה.

# נקודה צפה והמרות {#floats}

כל המרה היא הוראה, ולכן העלות שלה לעולם לא מסתתרת בתוך חיבור.

```morgana file:main.morg | libs:shared:c
extern i32 printf(ptr, f64)
extern void exit(i32)

export void _start() {
  fmt = str h25670a00
  seven = alloc i64
  store seven 7
  s = load seven
  a = cast f64 s                 # integer -> float
  b = fdiv a, 4611686018427387904
  w = call printf(fmt, b)        # 7 / 2.0
  call exit(0)
}
```

```output
3.5
```

ליטרלים הם תמיד שלמים. היכן שמצפים לנקודה צפה הם ה-**ביטים** שלה: `2.0` הוא `4611686018427387904` ב-`f64`. ביד זה נראה מוזר, וזה בדיוק מה שיש למהדר בזיכרון, בלי טקסט עשרוני שמתעגל בדרך.

# מחרוזות {#strings}

מחרוזת נכתבת כבתים שלה בהקסדצימלי, ולכן אין כללי escape להתווכח עליהם.

```shell | run
printf 'Hi\n\0' | xxd -p
```

```output
48690a00
```

```morgana file:main.morg | libs:shared:c
extern i32 puts(ptr)
extern void exit(i32)

export void _start() {
  msg = str h48692c20736865657000
  n = call puts(msg)
  call exit(0)
}
```

```output
Hi, sheep
```

הערך הוא `ptr`. ‏Morgana לא מוסיפה `00` בסוף: שימו אותו שם כשהטקסט הולך לפונקציית C.

# אוגרים וחומרה {#registers}

דרייבר צריך ביט מדויק של אוגר מדויק. כאן זו הוראה אחת עם שם, גודל וחיתוך, ולא מחרוזת של אסמבלי.

| משפחה | מקום |
| --- | --- |
| `reg_*` | אוגר כללי |
| `sreg_*` | אוגר מיוחד או אוגר מצב |
| `vreg_*` | אוגר SIMD, מ-64 עד 512 ביט |
| `io_*` | כתובת במרחב הקלט-פלט (AVR) |
| `mem_*` | כתובת במרחב הנתונים |

לכל משפחה יש `load` ו-`store` לשלם, ו-`get` ו-`set` לחיתוך (הביט הראשון והרוחב):

```morgana file:blink.morg | target:avr_atmega328p asm
void _start() {
  io_set 0x04, 8, 5, 1, 1        # DDRB: bit 5 is an output
  io_set 0x05, 8, 5, 1, 1        # PORTB: bit 5 on
  before = io_load 0x05, 8       # the whole register
  ::forever::
  br forever
}
```

# פעולות אטומיות {#atomics}

תהליכונים שחולקים מספר צריכים פעולה שאי אפשר לקטוע באמצע. אתם כותבים הוראה אחת, וכל backend משתמש בטובה ביותר של המעבד שלו.

```morgana file:main.morg
export void _start() {
  n = alloc i64
  store n 40
  p = ptr_to n
  before = atomic add i64 p, 5          # gives what was there: 40
  old = atomic cas i64 p, 45, 7         # there was 45, so now there is 7
  atomic store release i64 p, 9
  now = atomic load acquire i64 p       # 9
  a = add before, old                   # 85
  code = add a, now                     # 94
  r = syscall 60, code
}
```

```output
[exit 94]
```

| הוראה | משמעות |
| --- | --- |
| `x = atomic load T p` | קריאה |
| `atomic store T p, v` | כתיבה |
| `x = atomic swap T p, v` | כתיבה, ומחזירה את מה שהיה שם |
| `x = atomic add T p, v` | גם `sub`, `and`, `or`, `xor`. מחזירה את מה שהיה שם |
| `x = atomic cas T p, a, b` | כותבת `b` אם היה שם `a`. היא כתבה כאשר `x` שווה ל-`a` |
| `atomic fence` | מסדרת את הזיכרון שסביבה |
| `atomic pause` | בתוך לולאה שממתינה |

`T` הוא שלם או `ptr`. האופטימייזר לא מזיז דבר מעבר לפעולה אטומית, ולא מאחד או מסיר אף אחת.

## סדרים

הסדר נכתב אחרי הפעולה, כמו ב-`x = atomic add monotonic i64 p, 1`. אלה הסדרים של C++ ושל LLVM:

| סדר | מבטיח |
| --- | --- |
| `monotonic` | רק הערך הזה אטומי. לא עבור `fence` |
| `acquire` | מה שבא אחרי נשאר אחרי. לא עבור `store` |
| `release` | מה שבא לפני נשאר לפני. לא עבור `load` |
| `acq_rel` | שניהם. לא עבור `load` ולא עבור `store` |
| `seq_cst` | שניהם, בסדר אחד לכל התהליכונים. ברירת המחדל |

ל-`cas` שלא כותב יש רק את החלק של הקריאה.

## מה יוצא

| Backend | ביטים | הוראות |
| --- | --- | --- |
| `x86_64` | 8 עד 64 | `lock xadd`, `xchg`, `lock cmpxchg`. כשאיש לא קורא את התוצאה, `lock add` והאחרות |
| `aarch64` | 8 עד 64 | `ldadd`, `swp`, `cas` והאחרות של ARMv8.1, או לולאה של `ldxr` / `stxr` בישנים יותר. התוכנית בודקת בהתחלה; ב-macOS הן תמיד קיימות |
| `xtensa_lx7` | 32 | לולאה של `s32c1i` |
| `avr_atmega328p` | 8 עד 64, `cas` עד 32 | הפסיקות כבויות. ביט אחד של האוגרים 0x20 עד 0x3F: ‏`sbi` או `cbi` |
| `llvm` | 8 עד 64, או 32 בליבות של 32 ביט | מה ש-LLVM בוחר |

סדר חלש יותר עולה פחות היכן שהמעבד מאפשר: ב-x86_64 ‏`store` הופך ל-`mov` רגיל, ב-ARM64 ההוראה מאבדת את ה-`a` או ה-`l` שלה, וב-Xtensa נעלם `memw`.

## תהליכונים

ב-Linux, התחלת תהליכון מחליפה את המחסנית באמצע קריאת מערכת, ולכן `syscall` לא מספיק. יש שתי הוראות לכך:

| הוראה | משמעות |
| --- | --- |
| `id = thread start f, arg, stack_top, flags, id_address` | `clone`, והתהליכון החדש קורא ל-`f(arg)` |
| `thread end stack, size` | החזרת המחסנית ויציאה |

במערכות האחרות, הצהירו על הפונקציה שלהן עם `extern`.

## Footer
ב-AVR, כיבוי הפסיקות לא עוצר את החומרה: אוגר שמשתנה מעצמו, כמו טיימר, בטוח רק עם `sbi` ו-`cbi`.

## References
- ב-Carla|carla/atomics

# גישה נדיפה {#volatile}

האופטימייזר מסיר קריאה שהוא כבר עשה. עבור אוגר של החומרה, או זיכרון שפסיקה משנה, זה באג, ולכן אומרים זאת בהוראה.

```morgana file:main.morg
export void _start() {
  port = alloc u8
  p = ptr_to port
  volatile storep u8 p, 1               # both writes are done
  volatile storep u8 p, 3
  a = volatile deref u8 p               # and both reads
  b = volatile deref u8 p
  sum = add a, b
  code = cast i64 sum
  r = syscall 60, code
}
```

```output
[exit 6]
```

כל אחת מתבצעת בדיוק מספר הפעמים שנכתבה, ובאותו סדר. ערך גדול מאוגר של המכונה לוקח יותר מגישה אחת.

## Footer
זה לא אומר דבר על ליבות אחרות: לשם כך יש [פעולות אטומיות](morgana/atomics).

# הוראות של המכונה {#asm}

כשאין הוראה של Morgana שעושה זאת, `asm` כותב את שלכם. הטקסט נכתב בהקסדצימלי, כמו ב-`str`, וכל אופרנד אומר איזה אוגר הוא רוצה.

```morgana file:main.morg
export void _start() {
  x = alloc i64
  p = ptr_to x
  # add {0}, {1}
  asm h616464207b307d2c207b317d, inout reg i64 40 p, in reg i64 2
  code = load x
  r = syscall 60, code
}
```

```output
[exit 42]
```

| אופרנד | משמעות |
| --- | --- |
| `in R type value` | נמצא ב-`R` כשהטקסט מתחיל |
| `out R type address` | מה שהטקסט משאיר ב-`R` נשמר שם |
| `inout R type value address` | שניהם |
| `give R type` | התוצאה, ב-`y = asm ...`. רק אחד |
| `clobber R` | אוגר נוסף שהטקסט משנה |

`R` הוא אוגר, או `reg` או `vreg` עבור כל אוגר פנוי. בטקסט, `{0}` הוא האופרנד הראשון ו-`;` מסיים שורה. x86_64 משתמש בתחביר של Intel.

שום דבר לא מוזז, מאוחד או מוסר מעבר ל-`asm`, והדגלים והזיכרון תמיד נחשבים כאילו השתנו. אוגר שקריאה הייתה שומרת עליו נשמר סביבו.

## Footer
אופרנד הוא עד 64 ביט, ו-32 ב-`xtensa_lx7`. רק ל-x86_64, ל-ARM64 ול-`llvm` יש `vreg`.

## References
- אסמבלי בתוך Carla|carla/asm

# כל ההוראות {#instructions}

טבלה אחת להשאיר פתוחה בזמן שכותבים את מחולל הקוד.

| הוראה | משמעות |
| --- | --- |
| `x = alloc T` | תא במחסנית |
| `store x v`, `y = load x` | כתיבה וקריאה של תא |
| `p = ptr_to x` | כתובת של תא או של פונקציה |
| `y = deref T p`, `storep T p, v` | קריאה וכתיבה דרך מצביע |
| `y = volatile deref T p`, `volatile storep T p, v` | אותו דבר, [לעולם לא מוסר](morgana/volatile) |
| `x = atomic add T p, v`... | [פעולות אטומיות](morgana/atomics) |
| `id = thread start ...`, `thread end ...` | [תהליכונים של Linux](morgana/atomics) |
| `y = move x` | שם נוסף לערך |
| `y = cast T x` | המרה |
| `t = pack {T, ...} a, ...`, `y = extract T t, i` | בניית טאפל; קריאת איבר (עדיין לא ב-x86_64) |
| `p = str h...` | כתובת של בתים קבועים |
| `y = call f(...)`, `call f(...)` | קריאה, עם תוצאה ובלי |
| `y = call_indirect T p(...)` | קריאה דרך מצביע |
| `y = syscall n, a, ...` | קריאת מערכת, עם עד 6 ארגומנטים |
| `asm h..., in R T a, ...` | [הוראות של המכונה](morgana/asm) |
| `ret v` | יציאה מהפונקציה |
| `br`, `brez`, `brnz` | קפיצות |
| `add` `sub` `mul` | חשבון |
| `sdiv` `udiv` `srem` `urem` | חילוק ושארית, עם סימן ובלי |
| `and` `or` `xor` `shl` `shr` `sar` | ביטים; `sar` שומר על הסימן |
| `eq` `ne` | שוויון |
| `slt` `sle` `sgt` `sge` | השוואות עם סימן |
| `ult` `ule` `ugt` `uge` | השוואות בלי סימן |
| `fadd` `fsub` `fmul` `fdiv` `frem` | נקודה צפה |
| `feq` `fne` `flt` `fle` `fgt` `fge` | השוואות של נקודה צפה |

לפחות אופרנד אחד חייב להיות שם. השוואה נותנת `u8` עם 0 או 1.

# שימוש מתוך המהדר שלכם {#c-api}

זו ספרייה עם פונקציה אחת: כתבו קובץ, קראו לה, ויש לכם קובץ בינארי. אין צורך לרדוף אחרי ה-C++ API של LLVM מגרסה לגרסה.

```morgana file:main.morg | save
export void _start() {
  r = syscall 60, 7
}
```

```c file:compiler.c | libs:morgana
void __morgana_build(
    const char *file,      // the .morg
    const char *target,    // folder of the output, which has to exist
    const char *extensor,  // the backend: "x86_64-linux", "avr_atmega328p", "llvm"...
    const char *sake,      // build file that calls the assembler and the linker
    const char *extra,     // board, or --larch of the llvm backend
    const char *format,    // "native-bin", "shared-object" or "static-archive"
    const char *libs       // "shared:c,static:foo", or ""
);

int main(void) {
    __morgana_build("main.morg", "out", "x86_64-linux", "Sake", "", "native-bin", "");
    return 0;
}
```

קובץ ה-`Sake` יכול להיות זה של פרויקט Carla חדש, שורה אחת:

```sake file:Sake | save
amends "{env:HOME}/.carla/Basic"
```

```shell | run
mkdir -p out
cc compiler.c -L ~/.carla/bin -lmorgana -Wl,-rpath,$HOME/.carla/bin -o compiler
./compiler
./out/bin || echo $?
```

```output
7
```

האסמבלי נשאר ב-`out/asm.s`, וזו הדרך הטובה ביותר לראות מה ה-backend עשה עם הקוד שלכם.

# Backends {#backends}

backend נקרא extensor. כל אחד הוא תיקייה עם מחולל הקוד שלו, כך שארכיטקטורה חדשה לא נוגעת באחרות. הם חולקים את האופטימייזר, שעובד על שפת הטקסט לפני כולם.

| Extensor | פלט |
| --- | --- |
| `x86_64-linux`, `x86_64-windows` | PC |
| `aarch64-linux`, `aarch64-windows`, `aarch64-android` | ARM64 |
| `aarch64-darwin` | Apple Silicon, Mach-O. אפשר להדר מ-Linux |
| `avr_atmega328p` | ATmega328P |
| `xtensa_lx7` | ESP32, בתוך פרויקט ESP-IDF |
| `llvm` | LLVM IR, מהודר על ידי `opt` ו-`llc` |

## מתי להשתמש ב-llvm

הוא אופציונלי, ונועד למכונות ש-Morgana לא מכירה: RISC-V, משפחת Cortex-M ואחרות.

```shell | run
carla build -t llvm                          # for this machine
carla build -t llvm --larch:riscv64-linux    # cross compiling, static, without a libc
```

## Footer
עוד לא נעשה: ב-Apple Silicon הארגומנטים המשתנים של פונקציית C עוברים במחסנית, ולכן `extern` כמו `printf` לא מקבל אותם. הפונקציות של Carla אינן מושפעות.

# מיקרו-בקרים {#microcontrollers}

ליבה ושבב הם דברים שונים, ו-Morgana מאפשרת לבחור כל אחד מהם: שבב מוכר נותן לכם קושחה לצריבה, וליבה עובדת עם כל יצרן.

## שבבים

| `--larch` | ליבה | תוצאה |
| --- | --- | --- |
| `stm32f103` | Cortex-M3, ‏64 KiB פלאש, ‏20 KiB RAM | `firmware.elf`, `.bin`, `.hex` |
| `stm32f205` | Cortex-M3, 128 KiB, 64 KiB | `firmware.elf`, `.bin`, `.hex` |
| `stm32f405` | Cortex-M4F, 1 MiB, 128 KiB | `firmware.elf`, `.bin`, `.hex` |
| `esp32c3` | RV32IMC | `flash.bin`, נוצר עם ESP-IDF |

```shell | run
carla build -t llvm --larch:stm32f405
```

```shell
st-flash write target/llvm-stm32f405/native-bin/firmware.bin 0x08000000
```

לא צריך את הלוח כדי לנסות. QEMU מריץ את אותו קובץ:

```shell | run forever
qemu-system-arm -M netduinoplus2 -nographic \
    -kernel target/llvm-stm32f405/native-bin/firmware.elf
```

```output
Hello, World 100% made in Carla!
```

## ליבות

| `--larch` | עבור | הרחבות |
| --- | --- | --- |
| `armv6m` | Cortex-M0, M0+, M1 | |
| `armv7m` | Cortex-M3 | |
| `armv7em` | Cortex-M4, M7 | `+fp`, `+fpdp` |
| `armv8m.base` | Cortex-M23 | |
| `armv8m.main` | Cortex-M33, M35P, M52, M55 | `+dsp`, `+fp`, `+fpdp` |
| `riscv32imc`, `riscv32imac`... | RV32 | האותיות שאחרי `i`: ‏`m`, `a`, `f`, `d`, `c` |

ליבה נותנת `static-archive` עם הקוד שלכם. קוד האתחול, ה-linker script וה-HAL הם של היצרן: קראו ל-`int __carla_start()` מהאיפוס וספקו שלוש פונקציות.

```c file:board.c
#include <stdint.h>

void  __carla_board_write(const uint8_t *text, uint32_t size);  // where write() goes
void *__carla_board_alloc(uint64_t size);                       // zeroed memory, or null
void  __carla_board_free(void *memory);
```

```shell
carla build -t llvm --larch:armv7em+fp -o static-archive
arm-none-eabi-gcc -mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard startup.c \
    target/llvm-armv7em+fp/static-archive/archive.a -T your_chip.ld -nostartfiles -o firmware.elf
```
