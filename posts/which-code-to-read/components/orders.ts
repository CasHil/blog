export const YOURS = 1042

const orders = [
  { number: 1040, tea: 'Assam, 250 g', name: 'Tom', address: '3 Mill Lane, Leiden' },
  { number: 1041, tea: 'Earl Grey, 100 g', name: 'Noor', address: '12 Canal Street, Utrecht' },
  { number: YOURS, tea: 'Sencha, 100 g', name: 'You', address: 'Your own address' },
]

export function findOrder(number: number) {
  return orders.find((order) => order.number === number)
}

export const findOrderCode = `function findOrder(number: number) {
  return orders.find((order) => order.number === number)
}`
