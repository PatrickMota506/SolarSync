CC = gcc
CFLAGS = -Wall -Wextra -std=c99 -O2

solarsync: solarsync.c
	$(CC) $(CFLAGS) -o solarsync solarsync.c -lm

clean:
	rm -f solarsync dados_solarsync.txt
