import { Check, ClipboardCopy } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useLocale } from '../i18n/locale-context.ts'
import { Button } from './ui.tsx'

type CopyState = 'idle' | 'copied' | 'failed'

function fallbackCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(area)
    return copied
  } catch {
    return false
  }
}

/**
 * Copies the current complaint text. The button's accessible name stays
 * stable; success/failure is announced once through the polite live region.
 */
export function CopyButton({ text }: { text: string }) {
  const { t } = useLocale()
  const statusId = useId()
  const [state, setState] = useState<CopyState>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 4000)
    return () => clearTimeout(timer)
  }, [state])

  async function handleCopy() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setState('copied')
        return
      }
      setState(fallbackCopy(text) ? 'copied' : 'failed')
    } catch {
      setState(fallbackCopy(text) ? 'copied' : 'failed')
    }
  }

  return (
    <span className="contents">
      <Button type="button" onClick={handleCopy} aria-describedby={statusId}>
        {state === 'copied' ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <ClipboardCopy aria-hidden="true" className="size-4" />
        )}
        {t('result.copy')}
      </Button>
      <span
        id={statusId}
        role="status"
        aria-live="polite"
        className="text-xs font-medium text-ink-700"
      >
        {state === 'copied' ? t('result.copied') : state === 'failed' ? t('result.copyFailed') : ''}
      </span>
    </span>
  )
}
