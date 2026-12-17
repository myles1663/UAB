# Standalone UAB and Lancelot

Compared [standalone 1.3.1 at 1cb6da4](https://github.com/myles1663/UAB/tree/1cb6da4d65d1b1f71c65f02053256fe8316ae94a) with [Lancelot's embedded package at 29bfb85](https://github.com/myles1663/lancelot/tree/29bfb8582b4de948c6b63fe24e94f2b25e429a62/packages/uab). The embedded package reports 1.3.0. The comparison uses source and behavior because the two version numbers track separate releases.

| Capability | Standalone baseline | Local update |
| --- | --- | --- |
| Concerto planning | Ranked methods from the action and route | Accepts weights, exclusions and live route evidence. Returns scores and reasons. |
| Fallback | Some connector and service calls bypassed the router | Queries, state, actions and screenshots use routed connections. Existing handles see the new method after fallback. |
| Permissions | Local risk sets, rate limits and audit | Shared action manifest, optional signed grants, scope and expiry checks, in-memory replay rejection. Denied steps stop chains by default. |
| Transport | CLI, SDK, MCP and HTTP | Adds a local JSON-RPC daemon compatible with Lancelot request shapes. Chains share the connector's routes and permission checks. |
| Excel | COM builders for pivots, charts and formatting | Adds a readiness probe and benchmark that checks the saved workbook and writes a separate JSON manifest. |
| Service | Chrome extension and browser control | Preserves the extension bridge. Adds direct API registration and composite, text and spatial queries. |

## Verification

On macOS with Node 20, the original suite passed 20 tests. The updated suite passed 70. A loopback test starts the daemon, connects a simulated application, verifies a Python-signed window action with a Unicode app name and rejects a second use of the same grant.

The action-risk manifest and method inventory matched. All 2,211 complete plans matched across 11 connection methods, 67 operations and three contexts (default, healthy desktop and degraded server). These checks compare the planner's output. They do not execute desktop input.

Run the comparison with a built copy of the embedded package.

```sh
npm ci
npm test
node scripts/compare-lancelot.mjs ../lancelot/packages/uab
```

## Operational differences

- Standalone keeps local permissions by default. Set `UAB_AUTHORITY_GRANT_SECRET` before startup or pass `authoritySecret` to enable grant requirements. See [permission settings](../API_REFERENCE.md#permissionmanager).
- The JSON-RPC daemon binds to `127.0.0.1:7900`. It expects local clients with JSON requests. A client in a separate VM or container may need a host-side connection. The HTTP server remains a separate interface.
- Issue a separate grant for every governed step. A chain-level approval alone cannot authorize the individual operations. The Python policy engine, approvals and receipt storage stay in Lancelot.
- Replay detection is per permission manager and resets with a new process. A route failure can lead to a second attempt within one authorized request. For irreversible operations, check the application's state if the first attempt has an uncertain outcome.
- The standalone package keeps its npm identity, installer, vision dependency, PowerShell output parsing and Blender workflows.

## License and attribution

Copyright © 2026 Myles Russell Hamilton. The [standalone UAB license](../LICENSE) covers all UAB code in version 1.4.0, including the changes adapted from the Lancelot package linked above. The original Lancelot project retains its own license. Third-party dependencies retain their respective licenses.

## Windows validation still needed

On a Windows test host with Excel installed, run the probe and the opt-in workbook test from PowerShell.

```powershell
node dist/cli.js excel-probe
$env:UAB_LIVE_OFFICE_TESTS = 'true'
npm test
```

The live test checks the saved workbook, pivot table, chart, formatting, file hash and proof manifest. Windows UI Automation, real input, live browser extension control and vision also need an interactive host. The macOS suite uses simulated applications, script inspection and dry runs for these paths.
