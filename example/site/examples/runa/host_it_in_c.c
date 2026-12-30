#include <stdio.h>
#include "runa.h"

static void double_it(Runa *runa) {
    RunaValueFFI n = runa_peek_arg(runa, 0);
    runa_push_result(runa, make_integer(as_integer(n) * 2));
}

int main(void) {
    Runa *runa = runa_start();
    runa_push_function(runa, "double_it", (runa_callback)double_it, 1);

    RunaValueFFI r = runa_loadstring(runa, "return double_it(21)\n");
    printf("Lua says %zu\n", as_integer(r));

    runa_free(runa);
    return 0;
}
