import { cmd } from "./cmd"
import { UI } from "../ui"
import { Global } from "@opencode-ai/core/global"
import { Profile } from "@opencode-ai/core/profile"
import path from "path"
import fs from "fs/promises"
import { existsSync } from "fs"
import { EOL } from "os"
import type { Argv } from "yargs"

// When a profile is active, Global.Path.config already points inside profiles/<name>/.
// To list all profiles we need the parent — i.e. the profiles/ directory under the
// non-profile config root. When no profile is active, Global.Path.config IS the root,
// so Profile.profilesDir() gives us the right path directly.
function listDir() {
  if (Profile.active()) return path.dirname(Global.Path.config)
  return Profile.profilesDir(Global.Path.config)
}

async function listProfiles() {
  const dir = listDir()
  if (!existsSync(dir)) return []
  const entries = await fs.readdir(dir, { withFileTypes: true })
  return entries.filter((e) => e.isDirectory()).map((e) => e.name).sort()
}

const ProfileListCommand = cmd({
  command: "list",
  describe: "list all profiles",
  async handler() {
    const profiles = await listProfiles()
    if (profiles.length === 0) {
      process.stdout.write("No profiles found." + EOL)
      process.stdout.write(`Create one with: opencode profile create <name>` + EOL)
      return
    }
    const active = Profile.name()
    for (const name of profiles) {
      const marker = name === active ? " *" : ""
      process.stdout.write(`  ${name}${marker}` + EOL)
    }
  },
})

const ProfileCreateCommand = cmd({
  command: "create <name>",
  describe: "create a new profile with isolated config, data, and state directories",
  builder: (yargs: Argv) =>
    yargs.positional("name", {
      type: "string",
      describe: "profile name",
      demandOption: true,
    }),
  async handler(args) {
    const name = args.name as string
    // Validate the name through Profile.name() to reject path traversal.
    process.env.OPENCODE_PROFILE = name
    Global.refresh()
    if (Profile.name() !== name) {
      UI.error(`Invalid profile name: "${name}". Must not contain path separators or "..".`)
      process.exitCode = 1
      return
    }

    const dirs = [
      Global.Path.config,
      Global.Path.data,
      Global.Path.state,
      Global.Path.tmp,
      Global.Path.log,
      Global.Path.repos,
    ]
    await Promise.all(dirs.map((d) => fs.mkdir(d, { recursive: true })))

    // Seed a minimal config file so the profile is immediately usable.
    const configFile = path.join(Global.Path.config, "opencode.json")
    if (!existsSync(configFile)) {
      await fs.writeFile(
        configFile,
        JSON.stringify({ $schema: "https://opencode.ai/config.json" }, null, 2) + EOL,
      )
    }

    process.stdout.write(`Created profile "${name}"` + EOL)
    process.stdout.write(`  Config:  ${Global.Path.config}` + EOL)
    process.stdout.write(`  Data:    ${Global.Path.data}` + EOL)
    process.stdout.write(`  State:   ${Global.Path.state}` + EOL)
    process.stdout.write(EOL)
    process.stdout.write(`Use it with: opencode --profile ${name}` + EOL)

    delete process.env.OPENCODE_PROFILE
  },
})

const ProfileDeleteCommand = cmd({
  command: "delete <name>",
  describe: "delete a profile and all its data (config, sessions, state)",
  builder: (yargs: Argv) =>
    yargs
      .positional("name", {
        type: "string",
        describe: "profile name",
        demandOption: true,
      })
      .option("force", {
        alias: "f",
        type: "boolean",
        describe: "skip confirmation prompt",
        default: false,
      }),
  async handler(args) {
    const name = args.name as string
    process.env.OPENCODE_PROFILE = name
    Global.refresh()
    if (Profile.name() !== name) {
      UI.error(`Invalid profile name: "${name}".`)
      process.exitCode = 1
      delete process.env.OPENCODE_PROFILE
      return
    }

    const configDir = Global.Path.config
    const dataDir = Global.Path.data
    const stateDir = Global.Path.state
    const cacheDir = Global.Path.cache
    const tmpDir = Global.Path.tmp

    if (!existsSync(configDir) && !existsSync(dataDir)) {
      UI.error(`Profile "${name}" does not exist.`)
      process.exitCode = 1
      delete process.env.OPENCODE_PROFILE
      return
    }

    if (!args.force) {
      process.stdout.write(
        `This will permanently delete profile "${name}" including all sessions, config, and state.` + EOL,
      )
      process.stdout.write(`  Config: ${configDir}` + EOL)
      process.stdout.write(`  Data:   ${dataDir}` + EOL)
      const { confirm } = await import("@clack/prompts")
      const result = await confirm({
        message: `Delete profile "${name}"?`,
        initialValue: false,
      })
      if (!result) {
        process.stdout.write("Cancelled." + EOL)
        delete process.env.OPENCODE_PROFILE
        return
      }
    }

    await Promise.all([
      fs.rm(configDir, { recursive: true, force: true }),
      fs.rm(dataDir, { recursive: true, force: true }),
      fs.rm(stateDir, { recursive: true, force: true }),
      fs.rm(cacheDir, { recursive: true, force: true }),
      fs.rm(tmpDir, { recursive: true, force: true }),
    ])

    process.stdout.write(`Deleted profile "${name}".` + EOL)
    delete process.env.OPENCODE_PROFILE
  },
})

const ProfileShowCommand = cmd({
  command: "show [name]",
  describe: "show profile details",
  builder: (yargs: Argv) =>
    yargs.positional("name", {
      type: "string",
      describe: "profile name (defaults to active profile)",
    }),
  async handler(args) {
    const name = (args.name as string | undefined) ?? Profile.name()
    if (!name) {
      process.stdout.write("No active profile." + EOL)
      process.stdout.write(`Use --profile <name> or set OPENCODE_PROFILE env var.` + EOL)
      return
    }

    process.env.OPENCODE_PROFILE = name
    Global.refresh()
    if (Profile.name() !== name) {
      UI.error(`Invalid profile name: "${name}".`)
      process.exitCode = 1
      delete process.env.OPENCODE_PROFILE
      return
    }

    process.stdout.write(`Profile: ${name}` + EOL)
    process.stdout.write(EOL)
    process.stdout.write(`  Config:  ${Global.Path.config}` + EOL)
    process.stdout.write(`  Data:    ${Global.Path.data}` + EOL)
    process.stdout.write(`  State:   ${Global.Path.state}` + EOL)
    process.stdout.write(`  Cache:   ${Global.Path.cache}` + EOL)
    process.stdout.write(`  Log:     ${Global.Path.log}` + EOL)
    process.stdout.write(`  Tmp:     ${Global.Path.tmp}` + EOL)
    process.stdout.write(`  Repos:   ${Global.Path.repos}` + EOL)
    process.stdout.write(EOL)
    process.stdout.write(`  Active:  ${Profile.active() ? "yes" : "no"}` + EOL)

    delete process.env.OPENCODE_PROFILE
  },
})

export const ProfileCommand = cmd({
  command: "profile",
  describe: "manage profiles (isolated config, sessions, skills, plugins)",
  builder: (yargs) =>
    yargs
      .command(ProfileListCommand)
      .command(ProfileCreateCommand)
      .command(ProfileDeleteCommand)
      .command(ProfileShowCommand)
      .demandCommand(),
  async handler() {},
})
