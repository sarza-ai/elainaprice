# Agent instructions

Read `DESIGN-LOCK.md` before changing this site.

## Design lock

The approved design is locked. Current `main` at the commit named in `DESIGN-LOCK.md` is the approved design.

Never change layout during a data or content update. That includes layout, design, CSS, components, section order, spacing, and copy structure.

If a request seems to need a layout change, stop and report instead of making the change. Wait for Jared to ask for that specific change, or to explicitly allow judgment calls on named parts.

Routine updates change data and content only.

Run the visual check before calling any change done:

```bash
./design-lock/check.sh
```

The check compares 390px and 1280px screenshots of every locked view against `design-lock/baseline/`.

When Jared approves a layout change, make only the named change, refresh the baseline, and log the change in `DESIGN-LOCK.md`.
