# نظرة عامة {#overview}

الفيشي `Sake` كيقول ل Carla بأشمن أدوات غادي تولي الخرجة ديالها باينري. إلا كنتي كتعرف تكتب الكوموند فالتيرمينال، راك كتعرف تكتبها هنا: ما كاين حتى plugin اللي تتعلمو.

اللغة سميتها Samar، وكتاخد فكرة وحدة من Perl: اللي بين الـ backticks كيخدم ف shell.

```sake file:Sake | run:x86_64::linux::greet who=World
architecture x86_64

x86_64::linux {
    dependencies {}

    runner greet {
        log "Hello, {who}!"
        `echo "from the shell: {who}"`
    }
}
```

```output
LOG: Hello, World!
from the shell: World
```

مشروع جديد ديال Carla محتاج غير سطر واحد، اللي كيجيب القواعد لكاع الأجهزة:

```sake file:Sake
amends "{env:HOME}/.carla/Basic"
```

## References
- السورس كود|https://github.com/devlucasfs/samar

# القواعد والـ dependencies {#rules}

الأداة الناقصة خاصها تقول السمية ديالها وكيفاش تتإنسطالا. القاعدة هي اللي كتخدم ملي كيوقع هادشي، فبلاصة شي غلط غامض ديال اللينكر.

```sake file:Sake | run:x86_64::linux::binary fails
rule package {
    die "{@} is not installed."
}

architecture x86_64

x86_64::linux {
    dependencies {
        ld => package
        "a-tool-that-is-missing" => package
    }

    runner binary {
        log "never gets here"
    }
}
```

```output
a-tool-that-is-missing is not installed.
```

`{@}` هي السمية ديال اللي ناقص، إذن قاعدة وحدة كتكفي لبزاف ديال الأدوات. `die` كتكتب الرسالة وكتسالي بالكود 14؛ `log` كتكتب وكتكمل.

# Runners {#runners}

الـ runner هو وصفة اللي الكومبيلاتور كيعيط ليها بسميتها. الكومبيلاتور كيقول شنو يتبنى والمشروع كيقول كيفاش، إذن تقدر تبدل واحد بلا لاخر.

```sake file:Sake
architecture x86_64

x86_64::linux {
    dependencies {}

    runner binary {
        `as {file} -o {object}`
        `ld {object} -o {elf}`
    }
}
```

السميات اللي بين الأقواس هي arguments من البروغرام اللي كيعيط لـ runner. ف C:

```c file:build.c
void *__samar_load(char *file);
void  __samar_push_arg(void *state, char *name, char *value);
void  __samar_call_runner(void *state, char *runner);

void build(void) {
    void *sake = __samar_load("./Sake");
    __samar_push_arg(sake, "file", "main.s");
    __samar_push_arg(sake, "object", "main.o");
    __samar_push_arg(sake, "elf", "main");
    __samar_call_runner(sake, "x86_64::linux::binary");
}
```

الـ argument كيخدم بيه نداء واحد ومن بعد كيتحيد.

# الشروط {#when}

فيشي واحد لكاع الماشينات ديالك: `when` كتشعل dependency ولا خطوة غير فين عندها معنى.

```sake file:Sake | run:x86_64::linux::binary mode=debug
architecture x86_64

x86_64::linux {
    dependencies {
        when $os -eq "x86_64-linux" { ld => package }
    }

    runner binary {
        when $mode -eq "debug" and $os -ne "x86_64-windows" {
            log "debug build"
        }
        when $mode -eq "release" {
            log "release build"
        }
        log "done"
    }
}

rule package { die "{@} is not installed." }
```

```output
LOG: debug build
LOG: done
```

`$os` هي الماشين ديال البيلد، بحال `x86_64-linux`. أي `$name` أخرى هي argument. العمليات هما `-eq` و `-ne`، مجموعين ب `and` و `or`.

# بدّل خطوة {#override}

خلي القيم الافتراضية وبدّل غير اللي محتاج المشروع ديالك. ما كتكوبيش فيشي ديال البيلد فيه 700 سطر باش تزيد flag واحد.

```sake file:Sake | run:x86_64::linux::binary
architecture x86_64

x86_64::linux {
    dependencies {}
    runner binary { log "default build" }
}

override x86_64::linux {
    runner binary { log "custom build" }
}
```

```output
LOG: custom build
```

فمشروع ديال Carla كتجي من بعد `amends`. هادي كتبني ل ATmega328P بالـ flags ديالها:

```sake file:Sake | save:avr
amends "{env:HOME}/.carla/Basic"

override avr_atmega328p::arduino {
    runner native_bin {
        `avr-gcc -nostartfiles -mmcu=atmega328p -Os -o {elf} {file}`
        `avr-objcopy -O ihex -R .eeprom {elf} {hex}`
    }
}
```
