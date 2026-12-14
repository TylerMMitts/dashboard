import { SketchCard } from './SketchCard'

/** Honest placeholder for a tab whose build step hasn't happened. Delete once every tab is real. */
export function NotBuiltYet({ title, step, plans }: { title: string; step: string; plans: string[] }) {
  return (
    <>
      <h1 className="mb-6 text-4xl">{title}</h1>
      <SketchCard title="Still a blank page" className="max-w-2xl">
        <p className="text-pencil">Nothing works here yet. It arrives in build {step}:</p>
        <ul className="mt-3 list-['–__'] space-y-1 pl-5">
          {plans.map((plan) => (
            <li key={plan}>{plan}</li>
          ))}
        </ul>
      </SketchCard>
    </>
  )
}
