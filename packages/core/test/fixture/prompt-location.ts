import type { FileSystem } from "@dak/core/filesystem"
import { Bus } from "@dak/core/bus"
import { Image } from "@dak/core/image"
import { LocationServiceMap } from "@dak/core/location-service-map"
import { makeLocationServiceMap } from "./location-service-map"
import type { LocationServices } from "@dak/core/location-services"
import { Plugin } from "@dak/core/plugin"
import { PluginHooks } from "@dak/core/plugin/hooks"
import { Skill } from "@dak/core/skill"
import type { Location } from "@dak/schema/location"
import { makeGlobalNode } from "@dak/util/effect/app-node"
import { LayerNode } from "@dak/util/effect/layer-node"
import { Effect, Layer } from "effect"

// Plain-prompt unit fixtures use virtual directories.
export const promptLocationNode = makeGlobalNode({
  service: LocationServiceMap.Service,
  layer: Layer.effect(
    LocationServiceMap.Service,
    Effect.gen(function* () {
      const bus = yield* Bus.Service
      return yield* makeLocationServiceMap(
        (_ref: Location.Ref) =>
          LayerNode.compile(LayerNode.group([PluginHooks.node, Image.node, Skill.node, Plugin.node]), {
            replacements: [
              Bus.node.replace(Layer.succeed(Bus.Service, bus)),
              Plugin.node.replace(Layer.mock(Plugin.Service, { awaitActivation: Effect.void })),
            ],
          }) as unknown as Layer.Layer<LocationServices, FileSystem.DirectoryNotFoundError>,
      )
    }),
  ),
  deps: [Bus.node],
})
