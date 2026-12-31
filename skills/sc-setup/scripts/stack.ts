export type Stack = {
  always?: string[]
  auto?: Record<string, string>
  manual?: string[]
  devices?: Record<string, string[]>
}

export type Profile = {
  rules?: string[]
  devices?: string[]
  skills?: string[]
}
