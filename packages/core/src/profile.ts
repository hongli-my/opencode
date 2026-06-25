import path from "path"

const PROFILE_DIR = "profiles"

function raw() {
  return process.env.OPENCODE_PROFILE
}

export function name() {
  const value = raw()
  if (!value) return undefined
  // Reject path separators so a profile name can never escape the profiles/ directory.
  if (path.sep !== "/" && value.includes("/")) return undefined
  if (path.sep !== "\\" && value.includes("\\")) return undefined
  if (value.includes("..")) return undefined
  return value
}

export function active() {
  return name() !== undefined
}

// Returns the subdirectory for the active profile, or empty string when no profile is set.
// Used by global.ts to shift data/config/state/cache into profile-specific paths.
export function subdir() {
  const n = name()
  return n ? path.join(PROFILE_DIR, n) : ""
}

// Wraps a base path with the profile subdirectory when a profile is active.
export function wrap(base: string) {
  const sub = subdir()
  return sub ? path.join(base, sub) : base
}

export function profilesDir(base: string) {
  return path.join(base, PROFILE_DIR)
}

export * as Profile from "./profile"
