# getassay.dev

Source for [getassay.dev](https://getassay.dev), the landing page and installer for the Assay CLI.

## Deployment

Hosted on **Cloudflare Pages**.

1.  Connect this repo to Cloudflare Pages.
2.  Set **Build output directory** to `/` (Project Root).
3.  Deploy.

## Installer provenance

`install.sh` is copied from the immutable Assay source commit recorded in
`install.provenance.json`. Pull requests and pushes to `main` run:

```bash
bash scripts/test-installer-provenance-contract.sh
bash scripts/check-installer-provenance.sh
```

The first command exercises the fail-closed and offline boundary without using
the network. The second checks the committed installer and, when reachable, the
immutable source.

`.github/workflows/installer-live-drift.yml` is the authoritative deployment
signal. It runs daily and can be dispatched manually. Its `--verify-live` mode
also checks `https://getassay.dev/install.sh` and reports the site commit, pinned
Assay commit, expected digest, and live digest. Exit `1` means invalid provenance
or drift. Exit `2` means the source or live endpoint was unavailable; that is a
failed operational proof, not a verified deployment.

Recovery does not bypass provenance: fix or revert the site branch through a PR,
wait for Cloudflare Pages to deploy `main`, then manually dispatch **Installer
live drift**. The required **Installer provenance contract** protects source and
pin changes before merge; Cloudflare Pages reports deployment completion; only
the live-drift workflow verifies the bytes served by the production domain.

## Release handoff

For each selected Assay release, compare its `scripts/install.sh` bytes at the
peeled release commit with the site copy and `install.provenance.json` pin. If
they differ, open a reviewed promotion PR that copies the released bytes exactly
and updates the existing provenance fields. Retain the release tag and peeled
source commit, source digest, reviewed site commit, and subsequent merge identity
in the handoff. Pin parity alone does not establish release freshness.

After deployment, verify the live bytes separately through **Installer live
drift** and retain its run, site/source identities, and live digest. A source
promotion or a passing PR check does not establish what the live endpoint serves.

## Files

-   `index.html`: The landing page.
-   `install.sh`: The installer script (served at /install.sh).
-   `_headers`: Security headers config.

## Policy playground

The homepage looks up 12 precomputed Assay 9.3.0 checks in
`assets/playground.js`. It never runs a tool or sends a visitor's input.
The two recorded Filesystem runs below it show actual server outcomes.

To replay the checks offline, save each string in `policies` as its named YAML
file in an empty directory, preserving the final newline. Compare the SHA-256
of each file with the corresponding row's `sha256`. Start the release binary
with `assay-mcp-server --policy-root /absolute/path/to/that/directory`.
After MCP initialization (stdio, 2025-11-25), call `assay_check_args` with
each row's `input` as the arguments. Parse `result.content[0].text` as JSON
and compare it with the complete `preflight` object.

Run `python3 scripts/test-demo-page.py` to check the pinned fixture and
`python3 scripts/test-site-headers-contract.py` to check script integrity
and CSP. Changes to the script require updating its SHA-256 in `index.html`
and both homepage rules in `_headers`.

### Share and replay

The standalone page at `/playground/` uses the homepage fixtures and script.
A link like `/playground/?example=scope-note` selects a fixed policy and request.
The address never includes the policy text or request payload. The three
examples also have static explanations for people browsing without JavaScript.

Choose **Run locally** and download the generated Python file. Inspect it and
run the displayed command with Assay 9.3.0's `assay-mcp-server` on PATH.
A zero exit means the recorded argument check matched, including the expected
MCP error flag for denials. This does not test the wrapper, server or filesystem.
The offline contract uses simulated replies. For release verification, replay
all twelve downloads with the named binary and compare the results.

### Local counts

The standalone page counts opens, selection changes, successful clipboard
writes (policy and link separately) and download requests per tab. To inspect
a test session in the browser console:

```js
console.table(Object.entries(sessionStorage).filter(([k]) => k.startsWith('assay.playground.')))
```

Storage is optional. There is no reporting endpoint, cross-visitor aggregation
or inference of installs, completed replays or actual sharing. Use existing
site traffic reports for aggregate page requests where available.
