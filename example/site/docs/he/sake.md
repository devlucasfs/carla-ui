# סקירה {#overview}

קובץ `Sake` אומר ל-Carla אילו כלים הופכים את הפלט שלה לקובץ בינארי. אם אתם יודעים לכתוב את הפקודה בטרמינל, אתם יודעים לכתוב אותה כאן: אין שום תוסף ללמוד.

השפה נקראת Samar, והיא לוקחת רעיון אחד מ-Perl: מה שנמצא בין גרשיים הפוכים רץ ב-shell.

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

פרויקט Carla חדש צריך שורה אחת בלבד, שמביאה את הכללים לכל היעדים:

```sake file:Sake
amends "{env:HOME}/.carla/Basic"
```

## References
- קוד המקור|https://github.com/devlucasfs/samar

# כללים ותלויות {#rules}

כלי חסר צריך לומר את שמו ואיך מתקינים אותו. כלל הוא מה שרץ כשזה קורה, במקום שגיאה סתומה של המקשר.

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

`{@}` הוא השם של מה שחסר, ולכן כלל אחד מכסה הרבה כלים. `die` כותב את ההודעה ומסיים עם קוד 14; `log` כותב וממשיך.

# Runners {#runners}

runner הוא מתכון שהמהדר קורא לו בשמו. המהדר אומר מה לבנות והפרויקט אומר איך, ולכן אפשר לשנות אחד בלי השני.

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

השמות שבין הסוגריים המסולסלים הם ארגומנטים מהתוכנית שקוראת ל-runner. ב-C:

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

ארגומנט משמש קריאה אחת ואז מוסר.

# תנאים {#when}

קובץ אחד לכל המכונות שלכם: `when` מפעיל תלות או צעד רק היכן שזה הגיוני.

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

`$os` הוא המכונה של הבנייה, כמו `x86_64-linux`. כל `$name` אחר הוא ארגומנט. האופרטורים הם `-eq` ו-`-ne`, מחוברים עם `and` ו-`or`.

# החלפת צעד {#override}

שמרו את ברירות המחדל ושנו רק את מה שהפרויקט צריך. לא מעתיקים קובץ בנייה של 700 שורות כדי להוסיף דגל אחד.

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

בפרויקט Carla זה בא אחרי `amends`. הדוגמה הזאת בונה ל-ATmega328P עם דגלים משלה:

```sake file:Sake | save:avr
amends "{env:HOME}/.carla/Basic"

override avr_atmega328p::arduino {
    runner native_bin {
        `avr-gcc -nostartfiles -mmcu=atmega328p -Os -o {elf} {file}`
        `avr-objcopy -O ihex -R .eeprom {elf} {hex}`
    }
}
```
