import { NotBuiltYet } from '../ui/NotBuiltYet'

export function NotesTab() {
  return (
    <NotBuiltYet
      title="Notes"
      step="step 3"
      plans={[
        'Notes and folders, saved only on this device',
        'Search across everything',
        'Paper, ink, font and margins you can restyle for each note',
      ]}
    />
  )
}
