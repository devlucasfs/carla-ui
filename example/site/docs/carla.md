# Introduction

Carla gives you the control of C without its hidden parts: the layout of your data, the calls to the system and what runs at compile time are all written in the source.

It is a multi-paradigm systems language with its own backend, Morgana. There is no LLVM to install, no libc to link and no runtime to start: a hello world is a static binary of about 14 KiB.

- **Explicit.** No implicit conversions and no hidden allocations in the core language.
- **One keyword, one meaning**, whatever the context.
- **Tuples instead of structs**, with behavior attached by `extend`.
- **Reflection at compile time.** Names, sizes and notes of a type become plain values in your program.
- **The same source for a PC and for a chip.** `constexpr` picks the block that each target needs.

Carla is in alpha: expect breaking changes, and read [known limitations](carla/known-limitations) before a serious project.

## From the source to the program

Each step is a separate tool with one job, and you can look at what goes from one to the next:

| Step | Who does it | What it does |
| --- | --- | --- |
| 1 | [Norn](carla/macros) | Repeats and chooses code: everything that starts with `@define`, `@for`, `@if` and `@match`. It only sees tokens, never types |
| 2 | The Carla compiler | Reads the types, checks them, picks the blocks of [constexpr](carla/constexpr) with Runa, and writes Morgana |
| 3 | [Morgana](morgana/introduction) | Optimizes and writes the assembly of the target |
| 4 | [Sake](sake/overview) | Calls the assembler and the linker, with the commands of a file that you can read |

An error says which one stopped: `Norn:` is the first step, `Carla FAIL` with a line of your file is the second one, and `Comptime error` is the third or the fourth.

## What it doesn't have

Knowing what isn't there saves a search. Each of these is on purpose:

- **No garbage collector.** Memory that you ask for with `alloc` is yours until you call `dump`. [Defer](carla/defer) keeps the two together.
- **No exceptions.** An error is a value that the function returns, and a [panic](carla/panic) is only for what can't go on.
- **No closures and no functions without a name.** A function address carries no data with it, so give the data as an argument.
- **No inheritance.** [Extensions](carla/extend) add functions to a type, and [concepts](carla/concepts) say what a type can do.
- **No variables outside of functions.** What many functions need goes from one to the other as a pointer, so a signature shows everything that the function can change.

## References
- Getting started|carla/getting-started
- Source code|https://github.com/devlucasfs/carla

# Getting started

From nothing to a native binary in four commands, and the project has only files that you can read.

Install Carla with this command, on Linux. It compiles everything from source into `~/.carla`, and tells you if a tool is missing:

```shell
bash <(curl -fsSL https://raw.githubusercontent.com/devlucasfs/carla/main/install.sh)
```

On Windows, use the [installer](https://github.com/devlucasfs/carla-windows-installer/releases).

## Your first project

Three commands take you from an empty folder to a native binary:

```shell | run
mkdir hello && cd hello
carla init      # creates src/main.crl, target.eva, Sake and core/constexpr.lua
carla build     # the result goes to target/
```

A complete program:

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

`@_start` brings the entry point that calls `main`. The last expression, `0`, is the exit code.

## How to read the examples

To stay short, the other examples leave out the imports of `basic` and `stdio` (as `io`) and the `main` function: the lines after `-- in main` go inside `main`. The **Copy** button of those examples gives you the whole program, ready to build.

## What each line does

| Line | Meaning |
| --- | --- |
| `const io := @import("stdio");` | Brings the library `stdio` and calls it `io`. The name is your choice |
| `@_start` | Writes the entry point of this target. It goes only once, in the main file |
| `int main = fn() { ... }` | A function without parameters that gives an `int` |
| `let language := "Carla";` | A variable, whose type comes from the value |
| `io.printf("... %!\n", language);` | Each `%` is the next argument, whatever its type is: there is no `%d` or `%s` to get wrong |
| `0` | The last expression, without a `;`, is what the function returns |

## The exit code

What `main` returns is the exit code of the program, that a shell or a script reads. By habit, 0 means that all went well:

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

`main` always gives an `int`. A `void main` is only for the boards, where there is nobody to read it.

## The files of a project

| File | What it is |
| --- | --- |
| `src/main.crl` | Your program. Other files go beside it, with [imports](carla/imports) |
| `target.eva` | The main file, the [targets](carla/targets) and the [outputs](carla/build) |
| `core/constexpr.lua` | The names that [constexpr](carla/constexpr) knows, such as `Linux` |
| `Sake` | The commands of the build. Most projects never change it |
| `target/` | What the build makes. It is safe to remove |

The program is in `target/<target>/native-bin/bin`, such as `target/x86_64-linux/native-bin/bin`.

`carla init` writes these files in the folder where you are, so run it in a new one: in a folder that has a project it would write over its files.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# Variables and constants

`:=` infers the type and `const` disappears at compile time, so short code doesn't cost you anything at run time.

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

A constant has no address: each use of it is the value itself, so it can also be the size of an array (`.[int; limit]`).

A constant can also say its type, `const limit: uint8 = 200;`, and live inside a function. Only constants are global: a program has no variables outside its functions.

`let` and `var` declare the same variable. The difference between them only shows in a [binding](carla/if), and both can be assigned again. A parameter can't: copy it to a variable to change it.

## No implicit conversions

A literal adapts to the type it is used with. Anything else needs `as`, so a truncation is always visible in the code:

```carla
-- in main
let big := 300;
let small := big as ubyte;
io.printf("%\n", small);
```

```output
44
```

## Where a name exists

A variable exists from its line until the end of the block where it is. A block is anything between braces: the body of an `if`, of a loop, or a pair of braces alone, that you can use to keep a name short-lived.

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

An inner block sees the names of the outer one, and can't declare one of them again with `let`. In many languages the second `x` would hide the first one, and a change that you meant for one would go to the other:

```carla | fails
-- in main
let x := 1;
if x == 1 { let x := 2; io.printf("%\n", x); }
```

```output
x is already known
```

When you do want the same name for another value, as with a second `err`, there is [var in a binding](carla/if).

## What a constant can be

The value of a `const` has to be known when compiling: a literal, or a calculation between literals and other constants.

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

A type in the constant is a promise that is checked right there, and not where somebody uses it:

```carla | fails
const limit: uint8 = 300;

-- in main
io.printf("%\n", limit);
```

```output
the value 300 doesn't fit in `uint8` (compile-time overflow)
```

## What is checked

An assignment has to have the type of the variable. The error says the two types:

```carla | fails
-- in main
let count := 5;
count = 2.5;
```

```output
can't assign a `float64` to `count`, which is a `int` (no implicit conversion; use `as`)
```

And so does an operation between two variables: an `int` plus an `int32` is an error, even if both are integers. Choose the type of the result with `as`:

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
Group expressions with `.( )`. `as` reads a whole type, so write `.(x as int) * 2`: without the group, `int *` would be read as a pointer type.

# Literals and text {#literals}

What you write is what you get: a number keeps all its digits until it has a type, and two texts side by side are one text, joined at compile time.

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

| Literal | Type |
| --- | --- |
| `12`, `0xFF`, `0o17`, `0b1010_0101` | `int`, or the type it is used with. `_` separates the digits of the ones with a prefix |
| A number that doesn't fit in 64 bits | The smallest wide integer that holds it |
| `1.5`, `.5`, `1e3`, `1.5e-3` | `float64`, or the type it is used with |
| `true`, `false` | `bool` |
| `"text"` | `c_strz` |
| `nil`, `nullptr` | The address 0, a `generic_ptr` that compares with any pointer |

The escapes are `\n`, `\r`, `\t`, `\0`, `\\`, `\"` and `\xNN`. There is no literal for a character: `"a"[0]` is one.

## Comments

`--` starts a comment that goes to the end of the line. Glued to a name and followed by `;`, it is the decrement:

```carla
-- in main
let x := 5;  -- a comment
x--;         -- a decrement, and a comment
io.printf("%\n", x);
```

```output
4
```

## A text is its bytes and a zero

A `c_strz` is the address of the first byte, and the text ends in the first byte that is 0, as in C. The bytes are UTF-8, so an accent takes two of them. An index gives a byte, that `printf` writes as a number:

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

To have the length without counting it, and to search, cut and compare, turn it into a [string](stdlib/strings).

`==` between two `c_strz` compares the **addresses**, and not the letters. Two equal literals of the same program are the same address, so it can seem to work until one of them comes from a file:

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

## Long texts

There is no literal of many lines. Texts side by side are one, and they can be in different lines of the file:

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

## When a number gets its type

A literal takes the type of the place where it goes, and one that doesn't fit there is an error, never a cut. In two places an integer of up to 64 bits is already an `int`, and needs its `as`:

| Place | `5` alone is enough? |
| --- | --- |
| `const size: uint8 = 5;` | Yes |
| An assignment: `size = 5;`, `size += 5;` | Yes |
| An operation with a variable: `size + 5`, `size == 5` | Yes |
| An argument: `f(5)` | Yes |
| A declaration of a float or of more than 64 bits: `float x = 2.5;`, `int128 y = 5;` | Yes |
| A declaration of another integer | No: `let size := 5 as uint8;` |
| What a function gives | No: `return 5 as uint8;` |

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

# Operators

They are the ones of C, minus the surprises: a comparison is a `bool`, the bitwise operators bind tighter than it, and a chain such as `a < b < c` is an error instead of a bug.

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

From the ones that bind less to the ones that bind more:

| Operators | Use |
| --- | --- |
| `\|\|` | Or; the right side only runs when it is needed |
| `&&` | And; the same |
| `==` `!=` `<` `<=` `>` `>=` | Comparisons, which give a `bool` and can't be chained |
| `\|` | Bitwise or |
| `^` | Bitwise xor. `x ^ -1` inverts all the bits: there is no `~` |
| `&` | Bitwise and |
| `<<` `>>` | Shifts; `>>` keeps the sign of a signed number |
| `+` `-` | Sum and subtraction |
| `*` `/` `%` | Product, division and remainder. Between integers the division truncates |
| `as` | Conversion to a type |
| `-x` `!x` `&x` `&&x` | Negative, not, address, address of a temporary |
| `x.*` `x->0` `x[i]` `x.f()` `x::f()` | Access |

## Assignment

`=`, `+=`, `-=`, `*=`, `/=`, `%=`, `&=`, `|=`, `^=`, `<<=`, `>>=`, `++` and `--` are statements and not values, so an `=` never hides inside a condition.

A function can be called only for what it does. If it returns something that nothing uses, the compiler gives a warning, and `_ =` says that it's on purpose:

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

`syscall!`, `atomic!` and the builtins, such as `@setfield`, give no warning.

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

## Integers go around

An integer that passes its limit goes back to the other end, in every target and in every level of optimization. It isn't an error and it isn't undefined, as it is in C for the ones with a sign:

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

When the limit matters, compare before the sum, or do it in a bigger type and look at the result.

## Division

Between integers the result loses its decimal part, so it goes toward zero, and the remainder has the sign of the first number. `>>` is different with a negative one: it goes down.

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

To know if a number is odd, compare with zero, `n % 2 != 0`: with `== 1` the negative ones are left out.

An integer divided by zero stops the program: the processor refuses, and there is no message. With literals it doesn't compile. A float follows IEEE 754 and goes on:

```carla
-- in main
let zero := 0.0;
io.printf("% %\n", 1.0 / zero, zero / zero);
```

```output
inf nan
```

## Floats and equality

A float keeps the nearest number that fits in it, so two calculations that give the same in paper may not be equal. Compare the distance:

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

## Only what is needed runs

The right side of `&&` and `||` runs only when the left one didn't decide. It is a guarantee, so a check can protect what comes after it, as in `p != nil && p.* > 0`:

```carla
bool say = fn(c_strz name, bool answer) { io.printf("% ", name); answer }

-- in main
if say("a", false) && say("b", true) { io.print("never "); }
if say("c", true) || say("d", true) { io.println("done"); }
```

```output
a c done
```

## A comparison can't be chained

In C, `0 < a < 3` compares a 0 or a 1 with 3, and is always true. Here it doesn't compile:

```carla | fails
-- in main
let a := 1;
if 0 < a < 3 { io.println("between"); }
```

```output
comparison operators can't be chained (use `a < b && b < c`)
```

## Footer
`.( )` groups. Plain parentheses are only for calls and parameters, so a group is never confused with one.

# Types

The width of a number is part of its name, from 8 to 2048 bits, so the same code means the same thing on every machine.

| Types | Meaning |
| --- | --- |
| `int`, `uint` | Integer with the size of the target's word |
| `int8` `byte` `ibyte`, `uint8` `ubyte` `char` | 8 bits |
| `int16` `short` `ishort`, `uint16` `ushort` | 16 bits |
| `int32` `word` `iword`, `uint32` `uword` | 32 bits |
| `int64` `long` `ilong`, `uint64` `ulong` | 64 bits |
| `int128` to `int2048`, `uint128` to `uint2048` | Wide integers, where the target has them |
| `float16` `half`, `float32` `float`, `float64` `double` | IEEE 754 floating point |
| `float128` to `float1024` | Floating point with 34, 71, 147 and 300 digits |
| `bool` | `true` / `false` |
| `T*`, `generic_ptr`, `fn_ref` | Typed pointer, untyped pointer, function address |
| `c_strz` | NUL-terminated text, the type of `"..."` |
| `string`, `heap_string` | Length and pointer, from `basic` |

```carla
-- in main
let third := 1.0 / 3.0;
let small := third as float;
io.printf("% % %\n", third, small, .(third * 10.0) as int);
```

```output
0.3333333333333333 0.33333334 3
```

Floats print with the fewest digits that give the same number back.

## The limits

| Type | From | To |
| --- | --- | --- |
| `int8` | -128 | 127 |
| `uint8` | 0 | 255 |
| `int16` | -32768 | 32767 |
| `uint16` | 0 | 65535 |
| `int32` | -2147483648 | 2147483647 |
| `uint32` | 0 | 4294967295 |
| `int64` | -9223372036854775808 | 9223372036854775807 |
| `uint64` | 0 | 18446744073709551615 |
| `float32` | Exact integers up to 16777216 | About 7 digits |
| `float64` | Exact integers up to 9007199254740992 | About 16 digits |

`int` has 64 bits on a PC and on a phone, 32 on the ESP32 and on the STM32, and 16 on the Arduino Uno. For a number that has to be the same in all of them, such as one of a file or of the network, write the size: `int32`, `uint8`.

`byte` has a sign. For the bytes of a file, `uint8` or `char` is what you want when one of them can pass 127.

## What each conversion does

`as` never fails when the program runs. It is worth knowing what it gives:

| From | To | Result |
| --- | --- | --- |
| Integer | A smaller one | Keeps the low bits: `300 as uint8` is 44 |
| Integer | A bigger one | The same number. A negative one stays negative, if the new type has a sign |
| Signed | Unsigned of the same size | The same bits: -1 is the biggest number |
| Float | Integer | Cuts the decimal part, toward zero |
| Integer | Float | The nearest one that fits |
| `bool` | Integer | 0 or 1 |
| Pointer | `int`, `uint`, or one of 64 bits | The address, and back |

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

A literal is different: the compiler knows its value, so one that doesn't fit is an error and not a cut.

```carla | fails
-- in main
io.printf("%\n", -1 as uint8);
```

```output
the value -1 doesn't fit in `uint8` (compile-time overflow)
```

From a number to a `bool`, compare and don't convert: write `n != 0`. `n as bool` keeps the number as it is, and a `bool` that has a 5 inside is true in an `if` and different from `true` in a `==`.

# Type names {#using}

`using` gives a name to a type, and the name is a type of its own: an `Id` isn't kept by accident in a `Price`.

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

Going from a type to its other name needs `as`, which costs nothing when both have the same layout. `sizeof(T)` is the short form of `@sizeof`.

## Types inside types

A `using` inside `extend` belongs to the type, and is read with a dot:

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

`ns_using` does the same as `using`.

## Where the name protects you

A variable, an assignment and a `return` ask for the exact name, and only `as` goes from one to the other:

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

The arguments of a call aren't checked with the same care yet: an `Id` gets into a function that takes a `Price`. It is one of the [known limitations](carla/known-limitations).

## The number keeps its operators

A name of a number does everything that the number does, and the result keeps the name:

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

## The order in the file

Functions can be used before they are written, and types can't: a `using` goes above the first function that mentions it. When two files need the same types, put them in a third one that both [import](carla/imports).

# Wide numbers {#wide-numbers}

Integers of up to 2048 bits are ordinary numbers in Carla. In C you would bring a library such as GMP and give up the operators.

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

Each target has its own limit: x86_64 and LLVM go up to 2048 bits, AVR and Xtensa up to 64. A type that the target doesn't have is a compile error, never a wrong result.

## An example that needs them

The factorial of 20 is the last one that fits in 64 bits. With `uint256` it goes up to the one of 57, and the code doesn't change:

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

## Going down to a common size

`as` keeps the low bits, as in any other integer. To get another part, shift before:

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

They go around at their own limit, are passed to functions and returned by them, live in tuples and arrays, and print with all the digits. Only a function of C can't receive one.

## Footer
Integers are native code (chains of `adc`, `mul`, SSE2 copies). The wide floats are functions of the library `wide`, and much slower than `float64`. A program that doesn't use these numbers doesn't carry them.

# Functions

A function is a declaration like any other, whose value is a `fn`. You learn one form and it works at the top level, inside `extend` and inside a namespace.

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

Parameters of the same type can share it, `fn(int w, h)`. Use `return` for early exits:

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

## Several values

A function returns several values as a tuple. No output pointers and no struct made just for the return:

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

## Nothing

A `void` function ends by itself. `return;` leaves it before that, and `_` is the implicit form: the last thing of a block, without `;`.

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

`void f = fn() -> _;` is a function that does nothing.

## The parameters

A parameter is a name for the value that came, and it can't be assigned. To change it, copy it to a variable:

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

Numbers, tuples and pointers go by value: the function gets its own copy, and what it does to it isn't seen outside. To change something of who called, take a pointer. The `&` in the call shows it to whoever reads:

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

A name that starts with `_` says that the parameter isn't used, as in `fn(int _unused)`.

## The end of a function

The last expression without a `;` is the value. With an `if` or a `switch` in the end, it is the value of the branch that ran. A `;` there makes it a statement, and the value is lost.

Every way out should give a value. When one of them doesn't, the function gives **zero**, without an error:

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

A value of the wrong type, on the other hand, doesn't compile:

```carla | fails
int answer = fn() { "42" }

-- in main
io.printf("%\n", answer());
```

```output
You can't return a c_strz, because the expected type is int
```

## Calling itself

A function can call itself, and it can call one that is written after it. Each call has its own variables:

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
- Pass a function to another|carla/fn-ref
- Use a function of C|carla/unfold

# If and else {#if}

An `if` can be a statement, a value or a binding with a condition, so a result and its check stay together.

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

Conditions must be `bool`: write `x != 0`, not `x`. That is one class of C bugs that doesn't compile here.

## Without a block

`:` replaces the braces when the body is a single statement. In the `else` it's optional:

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

## As a value

An `if` with an `else` is an expression, and can go anywhere that one can. Only the branch that is chosen runs.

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

Both branches need a value of the same type. A literal takes the type of the other branch, and `nullptr` the type of the other pointer. The value of an inline `else` goes on as far as it can, so group the `if` with `.( )` to use it in the middle of a calculation.

## With a binding

`let` keeps the names inside the `if`; `var` leaves them in the surrounding scope; `_` ignores a value.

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

## The same name again

A `var` can take the name of any other variable of the function, also with another type. Names like `err` don't need a number at the end.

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

- **It's another variable.** A pointer to the old one still points to the old one, and in an inner block the old one comes back at the end of the block.
- **The `defer`s of the old one** that are in the same block run right after the new one has its value, and only once. In a `while var` or a `for var` they wait for the end of the block.
- **It gives a warning,** that says the type before and after. `unsafe!;` at the top of a file turns it off in that file, and `fn() unsafe! { ... }` in one function. It turns off nothing else.

A `let` never takes a name that is in use.

## Together with nopanic!

`unsafe!`, [nopanic!](carla/panic) and [volatile!](carla/volatile) go after the parameters, in any order and each one once:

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

`nopanic!` stops the panic, so the second call gives zero. `unsafe!` only turns the warning off: the code that is generated is the same.

## Only a bool

A number, a pointer or a text isn't a condition. The error says what to write:

```carla | fails
-- in main
let left := 3;
if left { io.println("some"); }
```

```output
must be `bool`, found `int` (compare explicitly, e.g. `x != 0`)
```

The parentheses around a condition aren't needed, and to group a part of it use `.( )`:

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

## Leave early

An `if` with a `return` for each thing that can go wrong keeps the rest of the function without steps to the right:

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
`if var ...; false {}` is the idiom that destructures a tuple into the current scope.

# Switch

Cases never fall through, one arm can match several values, and `where` adds a guard: the forgotten `break` of C can't happen.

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

| Form | Matches |
| --- | --- |
| `case 1:` | One value. A literal takes the type of what is in the `switch`, such as a `char` |
| `case 1, 2, 3:` | Any of the values |
| `case 1, 2 where cond:` | One of the values, if the guard is also true |
| `case let x:` | Anything, with the value bound to `x` |
| `case let x where cond:` | Anything that passes the guard |
| `default:` | Whatever is left |

## As a value and as a statement

At the end of a function, or after a `return`, the whole `switch` is a value, and each arm is an expression. Anywhere else each arm is a statement, with its `;` or its braces:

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

An arm with braces can have its own variables, and its last expression is the value:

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

## The order counts

The arms are read from the top, and the first one that matches wins. A guard that is too wide hides what comes after it:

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

## Without a default

When nothing matches and there is no `default`, a statement does nothing and a value is **zero**, as a function without a `return`. Leave the `default` out only when the cases are all that can come, as in an enum that you made:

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

## What can go in it

Integers, `char`, `bool`, floats, enums and `c_strz`. A text is compared by its address, so a `switch` over a `c_strz` is only for literals of your own program. For a text that comes from outside, compare with [string](stdlib/strings) in an `if`.

`break` and `continue` inside of a `switch` are of the loop around it, because an arm ends by itself:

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

A value that is one of a few names. In the machine it is a number, and in your code it can't be anything else by accident.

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

The first name is 0, and one without a number has the one before plus 1. `.even` takes the type of the place where it goes: an argument, a `return`, a comparison, a `case`. Where nothing says the type, as in `let p := .even;`, write `Parity.even`.

A number isn't a `Parity`, nor the opposite: `as` goes from one to the other. It is a `uint8` in the memory if its values fit, and `enum[16] { ... }` asks for another size.

## Functions of its own

With [extend](carla/extend), what an enum knows how to do stays with it:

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

The names are in order, so `<` and `>` work too: `level > .low`.

## The name as a text

In the program an enum is only its number, and that is what `printf` writes. To have the names, repeat the list once with [@for](carla/norn-control): `$n` is the name and `#$n` is its text.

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

## What doesn't compile

A number isn't a name, two names can't have the same value, and a name that isn't in the list is an error in the line where you wrote it:

```carla | fails
using Level = enum { low = 1, mid = 1 };

-- in main
io.println("never here");
```

```output
`mid` and `low` of this `enum` have the same value
```

## Footer
`as` doesn't look if the number has a name, and the hardware can also give one that has none: a `switch` over it should have a `default`.

## References
- Registers with fields|carla/register-types

# Loops

Ranges for counting, `while let` for reading until something ends, and the C form when you need it. All of them compile to the same machine code as a hand-written loop.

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

`for ;; { ... }` never ends by itself. The C form also takes a binding, with a name for each value:

```carla
|int, int| limits = fn() { 1, 5 }

-- in main
for let low, high := limits(); low < high; low++ { io.printf("% ", low); }
```

```output
1 2 3 4
```

## While

A `while` looks at its condition before each turn, so its body may never run. With a binding, the expression runs again on every turn:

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

The body runs before the test, so it always runs at least once. The final `;` is required.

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

`break` and `continue` work in every loop, and all of them accept the `:` form.

## What happens to a range

The two ends are calculated only once, before the first turn, and the end can be any expression. A range that starts after its end has no turns:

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

The variable of the range has the type of its ends, so a `for let i : 0..count` with a `ulong` count gives a `ulong`, that can be an index without an `as`. It only exists inside of the loop: to know where it stopped, keep the number in a variable that you declared before.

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

It goes only up and one by one. To go down, or in steps, use the C form:

```carla
-- in main
for int i = 3; i > 0; i-- { io.printf("%... ", i); }
io.println("go");
```

```output
3... 2... 1... go
```

## Out of the loops

`break` ends the loop where it is, and `continue` goes to its next turn; in the C form the step still runs. There are no labels, so to leave two loops at once put them in a function and use `return`:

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

# Value blocks

A variable can be computed by its own block. The temporary names stay inside it, so the function around it stays readable.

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

## The form

The type comes first, then `->`, then statements, and the last expression is the value. After the closing brace goes a `;`, because the whole is one declaration. The block sees the variables around it, and what it declares ends with it.

It is good for a value that needs a loop, that in other languages would be a variable that changes and is left open to change again:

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

A `return` in the block leaves the whole **function**, and not only the block:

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

It only goes in a declaration. For an argument, give it a name before the call.

# Defer

Write the cleanup next to the allocation. `defer` runs a call when the function ends, whatever `return` was taken, and the last one runs first.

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

A more useful one, with memory:

```carla
-- in main
let text := io.sprintf("% + % = %", 2, 3, 2 + 3);
defer text.deinit();
io.println(text);
```

```output
2 + 3 = 5
```

Inside the body of an `if` or of a loop, it runs at the end of that body.

## When it runs

The value of the `return` is calculated first, then the `defer`s run, and then the function gives the value. So a `defer` can free what the value was made from:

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

Only the ones that the program went through count. A `return` above a `defer` leaves without it:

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

## What it keeps

It keeps the call, and not the values: the arguments are read **when it runs**. A variable that changed after the `defer` has its new value there:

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

That is what you want for a buffer that grew and changed its address. To keep the value of now, copy it to a variable that nobody changes.

## In a loop

It runs at the end of each turn, so a file that is opened in a loop is closed before the next one:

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

A `return` from inside of the loop runs it too. **`break` and `continue` don't, for now**: in the turn that they end, the `defer`s of the body are skipped. Where it matters, put the body in a function, and leave the turn with `return`:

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

## What can go after it

One call, or `_ = call();` when it gives a value that you don't need. For more than one thing, write a function or more than one `defer`. A program that ends by a [panic](carla/panic) doesn't run them, unless a `nopanic!` is on the way.

# Panic {#panic}

For what can't go on: an index that makes no sense, a state that shouldn't exist. `panic!` writes the reason and the place, and ends the program with the code 101. For an error that the caller can handle, [return it](stdlib/errors).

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

The message goes to the standard error, with the file, the line and the column:

```text
panic at src/main.crl:5:19: percent of nothing
```

## A function that never panics

A `nopanic!` function always comes back. If it panics, or anything that it calls does, the `defer`s on the way run and it returns zero:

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

It is made when compiling, with a second version of the functions that can panic. There is no table to unwind, it works in the microcontrollers, and a program without `nopanic!` pays nothing.

The zero doesn't say if there was a panic or if the answer was really 0. When that matters, return `|T, bool|`, with `true` in the way that went well.

## Before the end

A function called `on_panic` receives the reason and the place:

```carla
void on_panic = fn(c_strz why, c_strz place) { io.printf("saving everything: %\n", why); }

-- in main
panic!("no more memory");
```

```output
saving everything: no more memory
[exit 101]
```

## On a board

| Board | What happens |
| --- | --- |
| ESP32 | Writes the message and restarts |
| STM32 | Writes the message to the serial port and stops there |
| Arduino Uno | Stops there, with the interrupts off and without a message. Use `on_panic` to write it |

## Panic or error?

| It is | Use |
| --- | --- |
| A mistake of who wrote the program: an index out of the list, a state that can't be | `panic!` |
| Something that can happen in a good day: a file that isn't there, a text that isn't a number | [Return the error](stdlib/errors) |

What the language doesn't check doesn't panic either. An index out of an array and a read through a `nil` aren't seen by Carla: the system stops the program, or it reads what isn't yours. Check before, where the number comes from outside:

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

The reason is any `c_strz`, also one that is in a variable.

## Footer
A panic inside a library that was already compiled can't be stopped. A function called by its address from a `nopanic!` has to be `nopanic!` too, and the compiler says so.

# Tuples

Carla has no `struct` or `union`. A tuple groups data in declaration order, with a layout that you can predict and measure.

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

`p->0` is a pointer to member 0 and `p->0.*` is the member itself, to read or write. The type doesn't need a name: `|int, bool| { 12, false }`.

## Read and write the members

`->` needs a pointer, so in a variable take its address first. `p->1` is the address of the member, and `p->1.*` is the member:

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

The second form opens the tuple in new variables, that are copies. With [notes](carla/notes) the members have names, and `@destruct` gives them all at once.

Without the pointer it doesn't compile:

```carla | fails
using Player = |c_strz, int|;

-- in main
let ana := Player { "Ana", 10 };
io.printf("%\n", ana->1.*);
```

```output
`->` needs a pointer to a tuple, found `Player`
```

## A copy is another one

`let b := a;`, an argument, a `return` and `p.*` all copy the members. A change in the copy isn't seen in the first one:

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

Only the members are copied. If one of them is a pointer, the two tuples point to the same place.

## Inside of each other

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

`io.printf("%:#\n", edge)` writes any tuple with all that is inside, that is the fastest way to look at one: see [stdio](stdlib/stdio).

## How it is in the memory

The members are in the order that you wrote, each one in an address that its type can use, as in a struct of C. The order changes the size:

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

From the biggest member to the smallest one, there are no holes in the middle. The compiler never changes the order for you, so a tuple can be the header of a file or a struct of C.

## With only one member

A `return` needs the comma, to say that it is a tuple: `return value,;`. When building it with its name there is nothing special: `Meters { 5 }`.

## References
- Give the members names|carla/notes
- Add functions to it|carla/extend

# Arrays

An array lives where you declare it and has its size in its type. `{::}` only reserves the space, for a buffer that you are going to fill anyway.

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

## Arrays of arrays

The inner braces don't repeat the type. `.[T; N]*` is a pointer to an array:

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

An index that is a literal is checked: `list[5]` doesn't compile. One that is only known at run time isn't.

## Go through one

An array doesn't know its size when the program runs, because the size is in the type. A constant keeps the two together:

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

`&sales as int*` is the usual way to give an array to a function: the address of the first item, and how many there are. This function works for any size, and for a piece in the middle: `total(&sales as int* + 1, 2)`.

## The values of the start

Each place needs its value: fewer or more is an error. To have all of them equal, or calculated, repeat with [@for](carla/norn-control), and for zeros there is `@zero`:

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

`{::}` doesn't put zeros: what is there is what the memory had before. Write in a place before you read it.

## Copies

`let b := a;` copies all the items, and so does `a = b;`:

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

A function takes a pointer, `.[int; 2]*` or `int*`, and not the array itself.

## Of tuples and of texts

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

## Rows and columns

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

The rows are one after the other in the memory, so going through the columns in the inner loop is the fast way. For a list that grows, use `VEC` of [containers](stdlib/containers).

# Pointers and memory {#pointers}

Reading through a pointer is `p.*`, after the name, so a chain reads from left to right instead of from the inside out.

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

Sums on a pointer count elements, as in C, and `p[i]` is `.(p + i).*`:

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

`generic_ptr` is a pointer without a type: give it one with `as` before you read it.

## The heap

`alloc(size)` gives zeroed memory and `dump(ptr)` gives it back. On Linux they are direct system calls, without a libc:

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

## What each one is

| Form | Gives |
| --- | --- |
| `&x` | The address of the variable `x`, a `T*` |
| `&&value` | The address of a value without a name, kept until the end of the function |
| `p.*` | What is there, to read or to write |
| `p[i]` | The item `i` after it |
| `p + n`, `p - n`, `p += n` | The address of `n` items after or before |
| `p->n` | The address of the member `n` of the tuple |
| `p as U*` | The same address, seen as another type |
| `p as int` | The address as a number |

## Change what is of somebody else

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

## Walk through a list

`+=` moves a pointer, and `!=` says when it got to the end. There is no `++` for them, and two pointers can't be subtracted: for the distance, use their numbers.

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

## See the bytes

A cast to `uint8*` shows how a value is kept. On a PC the lowest byte comes first:

```carla
-- in main
let color := 0x01020304 as uint32;
let bytes := &color as uint8*;
io.printf("% % % %\n", bytes[0], bytes[1], bytes[2], bytes[3]);
```

```output
4 3 2 1
```

## Without a type

```carla | fails
-- in main
let x := 5;
let anything := &x as generic_ptr;
io.printf("%\n", anything.*);
```

```output
cannot dereference `generic_ptr`: it is an untyped pointer (cast it first, e.g. `as T*`)
```

## Room for many

The size is in bytes: how many items, times the size of one. What `alloc` gives is all zeros:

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

Each `alloc` asks the system for at least a page, 4096 bytes on Linux, so it is for big pieces and not for one number. For many small ones there are [arena and the allocators](stdlib/allocators), and for lists [containers](stdlib/containers).

## What the compiler doesn't see

These compile, and are the mistakes to look for when something strange happens:

- **The address of a variable that ended.** `fn() { let x := 1; &x }` gives an address that the next call writes over. Give the value, or let who calls bring the place.
- **Reading through `nil`.** The program stops with a signal of the system, and without a line. Compare with `nil` before.
- **Using memory after `dump`**, or calling `dump` twice. Put the `dump` in a `defer` right after the `alloc`.
- **Going past the end.** Nobody checks `p[i]`.

# Extensions {#extend}

`extend` gives methods to any type, including `int`. You get the ergonomics of objects while the data stays a plain tuple, without a vtable or a hidden field.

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

## Arrays of every length

`N` is available inside:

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

## What self is

`self` is a pointer to the value, so `self.*` is the value and `self->0.*` is the first member of a tuple. That is why a method can change it. A method calls another with `self.*.name()`:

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

With a pointer, reach the value before the dot: `p.*.up()`. `p.up()` would be a method of the pointer type, that can also have an `extend` of its own.

## The dot and the two colons

| Form | For |
| --- | --- |
| `x.f()` | A variable: the method gets its address, and can change it |
| `value::f()` | A literal, or what a function gave: it is kept in a hidden variable for this call |
| `T.f(...)` | A function without `self`, that belongs to the type |
| `T.f(&x)` | The method, written as a common function |

```carla | fails
extend int { int twice = fn(self) { self.* * 2 } }

-- in main
let y := 21.twice();
```

```output
cannot take a reference to a temporary value of type `int` to use as `self` with `.`; call it with `::`
```

## Types that aren't yours

`extend` takes the types of the language and of any library. A text can count its letters, and a list can add itself up:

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

A type can have many `extend`, in many files, and methods with the same name and other parameters. Nothing is added to the value: `@sizeof` is the same with none and with fifty.

# Concepts

A concept says what a type must be able to do. A function names a type with `<T: Concept>` once, and the concept holds in all of it. The compiler checks it where you call the function, so the error is about your type, not about line 40 of somebody's template.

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

The names after `where` are the methods, with what they return in parentheses and what they receive after. The type can be of any size, a tuple included.

## Extend a concept for a type

`extend Shape for Box { }` is an [extend](carla/extend) that also promises something: everything that `Shape` asks for has to be there, with the right types, and nothing else. A plain `extend Box { }` with the same methods is enough to be a `Shape` too, but nobody checks it until the first call.

```carla | fails
concept Shape = T where (int) T.area();

extend Shape for int { int size = fn(self) { self.* } }

-- in main
io.println("never here");
```

```output
`.size` isn't of `Shape`: put it in an `extend int`
```

## More than one

`+` joins concepts, in a function, in an `extend` and in a concept of its own:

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

The concept can also go beside the parameter, as in `both`. Say it in one of them, and it is valid for every `T` of the function.

## Nothing, or only a mark

`concept Any = T where _;` asks for nothing, so every type has it. A concept without `where` is a mark, like the `Send` and `Sync` of Rust: only a type with an `extend` for it has it, even if it's empty.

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

## What the compiler checks, and when

In the declaration of the function it checks its body: only what the concepts promise can be used with a `T`. In each call it checks the type that came. The error has the name of the function, the type and what is missing:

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

An `extend` of anybody counts, also of a library that you didn't write, and also for a type of the language. So a function with concepts works with types that didn't exist when it was written.

## Footer
`&&` goes between the methods of a `where`, and `+` between concepts.

## References
- What happens inside of the function|carla/generics
- The concepts that already exist|stdlib/concepts

# One function for every type {#generics}

A function with `<T: Concept>` is compiled once, whatever the types that call it. The caller sends a hidden table with the size of `T` and the address of its methods, so ten types don't make the program ten times bigger.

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

`T` comes from the arguments, so at least one parameter has to mention it. A number without an `as` takes the type of the other arguments.

## What a T can do

Inside of the function nobody knows which type `T` is. You can copy it, return it, keep it in a variable, walk a `T*`, ask for `@sizeof(T)`, call the methods of its concepts and pass it to another function that asks for the same or less. What needs the type itself is an error:

```carla | fails
concept Any = T where _;
bool less = fn<T: Any>(T a, b) { a < b }

-- in main
io.printf("%\n", less(1, 2));
```

```output
operator Lt doesn't apply to `T`: inside of the function only the methods of its concepts are known (e.g. `a.compare(b) < 0`, with `T: Ordered`)
```

The same goes for `printf` of a `T`, a cast such as `0 as T`, `@typename(T)`, and a tuple or an array with a `T` inside. Ask for a method that does it: `Summed` of [concepts](stdlib/concepts) has `zero` and `plus`.

## What it costs

A call through the table for each method, one or two nanoseconds. It doesn't show in a sort of texts, and it does in a loop that only adds numbers. Where that matters, write the function for the type, or repeat it with [@for](carla/norn-control):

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

## The address

Inside of a function that has the `T`, `::name<T>` is the address of another one. A call by address doesn't add the hidden table, so send it first, with `@vtable(T)`:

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

The table lasts as long as the call that brought it: don't keep its address.

## Lists of anything

With a `T*` and an index, one function serves a list of texts, of numbers and of tuples:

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

All the parameters of the same `T` need the same type in a call:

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
A method can't have type parameters of its own: write it as a function. For a whole type that changes with `T`, use a [macro](carla/macros), as `VEC` and `MAP` of [containers](stdlib/containers) do.

## References
- Say what `T` has to do|carla/concepts
- Function addresses|carla/fn-ref

# Overloads

Functions can share a name when their parameters differ, so callers don't need to remember `show_int` and `show_text`. The choice is made at compile time.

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

## How one is chosen

The number of arguments comes first, and then their types, that have to be the exact ones. Methods of an `extend` can have overloads too:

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

What a function returns doesn't count: two that only differ in it are the same function twice, and that is an error.

A function with a [concept](carla/generics) can have the same name as a common one. The common one, that says the exact type, wins:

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

## When it can't choose

A literal fits in many types. If more than one form takes it, say which with `as`:

```carla | fails
void show = fn(uint8 _n) { io.println("small"); }
void show = fn(int64 _n) { io.println("big"); }

-- in main
show(5);
```

```output
the call `show(int)` is ambiguous (use `as` to choose). Candidates:
```

And when none takes it, the error lists all that exist:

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
Write the forms before the first function that calls them, in the same file. A call that is above them can end in `Function show__ov_... not found`, which is a bug of the compiler. The address of an overloaded name, `::show`, doesn't exist either: use a function with a name of its own.

# Variadic functions {#variadics}

The function knows how many arguments it got and, with `dyn`, the type of each one. `va_arg` of C knows neither.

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

`[]T` takes any number of `T`s. `[]dyn` takes values of any type, with their type names. Without a name, the parameter is called `varargs`.

## With fixed parameters before

The variadic one is always the last. What comes before it is needed in every call:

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

The arguments become an array in the function that calls, so `list` is a pointer to it and is only valid until the function ends. `count` is a `ulong`.

Each argument is checked. One of another type doesn't compile:

```carla | fails
int sum = fn([]int _nums) { 0 }

-- in main
_ = sum(1, "a");
```

```output
variadic argument 2 of `sum` must be a `int`, found `c_strz`
```

`printf` is one of these, with `[]dyn`: that is how it knows what each `%` is. A `nil` alone has no type, so give it one: `nil as byte*`.

# Function addresses {#fn-ref}

A function can be an argument, as in C, but the call says it: `fn f(...)` calls an address and `f(...)` calls a name, so you always know which one you are reading.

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

## A list of functions

Since an address is a value, a table of them replaces a long `switch`:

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

`fn` needs the name of a variable after it, so take the address out of the array or of the tuple before calling it.

## A function with its data

There are no closures: what the function needs goes with it, in a tuple. It is how a button or a timer keeps what to do:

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

What `generic_ptr` points to has to exist for as long as somebody can call it.

## An answer

A call by address gives nothing back. Give it the place of the answer:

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

Nobody checks these arguments, neither how many nor their types. Look at them first when a program with callbacks does something strange.

## Footer
A `fn_ref` is only an address: the arguments aren't checked and the call gives no value back, so write the result through a pointer. There are no closures and no functions without a name, and an overloaded name has no single address. A function with a [concept](carla/generics) gives its address as `::name<T>`, inside of another one that has the `T`.

# Declarations {#unfold}

Functions can be used before the line where they are written, because the precompiler declares them for you. `unfold` is that declaration, for when you need it by hand.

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

| Form | Use |
| --- | --- |
| `unfold T name = fn(...);` | The function comes later in the same program |
| `extern T name = fn(...);` | The function comes from another program, such as a library of C |
| `export T name = fn(...) { ... }` | Keeps the raw name of the symbol, so that others can link it. It can't have overloads |

## From C and to C

```carla
export int triple = fn(int x) { x * 3 }   -- `long triple(long)`, for a header of C

-- in main
io.printf("%\n", triple(14));
```

```output
42
```

An `extern` needs its library at link time: `carla build -l shared:m`, or the field `libs` of the [artifact](carla/build).

## The three words

They all say that a name exists, and differ in where its code is:

- **`unfold`**: it is here, further down. The precompiler writes one for each function of the file, so you will almost never need it.
- **`extern`**: it is in another program, that the linker brings. The name is exactly the one that you wrote, and the types are a promise that nobody can check: if the function of C takes an `int` of 32 bits, write `int32`.
- **`export`**: it is here, and others may look for it by this name.

The ones without `export` get a longer name in the binary, with the types of their parameters. That is what lets two of them have the same name in your code.

| C, on Linux x86_64 | Carla |
| --- | --- |
| `char`, `unsigned char` | `int8`, `uint8` |
| `short`, `int`, `long` | `int16`, `int32`, `int64` |
| `float`, `double` | `float32`, `float64` |
| `const char *` | `c_strz` |
| `void *`, a pointer to a function | `generic_ptr`, `fn_ref` |
| `struct { int32_t a; double b; }` | `\|int32, float64\|`, with the same layout |

# Namespaces and symbols {#namespaces}

Group names without prefixes, and give a symbol a second name without a wrapper function: `set_symbol!` costs no call.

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

Types, constants and `extend` can also go in a namespace. The same namespace can be opened more than once, and inside it its names don't need the prefix.

## With types and constants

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

Inside of the namespace `tax` and `Item` are short names, and outside they always have the `shop.` before.

## A namespace or an import?

`const shapes := @import("./shapes.crl");` already puts all of a file behind a name, that the one who imports chooses. That is enough for almost every library. A `namespace` is for when the name has to be the same for everybody, or for more than one group in a file.

# Macros

The precompiler, Norn, repeats code for you before the compiler sees it. It is the shortest way to give the same method to many types.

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

A macro is private to its file, and `our @define` or `our @match` also gives it to whoever imports the file.

## Values

A value is one literal: a number, a text, `true`, `false` or `nil`. For any other code use braces.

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

## Parameters

A parameter can say what it takes, so a mistake shows up in the call and not inside the macro. The same name can have several forms, chosen by the arguments.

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

| Kind | Takes |
| --- | --- |
| `identifier` | A name |
| `literal`, `string`, `int` | Any literal, a text, an integer |
| `expr` | An expression |
| `type` | A type |
| `block` | A `{ ... }` |
| `token`, `tt` | One token; one token or a whole group |
| `any` | Whatever comes, the same as no kind |
| `\|a, b\|` | A tuple of kinds: `p::0` and `p::1` are its items |
| `[]kind` | Any number of them: `list::len` counts them |

## It repeats the text

An argument goes to each place where its name is, and it isn't a value that was calculated before. A call that is there twice runs twice:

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

The second line shows the other trap: `3 * 2 + 2` is 8. Put the body of a macro that is a calculation between `.( )`, as in `@define DOUBLE(a) { .(a + a) }`. And when a function can do the work, use a function.

## Statements

A macro can be some lines of a function. In the call there is no `;`:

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

A variable that the macro declares stays in your function, so two calls in the same block declare it twice, which is an error. It is one more reason for the function.

## A type for each type

What a macro does and nothing else can is to write whole types:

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

## An argument of the wrong kind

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
A macro runs before the compiler knows any type. To decide by type, use [reflection](carla/reflection); to decide by machine, use [constexpr](carla/constexpr).

## References
- Repeat and choose code|carla/norn-control
- Syntax of your own|carla/match
- Norn|https://github.com/devlucasfs/norn

# Repeat and choose code {#norn-control}

A table of values written once can become constants, functions and the check that they agree. When a line is added to the table, nothing else is forgotten.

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

| After `in` | Goes through |
| --- | --- |
| `0..4`, `0..=4` | Numbers, without and with the end |
| `range(0, 10, 2)` | Numbers with a step |
| `(a, b, c)` | A list of anything |
| `(\|a, 1\|, \|b, 2\|)` | A list of tuples, with one name for each item: `@for \|k, v\| in ...` |
| `$name` | A list that is in a `@define name { (a, b, c) }` |

`sep ", "` goes between the turns, and `$_index` is the number of the turn, from 0. `@zip` goes through several lists at the same time:

```carla
@zip name, value in (one, two), (1, 2) { const $name := $value; }

-- in main
io.printf("% %\n", one, two);
```

```output
1 2
```

## Conditions

`@if` keeps a block and throws the others away. `@assert` stops the build with your message.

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

The comparisons are `eq`, `ne`, `lt`, `le`, `gt` and `ge`, joined by `and`, `or` and `not`. A name alone is true when it is defined.

```carla | fails
@define WORD 2;
@assert WORD ge 4, "the word is too small";

-- in main
io.println("never built");
```

```output
Norn: @assert failed: the word is too small
```

## A file inside the program

`@embed` is the text of a file, so the binary doesn't need it at run time:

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

## The list with a name

When the same list is used in many places, write it once:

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

Add a color to the list, and the constant and the text come with it.

## One inside of the other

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

The binary has the nine calls, one after the other, because the precompiler wrote them. For many turns use a [loop](carla/loops) of the language, that is one piece of code that repeats.

An error inside of an `@for` points to the line of the `@for`, because the lines that it made aren't in your file.

# Syntax of your own {#match}

`@match` changes a pattern of tokens for a template, wherever it appears. A block such as `unless`, or a small language for your tests, doesn't have to wait for the compiler to have it.

```carla
@match { unless(cond:$expr) body:$block } { if !.($cond) $body }

-- in main
let ready := false;
unless(ready) { io.println("not ready"); }
```

```output
not ready
```

The first token is the anchor and has to be a literal one, such as `unless`. `name:$kind` captures a piece, with the [kinds of the macros](carla/macros), and `$name` puts it in the template. `#$name` puts it as a text.

```carla
@match { show value:$expr; } { io.printf("% = %\n", #$value, $value); }

-- in main
let a := 2;
show a + 3;
```

```output
a + 3 = 5
```

## Pieces that repeat

`name..$( ... )` captures a group many times. After it come the separator and how many: `*` for any number, `+` for at least one.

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

In the template, `$items::v` is the piece of this turn. `..$( ... )` repeats with the same separator of the pattern, and `...$( ... )` without any.

A piece that may not be there is a group with `?`:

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

## Is it worth it?

Who reads your code knows Carla, and doesn't know your syntax. A function has a name to look for and a type to check, and the editor follows it. Keep `@match` for what a function can't do: receive a block, or a form with words of its own, as in a table of tests:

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
A `$expr` goes on until the next token of the pattern, so put one after it: `unless(cond:$expr)` works, and `unless cond:$expr body:$block` would take the block too.

# Notes

A member of a tuple can carry metadata between backticks. The compiler reads it, your program doesn't pay for it, and the layout doesn't change.

```carla
using Person = |int `id:"id" json:"user_id"`, byte `id:"age" json:"years"`|;

-- in main
io.println(@note(Person, 1, "json"));
```

```output
years
```

Notes are `key:"value"` pairs separated by spaces, like the struct tags of Go. By convention, `id` is the name of the member and `json` is its key in JSON. Any other key is yours to use.

## Names for the members

`@destruct` declares one variable for each member, named after its `id` note or after another key:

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

## The members themselves

What `@destruct` gives depends on what you give it. From a **pointer**, each name is the member itself: changing it changes the tuple. From a **value**, each name is a copy.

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

It costs nothing, and the methods of a big tuple become as easy to read as the ones of a class. `&life` is the address of the member. The names have to be free: a parameter or a variable called `life` in the same function would be an error.

Members without the note are skipped, and still have their number.

## What can go wrong

The notes are checked when compiling. A value without quotes, a key twice or a space that is missing are errors in the line of the type, and so is asking for a key that isn't there:

```carla | fails
using Player = |c_strz `id:"name"`|;

-- in main
io.println(@note(Player, 0, "json"));
```

```output
member 0 of `Player` has no note key `json`
```

To ask first, there is `@hasnote`.

## References
- Read them|carla/reflection

# Type reflection {#reflection}

Ask the compiler about a type and get a plain value back. There is no table of types in the binary, as there is in Go or Java.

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

`T / v` means that the builtin accepts a type or a value. Indexes and keys must be literals.

| Builtin | Gives |
| --- | --- |
| `@typeof(v)` | The type of `v`, usable where a type goes |
| `@typename(T / v)` | The name of the type |
| `@sizeof(T / v)`, `@alignof(T / v)` | Size and alignment in bytes |
| `@offsetof(T / v, i)` | Offset of member `i` in bytes |
| `@typeinfo(T / v)` | Name, size, alignment and number of members |
| `@fieldinfo(T / v, i)` | Type, offset, size and note of a member |
| `@note(T / v, i, "key")`, `@hasnote(...)` | The value of a key; whether it exists |
| `@fieldindex(T / v, "key", "value")` | Index of the member with that note |
| `@field(ptr, "key", "value")`, `@field(ptr, i)` | The member itself, to read or write |

## A member by its note

`@field` finds a member by name instead of by position, so adding one at the front of the tuple breaks nothing:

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

## Go through all the members

The index has to be a literal, and [@for](carla/norn-control) writes literals. Together they visit each member of a type:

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

To write a value with the names of its members you don't need it: `io.printf("%:#\n", player)` does it.

## What is asked, and what isn't kept

All of these are answered when compiling, and the answer is a number or a text in the program. That is why the type and the index have to be known there. A type that arrives at run time doesn't exist in Carla: to choose by it, use an [enum](carla/enum) that you keep beside the value.

## References
- Types and members as values|carla/type-builtins

# Types as values {#type-builtins}

Code for any type needs the types of its parts. These builtins give them, usable where a type goes, so a macro that makes a container or a serializer doesn't need a list of cases. They need a real type, not the `T` of a [concept](carla/generics).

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

`@kind` looks through the aliases of a type and gives `int`, `uint`, `float`, `bool`, `string`, `c_strz`, `tuple`, `array`, `pointer` or `void`.

## A name that arrives at run time

`@field` needs the name in the source. `@setfield` and `@getfield` take any `c_strz`, such as one from a form or a command line, and need `reflect`:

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

The type of the value picks the member too: the result is `false`, and nothing changes, when no member **of that type** has the name. When the name is a literal both things are checked at compile time, and a number takes the type of the member: `@setfield(&p, "id", "age", 30)`.

## What @kind and @zero give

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

`@zero` works for a number, a tuple, a pointer and an array: all of its bytes are zero.

# JSON

One call serializes a type, and the keys are already in the binary: the compiler walks the type, so nothing is discovered at run time.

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
| Tuple with `json` or `id` notes | Object; the key is the `json` note, or else the `id` one |
| Member with `json:"-"` | Left out |
| Tuple without those notes, array | Array |
| Integers of any size, `char` | Number, with all the digits |
| Floats | Number, or `null` for an infinity or a NaN |
| `string`, `heap_string`, `c_strz` | Escaped string, or `null` for a null pointer |

## Lists and things inside of things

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

It is always one line, without spaces. For somebody to read, `%:#` is better.

JSON has only one kind of number, and many programs read it as a `float64`: an integer above 9007199254740992 may lose its last digits there. If it isn't Carla that reads it, send the big ones as texts.

## Footer
The result is allocated: free it with `.deinit()`. Inside an extension, use `@json(self)`. Pointer members and repeated keys are compile errors.

# Read JSON {#json-read}

With a second argument `@json` goes the other way: from a text to a value of your type, already checked. You don't walk a tree of nodes to find out that a number was a string.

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

The text is a `string`, a `heap_string` or a `c_strz`. The result is the value, whether it worked, the error, and the byte of the text where the error is.

- The members come in any order. A key that the type doesn't have is skipped, and a member that the text doesn't have stays at zero, like one that is `null`.
- An array, or a tuple without notes, needs exactly the number of values that it has.
- Integers are checked against the size of the type, and floats are rounded to the nearest one.
- The strings are allocated. `@jsonfree(&p)` frees all the ones of a value. After an error there is nothing to free: the value is at zero.

## Into a value that exists

With a pointer in place of the type, it fills the value and gives only the last three results:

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

It replaces the members without freeing the old strings, and doesn't touch the ones with `json:"-"`.

## What each error says

The error is a fixed text and the byte is counted from 0. So you can show the place to who wrote the file:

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

If a key is there twice, the last one wins. A member that has to be there can't be told apart from one that is zero, so check it after reading.

## Footer
Floats of more than 64 bits and pointers can't be read.

# Imports

A module is a value with a name that you choose, and what it shows to others is marked with `our`. Nothing leaks by accident, as a macro of a C header does.

```carla
const io := @import("stdio");     -- everything under the name `io`
..@import("strings");             -- straight into this file, like a C #include

-- in main
io.println("imported");
```

```output
imported
```

A name is a library of `~/.carla/libs`. A path that starts with `./` is a file, relative to the one that imports it.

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

- A file is compiled only once, even if several files import it. To repeat it at each `..@import`, start the file with `@pragma always`.
- Inside a library, `@outside { ..@import("strings"); }` keeps those imports out of the namespace that the library is imported into.
- Two files can import each other with `..@import`, but not with a name.

## What a file shows

Functions and types are visible to whoever imports their file. Constants, names of imports and macros are private, unless they have `our`:

| Form | Effect |
| --- | --- |
| `our const sides := 4;` | The constant goes with the import |
| `our const io := @import("stdio");` | So does the name of a module |
| `our ..@import("./colors.crl");` | Passes on what `colors.crl` shows |
| `our @define`, `our @redef`, `our @match` | The macro goes with the import |

Macros also go the other way: the imported file starts with all the macros that the importing one has at that line, `our` or not. It can define its own with the same names.

## Where it looks

| Import | File |
| --- | --- |
| `@import("text")` | `~/.carla/libs/text.crl` |
| `@import("./shapes.crl")` | Beside the file that has this line |
| `@import("./../libs/foo.h.crl")` | A folder above it: a [package](carla/packages) of the project |

A file that isn't there is an error with the whole path where it was looked for:

```carla | fails
const x := @import("nothing_here");

-- in main
io.println("never here");
```

```output
can't import `nothing_here`: there is no
```

## With a name or straight?

| | `const io := @import("stdio");` | `..@import("strings");` |
| --- | --- | --- |
| In your code | `io.println` | `string`, with nothing before |
| Two libraries with the same name | No problem | An error |
| `extend` of the library | Works in the whole file | The same |

A good rule is to give a name to what has functions, as `io`, and bring straight what has mostly types and methods, as `strings` and `text`.

Each file has to import what it uses. What the file that you imported brought for itself stays there, unless it says `our`.

An `@import` goes in the top of a file, never inside of a function, and what isn't used doesn't go into the program.

## References
- The standard library|stdlib/overview

# Compile-time targets {#constexpr}

`constexpr` includes a block only when its condition is true for the target. The other implementations never reach the program, so one file can hold Linux, Windows and a microcontroller.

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

Conditions are Lua expressions, evaluated by Runa with the definitions of `core/constexpr.lua`, which each project can change.

| Name | Holds |
| --- | --- |
| `arch` | `x86_64`, `aarch64`, `xtensa_lx7`, `avr`, `llvm`... |
| `os` | `Linux`, `Windows`, `Darwin`, `"android"`, `NO_OS`... |
| `larch` | With `-t llvm`, the machine chosen by `--larch` |
| `chip` | With `--larch` and a chip, its name |
| `libc` | `gnu` when the program links the one of the system, or else `none` |
| `floats`, `wide`, `pretty` | 1 when the program uses floats, numbers of more than 64 bits, or `%:#` |

It also goes around declarations, outside a function: `constexpr(runa: os == Linux and arch == x86_64) { ... }`.

## Constants and types

Around declarations, each target can have its own. The rest of the program uses the name and doesn't know which one it is:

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

There is no `else`. Write the opposite condition, or, in a function, put a `return` in the block and what is left after it.

## The conditions

They are of Lua: `==`, `~=` for different, `and`, `or`, `not`.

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

Two things to know, because they give no error:

- **No parentheses.** Runa doesn't understand them in a condition yet: `arch == x86_64 and (os == Linux or os == Darwin)` is always false. Open it: `arch == x86_64 and os == Linux or arch == x86_64 and os == Darwin`.
- **A name that doesn't exist is `nil`.** `os == Linus` is false in all the targets, and the block disappears in silence.

The block that isn't chosen has to have its braces in order, and nothing more: the compiler doesn't read what is in it, so an error there only shows in the other target. Build for all of them from time to time.

## What a target doesn't have

A function with `@error("why")` in the place of its body exists only to explain itself. Who calls it gets your text, in the line of the call, and not a strange error of the linker:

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

If nobody calls it, there is no error. Alone in a block, `constexpr(runa: os == Windows) { @error("why"); }` stops the build of that target when the file is imported.

## References
- Add your own definitions|runa/definitions

# Low level {#low-level}

System calls and function addresses are part of the language. No compiler attribute and no libc in the middle.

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

| Keyword | Use |
| --- | --- |
| `syscall! 0xNN(...)` | Direct system call, with the number of your target. It gives an `int` |
| `extern T name = fn(...);` | A function defined elsewhere, such as in C |
| `export T name = fn(...) {...}` | Keeps the raw symbol name, for others to link |
| `reg[...]` | A [register](carla/registers), an I/O port or a memory address |
| `asm!("...")` | [Instructions of the processor](carla/asm), with your variables in its registers |

## What a call gives

The number of the call and its arguments are the ones of the system, and not of a library of C. On Linux a negative result is the error, with the sign changed: there is no `errno`.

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

-9 is `EBADF`, "bad file descriptor". The same call has another number in each machine:

| Call | Linux x86_64 | Linux ARM64 |
| --- | --- | --- |
| `read` | `0x0` | `0x3f` |
| `write` | `0x1` | `0x40` |
| `close` | `0x3` | `0x39` |
| `getpid` | `0x27` | `0xac` |
| `exit_group` | `0xe7` | `0x5e` |

So a `syscall!` goes in a [constexpr](carla/constexpr), with the machine that it is for. For files, time and memory the [standard library](stdlib/overview) already did it, in all the systems.

# Registers and hardware {#registers}

A register of a chip is written as what it is: a place, its width and its bits. The manual of the chip and your code use the same numbers, with no vendor header in between.

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    reg[io, 0x04, 8, 5..6] = 0b1;      -- DDRB, bit 5: the LED pin is an output
    reg[io, 0x05, 8, 5..6] = 0b1;      -- PORTB, bit 5: LED on
    while true { }
}
```

The parts are the kind, the name or the address, the size in bits and then, in any case optional, what you may do with it, a lane or some bits.

| Location | Meaning |
| --- | --- |
| `reg[reg, ax, 64]` | General register |
| `reg[sreg, ccount, 32]` | Special register |
| `reg[vreg, xmm0, 128]` | SIMD register |
| `reg[vreg, xmm0, 128, u32, 2]` | Lane 2 of it, seen as `uint32`s: `u8` to `u128`, `i8` to `i128`, `f16` to `f64` |
| `reg[mem, 0x2000, 32]` | Memory-mapped address |
| `reg[io, 0x25, 8]` | I/O port |
| `reg[mem, 0x2000, 32, ro]` | Read only; also `wo`, write only, and `rw` |
| `reg[io, 0x25, 8, 0..3]`, `0..=2` | Only these bits |

A whole location is a value like any other. Bits are written with `=` and a binary literal, and read with `.*` and an `as`:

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

## Does it exist?

`reg_ok[...]` is a `bool` of compile time that says whether the location is valid. `reg[...]` with an invalid one is a compile error.

```carla
-- in main
io.printf("% %\n", reg_ok[vreg, xmm0, 128, u32, 2], reg_ok[vreg, xmm0, 128, u32, 7]);
```

```output
1 0
```

## Footer
The compiler doesn't reserve the registers that you name: between two of your lines it may use them too. For pins, serial, SPI and I2C with names, there is [hal](stdlib/hal).

## References
- Registers with fields|carla/register-types
- Peripherals|carla/peripherals
- Chips and cores|morgana/microcontrollers

# Registers with fields {#register-types}

The bits of a register can have names and types. You write once what the manual says, and the compiler does the shifts and the masks, and refuses what the hardware wouldn't take.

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

A field is its bits, its name and, if you want, a type: an [enum](carla/enum), with a name or written there, or an unsigned integer. Without a type, one bit is a `bool` and more are a number.

The type goes in the place of the size of a [register](carla/registers):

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

| Before the name | Meaning |
| --- | --- |
| Nothing, or `rw` | Read and written |
| `ro` | Only read: writing it is an error |
| `wo` | Only written: reading it is an error, and so is `..`, because nobody knows what was there |
| `w1c` | Writing a 1 does something, such as cleaning a flag, and a 0 does nothing |

## The flags that you don't clean by accident

To change one field, the register is read, changed and written. If a `w1c` flag was 1, writing it back would clean it, and you would lose it. Here a write that isn't about that flag has a 0 there: `UCSR0A.double_speed = true;` doesn't touch `sent`, and `UCSR0A.sent = true;` cleans it.

A register where nothing else has to be kept isn't read first, and one bit alone is a single `sbi` or `cbi` on the Arduino Uno.

## Functions of its own

With [extend](carla/extend), a type of register has functions. `self` is the register itself, so what they write goes to the hardware, with the same care for the `w1c`:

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

`self.* = { .., double_speed: true };` changes many fields at once. A function without `self` belongs to the type: `Status.after_reset()`. Any `Status*` works in the same way, and `&UCSR0A` gives one.

## A copy

`let r := UCSR0A;` is another name of the register: each use reads it. `UCSR0A.*` is what it has now, to look at many fields with only one read.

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

## Try it without a board

A value of the type is only a number, so the shifts can be tested on a PC before the hardware is there:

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

## What it refuses

A value too big for its bits, a field that doesn't exist and a write in what is only read don't compile:

```carla | fails
using Motor = reg[8] { 1..=2: speed uint8 };

-- in main
let motor := Motor { speed: 9 };
```

```output
9 doesn't fit in the 2 bit(s) of the field `speed`
```

A number that is only known when the program runs is cut to the bits of the field, without touching the ones beside it.

## Footer
The value of a copy, or of `Control { ... }`, is only a number in the memory: there, `ro` and `w1c` don't mean anything, unless you go through a pointer to it. A function gets the address, so a register that isn't `mem` has none of its own. A write with `..` or to one field isn't one operation: if an interrupt changes the same register, turn the interrupts off around it.

## References
- Peripherals|carla/peripherals
- Enums|carla/enum

# Peripherals {#peripherals}

A peripheral is many registers from an address. `reg` without a size says where each one is, in bytes from the start.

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

`USART0` is a `Usart*`: a function takes it as any pointer, and works for all the ones of that kind. What is behind it is always the hardware, so each read and each write is done, in the order that you wrote.

A register can be an integer, a type with [fields](carla/register-types) or another block, with `ro` or `wo` before its name. Many equal ones are a list, and `step` says the bytes from one to the next:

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

## Functions of its own

`extend` gives functions to a peripheral, and all the ones of that type have them:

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

It also works for the types that `carla regs` writes: `extend chip.USART0_REGS { ... }`.

## An address of run time

The address of a `reg[mem, ...]` can be any expression. With a block, it gives the pointer:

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

## From the file of the manufacturer

You don't have to write them. `carla regs` reads the file that describes the chip, an SVD (ARM, RISC-V, ESP32) or an ATDF (AVR), and writes the Carla code with the names of the manual:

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

| Flag | What it does |
| --- | --- |
| `--file`, `-f` | The SVD or the ATDF |
| `--only`, `-n` | Only these peripherals, with a comma between them |
| `--output`, `-o` | Where to write. Without it, the code goes to the terminal |

## Footer
The code is as good as the file. Many, as the ones of ST, don't say which flags are cleaned by a write: look at the manual and add the `w1c`. For AVR, `carla regs` already knows the flags of the classic ATmega.

## References
- Registers with fields|carla/register-types
- Chips and cores|morgana/microcontrollers

# Inline assembly {#asm}

For the instruction that the language doesn't have. `asm!` takes the text, and then the operands that say which of your values go in and come out, and in which registers. The compiler saves and restores around it what the rest of your function needs.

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

`{0}` is the first operand, `{1}` the second, in the order that you wrote them.

| Operand | What it does |
| --- | --- |
| `in(R) value` | The value is in `R` when the text starts. The text must leave it as it was: to change it there is `inout` |
| `out(R) place` | What the text leaves in `R` goes to a variable or to `p.*` |
| `out(R) type` | The same, but it is the value of the `asm!`. Only one |
| `inout(R) place` | The value goes in, and what is there in the end comes out |
| `clobber(R, ...)` | Other registers that the text changes. It has no number in the text |

`R` is the name of a register, such as `rax`, `xmm0`, `x3`, `r24` or `a8`. When any one will do, it is `reg`, or `vreg` for one of floats, and the compiler chooses a free one. An operand is an integer of up to 64 bits, a pointer, a `float32` or a `float64`.

## Registers with a name

Some instructions choose their registers. Name them, and put in `clobber` those that change and that you don't want. If you forget one, the compiler may have something of yours there. The flags and the memory are always taken as changed.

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

Texts with a comma between them are separate lines, and so are those with a `;` inside of one text.

## Sizes

The register in the text has the size of the type: a `uint32` in `rax` is written `eax`. A number after the `:` asks for another one.

```carla
-- in main
let n := 0 as ulong;
asm!("mov {0:32}, 0x1234; mov {0:8}, 0xFF", out(reg) n);
io.printf("%\n", n == 0x12FF);
```

```output
1
```

| Processor | `reg` | `vreg` |
| --- | --- | --- |
| x86_64 | `{0:8}`, `{0:16}`, `{0:32}`, `{0:64}` | `{0:128}`, `{0:256}` |
| ARM64 | `{0:32}`, `{0:64}` | `{0:32}`, `{0:64}`, `{0:128}`, `{0:v}` |
| AVR | `{0:0}`, `{0:1}`...: one byte of the operand, each one in its register | None |
| Xtensa | Only `{0}`, of up to 32 bits | None |

## Labels

Use a label with only a number, and `b` (before) or `f` (forward) to jump to it. A label with a name can exist only once in the program. In x86_64, stay away from `0:` and `1:` in a jump, because `0b` and `1b` can be read as binary numbers.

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

## One text for each processor

The text is of one processor: Intel's syntax in x86_64, and what the assembler takes in the others. A brace of the text is written twice, `{{`. On the Arduino Uno:

```carla file:src/main.crl | target:avr_atmega328p board:arduino
@_start
void main = fn() {
    let n := 1000 as uint16;
    asm!("swap {0:0}; com {0:1}", inout(reg) n);     -- its two bytes
    asm!("sbi 0x04, 5; sbi 0x05, 5");                -- no operands: the LED
    while true { }
}
```

For a library that works in many, choose with [constexpr](carla/constexpr).

## Footer
The registers of the stack and of the frame (`rsp` and `rbp` in x86_64) can't be operands. A wrong instruction or register is an error of the assembler or of Morgana, which doesn't show the line of your file.

## References
- Registers and hardware|carla/registers
- What Morgana makes of it|morgana/asm

# Volatile {#volatile}

For memory that changes without your code: a register of the hardware, or a variable that an interrupt writes. Without `volatile!` the compiler may read it once and keep the value forever.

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

Each read and each write through a pointer is done, once, and in the order that you wrote it. A variable of the function counts when you take its address with `&`.

It goes after the parameters, and can be together with [nopanic!](carla/panic): `fn() volatile! nopanic! { ... }`, and with [unsafe!](carla/if). The functions that it calls aren't volatile, unless they say so.

## Do I need it?

| Case | Use |
| --- | --- |
| A register with a type, as `UCSR0A.can_send` | Nothing: it is always read and written |
| `reg[mem, ...]` or `reg[io, ...]` | Nothing |
| A pointer to an address of the hardware, as `0x40020014 as uint32*` | `volatile!` |
| A variable that an interrupt changes | `volatile!`, and the interrupts off around what has more than one byte on the Uno |
| A variable of two threads | [Atomics](carla/atomics) or a mutex |

An empty loop that waits is where it shows: without `volatile!`, `while ready.* == 0 {}` can read once and never end.

## Footer
It says nothing about other threads or cores: the processor may still show them the writes in another order. That is what [atomics](carla/atomics) are for.

## References
- Registers and hardware|carla/registers

# Atomics {#atomics}

A number that two threads change at the same time loses changes, because `n += 1` is a read, a sum and a write. An `atomic!` is one operation that nobody sees half done.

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

| Operation | Does |
| --- | --- |
| `atomic! load(p)` | Reads |
| `atomic! store(p, v)` | Writes. Gives nothing back |
| `atomic! swap(p, v)` | Writes, and gives what was there |
| `atomic! add(p, v)`, `sub`, `and`, `or`, `xor` | Changes, and gives what was there **before** |
| `atomic! cas(p, old, new)` | Writes `new` only if there was `old`. It did it when what it gives is equal to `old` |
| `atomic! fence()` | Puts the reads and writes around it in order |
| `atomic! pause()` | Tells the processor that this loop is only waiting |

`p` points to an integer of up to 64 bits, or to another pointer. Where the processor has an instruction for it, that is all there is: `lock xadd` on x86_64, `ldadd` on ARM64.

`cas` makes any other operation. This one keeps the biggest number:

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

## The order of the memory

A processor may let other cores see your writes in another order. The last argument says how much of that you accept. Without it you get `.seq_cst`, the strongest one, which is always right:

| Order | Promises |
| --- | --- |
| `.monotonic` | Only this number is safe. For counters that nobody waits for. Not in `fence` |
| `.acquire` | What comes after it stays after. To read a flag, or to take a lock. Not in `store` |
| `.release` | What comes before it stays before. To write the flag, or to give the lock back. Not in `load` |
| `.acq_rel` | The two. Not in `load` nor `store` |
| `.seq_cst` | The two, and every thread sees the same order. The default |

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

An order that makes no sense for the operation doesn't compile.

## What it doesn't do

- **Two in a row aren't one.** Between a `load` and a `store`, another thread can go in. Use `cas`, or a `mutex` of [threads](stdlib/threads).
- **It is for memory, not for registers of the hardware.** A timer keeps counting between the read and the write of an `add`. On the Arduino Uno, one bit of a port is safe (`atomic! or(port, 32);`), because that is a single `sbi` or `cbi`. The other operations turn the interrupts off, which stops an interrupt and not the hardware.

## What each one gives

All of them, except `store`, `fence` and `pause`, give what was there **before**:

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

If you need the new value of an `add`, sum again: `atomic! add(&n, 1) + 1`. Reading `n` after it is another operation, and somebody may have been there in the middle.

## Footer
On the Uno, `cas` goes up to 32 bits, and on the ESP32 every operation is of 32 bits. When the result doesn't matter, `atomic! add(n, 1);` alone is enough.

## References
- Threads, locks and channels|stdlib/threads
- What Morgana makes of it|morgana/atomics

# Targets {#targets}

One compiler covers a desktop, a phone and a chip with 2 KiB of RAM. You change a flag, not the toolchain in your head.

```shell | run
carla build                                   # this machine
carla build -t aarch64-darwin                 # macOS, from Linux too
carla build -t llvm --larch:stm32f405         # a whole firmware: .elf, .bin and .hex
carla build -t llvm --larch:riscv64-linux     # cross compiling through LLVM
carla build -t llvm --larch:armv7em+fp -o static-archive   # any Cortex-M4F, to link with your startup
```

| Target | Machine | Needs |
| --- | --- | --- |
| `x86_64-linux` | PC | `as`, `ld` |
| `x86_64-windows` | PC | MinGW-w64 |
| `aarch64-linux` | ARM64 servers and boards | GNU binutils for AArch64 |
| `aarch64-android` | Phones | Android NDK, or Termux on the phone |
| `aarch64-windows` | Windows on ARM | llvm-mingw |
| `aarch64-darwin` | Apple Silicon | clang and `ld64.lld`, or Xcode |
| `avr_atmega328p` | ATmega328P (`-M arduino`) | `avr-gcc` |
| `xtensa_lx6` | ESP32 | ESP-IDF |
| `xtensa_lx7` | ESP32-S3 (`-M esp32s3`) | ESP-IDF |
| `wasm64-web` | [A browser](carla/web), or Node | Nothing |
| `llvm --larch:<chip>` | `stm32f103`, `stm32f205`, `stm32f405`, `esp32c3` | LLVM; ESP-IDF for the C3 |
| `llvm --larch:<core>` | Any Cortex-M, any RV32 | LLVM and the startup of your chip |

On the STM32 chips `write()` goes to USART1 and `alloc()` takes from the free RAM, so the hello world of this page prints there too.

## Choose the machine

- **A PC or a server** needs only the target. The ones of this machine are `auto`, and cross compiling needs the tools of the last column above.
- **A board with a target of its own** also takes `-M`, the name of the board: it decides the memory, the boot and what `write` does.
- **Any other chip** goes through LLVM, with the name of the chip, if Carla knows its board, or of its core. With only the core you get a library to link with the startup of the manufacturer.

`int` changes with the machine, and so do the libraries that make sense in it. Threads and files are of a system; `hal` is of a board. A function that isn't for a target says so [when you call it](carla/constexpr).

To build for many machines at once, put them in the [artifacts](carla/build) of `target.eva`.

## References
- Cores and chips|morgana/microcontrollers

# The web {#web}

A program of Carla also runs in a browser. The backend is of Morgana, so there is nothing to install: no LLVM and no Emscripten.

```shell
carla build -t wasm64-web
```

The result is in `target/wasm64-web/native-bin/`:

| File | What it is |
| --- | --- |
| `index.html` | A page with all of it inside. Open it with a double click, or put it in any server |
| `program.wasm` | Only the program |
| `carla.js` | What the program asks to the browser, for who writes a page of their own |

`print` writes in the page and in the console of the browser. With [carla-ui](https://github.com/devlucasfs/carla-ui) the program has windows and buttons, that are elements of the page: this site is one of these programs.

## In Node

The same program runs without a browser, with its arguments and its exit code. It is good for the tests:

```shell
node target/wasm64-web/native-bin/carla.js target/wasm64-web/native-bin/program.wasm
```

## What changes there

- **Pointers and `int` have 64 bits**, as on a PC. The browser needs the `memory64` of WebAssembly.
- **Files** are kept in the `localStorage` of the page, that is small, and in Node they are the ones of the disk.
- **There are no threads**, and nobody can sleep: `sleep` waits without doing anything, and the page stops with it.
- **`syscall!` and `asm!`** don't exist there, because there is no system and no processor under it.

For what is only of the web:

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
- Targets|carla/targets
- Code for each target|carla/constexpr

# Send it to a board {#upload}

`carla upload` finds what was built, the board and a tool that you have, and writes the program. When it can't choose, it stops and says what is missing.

```shell
carla build -t avr_atmega328p -M arduino        # Arduino Uno
carla build -t xtensa_lx6                       # ESP32
carla build -t llvm --larch:stm32f103           # STM32F103
carla upload
```

| It says that | Do this |
| --- | --- |
| There are programs of more than one microcontroller | Choose one: `carla upload -t avr_atmega328p` |
| There is more than one serial port | Choose one: `carla upload -d /dev/ttyUSB0` |
| You can't open the port | Add your user to the group of the serial ports. The message has the command |
| No program that writes in the chip is installed | Install one of the ones in the message |

`carla upload --list` shows the tools of each chip and the serial ports.

## The tool

Carla doesn't write in the chip by itself: it calls a program that knows how. It tries them in this order, and uses the first one that is installed:

| Chip | Tools |
| --- | --- |
| AVR | `avrdude` |
| ESP32 | `esptool`, `espflash` |
| STM32 | `probe-rs`, `openocd`, `pyocd`, `st-flash`, `dfu-util`, `stm32flash` |
| Any other | `probe-rs`, `openocd`, `pyocd` |

```shell
carla upload --tool openocd --programmer cmsis-dap
carla upload --programmer usbasp                # an AVR without its bootloader
```

| Flag | Use |
| --- | --- |
| `-t`, `--target` | Which one of `target/`, when there is more than one |
| `-T`, `--tool` | Who writes it: one of the table, `copy`, or one of your Sake |
| `-p`, `--programmer` | The probe: `usbasp`, `stlink`, `cmsis-dap`, `jlink`... |
| `-d`, `--device` | The serial port. Without it, the only one there is |
| `-b`, `--baudrate` | The speed of the serial port |
| `-m`, `--mcu` | The chip, with the name that its maker gives |
| `-f`, `--file` | A program that wasn't built here. It needs `-m` |
| `-l`, `--list` | The tools and the ports |

## A chip that Carla doesn't build for

`--file` writes a program that was linked somewhere else. Any name of chip is good, if the tool knows it:

```shell
carla upload -m stm32g431cb --file firmware.elf
carla upload -m rp2040 --file firmware.elf
```

## Your own tool

It goes in the [Sake](sake/overview) of the project, in the namespace `flash`. With the name of the chip it is used by itself, and with any other name call it with `--tool`:

```sake
flash::rp2040 {
    dependencies { }
    runner upload { `picotool load {elf} || touch {failed}` }
}
```

Carla fills `{elf}`, `{hex}`, `{bin}`, `{device}`, `{baudrate}` and `{chip}`. Keep the `|| touch {failed}`: it is how Carla knows that the command went wrong.

## References
- Targets|carla/targets
- Pins, serial and the rest|stdlib/hal

# Projects and packages {#projects}

A project is four readable files, and a package is a Git repository. There is no registry to log in to and no lock on how you organize the rest.

```text
workspace/
├── src/main.crl          entry file
├── core/constexpr.lua    compile-time definitions
├── target.eva            entry file, targets, precompiler
├── Sake                  build operations
└── target/               generated files
```

| Command | Description |
| --- | --- |
| `carla init` | Makes the current folder a Carla project |
| `carla build` | Compiles, with [these flags](carla/build) |
| `carla upload` | [Sends the program to a board](carla/upload) |
| `carla pkg` | [Packages](carla/packages): `-i author@lib` installs, `-u author@lib` updates, `-g` uses the global path |
| `carla regs` | The registers of a chip, from the file of its manufacturer: [peripherals](carla/peripherals) |
| `carla lsp` | The language server, for the [editors](carla/editors) |
| `carla version`, `carla help` | Version; every command with its flags |

## More than one file

`main` in `target.eva` says where the program starts, and the rest comes by the [imports](carla/imports): there is no list of files to keep. A usual way to organize them:

```text
src/
├── main.crl          reads the options and calls the rest
├── game/
│   ├── board.crl     the types, and their extend
│   └── rules.crl     ..@import("./board.crl");
└── screen.crl        ..@import("./game/board.crl");
```

A type that two files use goes in a file of its own, that both import.

## Programs of the same project

`-m` changes the main file for one build, so a folder of tools or of tests can live beside the program: `carla build -m tests/board.crl`. All of them go to the same place in `target/`, so copy or run one before building the next.

## References
- target.eva|eva/project-files
- Sake|sake/overview

# Build outputs {#build}

One build can give the program, a library for C and one for each machine you support. The list lives in `target.eva`, so everybody who clones the project gets the same files.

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

An artifact is the name of a target, or a map with these fields:

| Field | Meaning | Default |
| --- | --- | --- |
| `target` | A [target](carla/targets), or `"auto"` for this machine | Needed |
| `outputs` | `native-bin`, `static-archive`, `shared-object` | `[ "native-bin" ]` |
| `libs` | Libraries to link, as `"shared:name"` or `"static:name"` | None |

Each result goes to its own folder: `target/<target>/<output>/`.

## Flags

The flags win over the file, for one build:

| Flag of `carla build` | Use |
| --- | --- |
| `-t`, `--target` | Target |
| `-M`, `--mcu` | Board, such as `arduino` or `esp32` |
| `-m`, `--main` | Entry file |
| `-C`, `--constexpr` | The Lua file with the definitions of `constexpr` |
| `-o`, `--output-format` | Outputs, separated by commas |
| `-l`, `--libs` | Libraries, as `shared:m,static:foo` |

The flags of `carla upload` are in [its page](carla/upload).

## Tricks

A trick is a flag for the whole compiler, and not for one command:

| Trick | Use |
| --- | --- |
| `--platform:<name>` | The defaults of the flags come from `@<name>` of `target.eva`, and not from `@target` |
| `--larch:<machine>` | The machine of `-t llvm`: `x86_64-linux`, `riscv64-linux`, a core or a chip |
| `--libc` | With `-t llvm` on Linux, links the glibc of that machine. By default there is no libc |

## A library for C

With `static-archive` or `shared-object`, the project gives a library. Only the functions with [export](carla/unfold) have a name that C can find:

```carla file:src/main.crl | save
export int32 add_numbers = fn(int32 a, int32 b) { a + b }
```

```shell
carla build -o static-archive,shared-object
```

On the side of C, write the same types in a header: `int32_t add_numbers(int32_t, int32_t);`.

A library has no `main` and no `@_start`.

## References
- target.eva|eva/project-files
- Cores and chips|morgana/microcontrollers

# Publish a package {#packages}

A package is a repository that has a header. Who installs it types one line, and with the libraries already built, nothing is compiled there.

```shell
carla pkg -i author@lib        # into the project
carla pkg -i author@lib -g     # for all the projects
carla pkg -u author@lib        # update
```

The files of the repository:

- `include.h.crl`, in the root, in `lib-binaries` or in `src`, is the header: `extern` functions and types. It is installed as `<repository>.h.crl`.
- `lib-binaries/`, if it exists, has the libraries ready, as `libfoo-x86_64-linux.so` and `libfoo-x86_64-windows.dll`. The one of the machine is installed as `libfoo.so`, together with the ones of the same architecture for the other systems.
- Without that folder, Carla builds the project of the repository and takes the libraries that come out, so its `target.eva` needs `shared-object` in the `outputs`.

| | Libraries go to | Header goes to | Import |
| --- | --- | --- | --- |
| In the project | `./libs` | `./libs` | `@import("./../libs/foo.h.crl")`, from `src` |
| With `-g` | `~/.carla/shared` | `~/.carla/libs` | `@import("foo.h")` |

Then add `"shared:foo"` to the `libs` of the [artifact](carla/build). Packages come from GitHub, and `-p` chooses another provider.

## Before the first one

- **The header is the package.** Who installs it reads `include.h.crl` before anything else: start it with a comment that says what it does and a small example.
- **Give your names a beginning of their own**, as `ui_` or `http_`. The header goes straight into the file of somebody, next to their names.
- **Only `export` leaves a library.** A function without it isn't found by who links it.
- **Say the systems** that have a file in `lib-binaries`. Where it is missing, `carla pkg` says that the package isn't for that machine.

For the web, `<repository>-web.js` in `lib-binaries` is installed as `<repository>.js`, and goes into the page of who uses the package. A library that is only opened later is `lib<repository>-<part>-<target>`.

# Editors {#editors}

The editor asks the compiler itself, so an error that you see while you type is the one that `carla build` would give, and a type shown is the real one.

```shell
carla lsp      # started by the editor, not by you
```

It is a language server: errors while you type, completion, hover, signatures, go to definition, references, symbols, the types of the variables and a formatter. It reads the text that isn't saved yet.

## Zed

The extension [Carla](https://github.com/devlucasfs/carla-zed) has the colors of Carla, Eva and Sake and the language server, in one package. It uses the `carla` of the `PATH`, or else the one in `~/.carla/bin`. For another one, in the settings:

```json
{ "lsp": { "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } } } }
```

## Other editors

Any editor with LSP can start `carla lsp` for the files `.crl`. In a folder with a `target.eva` the program starts at its `main`; a file that `main` doesn't import is checked alone. `constexpr` is evaluated for the machine where the editor is.

## The formatter

It puts the indentation and the spaces in order, leaves at most one blank line and aligns the notes and the comments that are together. A tuple with notes gets one member per line. In the rest, where a line breaks and the columns that you aligned stay as you wrote them. While a bracket, a text or a note is open it changes nothing.

## What the language server does

Besides the errors: `rename` changes a name in all the files, or in none if one of the uses can't be understood; the uses of the name under the cursor are lit; and the colors come from what each name is, so a type and a variable never look the same.

# Known limitations {#known-limitations}

It is better to read these here than to find them at midnight. They are gaps of the alpha, not decisions of design.

- **Methods** can't have type parameters. A [function](carla/generics) can.
- **Arrays inside tuples** can be measured, but not built. `@json(text, ptr)` can fill one that is in allocated memory.
- **`@field(&p, ...)`** only works for the first member. Keep the pointer in a variable first.
- **Tuple types written inline in a builtin**, as in `@sizeof(|int, byte|)`, are split at the comma. Name the type with `using`.
- **Bits of a register** (`reg[mem, 0x2000, 32, 0..3]`) are only written with `=` and a binary literal, and read with `.*`. A type with [fields](carla/register-types) takes any value.
- **One bit through a pointer**, as in a function with `self`, is a read and a write, and not one instruction. `PORTB.led = true;`, by the name, is a single `sbi` on the Arduino Uno.
- **`half` and `float16`**, like `short` and `int16`, are different names: going from one to the other needs `as`.
- **Files that import each other** have to do it with `..@import`, not with a name.
- **Floating point** works on x86_64 and through LLVM, not on AVR or Xtensa. `float16` needs a processor with F16C.
- **Numbers of more than 64 bits** can't be arguments of a C function. On Windows they haven't been tested yet.
- **`nopanic!`** gives zero after a panic, without saying that there was one. Return `|T, bool|` when that matters.
- **`atomic!` in a register of the hardware** compiles, but is only safe as described in [atomics](carla/atomics).
- **`asm!`** only goes inside of a function, its operands have up to 64 bits (32 on the ESP32), and an argument of the function can't be an `out`: copy it to a `let` first.
- **Common global names** such as `c`, `i` or `total` can clash with local variables of the standard library: the error points to a file of `~/.carla/libs`.

- **The arguments of a common function** are checked by how the machine keeps them, and not by their names. A `float64` in the place of an `int` is an error, and an `Id` in the place of a `Price`, an `int32` in the place of an `int`, or even a text in the place of an `int` get in. Assignments, `return` and [overloads](carla/overloads) check the exact type.
- **`break` and `continue`** skip the `defer`s of the turn that they end. A `return` runs them: see [defer](carla/defer).
- **A function that ends without a value** gives zero, and there is no warning.
- **Parentheses in a `constexpr`** make the condition false: see [compile-time targets](carla/constexpr).
- **An overloaded function that is called above its declaration**, in the same file, can end in `Function ... not found`. Put it before.

# Read an error {#errors}

An error of the compiler shows the place, and then what each part of it thought of that line. Only one of these reasons is yours, and it is the one that talks about your names and your types.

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

This line could be a declaration, a type or an expression, and each parser says why it isn't one of its own. `Unknown type` and `Every declaration starts with a type` appear in almost every error: skip them. The last one is what happened.

The arrow is in the start of the statement, and not in the exact place, so with a long line look at all of it.

## The ones that come more often

| It says | What it usually is |
| --- | --- |
| `Expected ; or , after an expression, found ...` | The `;` of the line **before** is missing |
| `Unclosed block(s) detected at end of input` | A `{`, a `(` or a `[` that was never closed. The formatter of the editor shows where the indentation goes wrong |
| `unknown symbol: 'x'` | A name written in another way, a missing `@import`, or a constant of another file without `our` |
| `x is already known` | A `let` with a name that exists in this block or around it |
| `mismatched types in Add: ...` | Two types in one operation: put an `as` in one of them |
| `can't assign a ... to ...`, `You defined ... as a ... but was found ...` | The value has another type |
| `You can't return a ..., because the expected type is ...` | The last expression, or a `return`. A `void` there is often a `;` too many |
| `-> needs a pointer to a tuple` | The variable is the tuple: use `let p := &x;` and `p->0.*` |
| `cannot take a reference to a temporary value` | Call it with `::` in the place of the dot |
| `has no extended function` | The method isn't of this type, or the file that has the `extend` isn't imported |
| `Syntax error: 'x' is not an allocation` | A parameter was assigned. Copy it to a `let` |
| `Norn: ...` | A macro, an `@for` or an `@match`, before the compiler |

## Without a line

`Comptime error when build` comes from Morgana, the assembler or the linker. The names are the ones of the generated code, but the end of the message helps:

| It says | What it usually is |
| --- | --- |
| `unknown name '...' in main` | A variable outside of the functions, that Carla doesn't have |
| `Was expected 1 arguments, but was received 2` | A call with the wrong number of arguments |
| `undefined reference to ...` | An `extern` whose library isn't in the `libs` of the [artifact](carla/build) |

When nothing makes sense, take half of the function away and build again. An error that points to a file of `~/.carla/libs` is almost always a name of yours that is equal to one of there.

## When it runs and stops

| The program ends with | What it was |
| --- | --- |
| The code 101, and `panic at file:line` | A [panic](carla/panic) |
| `Segmentation fault`, code 139 in a shell | A read or a write through `nil`, or out of what is yours |
| `Floating point exception`, code 136 | An integer divided by zero |

## References
- What isn't ready|carla/known-limitations
- The editors show these while you type|carla/editors

# Every word of the language {#words}

The whole vocabulary fits in one page. If a word isn't here, it is the name of something that you or a library wrote.

| Keyword | Where |
| --- | --- |
| `let`, `var`, `const`, `mut` | [Variables and constants](carla/variables-and-constants); `mut self` in a method says to the reader that it changes the value |
| `fn`, `return`, `dyn`, `varargs` | [Functions](carla/functions), [one for every type](carla/generics), [variadic functions](carla/variadics) |
| `if`, `else`, `switch`, `case`, `default`, `where` | [If](carla/if), [switch](carla/switch), [concepts](carla/concepts) |
| `for`, `while`, `repeat`, `break`, `continue` | [Loops](carla/loops) |
| `defer` | [Defer](carla/defer) |
| `using`, `ns_using`, `as`, `sizeof` | [Type names](carla/using) |
| `extend`, `self` | [Extensions](carla/extend); `extend Concept for Type` in [concepts](carla/concepts) |
| `concept` | [Concepts](carla/concepts) |
| `namespace`, `set_symbol!` | [Namespaces and symbols](carla/namespaces) |
| `unfold`, `extern`, `export` | [Declarations](carla/unfold) |
| `our` | [Imports](carla/imports) |
| `constexpr`, `runa` | [Compile-time targets](carla/constexpr) |
| `reg`, `reg_ok` | [Registers and hardware](carla/registers), [with fields](carla/register-types), [peripherals](carla/peripherals) |
| `ro`, `wo`, `rw`, `w1c`, `step` | Only inside of a `reg`: [fields](carla/register-types), [peripherals](carla/peripherals) |
| `enum` | [Enums](carla/enum) |
| `syscall!` | [Low level](carla/low-level) |
| `asm!` | [Inline assembly](carla/asm) |
| `panic!`, `nopanic!` | [Panic](carla/panic) |
| `unsafe!` | [The same name again](carla/if) |
| `volatile!` | [Volatile](carla/volatile) |
| `atomic!` | [Atomics](carla/atomics) |
| `thread!` | What [threads](stdlib/threads) is made of on Linux: use the library |
| `true`, `false`, `nil`, `nullptr`, `_` | [Literals](carla/literals); `_` ignores a value, or returns nothing |

| Builtin | Where |
| --- | --- |
| `@import`, `@outside`, `@pragma` | [Imports](carla/imports) |
| `@_start` | [Getting started](carla/getting-started) |
| `@typeof`, `@typename`, `@sizeof`, `@alignof`, `@offsetof`, `@typeinfo`, `@fieldinfo`, `@fieldindex`, `@field`, `@note`, `@hasnote` | [Type reflection](carla/reflection) |
| `@fieldtype`, `@elemtype`, `@fieldcount`, `@hasfield`, `@kind`, `@zero`, `@setfield`, `@getfield` | [Types as values](carla/type-builtins) |
| `@destruct` | [Notes](carla/notes) |
| `@json`, `@jsonfree` | [JSON](carla/json), [read JSON](carla/json-read) |
| `@define`, `@redef`, `@undef` | [Macros](carla/macros) |
| `@for`, `@zip`, `@if`, `@elseif`, `@else`, `@assert`, `@embed` | [Repeat and choose code](carla/norn-control) |
| `@match` | [Syntax of your own](carla/match) |
| `@uncert` | [errors](stdlib/errors) |
| `@error` | [Compile-time targets](carla/constexpr) |
| `@vtable` | [One function for every type](carla/generics) |
