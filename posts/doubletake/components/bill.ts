export const LOOKED_FOR = '€8'

export const LINES = [
  { name: 'Two pizzas', price: '€28' },
  { name: 'Pasta', price: '€17' },
  { name: 'A bottle of wine', price: '€35' },
  { name: 'Total', price: '€80' },
]

export const hasIt = ({ price }: { price: string }) => price.includes(LOOKED_FOR)
