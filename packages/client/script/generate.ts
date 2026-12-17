import { NodeFileSystem } from "@effect/platform-node"
import { compile, emitEffectImported, emitEffectShape, emitPromise, write } from "@dak/httpapi-codegen"
import {
  ClientApi,
  clientNamespace,
  deprecatedClientPaths,
  effectOmitEndpoints,
  groupNames,
  promiseOmitEndpoints,
} from "@dak/protocol/client"
import { Agent } from "@dak/schema/agent"
import { Artifact } from "@dak/schema/artifact"
import { Automation } from "@dak/schema/automation"
import { BlobStore } from "@dak/schema/blob-store"
import { Command } from "@dak/schema/command"
import { Config } from "@dak/schema/config"
import { Credential } from "@dak/schema/credential"
import { EnvSecret } from "@dak/schema/env-secret"
import { Event } from "@dak/schema/event"
import { EventLog } from "@dak/schema/event-log"
import { FileDiff } from "@dak/schema/file-diff"
import { FileSystem } from "@dak/schema/filesystem"
import { Form } from "@dak/schema/form"
import { Generate } from "@dak/schema/generate"
import { Instruction } from "@dak/schema/instruction"
import { InstructionEntry } from "@dak/schema/instruction-entry"
import { Integration } from "@dak/schema/integration"
import { Job } from "@dak/schema/job"
import { Location } from "@dak/schema/location"
import { Mcp } from "@dak/schema/mcp"
import { Model } from "@dak/schema/model"
import { Money } from "@dak/schema/money"
import { Permission } from "@dak/schema/permission"
import { PermissionSaved } from "@dak/schema/permission-saved"
import { Plugin } from "@dak/schema/plugin"
import { Project } from "@dak/schema/project"
import { Worktree } from "@dak/schema/worktree"
import { AgentAttachment, FileAttachment, Prompt, PromptMention } from "@dak/schema/prompt"
import { PromptInput } from "@dak/schema/prompt-input"
import { Provider } from "@dak/schema/provider"
import { Pty } from "@dak/schema/pty"
import { Push } from "@dak/schema/push"
import { PtyTicket } from "@dak/schema/pty-ticket"
import { Question } from "@dak/schema/question"
import { Reference } from "@dak/schema/reference"
import { AbsolutePath, RelativePath } from "@dak/schema/schema"
import { Session } from "@dak/schema/session"
import { SessionAsset } from "@dak/schema/session-asset"
import { SessionContextUsage } from "@dak/schema/session-context-usage"
import { SessionMessage } from "@dak/schema/session-message"
import { SessionInbox } from "@dak/schema/session-inbox"
import { Shell } from "@dak/schema/shell"
import { Skill } from "@dak/schema/skill"
import { Snapshot } from "@dak/schema/snapshot"
import { UsageLimits } from "@dak/schema/usage-limits"
import { Vcs } from "@dak/schema/vcs"
import { WebSearch } from "@dak/schema/websearch"
import { Workspace } from "@dak/schema/workspace"
import { Effect, Schema } from "effect"
import { fileURLToPath } from "url"

const promiseContract = compile(ClientApi, {
  groupNames,
  omitEndpoints: promiseOmitEndpoints,
  namespace: clientNamespace,
  aliases: deprecatedClientPaths,
})
const effectContract = compile(ClientApi, {
  groupNames,
  omitEndpoints: effectOmitEndpoints,
  namespace: clientNamespace,
  aliases: deprecatedClientPaths,
})
const effectTypeReferences = [
  ...namespaceTypes("Agent", "@dak/schema/agent", Agent),
  ...namespaceTypes("Artifact", "@dak/schema/artifact", Artifact),
  ...namespaceTypes("BlobStore", "@dak/schema/blob-store", BlobStore),
  ...namespaceTypes("Automation", "@dak/schema/automation", Automation),
  ...namespaceTypes("Command", "@dak/schema/command", Command),
  ...namespaceTypes("Config", "@dak/schema/config", Config),
  ...namespaceTypes("Credential", "@dak/schema/credential", Credential),
  ...namespaceTypes("EnvSecret", "@dak/schema/env-secret", EnvSecret),
  ...namespaceTypes("Event", "@dak/schema/event", Event),
  ...namespaceTypes("EventLog", "@dak/schema/event-log", EventLog),
  ...namespaceTypes("FileDiff", "@dak/schema/file-diff", FileDiff),
  ...namespaceTypes("FileSystem", "@dak/schema/filesystem", FileSystem),
  ...namespaceTypes("Form", "@dak/schema/form", Form),
  ...namespaceTypes("Generate", "@dak/schema/generate", Generate),
  ...namespaceTypes("Instruction", "@dak/schema/instruction", Instruction),
  ...namespaceTypes("InstructionEntry", "@dak/schema/instruction-entry", InstructionEntry),
  ...namespaceTypes("Integration", "@dak/schema/integration", Integration),
  ...namespaceTypes("Job", "@dak/schema/job", Job),
  typeReference("Location.PublicRef", "@dak/schema/location", Location.PublicRef),
  typeReference("Location.PublicInfo", "@dak/schema/location", Location.PublicInfo),
  ...namespaceTypes("Mcp", "@dak/schema/mcp", Mcp),
  ...namespaceTypes("Model", "@dak/schema/model", Model),
  ...namespaceTypes("Money", "@dak/schema/money", Money),
  ...namespaceTypes("Permission", "@dak/schema/permission", Permission),
  ...namespaceTypes("PermissionSaved", "@dak/schema/permission-saved", PermissionSaved),
  ...namespaceTypes("Plugin", "@dak/schema/plugin", Plugin),
  ...namespaceTypes("Project", "@dak/schema/project", Project),
  ...namespaceTypes("Worktree", "@dak/schema/worktree", Worktree),
  ...namespaceTypes("PromptInput", "@dak/schema/prompt-input", PromptInput),
  ...namespaceTypes("Provider", "@dak/schema/provider", Provider),
  ...namespaceTypes("Pty", "@dak/schema/pty", Pty),
  ...namespaceTypes("Push", "@dak/schema/push", Push),
  ...namespaceTypes("PtyTicket", "@dak/schema/pty-ticket", PtyTicket),
  ...namespaceTypes("Question", "@dak/schema/question", Question),
  ...namespaceTypes("Reference", "@dak/schema/reference", Reference),
  ...namespaceTypes("Session", "@dak/schema/session", Session),
  ...namespaceTypes("SessionAsset", "@dak/schema/session-asset", SessionAsset),
  ...namespaceTypes("SessionContextUsage", "@dak/schema/session-context-usage", SessionContextUsage),
  ...namespaceTypes("SessionMessage", "@dak/schema/session-message", SessionMessage),
  ...namespaceTypes("SessionInbox", "@dak/schema/session-inbox", SessionInbox),
  ...namespaceTypes("Shell", "@dak/schema/shell", Shell),
  ...namespaceTypes("Skill", "@dak/schema/skill", Skill),
  ...namespaceTypes("Snapshot", "@dak/schema/snapshot", Snapshot),
  ...namespaceTypes("UsageLimits", "@dak/schema/usage-limits", UsageLimits),
  ...namespaceTypes("Vcs", "@dak/schema/vcs", Vcs),
  ...namespaceTypes("WebSearch", "@dak/schema/websearch", WebSearch),
  ...namespaceTypes("Workspace", "@dak/schema/workspace", Workspace),
  typeReference("Prompt", "@dak/schema/prompt", Prompt),
  typeReference("PromptMention", "@dak/schema/prompt", PromptMention),
  typeReference("FileAttachment", "@dak/schema/prompt", FileAttachment),
  typeReference("AgentAttachment", "@dak/schema/prompt", AgentAttachment),
  typeReference("AbsolutePath", "@dak/schema/schema", AbsolutePath),
  typeReference("RelativePath", "@dak/schema/schema", RelativePath),
]

await Effect.runPromise(
  Effect.all(
    [
      write(
        emitPromise(promiseContract, {
          mutableOutputs: true,
        }),
        fileURLToPath(new URL("../src/promise/generated", import.meta.url)),
      ),
      write(
        emitEffectImported(effectContract, {
          module: "../../contract",
          api: "ClientApi",
          shapeModule: "../api/api.js",
        }),
        fileURLToPath(new URL("../src/effect/generated", import.meta.url)),
      ),
      write(
        emitEffectShape(effectContract, {
          typeReferences: effectTypeReferences,
          outputTypes: {
            "event.subscribe": {
              name: "OpenCodeEvent",
              import: 'import type { OpenCodeEvent } from "@dak/protocol/groups/event"',
            },
          },
        }),
        fileURLToPath(new URL("../src/effect/api", import.meta.url)),
      ),
    ],
    { concurrency: 3, discard: true },
  ).pipe(Effect.provide(NodeFileSystem.layer)),
)

function namespaceTypes(namespace: string, module: string, values: object) {
  return Object.entries(values).flatMap(([name, schema]) =>
    Schema.isSchema(schema) ? [typeReference(`${namespace}.${name}`, module, schema)] : [],
  )
}

function typeReference(name: string, module: string, schema: Schema.Top) {
  return {
    schema,
    name,
    import: `import type { ${name.split(".")[0]} } from ${JSON.stringify(module)}`,
  }
}
