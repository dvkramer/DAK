import { ensurePluginRuntime, provides } from "@dak/plugin/runtime"
import { Plugin, PluginContextProvider, usePlugin } from "@dak/plugin/tui"
import { ensureRuntimePluginSupport } from "@opentui/solid/runtime-plugin-support/configure"

ensurePluginRuntime()
ensureRuntimePluginSupport({
  additional: {
    "@dak/plugin/tui": { Plugin, PluginContextProvider, usePlugin },
  },
  preserve: provides,
})
