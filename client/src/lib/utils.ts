import type { ClassValue } from "clsx"
import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Fusionne des classes CSS/Tailwind proprement.
 *
 * clsx permet les classes conditionnelles:
 * cn('btn', active && 'btn-active')
 *
 * twMerge resout les conflits Tailwind:
 * cn('p-2', 'p-4') retourne une classe finale coherente avec p-4.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
