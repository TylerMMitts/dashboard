import type { UpgradeId } from './logic/catalog'
import { buy, canBuy, signOffers, upgradeInfo } from './logic/rules'
import { nextGate, storyLock } from './logic/story'
import type { GameSave } from './logic/types'
import type { SaleSign } from './logic/world'
import { play } from './save'
import { priceText } from './text'

/** What pops up over a for-sale sign: what's for sale there, its price, and what's still missing. */
export function BuildPicker({ save, sign, onBought }: { save: GameSave; sign: SaleSign; onBought: (message: string) => void }) {
  const milestone = nextGate(save)

  function buyNow(id: UpgradeId) {
    const { name } = upgradeInfo(id)
    void play((s) => buy(s, id)).then((bought) => onBought(bought ? `Bought the ${name}!` : `Couldn't buy the ${name} after all.`))
  }

  return (
    <ul className="grid gap-3">
      {signOffers(save, sign).map((id) => {
        const upgrade = upgradeInfo(id)
        const lock = storyLock(save, id)
        const short = [
          save.coins < upgrade.coins && `${upgrade.coins - save.coins} more coins`,
          save.stockpile < upgrade.notes && `${upgrade.notes - save.stockpile} more notes`,
        ].filter(Boolean)
        return (
          <li key={id}>
            <p className="text-xl leading-tight">
              {upgrade.name}
              {id === milestone && <span className="ml-2 bg-sticky px-1.5 text-base">next milestone</span>}
            </p>
            <p className="text-base text-pencil">{upgrade.blurb}</p>
            <p className="text-base">{priceText(upgrade)}</p>
            {lock && <p className="mt-1 bg-sticky px-2 py-0.5 text-base">{lock}</p>}
            {!lock && short.length > 0 && <p className="text-base">Needs {short.join(' and ')}.</p>}
            <button
              className={`btn mt-1.5 w-full ${id === milestone ? 'btn-main' : ''}`}
              disabled={!canBuy(save, id)}
              onClick={() => buyNow(id)}
            >
              Buy {upgrade.name}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
