export const RULES = [
  { id: 'structure', label: 'Architecture' },
  { id: 'access', label: 'Login and permission code' },
  { id: 'breaks', label: 'Code that a lot depends on' },
  { id: 'personal', label: 'Personal details on a page' },
] as const

export type Rule = typeof RULES[number]['id']

export const CHANGES: { title: string; touches?: Rule }[] = [
  { title: 'Bigger photos of the tea' },
  { title: 'Split the shop into two services', touches: 'structure' },
  { title: 'A page to look up your order', touches: 'personal' },
  { title: 'Let the staff log in', touches: 'access' },
  { title: 'Fix a typo in the footer' },
  { title: 'Swap the payment library', touches: 'breaks' },
]
export const ORDER_PAGE = 2

export const toRead = (on: Rule[]) => CHANGES.map((c) => c.touches !== undefined && on.includes(c.touches))
