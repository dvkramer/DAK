export const available = true

export async function resolveBinary() {
  return process.env.DAK_PTY_BIN || "opencode-pty"
}
