/**
 * Control-character helpers written as loops rather than regexes so the intent
 * is obvious and no lint rule has to be silenced.
 *
 * Tab (9), newline (10) and carriage return (13) are allowed; every other C0
 * control character and DEL (127) is rejected.
 */

export function hasForbiddenControlChars(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code === 9 || code === 10 || code === 13) continue
    if (code < 32 || code === 127) return true
  }
  return false
}

export function stripForbiddenControlChars(value: string): string {
  let result = ''
  for (const character of value) {
    const code = character.charCodeAt(0)
    const allowed = code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)
    if (allowed) result += character
  }
  return result
}
