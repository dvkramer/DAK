"""Register DAK Free in a pinned upstream snapshot."""

import shutil
from pathlib import Path


def apply_provider_overlay(root, replace):
    core = "packages/core/src/"
    provider = core + "plugin/provider.ts"
    opencode = core + "plugin/provider/opencode.ts"
    resolver = core + "model-resolver.ts"
    model = core + "model.ts"
    context = core + "session/context.ts"
    cli = "packages/cli/src/commands/handlers/auth/login.ts"
    connect = "packages/desktop/features/connect/src/"

    here = Path(__file__).parent
    shutil.copyfile(here / "dak-free-provider.ts", root / (core + "plugin/provider/dak-free.ts"))
    shutil.copyfile(here / "dak-free-provider.test.ts", root / "packages/core/test/dak-free-provider.test.ts")

    replace(
        root,
        provider,
        'import type { PluginInternal } from "./internal.js"',
        'import { DakFreePlugin } from "./provider/dak-free.js"\n'
        'import type { PluginInternal } from "./internal.js"',
    )
    replace(
        root,
        provider,
        "export const ProviderPlugins: PluginInternal.InternalPlugin[] = [\n",
        "export const ProviderPlugins: PluginInternal.InternalPlugin[] = [\n  DakFreePlugin,\n",
    )
    replace(
        root,
        resolver,
        'import { ProviderPackages } from "./provider-packages.js"',
        'import { ProviderPackages } from "./provider-packages.js"\n'
        'import { DAK_FREE_ID, hasDakFreeConsent } from "./plugin/provider/dak-free.js"',
    )
    replace(
        root,
        resolver,
        '  if (credential.type === "oauth") return tokenSettings(specifier, credential.access)\n',
        '  if (credential.type === "oauth") return tokenSettings(specifier, credential.access)\n'
        '  if (model.providerID === DAK_FREE_ID && credential.type === "external") return { apiKey: false }\n',
    )
    replace(
        root,
        resolver,
        "      const credential = connection ? yield* integrations.connection.resolve(connection) : undefined\n",
        """      const credential = connection ? yield* integrations.connection.resolve(connection) : undefined
      if (selected.providerID === DAK_FREE_ID && !hasDakFreeConsent(credential)) {
        return yield* new Integration.AuthorizationError({
          cause: new Error("Enable DAK Free and accept its data notice in Connect Provider first."),
        })
      }
""",
    )

    # Stop upstream from automatically enabling its public credential before DAK Free onboarding.
    # The OpenCode integration and its signed-in credential paths remain available.
    replace(
        root,
        opencode,
        '    const disableFree = ["1", "true"].includes(process.env.OPENCODE_DISABLE_FREE_MODELS?.toLowerCase() ?? "")\n',
        "",
    )
    replace(
        root,
        opencode,
        """    yield* ctx.provider.transform((providers) => {
      const item = providers.get(Provider.ID.opencode)
      if (!item) return
      const hasKey = Boolean(process.env.OPENCODE_API_KEY || snapshot.connection || item.provider.settings?.apiKey)
      providers.update(item.provider.id, (provider) => {
        if (!hasKey && !disableFree) {
          provider.activation = "enabled"
          provider.settings = { ...provider.settings, apiKey: "public" }
        }
      })
    })
""",
        "",
    )
    replace(
        root,
        model,
        'import { Model } from "@opencode/schema/model"',
        'import { Model } from "@opencode/schema/model"\n'
        'import { DAK_FREE_ID } from "./plugin/provider/dak-free.js"',
    )
    replace(
        root,
        model,
        "function preferFree(models: Info[]) {\n",
        """export function preferFree(models: Info[]): Info[] {
  const dakFree = models.find((model) => model.providerID === DAK_FREE_ID && model.id === DAK_FREE_ID)
  // DAK Free is the keyless default. Already available providers represent the user's own connection or local setup.
  if (dakFree) return [...preferFree(models.filter((model) => model !== dakFree)), dakFree]
""",
    )
    replace(
        root,
        context,
        'import { Model } from "../model.js"',
        'import { Model } from "../model.js"\n'
        'import { DAK_FREE_ID, DAK_FREE_TITLE_VARIANT } from "../plugin/provider/dak-free.js"',
    )
    replace(
        root,
        context,
        "        const small = yield* model.small(primary.ref.providerID)\n",
        """        if (primary.ref.providerID === DAK_FREE_ID) {
          const info = yield* model.get(primary.ref.providerID, primary.ref.id)
          return info && { info, variant: DAK_FREE_TITLE_VARIANT }
        }
        const small = yield* model.small(primary.ref.providerID)
""",
    )
    replace(
        root,
        cli,
        "const integrationPriority = new Map([\n",
        'const integrationPriority = new Map([\n  ["dak-free", -1],\n',
    )
    replace(
        root,
        connect + "unpaid.rs",
        'const FEATURED: [(&str, &str); 5] = [\n',
        'const FEATURED: [(&str, &str); 6] = [\n    ("dak-free", "DAK Free"),\n',
    )
    replace(
        root,
        connect + "view.rs",
        'const POPULAR: [&str; 10] = ["opencode-go",',
        'const POPULAR: [&str; 11] = ["dak-free", "opencode-go",',
    )
