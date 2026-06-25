import path from "path"
import fs from "fs/promises"
import { xdgData, xdgCache, xdgConfig, xdgState } from "xdg-basedir"
import os from "os"
import { Context, Effect, Layer } from "effect"
import { Flock } from "./util/flock"
import { Flag } from "./flag/flag"
import { makeGlobalNode } from "./effect/app-node"
import { LayerNode } from "./effect/layer-node"
import { Profile } from "./profile"

const app = "opencode"
const baseData = path.join(xdgData!, app)
const baseCache = path.join(xdgCache!, app)
const baseConfig = path.join(xdgConfig!, app)
const baseState = path.join(xdgState!, app)
const baseTmp = path.join(os.tmpdir(), app)

export type Paths = {
  home: string
  data: string
  bin: string
  log: string
  repos: string
  cache: string
  config: string
  state: string
  tmp: string
}

function computePaths(): Paths {
  return {
    home: process.env.OPENCODE_TEST_HOME ?? os.homedir(),
    data: Profile.wrap(baseData),
    // bin holds shared tool binaries (ripgrep, etc.) — not profile-scoped.
    bin: path.join(baseCache, "bin"),
    log: path.join(Profile.wrap(baseData), "log"),
    repos: path.join(Profile.wrap(baseData), "repos"),
    cache: Profile.wrap(baseCache),
    config: Profile.wrap(baseConfig),
    state: Profile.wrap(baseState),
    tmp: Profile.wrap(baseTmp),
  }
}

const paths: Paths = computePaths()

// Recompute all paths from the current environment. Called after the CLI
// middleware sets OPENCODE_PROFILE so that data/config/state shift into the
// profile subdirectories before any layer reads them.
export function refresh() {
  Object.assign(paths, computePaths())
}

export const Path = paths

Flock.setGlobal({ get state() { return paths.state } })

await Promise.all([
  fs.mkdir(Path.data, { recursive: true }),
  fs.mkdir(Path.config, { recursive: true }),
  fs.mkdir(Path.state, { recursive: true }),
  fs.mkdir(Path.tmp, { recursive: true }),
  fs.mkdir(Path.log, { recursive: true }),
  fs.mkdir(Path.bin, { recursive: true }),
  fs.mkdir(Path.repos, { recursive: true }),
])

export class Service extends Context.Service<Service, Interface>()("@opencode/Global") {}

export interface Interface {
  readonly home: string
  readonly data: string
  readonly cache: string
  readonly config: string
  readonly state: string
  readonly tmp: string
  readonly bin: string
  readonly log: string
  readonly repos: string
}

export function make(input: Partial<Interface> = {}): Interface {
  return {
    home: Path.home,
    data: Path.data,
    cache: Path.cache,
    config: Flag.OPENCODE_CONFIG_DIR ?? Path.config,
    state: Path.state,
    tmp: Path.tmp,
    bin: Path.bin,
    log: Path.log,
    repos: Path.repos,
    ...input,
  }
}

const layer = Layer.effect(
  Service,
  Effect.sync(() => Service.of(make())),
)

export const node = makeGlobalNode({ service: Service, layer: layer, deps: [] })

export const layerWith = (input: Partial<Interface>) =>
  Layer.effect(
    Service,
    Effect.sync(() => Service.of(make(input))),
  )

export * as Global from "./global"
