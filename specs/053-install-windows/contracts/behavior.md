# PackageManifest contract · 053-install-windows

[Requirements](../spec.md) · [Fields](../data-model.md) · [Design](../plan.md)

This is the proposed boundary for W14a. It does not assert a public T3 API. The authoritative rule for `PackageManifest.ownedPaths` is in the data model.

| Case | Precondition | Action | Expected observation |
| --- | --- | --- | --- |
| US1 | a supported clean Windows profile has existing chat history | I run the installer twice and restart T3 | one action appears, the original chat works and my sessions and updater stay intact |
| US2 | signature validation fails or the connected host pairing is unsupported | I attempt installation | no registration or T3 file changes occur and a compatibility report explains the stop |

**US3 · Interrupted registration** — A repeated installer run must reconcile a previously registered action before attempting a second registration. Interrupt between registration and activation, reopen setup and compare registration identities, owned files and unchanged host preferences.

**Inputs** — version, architecture, payloadDigests, hostPairs, registrationId, ownedPaths, protocol. Resolve the actor and effective scope independently. Caller-controlled fields cannot widen access.

**Owner** — `installer/windows/install.ts` owns the central operation. `installer/windows/verify.ts` completes the boundary. Compare original settings, accounts, update channel and existing and new threads. Test interruption before and after registration, repeated install and failed verification. Restore previous selection where safe.

**Replay check** — Compare only stable subject and outcome fields when re-reading evidence. A refresh cannot initiate another write. New work needs its own explicit intent. Report invalid input separately from an unknown external effect.
