import { NotBuiltYet } from '../ui/NotBuiltYet'

export function CalendarTab() {
  return (
    <NotBuiltYet
      title="Calendar"
      step="step 2 (Canvas in step 13)"
      plans={[
        'Month, week and day views',
        'Repeating events, such as every Tuesday and Thursday',
        'Checkboxes that send finished tasks to the game',
        'Canvas assignments, using your own URL and token',
      ]}
    />
  )
}
