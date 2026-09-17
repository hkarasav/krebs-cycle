# Project instructions

## Living user manual

The canonical user manual is `docs/USER_MANUAL.md`.

For every user-facing change to MitoTrace:

1. Review the manual in the same change.
2. Update every affected workflow, label, limitation, privacy statement, and troubleshooting entry.
3. Update the **Last reviewed** date when the manual changes.
4. Keep instructions consistent with the deployed interface and preserve the medical interpretation boundary.
5. Add a manual regression assertion to `tests/rendered-html.test.mjs` when a major workflow is added or renamed.

Do not treat documentation as optional cleanup. A user-facing change is incomplete until the manual is accurate.

## Requested future reminder

In every final reply about this project, briefly remind the user to replace the doctor's free-text diet with structured food-selection dropdowns in a future update, until they ask to stop or that feature is implemented. Do not implement those dropdowns without a new request.

Also remind the user that recorded same-unit examination metrics should remain visible even when user-entered sample context is incomplete. Future changes must not hide available numerical shifts solely because optional context fields are blank; label their comparability as unverified and avoid clinical improvement claims instead.
