# What a Sprite does when it sleeps

Written before the run, 1 January 2027. Run it with `./sleep-test.sh`. It makes a Sprite of its own and deletes it.

- **L1** A 90-second job with nobody connected, and no keep-awake lease, does not finish. This is why a lease is needed.
- **L2** The same job with a lease finishes: 90 of 90 lines.
- **C1** After the clean copy and a cold stop, a file on disk, a file in memory and a running program are all gone.
- **W1** How long it takes until a command has run: awake, after a warm stop, and after a cold stop. No pass mark, only the numbers.

If L1 finishes without a lease, the README does not say that the lease is needed.

## First run, 1 January 2027

| | Result |
|---|---|
| L1, no lease | 12 of 90 lines, 110 seconds later. **PASSED**: it does not finish while nobody is there |
| L2, with a lease | **FAILED**: 166 lines, and only 90 were possible. The first job was still writing into the same file, so the count says nothing |
| C1, after a warm stop | The file on disk stays. The file in memory and the program are gone |
| C1, after a cold stop | The same |
| C1, after the clean copy and a cold stop | All three are gone. **PASSED** |

W1, until a command sent from my Mac has run, the mean of five. About 2 seconds of each is the way there and back:

| Awake | After a warm stop | After a cold stop |
|---|---|---|
| 1.97 s | 2.71 s | 3.57 s |

## Written before the second run

- **L2** again, and each job writes into a file of its own: 90 of 90 lines.
- **L3** The first job was alive after the sleep, so a Sprite that falls asleep by itself seems to hold its programs still, and not to end them as a stop does. If so, the job finishes after the wake, with a gap as long as the sleep between two of its lines.

## Second run, 1 January 2027: L1, L2 and L3 PASSED

| | Result |
|---|---|
| L1, no lease | 12 of 90 lines, 110 seconds later |
| L2, with a lease | **90 of 90 lines** |
| L3, the first job after the wake | It finished, 90 of 90, with a gap of **104 seconds** between two of its lines |

So a Sprite that falls asleep by itself holds its programs still, and they carry on where they were at the next wake. A Sprite that is told to stop ends them, warm or cold (C1). Work that nobody waits for is late without a lease, and not lost.

## On the real desk, 1 January 2027

With nobody on the page, the desk's own diary says: asleep, woken by its schedule at 08:30:01 and at 08:35:01 (Lagos), asleep for 4 and 5 minutes before that, and its program was never started again. It is at `/api/diary` on the live page.
