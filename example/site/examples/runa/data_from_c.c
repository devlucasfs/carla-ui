#include <stdio.h>
#include "runa.h"

int main(void) {
    Runa *runa = runa_start();
    runa_push_field(runa, "name", make_string("Carla"));
    runa_push_field(runa, "bits", make_integer(2048));
    runa_push_table(runa, "lang", 2);

    RunaValueFFI name = runa_loadstring(runa, "return lang.name\n");
    printf("%s\n", as_string(name));
    runa_value_free(name);

    runa_free(runa);
    return 0;
}
