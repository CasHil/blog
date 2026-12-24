export const YOURS = 1042
export const YOU = 508

export type Order = { number: number; customer: number; tea: string; name: string; address: string }

export const orders: Order[] = [
  { number: 1035, customer: 212, tea: 'Rooibos, 100 g', name: 'Bram', address: 'Molenkade 41, 9702 BD Groningen' },
  { number: 1036, customer: 407, tea: 'Darjeeling, 250 g', name: 'Fatima', address: 'Pakhuislaan 7, 3002 AP Rotterdam' },
  { number: 1037, customer: 119, tea: 'Mint, 50 g', name: 'Joris', address: 'Duinweide 88, 2502 GC Den Haag' },
  { number: 1038, customer: 388, tea: 'Oolong, 100 g', name: 'Eva', address: 'Kersenhof 15, 6502 HB Nijmegen' },
  { number: 1039, customer: 53, tea: 'Matcha, 30 g', name: 'Yusuf', address: 'Zeilmakerspad 2, 1002 AK Amsterdam' },
  { number: 1040, customer: 441, tea: 'Assam, 250 g', name: 'Tom', address: 'Molenpad 3, 2302 BC Leiden' },
  { number: 1041, customer: 296, tea: 'Earl Grey, 100 g', name: 'Noor', address: 'Lindekade 12, 3508 KB Utrecht' },
  { number: YOURS, customer: YOU, tea: 'Sencha, 100 g', name: 'You', address: 'Your own address' },
]

export function findOrder(number: number) {
  return orders.find((order) => order.number === number)
}

export function findOwnOrder(number: number, visitor: number) {
  return orders.find((order) => order.number === number && order.customer === visitor)
}

export const findOrderCode = `function findOrder(number: number) {
  return orders.find((order) => order.number === number)
}`

export const findOwnOrderCode = `function findOwnOrder(number: number, visitor: number) {
  return orders.find((order) => order.number === number && order.customer === visitor)
}`
