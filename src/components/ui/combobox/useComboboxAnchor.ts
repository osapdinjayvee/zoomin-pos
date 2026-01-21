import { useTemplateRef } from 'vue'

export function useComboboxAnchor() {
  return useTemplateRef<HTMLElement>('anchor')
}
