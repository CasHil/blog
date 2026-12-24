declare module 'virtual:vis-register' {
  const register: Record<string, () => Promise<{ default: object }>>
  export default register
}
