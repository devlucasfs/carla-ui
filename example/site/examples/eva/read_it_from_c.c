#include <stddef.h>
#include <stdio.h>
#include "eva.h"

int main(void) {
    EvaParser *config = eva_make("config.eva");
    if (config->status != 0) return 1;

    EvaValue host = eva_get(config, "server", "host");
    if (host.tag == eva_string) printf("host %s\n", host.data.string);

    EvaValue tags = eva_get(config, "server", "tags");
    printf("%d tags\n", eva_listlen(tags));
    return 0;
}
