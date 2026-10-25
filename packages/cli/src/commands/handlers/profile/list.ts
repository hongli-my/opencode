import { EOL } from "node:os"
import { Effect } from "effect"
import { Profile } from "@opencode/util/profile"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { list } from "./shared"

export default Runtime.handler(
  Commands.commands.profile.commands.list,
  Effect.fn("cli.profile.list")(function* () {
    const profiles = yield* list()
    if (!profiles.length) {
      process.stdout.write("No profiles found." + EOL)
      process.stdout.write("Create one with: opencode profile create <name>" + EOL)
      return
    }
    const active = Profile.name()
    process.stdout.write(profiles.map((name) => `  ${name}${name === active ? " *" : ""}${EOL}`).join(""))
  }),
)
