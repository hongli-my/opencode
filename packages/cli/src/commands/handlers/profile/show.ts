import { EOL } from "node:os"
import { Effect, Option } from "effect"
import { Profile } from "@opencode/util/profile"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { paths } from "./shared"

export default Runtime.handler(
  Commands.commands.profile.commands.show,
  Effect.fn("cli.profile.show")(function* (input) {
    const name = Option.getOrUndefined(input.name) ?? Profile.name()
    if (name === undefined) {
      process.stdout.write("No active profile." + EOL)
      process.stdout.write("Use --profile <name> or set the OPENCODE_PROFILE environment variable." + EOL)
      return
    }
    if (!Profile.valid(name)) {
      process.stdout.write(`Invalid profile name: "${name}".` + EOL)
      process.exitCode = 1
      return
    }

    const target = paths(name)
    process.stdout.write(
      [
        `Profile: ${name}`,
        "",
        `  Config:  ${target.config}`,
        `  Data:    ${target.data}`,
        `  State:   ${target.state}`,
        `  Cache:   ${target.cache}`,
        `  Log:     ${target.log}`,
        `  Tmp:     ${target.tmp}`,
        `  Repos:   ${target.repos}`,
        "",
        `  Active:  ${Profile.name() === name ? "yes" : "no"}`,
      ].join(EOL) + EOL,
    )
  }),
)
