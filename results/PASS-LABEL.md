# Can the desk still delete the lab?

Written before the run, 1 January 2027. `./deploy.sh` runs it, and so does `./twin-label.sh` with the name of the clean copy.

Fly gives permissions by label, and a copy gets the same label as the lab. So the permission to delete the copy covered the lab too. The idea: the copy gets a label of its own, `redpen-twin`, and the desk may delete only what carries it.

- **T1** The desk makes a copy with the label `redpen-twin`, and Fly shows it.
- **T2** The copy answers the desk, and it is as locked as the lab: no ordinary website, no connector.
- **T3** The desk deletes that copy.
- **T4** A second copy carries the lab's own label. The desk tries to delete it, and **Fly refuses**. To Fly this copy and the lab look the same, so it stands in for the lab, and the lab itself is never at risk.
- **T5** The lab is still there and still answers.

If one of them fails, the desk keeps the old permission and LIMITS.md stays as it is.

## Run of 1 January 2027: T1 FAILED

The copy was made, but Fly gave it the lab's label, `redpen-lab`, and not the one that was asked for. T2 to T5 were not run. The old permission came back. The code is on the branch [`twin-label`](https://github.com/Non19614/red-pen/tree/twin-label). What came instead is in [PASS-SECOND-LAB.md](PASS-SECOND-LAB.md).
