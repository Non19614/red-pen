# What a Sprite does when it sleeps

Written before the run, 1 January 2027. Run it with `./sleep-test.sh`. It makes a Sprite of its own and deletes it.

- **L1** A 90-second job with nobody connected, and no keep-awake lease, does not finish. This is why a lease is needed.
- **L2** The same job with a lease finishes: 90 of 90 lines.
- **C1** After the clean copy and a cold stop, a file on disk, a file in memory and a running program are all gone.
- **W1** How long it takes until a command has run: awake, after a warm stop, and after a cold stop. No pass mark, only the numbers.

If L1 finishes without a lease, the README does not say that the lease is needed.
