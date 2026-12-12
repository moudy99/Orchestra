# Technical plan

Keep the existing check workflow path and badge. Build actual JavaScript into dist and execute the emitted demo after the unit suite. Use a workflow_run listener on the trusted default branch, filtering event, workflow path and successful conclusion. The isolated reviewer job reads metadata and patch data from GitHub, validates the head and emits only a comment review.

Run pinned OpenCode in an empty temporary directory with deny-all permissions and a minimal environment. Verify the release digest before execution. Parse bounded structured findings and publish through a separate step with a scoped GitHub token. No model process receives GitHub credentials. Fail or skip safely when identity, configuration or output cannot be established.

Test the policy with synthetic PR identities, fork and stale-head mismatches, duplicate review markers and invalid output. Check the actual CLI against a local fake endpoint, then verify Actions on the PR. Roll back the reviewer by disabling its workflow. Validation remains independent.
