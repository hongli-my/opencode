import { EOL } from "node:os"
import { rm, stat } from "node:fs/promises"
import { confirm } from "@clack/prompts"
import { Effect } from "effect"
import { Profile } from "@opencode/util/profile"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { list, paths } from "./shared"

export default Runtime.handler(
  Commands.commands.profile.commands.delete,
  Effect.fn("cli.profile.delete")(function* (input) {
    if (!Profile.valid(input.name)) {
      process.stdout.write(`Invalid profile name: "${input.name}".` + EOL)
      process.exitCode = 1
      return
    }

    const existing = yield* list()
    if (!existing.includes(input.name)) {
      process.stdout.write(`Profile "${input.name}" does not exist.` + EOL)
      process.exitCode = 1
      return
    }

    const target = paths(input.name)
    if (!input.force) {
      process.stdout.write(
        `This permanently deletes profile "${input.name}" including sessions, config, and state.` + EOL,
      )
      process.stdout.write(`  Config: ${target.config}` + EOL)
      process.stdout.write(`  Data:   ${target.data}` + EOL)
      const answer = yield* Effect.promise(() =>
        confirm({ message: `Delete profile "${input.name}"?`, initialValue: false }),
      )
      if (answer !== true) {
        process.stdout.write("Cancelled." + EOL)
        return
      }
    }

    yield* Effect.promise(() =>
      Promise.all(
        Object.values(target).map((directory) =>
          stat(directory).then(
            () => rm(directory, { recursive: true, force: true }),
            () => undefined,
          ),
        ),
      ),
    )
    process.stdout.write(`Deleted profile "${input.name}".` + EOL)
  }),
)
