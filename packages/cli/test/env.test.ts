import { expect, test } from "bun:test"
import { Env } from "../src/env"

test("session environment omits server credentials", () => {
  const previousPassword = process.env.DAK_PASSWORD
  const previousLegacyPassword = process.env.DAK_SERVER_PASSWORD
  const previousValue = process.env.DAK_SESSION_ENV_TEST
  process.env.DAK_PASSWORD = "password"
  process.env.DAK_SERVER_PASSWORD = "legacy"
  process.env.DAK_SESSION_ENV_TEST = "included"

  const environment = Env.session()

  if (previousPassword === undefined) delete process.env.DAK_PASSWORD
  else process.env.DAK_PASSWORD = previousPassword
  if (previousLegacyPassword === undefined) delete process.env.DAK_SERVER_PASSWORD
  else process.env.DAK_SERVER_PASSWORD = previousLegacyPassword
  if (previousValue === undefined) delete process.env.DAK_SESSION_ENV_TEST
  else process.env.DAK_SESSION_ENV_TEST = previousValue

  expect(environment.DAK_PASSWORD).toBeUndefined()
  expect(environment.DAK_SERVER_PASSWORD).toBeUndefined()
  expect(environment.DAK_SESSION_ENV_TEST).toBe("included")
})
