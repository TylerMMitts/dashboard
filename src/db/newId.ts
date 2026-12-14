/** Random id. Not crypto.randomUUID(): that is missing when a tablet opens the app over plain http. */
export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')
}
