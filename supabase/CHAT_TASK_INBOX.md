# Private chat task inbox pilot

This branch is inactive without build configuration. Do not merge/enable the UI until
the database migration and auth configuration have been approved and verified.
Use only the project URL and a Supabase **publishable** key in the browser build:
`VITE_TASK_INBOX_URL`, `VITE_TASK_INBOX_PUBLISHABLE_KEY`. Never embed a service/admin key.
Enable email verification and allow the exact app URL as a redirect. The user
creates and verifies the account themselves; never collect passwords in chat.

The migration grants browser sessions a read-only view of their own rows using
the verified account UUID. Writes are restricted to the authorized database
operator. Verify the owner's account before queuing any real task. Use a stable
source request id and `ON CONFLICT (owner_id, request_id) DO NOTHING`.
Test with dummy tasks and two accounts before going live: second/anonymous
account cannot read; neither browser can write; owner can fetch only their data.

The app polls while open/online and keeps received tasks locally. No existing
records are uploaded, and subsequent local edits/deletions are not uploaded or
overwritten. For this pilot the last 100 inbox entries are available to new
devices. Sign out stops retrieval but does not remove saved local copies. Session
storage is scoped to a browser tab rather than persistent across full restarts.
The bundled-only Android APK cannot receive updates to the hosted web layer.
