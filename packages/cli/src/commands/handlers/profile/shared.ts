import path from "node:path"
import { Effect } from "effect"
import { Global } from "@opencode/util/global"
import { Profile } from "@opencode/util/profile"

// Every path a profile owns, resolved from the unprofiled roots.
export function paths(profile: string) {
  const data = Profile.wrap(Global.base.data, profile)
  return {
    config: Profile.wrap(Global.base.config, profile),
    data,
    state: Profile.wrap(Global.base.state, profile),
    cache: Profile.wrap(Global.base.cache, profile),
    tmp: Profile.wrap(Global.base.tmp, profile),
    log: path.join(data, "log"),
    repos: path.join(data, "repos"),
  }
}

// Directory that holds all profiles. `Global.Path.config` already includes the active
// profile, so walk back to the unprofiled config root.
export function profilesDir() {
  return Profile.profilesDir(Global.base.config)
}

export function list(): Effect.Effect<ReadonlyArray<string>> {
  return Effect.promise(async () => {
    const fs = await import("node:fs/promises")
    const entries = await fs.readdir(profilesDir(), { withFileTypes: true }).catch(() => [])
    return entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .toSorted()
  })
}
