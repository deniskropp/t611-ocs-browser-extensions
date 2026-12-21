# ADR 0009 · Packaging identity

**Status:** accepted  
**Date:** 2026-12-21

## Context

Firefox packages need a stable add-on id and a public privacy statement before a store upload. The packager previously used `ocs-display@t611.local`.

## Decision

- Permanent Firefox id: `ocs-display@deniskropp.github.io`.
- Override with `OCS_GECKO_ID` only for a local experiment.
- Public privacy URL: `https://github.com/deniskropp/t611-ocs-browser-extensions/blob/main/PRIVACY.md`.
- No store upload is part of this decision.

## Consequences

Chrome and Firefox zips for 1.0.0 share that id in the Firefox manifest. The four flagship hosts stay static `host_permissions`.
