<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Analytics
- Session row is created at Start via `start_session` RPC; price arm (A=$199, B=$99) is picked once there and kept in sessionStorage. /next reads it and never re-picks — keeps the price experiment clean.
- `track()` logs each event name once per session (marked only after a successful insert, so a cut-off save retries). New event names must also be added to the events insert policy, or they are refused.
- `?test=1` flags the browser as test; test@example.com reservations mark the session as test via a trigger.
