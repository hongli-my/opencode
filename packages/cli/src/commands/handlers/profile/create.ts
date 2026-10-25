import { EOL } from "node:os"
import { mkdir, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { Effect } from "effect"
import { Profile } from "@opencode/util/profile"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { paths } from "./shared"

export default Runtime.handler(
  Commands.commands.profile.commands.create,
  Effect.fn("cli.profile.create")(function* (input) {
    if (!Profile.valid(input.name)) {
      process.stdout.write(`Invalid profile name: "${input.name}". Must not contain path separators or "..".` + EOL)
      process.exitCode = 1
      return
    }

    const target = paths(input.name)
    yield* Effect.promise(() =>
      Promise.all(Object.values(target).map((directory) => mkdir(directory, { recursive: true }))),
    )

    // Seed a minimal config so the profile is usable immediately.
    const file = path.join(target.config, "opencode.json")
    const exists = yield* Effect.promise(() =>
      stat(file).then(
        (info) => info.isFile(),
        () => false,
      ),
    )
    if (!exists)
      yield* Effect.promise(() =>
        writeFile(file, JSON.stringify({ $schema: "https://opencode.ai/config.json" }, null, 2) + EOL, {
          mode: 0o600,
        }),
      )

    process.stdout.write(
      [
        `Created profile "${input.name}"`,
        `  Config:  ${target.config}`,
        `  Data:    ${target.data}`,
        `  State:   ${target.state}`,
        "",
        `Use it with: opencode --profile ${input.name}`,
      ].join(EOL) + EOL,
    )
  }),
)
