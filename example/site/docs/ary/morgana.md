# مقدمة {#introduction}

Morgana كترد لغة صغيرة ديال النص كود ديال الماشين. على ودها Carla كتبني فجزء من الثانية، بلا جيگات ديال LLVM فالديسك ديالك، وتقدر تخدم بيها حتى للغة ديالك.

- **صغيرة.** اللغة كاملة ف هاد الصفحة: تقريبا 60 تعليمة، بشكل واحد، `name = instruction operands`.
- **كيدخل نص، كيخرج باينري.** صاوبو ب `printf`، قراه بعينيك، دير ليه الديباگ ب text editor.
- **فيها الأنواع.** الـ parser كيرفض بوينتور غالط، طوبل بشكل غالط ولا float فبلاصة عدد صحيح، وكيقول ليك السطر.
- **محسنة.** عندها الأوبتيمايزر وموزع الـ registers ديالها. البنشمارك ديال الصفحة اللولة هو الخرجة ديالها.
- **الترتيب ماشي مشكلتك.** نتا كتعطي الأنواع؛ الحجم، الـ padding، البلايص ديال الـ stack وقواعد النداء عليهم الباكاند.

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
- خدم بيها فالكومبيلاتور ديالك|morgana/c-api
- كاع التعليمات|morgana/instructions
- السورس كود|https://github.com/devlucasfs/morgana

# كيفاش كيبان البروغرام {#structure}

الكتابة قليلة بزاف حتى أن مولد كود ليها كيتصاوب فعشية: تصريحات، فونكسيونات، labels وتعليمة وحدة فكل سطر.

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

- `unfold` كتصرح بفونكسيون ديال هاد الفيشي قبل الـ body ديالها. إلا حتى واحد ما خدم بيها، ما كيخرج والو.
- `extern` كتصرح بفونكسيون اللي غادي يلقاها اللينكر.
- `export` كتخلي السمية الأصلية ديال الفونكسيون.
- التعليقات كيبداو ب `#`.

السمية هي غير سمية: عطيها قيمة مرة أخرى وعندك قيمة جديدة. اللي خاصو يبقى حي من بعد النقزة كيسكن ف `alloc`.

# الأنواع {#types}

الأنواع هما ديال الماشين، وزيد عليهم الطوبلات. الـ frontend كيرد الأنواع ديالو لهادو وكينسى الـ alignment.

| النوع | المعنى |
| --- | --- |
| `i8` `i16` `i32` `i64`، ‏`u8` `u16` `u32` `u64` | أعداد صحيحة |
| `i128` حتى ل `i2048`، ‏`u128` حتى ل `u2048` | أعداد عريضة، فالأجهزة اللي عندها |
| `int`، ‏`uint` | عدد صحيح بالقياس ديال الكلمة ديال الجهاز |
| `f16` `f32` `f64` | الفاصلة العائمة |
| `ptr` | بوينتور، بلا النوع اللي كيشير ليه |
| `void` | بلا قيمة، غير كنوع ديال الرجوع |
| `{ T, T, ... }` | طوبل، يقدر يكونو فيه أخرين |

القيم اللي فيها كثر من 64 بيت والطوبلات كيدوزو وكيرجعو بالمرجع، والباكاند كيدير هادشي فبلاصتك.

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
`second = extract i64 t, 1` كتقرا عضو بلا بوينتور. الباكاند ديال x86_64 دابا مازال ما عندوش؛ AArch64 و Xtensa و LLVM عندهم.

# الفونكسيونات والباراميطرات {#functions}

الـ signature فيها غير الأنواع. `@_ :` كتعطي سمية للباراميطرات، إذن الفونكسيون اللي ما محتاجاهمش ما كتخترع والو.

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

الفونكسيون اللي كترجع شي حاجة خاصها تتشد (`x = call f()`)، واللي `void` ما يمكنش تتشد. الـ parser كيشوف شحال والنوع ديال الـ arguments.

## بوينتورات ديال الفونكسيونات

`ptr_to` كتاخد العنوان ديال فونكسيون، حتى وحدة اللي مازال غير مصرح بيها ب `unfold`. الـ signature ما معروفاش فالنداء غير المباشر، إذن نوع الرجوع كيتكتب فيه:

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

# المسار {#control-flow}

ثلاثة ديال النقزات والـ labels كافيين لكل `if` و `switch` ولوب. بلا phi nodes: القيمة اللي كتتبدل كتسكن ف `alloc`، والأوبتيمايزر كيحطها ف register.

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

| التعليمة | فوقاش كتنقز |
| --- | --- |
| `br label` | ديما |
| `brez cond, label` | إلا كان `cond` صفر |
| `brnz cond, label` | إلا ما كانش `cond` صفر |

# الميموار والبوينتورات {#memory}

كاين جوج أفكار تتعلمهم: `alloc` هي بلاصة، و `ptr` هو عنوان. `load` و `store` خدامين على اللولة، `deref` و `storep` على الثاني.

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

النوع كيجي ف `deref` و `storep` حيت `ptr` ما كيعرفش لاش كيشير. وكيقول حتى شحال عريضة الدخلة.

# الـ floats والتحويلات {#floats}

كل تحويل هو تعليمة، إذن الثمن ديالو عمرو ما كيتخبا وسط شي جمع.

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

القيم المكتوبين ديما أعداد صحيحة. فين كيتسنى float هما **البيتات** ديالو: `2.0` هي `4611686018427387904` ف `f64`. باليد كيبان غريب، وهو بالضبط اللي عند الكومبيلاتور فالميموار، بلا نص عشري اللي كيتقرب فالطريق.

# النصوص {#strings}

النص كيتكتب بالبايتات ديالو ب hexadecimal، إذن ما كاينش قواعد ديال escape اللي يتخالفو عليهم.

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

القيمة هي `ptr`. ‏Morgana ما كتزيدش `00` فاللخر: حطها تما ملي النص يكون ماشي لفونكسيون ديال C.

# الـ registers والهاردوير {#registers}

الـ driver محتاج بيت محدد ديال register محدد. هنا هادي تعليمة وحدة بسمية وحجم وطرف، ماشي نص ديال assembly.

| العائلة | البلاصة |
| --- | --- |
| `reg_*` | register عام |
| `sreg_*` | register خاص ولا ديال الحالة |
| `vreg_*` | register ديال SIMD، من 64 حتى ل 512 بيت |
| `io_*` | عنوان فالفضاء ديال I/O ‏(AVR) |
| `mem_*` | عنوان فالفضاء ديال البيانات |

كل عائلة عندها `load` و `store` للكامل، و `get` و `set` لطرف (أول بيت والعرض):

```morgana file:blink.morg | target:avr_atmega328p asm
void _start() {
  io_set 0x04, 8, 5, 1, 1        # DDRB: bit 5 is an output
  io_set 0x05, 8, 5, 1, 1        # PORTB: bit 5 on
  before = io_load 0x05, 8       # the whole register
  ::forever::
  br forever
}
```

# العمليات الذرية {#atomics}

الـ threads اللي كيشاركو عدد محتاجين عملية ما يمكنش تتقطع فالوسط. نتا كتكتب تعليمة وحدة، وكل باكاند كيخدم بأحسن وحدة ديال البروسيسور ديالو.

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

| التعليمة | المعنى |
| --- | --- |
| `x = atomic load T p` | قراية |
| `atomic store T p, v` | كتابة |
| `x = atomic swap T p, v` | كتابة، وكتعطي اللي كان تما |
| `x = atomic add T p, v` | حتى `sub` و `and` و `or` و `xor`. كتعطي اللي كان تما |
| `x = atomic cas T p, a, b` | كتكتب `b` إلا كان تما `a`. دارتها ملي `x` تساوي `a` |
| `atomic fence` | كترتب الميموار اللي دايرة بيها |
| `atomic pause` | وسط لوب اللي كتتسنى |

`T` هو عدد صحيح ولا `ptr`. الأوبتيمايزر ما كيحرك والو من جهة لجهة ديال عملية ذرية، وما كيجمع ولا كيحيد حتى وحدة.

## الترتيبات

الترتيب كيجي من بعد العملية، بحال ف `x = atomic add monotonic i64 p, 1`. هما ديال C++ و LLVM:

| الترتيب | شنو كيضمن |
| --- | --- |
| `monotonic` | غير هاد القيمة ذرية. ماشي ل `fence` |
| `acquire` | اللي كيجي من بعد كيبقى من بعد. ماشي ل `store` |
| `release` | اللي كيجي قبل كيبقى قبل. ماشي ل `load` |
| `acq_rel` | بجوج. ماشي ل `load` ولا `store` |
| `seq_cst` | بجوج، بترتيب واحد لكاع الـ threads. هو الافتراضي |

`cas` اللي ما كتبات والو عندها غير الجزء ديال القراية.

## شنو كيخرج

| الباكاند | البيتات | التعليمات |
| --- | --- | --- |
| `x86_64` | من 8 ل 64 | `lock xadd` و `xchg` و `lock cmpxchg`. ملي حتى واحد ما كيقرا النتيجة، `lock add` والآخرين |
| `aarch64` | من 8 ل 64 | `ldadd` و `swp` و `cas` والآخرين ديال ARMv8.1، ولا لوب ديال `ldxr` / `stxr` فالقدام. البروغرام كيسول ملي كيبدا؛ macOS ديما عندو |
| `xtensa_lx7` | 32 | لوب ديال `s32c1i` |
| `avr_atmega328p` | من 8 ل 64، ‏`cas` حتى ل 32 | الـ interrupts طافيين. بيت واحد من الـ registers من 0x20 ل 0x3F: ‏`sbi` ولا `cbi` |
| `llvm` | من 8 ل 64، ولا 32 فالـ cores ديال 32 بيت | اللي كيختار LLVM |

الترتيب الضعيف كيكلف قل فين البروسيسور كيخليه: ف x86_64 الـ `store` كتولي `mov` عادية، ف ARM64 التعليمة كتضيع `a` ولا `l` ديالها، وف Xtensa كتمشي `memw`.

## Threads

ف Linux، ملي كتبدا thread كتتبدل الـ stack فوسط نداء ديال السيستيم، إذن `syscall` ما كافياش. كاين جوج تعليمات لهادشي:

| التعليمة | المعنى |
| --- | --- |
| `id = thread start f, arg, stack_top, flags, id_address` | `clone`، والـ thread الجديد كيعيط ل `f(arg)` |
| `thread end stack, size` | رجّع الـ stack وخرج |

فالأنظمة الأخرى، صرح بالفونكسيون ديالهم ب `extern`.

## Footer
ف AVR، ملي كتطفي الـ interrupts ما كيوقفش الهاردوير: register اللي كيتبدل بوحدو، بحال timer، آمن غير مع `sbi` و `cbi`.

## References
- ف Carla|carla/atomics

# الدخلة volatile {#volatile}

الأوبتيمايزر كيحيد قراية اللي دارها من قبل. بالنسبة ل register ديال الهاردوير، ولا ميموار كيبدلها interrupt، هادا bug، إذن كتقولها فالتعليمة.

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

كل وحدة كتتدار قد ما تكتبات، وبداك الترتيب. القيمة اللي كبر من register ديال الماشين كتاخد كثر من دخلة وحدة.

## Footer
هادشي ما كيقول والو على الـ cores الأخرين: داك الشي هو [الذري](morgana/atomics).

# تعليمات ديال الماشين {#asm}

ملي حتى تعليمة ديال Morgana ما كتديرها، `asm` كتكتب ديالك. النص كيتكتب ب hex، بحال ف `str`، وكل operand كيقول أشمن register بغا.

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

| Operand | المعنى |
| --- | --- |
| `in R type value` | كاين ف `R` ملي كيبدا النص |
| `out R type address` | اللي كيخلي النص ف `R` كيتخبا تما |
| `inout R type value address` | بجوج |
| `give R type` | النتيجة، ف `y = asm ...`. غير وحدة |
| `clobber R` | register آخر اللي كيبدلو النص |

`R` هو register، ولا `reg` ولا `vreg` لأي واحد خاوي. فالنص، `{0}` هو أول operand و `;` كتسالي السطر. x86_64 كتاخد الكتابة ديال Intel.

والو ما كيتحرك ولا كيتجمع ولا كيتحيد من جهة لجهة ديال `asm`، والـ flags والميموار ديما كيتحسبو تبدلو. الـ register اللي كان النداء غادي يحافظ عليه كيتخبا من جنابها.

## Footer
الـ operand فيه حتى ل 64 بيت، و 32 ف `xtensa_lx7`. غير x86_64 و ARM64 و `llvm` عندهم `vreg`.

## References
- Assembly وسط Carla|carla/asm

# كاع التعليمات {#instructions}

طابلو واحد خليه محلول ملي كتكتب مولد الكود ديالك.

| التعليمة | المعنى |
| --- | --- |
| `x = alloc T` | بلاصة ف الـ stack |
| `store x v`, `y = load x` | كتابة وقراية ديال بلاصة |
| `p = ptr_to x` | عنوان ديال بلاصة ولا ديال فونكسيون |
| `y = deref T p`, `storep T p, v` | قراية وكتابة من بوينتور |
| `y = volatile deref T p`, `volatile storep T p, v` | نفس الشي، [عمرها ما كتتحيد](morgana/volatile) |
| `x = atomic add T p, v`... | [العمليات الذرية](morgana/atomics) |
| `id = thread start ...`, `thread end ...` | [Threads ديال Linux](morgana/atomics) |
| `y = move x` | سمية أخرى لقيمة |
| `y = cast T x` | تحويل |
| `t = pack {T, ...} a, ...`, `y = extract T t, i` | تصاوب طوبل؛ تقرا عضو (مازال ماشي ف x86_64) |
| `p = str h...` | عنوان ديال بايتات ثابتين |
| `y = call f(...)`, `call f(...)` | نداء، بنتيجة وبلا نتيجة |
| `y = call_indirect T p(...)` | نداء من بوينتور |
| `y = syscall n, a, ...` | نداء ديال السيستيم، حتى ل 6 arguments |
| `asm h..., in R T a, ...` | [تعليمات ديال الماشين](morgana/asm) |
| `ret v` | خرج من الفونكسيون |
| `br`, `brez`, `brnz` | نقزات |
| `add` `sub` `mul` | الحساب |
| `sdiv` `udiv` `srem` `urem` | القسمة والباقي، بالعلامة وبلا علامة |
| `and` `or` `xor` `shl` `shr` `sar` | البيتات؛ `sar` كتحافظ على العلامة |
| `eq` `ne` | المساواة |
| `slt` `sle` `sgt` `sge` | مقارنات بالعلامة |
| `ult` `ule` `ugt` `uge` | مقارنات بلا علامة |
| `fadd` `fsub` `fmul` `fdiv` `frem` | الفاصلة العائمة |
| `feq` `fne` `flt` `fle` `fgt` `fge` | مقارنات ديال floats |

على الأقل operand واحد خاصو يكون سمية. المقارنة كتعطي `u8` فيها 0 ولا 1.

# خدم بيها من الكومبيلاتور ديالك {#c-api}

هي مكتبة فيها فونكسيون وحدة: كتب فيشي، عيط ليها، وعندك باينري. والو ديال الـ C++ API ديال LLVM اللي تبقا تابعو من نسخة لنسخة.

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

الفيشي `Sake` يقدر يكون ديال مشروع جديد ديال Carla، سطر واحد:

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

الـ assembly كيبقى ف `out/asm.s`، وهي أحسن طريقة باش تشوف شنو دار الباكاند بالكود ديالك.

# الباكاندات {#backends}

الباكاند سميتو extensor. كل واحد هو دوسي فيه مولد الكود ديالو، إذن معمارية جديدة ما كتقيسش الآخرين. كيشاركو الأوبتيمايزر، اللي كيخدم على لغة النص قبل أي واحد فيهم.

| Extensor | الخرجة |
| --- | --- |
| `x86_64-linux`, `x86_64-windows` | PC |
| `aarch64-linux`, `aarch64-windows`, `aarch64-android` | ARM64 |
| `aarch64-darwin` | Apple Silicon، ‏Mach-O. كيتكومبيلا حتى من Linux |
| `avr_atmega328p` | ATmega328P |
| `xtensa_lx7` | ESP32، وسط مشروع ديال ESP-IDF |
| `llvm` | LLVM IR، كيكومبيليوه `opt` و `llc` |

## فوقاش تخدم ب llvm

هو اختياري، وكاين للماشينات اللي ما كتعرفهمش Morgana: ‏RISC-V، العائلة ديال Cortex-M والآخرين.

```shell | run
carla build -t llvm                          # for this machine
carla build -t llvm --larch:riscv64-linux    # cross compiling, static, without a libc
```

## Footer
مازال ما تدارش: ف Apple Silicon الـ arguments المتغيرين ديال فونكسيون ديال C كيمشيو ف الـ stack، إذن `extern` بحال `printf` ما كتاخدهمش. الفونكسيونات ديال Carla ما فيهم حتى مشكل.

# الميكروكونطرولور {#microcontrollers}

الـ core والشيب جوج حوايج مختلفين، و Morgana كتخليك تختار أي واحد: شيب معروف كيعطيك فيرموير واجد يتفلاشا، و core كيخدم مع أي شركة.

## الشيبات

| `--larch` | الـ core | النتيجة |
| --- | --- | --- |
| `stm32f103` | Cortex-M3، ‏64 KiB فلاش، ‏20 KiB رام | `firmware.elf`, `.bin`, `.hex` |
| `stm32f205` | Cortex-M3, 128 KiB, 64 KiB | `firmware.elf`, `.bin`, `.hex` |
| `stm32f405` | Cortex-M4F, 1 MiB, 128 KiB | `firmware.elf`, `.bin`, `.hex` |
| `esp32c3` | RV32IMC | `flash.bin`، مصاوب ب ESP-IDF |

```shell | run
carla build -t llvm --larch:stm32f405
```

```shell
st-flash write target/llvm-stm32f405/native-bin/firmware.bin 0x08000000
```

ما محتاجش البورد باش تجرب. QEMU كيخدم نفس الفيشي:

```shell | run forever
qemu-system-arm -M netduinoplus2 -nographic \
    -kernel target/llvm-stm32f405/native-bin/firmware.elf
```

```output
Hello, World 100% made in Carla!
```

## الـ cores

| `--larch` | ل | الإضافات |
| --- | --- | --- |
| `armv6m` | Cortex-M0, M0+, M1 | |
| `armv7m` | Cortex-M3 | |
| `armv7em` | Cortex-M4, M7 | `+fp`, `+fpdp` |
| `armv8m.base` | Cortex-M23 | |
| `armv8m.main` | Cortex-M33, M35P, M52, M55 | `+dsp`, `+fp`, `+fpdp` |
| `riscv32imc`, `riscv32imac`... | RV32 | الحروف اللي من بعد `i`: ‏`m`, `a`, `f`, `d`, `c` |

الـ core كيعطي `static-archive` فيه الكود ديالك. الـ startup والـ linker script والـ HAL هما ديال الشركة: عيط ل `int __carla_start()` من الـ reset وعطي ثلاثة ديال الفونكسيونات.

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
