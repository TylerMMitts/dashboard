import { NotBuiltYet } from '../ui/NotBuiltYet'

export function GradTab() {
  return (
    <NotBuiltYet
      title="Grad School"
      step="step 12"
      plans={[
        'A paper list with authors, tags and reading status',
        'Folders and summary notes for each paper',
        'PDF import and reading',
      ]}
    />
  )
}
