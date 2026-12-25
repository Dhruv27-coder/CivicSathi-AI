import {
  CircleHelp,
  Construction,
  Droplets,
  HeartPulse,
  Lightbulb,
  Trash2,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import type { CategoryKey } from '../../../shared/types.ts'

/** One consistent icon per civic category, shared by the form and history. */
export const CATEGORY_ICONS: Record<CategoryKey, LucideIcon> = {
  drainage: Waves,
  solid_waste: Trash2,
  water_supply: Droplets,
  roads: Construction,
  street_lighting: Lightbulb,
  public_health: HeartPulse,
  other: CircleHelp,
}
