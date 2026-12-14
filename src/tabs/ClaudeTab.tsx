import { NotBuiltYet } from '../ui/NotBuiltYet'

export function ClaudeTab() {
  return (
    <NotBuiltYet
      title="Claude"
      step="step 11"
      plans={[
        'Projects and chat links you add by hand',
        'An inbox of snippets you can drag onto the calendar',
        'Send any snippet to the dashboard as a task',
      ]}
    />
  )
}
