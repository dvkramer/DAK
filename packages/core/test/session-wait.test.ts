import { describe, expect } from "bun:test"
import { Effect, Layer } from "effect"
import { Database } from "@dak/core/database/database"
import { AppNodeBuilder } from "@dak/core/effect/app-node-builder"
import { LayerNode } from "@dak/util/effect/layer-node"
import { Bus } from "@dak/core/bus"
import { Location } from "@dak/core/location"
import { Project } from "@dak/core/project"
import { AbsolutePath } from "@dak/core/schema"
import { Session } from "@dak/core/session"
import { SessionProjector } from "@dak/core/session/projector"
import { SessionExecution } from "@dak/core/session/execution"
import { SessionStore } from "@dak/core/session/store"
import { testEffect } from "./lib/effect"
import { globalProjectNode } from "./lib/project"

const location = Location.Ref.make({ directory: AbsolutePath.make("/project") })
const awaited: Session.ID[] = []
const execution = Layer.mock(SessionExecution.Service, {
  awaitIdle: (sessionID) => Effect.sync(() => awaited.push(sessionID)),
})
const it = testEffect(
  AppNodeBuilder.build(
    LayerNode.group([Database.node, Bus.node, SessionProjector.node, SessionStore.node, Session.node]),
    [Project.node.replace(globalProjectNode), SessionExecution.node.replace(execution)],
  ),
)

describe("Session.wait", () => {
  it.effect("delegates to SessionExecution.awaitIdle", () =>
    Effect.gen(function* () {
      awaited.length = 0
      const sessions = yield* Session.Service
      const session = yield* sessions.create({ location })

      yield* sessions.wait(session.id)

      expect(awaited).toEqual([session.id])
    }),
  )
})
