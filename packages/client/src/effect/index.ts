// TODO: Keep additional network capabilities inside Schema and Protocol as the client grows; /effect must never import
// Core or Server. Preserve these datatype exports so internal model reorganizations do not require caller migrations.
import type { Effect } from "effect"
import type { OpenCode } from "./client.js"

export * from "./generated/index"
export { OpenCode } from "./client.js"
export type {
  AgentApi,
  AppApi,
  CommandApi,
  ConfigApi,
  EventApi,
  IntegrationApi,
  ModelApi,
  PluginApi,
  ProviderApi,
  ReferenceApi,
  RpcApi,
  RpcClient,
  WebSearchApi,
  SessionApi,
  SkillApi,
} from "./api.js"
export { Agent } from "@dak/schema/agent"
export { Command } from "@dak/schema/command"
export { Config } from "@dak/schema/config"
export { Credential } from "@dak/schema/credential"
export { Event } from "@dak/schema/event"
export { EventLog } from "@dak/schema/event-log"
export { FileSystem } from "@dak/schema/filesystem"
export { Form } from "@dak/schema/form"
export { Integration } from "@dak/schema/integration"
export { Location } from "@dak/schema/location"
export { Model } from "@dak/schema/model"
export { Permission } from "@dak/schema/permission"
export { PermissionSaved } from "@dak/schema/permission-saved"
export { Project } from "@dak/schema/project"
export { Worktree } from "@dak/schema/worktree"
export { Vcs } from "@dak/schema/vcs"
export { Provider } from "@dak/schema/provider"
export { Pty } from "@dak/schema/pty"
export { Question } from "@dak/schema/question"
export { Reference } from "@dak/schema/reference"
export { WebSearch } from "@dak/schema/websearch"
export { AbsolutePath, RelativePath } from "@dak/schema/schema"
export { Session } from "@dak/schema/session"
export { SessionInbox } from "@dak/schema/session-inbox"
export { SessionMessage } from "@dak/schema/session-message"
export { Skill } from "@dak/schema/skill"
export { Prompt } from "@dak/schema/prompt"
export { PromptInput } from "@dak/schema/prompt-input"
export type { OpenCodeEvent } from "@dak/protocol/groups/event"
export type OpenCodeClient = Effect.Success<ReturnType<typeof OpenCode.make>>
