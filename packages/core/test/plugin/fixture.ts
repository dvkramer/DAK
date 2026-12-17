import { Agent } from "@dak/core/agent"
import { App } from "@dak/core/app"
import { Artifact } from "@dak/core/artifact"
import { BlobStore } from "@dak/core/blob-store"
import { AISDK } from "@dak/core/aisdk"
import { Automation } from "@dak/core/automation"
import { Command } from "@dak/core/command"
import { Config } from "@dak/core/config"
import { Credential } from "@dak/core/credential"
import { Database } from "@dak/core/database/database"
import { aiHttpClient } from "@dak/core/effect/app-node-platform"
import { Environment } from "@dak/core/environment/index"
import { FileAccess } from "@dak/core/file-access"
import { Flag } from "@dak/core/flag"
import { LayerNodePlatform } from "@dak/util/effect/app-node-platform"
import { AppProcess } from "@dak/util/process"
import { LayerNode } from "@dak/util/effect/layer-node"
import { Bus } from "@dak/core/bus"
import { FileSystem } from "@dak/core/filesystem"
import { FSUtil } from "@dak/util/fs-util"
import { Global } from "@dak/util/global"
import { Form } from "@dak/core/form"
import { Generate } from "@dak/core/generate"
import { InstructionDiscovery } from "@dak/core/instruction-discovery"
import { Identity } from "@dak/core/identity"
import { Integration } from "@dak/core/integration"
import { Job } from "@dak/core/job"
import { KV } from "@dak/core/kv"
import { Location } from "@dak/core/location"
import { Machines } from "@dak/core/machine/machines"
import { Mcp } from "@dak/core/mcp/index"
import { Model } from "@dak/core/model"
import { ModelsDev } from "@dak/core/models-dev"
import { Npm } from "@dak/util/npm"
import { Plugin } from "@dak/core/plugin"
import { PluginHooks } from "@dak/core/plugin/hooks"
import { ProviderRefresh } from "@dak/core/plugin/provider/refresh"
import { Provider } from "@dak/core/provider"
import { PushList } from "@dak/core/push/list"
import { PushSender } from "@dak/core/push/sender"
import { Session } from "@dak/core/session"
import { SessionInbox } from "@dak/core/session/inbox"
import { SessionRunnerModel } from "@dak/core/session/runner/model"
import { SharedCache } from "@dak/core/shared-cache"
import { InstructionEntry } from "@dak/core/session/instruction-entry"
import { PersistentPty } from "@dak/core/persistent-pty"
import { LocationServiceMap } from "@dak/core/location-service-map"
import { AppNodeBuilder } from "@dak/core/effect/app-node-builder"
import { Permission } from "@dak/core/permission"
import { Reference } from "@dak/core/reference"
import { Rpc } from "@dak/core/rpc"
import { Skill } from "@dak/core/skill"
import { SkillDiscovery } from "@dak/core/skill/discovery"
import { Watcher } from "@dak/core/filesystem/watcher"
import { Tool } from "@dak/core/tool"
import { Vcs } from "@dak/core/vcs"
import { VideoGeneration } from "@dak/core/video-generation"
import { WebSearch } from "@dak/core/websearch"
import { Worktree } from "@dak/core/worktree"
import { WorktreeStrategies } from "@dak/core/worktree/strategies"
import { Effect, Layer } from "effect"
import { tempLocationLayer } from "../fixture/location"
import { emptyMcpLayer } from "../fixture/mcp"
import { offlineModels } from "../fixture/models"

const npmLayer = Layer.succeed(
  Npm.Service,
  Npm.Service.of({
    add: (name) => Effect.succeed({ directory: "", name }),
    resolve: (name) => Effect.succeed({ directory: "", name }),
    check: () => Effect.succeed(false),
    update: (name) => Effect.succeed({ directory: "", name }),
    follows: () => Effect.succeed(false),
    reject: () => Effect.succeed(false),
    which: () => Effect.undefined,
  }),
)

const generateLayer = Layer.succeed(
  Generate.Service,
  Generate.Service.of({
    text: () => Effect.succeed(""),
    speech: () => Effect.die("unused"),
    image: () => Effect.die("unused"),
    decisions: () => Effect.die("unused"),
    transcription: () => Effect.die("unused"),
    video: {
      start: () => Effect.die("unused"),
      status: () => Effect.die("unused"),
      result: () => Effect.die("unused"),
      cancel: () => Effect.die("unused"),
    },
  }),
)

const configLayer = Config.testLayer()

const permissionLayer = Layer.succeed(
  Permission.Service,
  Permission.Service.of({
    close: Effect.void,
    ask: (input) => Effect.succeed({ id: input.id ?? Permission.ID.create(), effect: "ask" }),
    assert: () => Effect.void,
    assertNotDenied: () => Effect.void,
    allows: () => Effect.succeed(false),
    reply: () => Effect.void,
    get: () => Effect.succeed(undefined),
    forSession: () => Effect.succeed([]),
    list: () => Effect.succeed([]),
    nested: () => Effect.void,
  }),
)

export const makePluginTestLayer = (
  permission = permissionLayer,
  generate = generateLayer,
  replacements: LayerNode.Replacements = [],
) =>
  AppNodeBuilder.build(
    LayerNode.group([
      App.node,
      AppProcess.node,
      FileSystem.node,
      FSUtil.node,
      Location.node,
      Npm.node,
      Credential.node,
      Config.node,
      Flag.node,
      Database.node,
      Environment.node,
      FileAccess.node,
      Global.node,
      Bus.node,
      Form.node,
      Generate.node,
      LayerNodePlatform.httpClient,
      aiHttpClient,
      Plugin.node,
      ProviderRefresh.node,
      Agent.node,
      Artifact.node,
      AISDK.node,
      Automation.node,
      BlobStore.node,
      Provider.node,
      Model.node,
      ModelsDev.node,
      Command.node,
      InstructionDiscovery.node,
      Identity.node,
      Integration.node,
      Job.node,
      KV.node,
      Machines.node,
      Mcp.node,
      SessionInbox.node,
      Session.node,
      SessionRunnerModel.node,
      SharedCache.node,
      InstructionEntry.node,
      PersistentPty.node,
      LocationServiceMap.node,
      Permission.node,
      PluginHooks.node,
      PushList.node,
      PushSender.node,
      Reference.node,
      Rpc.node,
      Skill.node,
      SkillDiscovery.node,
      Tool.node,
      Vcs.node,
      VideoGeneration.node,
      Watcher.node,
      WebSearch.node,
      Worktree.node,
      WorktreeStrategies.node,
    ]),
    [
      Location.node.replace(tempLocationLayer),
      Npm.node.replace(npmLayer),
      Config.node.replace(configLayer),
      Mcp.node.replace(emptyMcpLayer),
      Generate.node.replace(generate),
      Permission.node.replace(permission),
      offlineModels,
      ...replacements,
    ],
  ).pipe(Layer.provideMerge(configLayer))

export const PluginTestLayer = makePluginTestLayer()
