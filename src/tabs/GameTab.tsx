import { NotBuiltYet } from '../ui/NotBuiltYet'

export function GameTab() {
  return (
    <NotBuiltYet
      title="The Paper Trail"
      step="steps 4 to 10"
      plans={[
        'Milo, the shop and the sticky notes your finished tasks create',
        'A story that moves forward only when you buy certain upgrades',
        'Employees, paper planes and eventually a tiny factory',
      ]}
    />
  )
}
