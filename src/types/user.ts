export type UserProfile = {
  id: string
  email: string | null
  displayName: string | null
  isAdmin: boolean
  createdAt: string
  updatedAt: string
}

export type Viewer = { id: string; isAdmin: boolean }
