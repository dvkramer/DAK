import { expect, test } from "bun:test"
import { Credential } from "@opencode/schema/credential"
import { Form } from "@opencode/core/form"
import { Integration } from "@opencode/schema/integration"
import { Model } from "@opencode/schema/model"
import { Provider } from "@opencode/schema/provider"
import { preferFree } from "../src/model.js"
import {
  DAK_FREE_CONSENT,
  DAK_FREE_ID,
  DAK_FREE_METHOD,
  dakFreeDataNotice,
  hasDakFreeConsent,
} from "../src/plugin/provider/dak-free.js"

test("DAK Free asks for an explicit, valid notice acknowledgement", () => {
  expect(Form.validateFields(dakFreeDataNotice)).toBeUndefined()
  expect(Form.validateAnswer(dakFreeDataNotice, {})).toBeDefined()
  expect(Form.validateAnswer(dakFreeDataNotice, { consent: "declined" })).toBeDefined()
  expect(Form.validateAnswer(dakFreeDataNotice, { consent: DAK_FREE_CONSENT })).toBeUndefined()
})

test("DAK Free requires a matching external credential, method, and notice version", () => {
  const accepted = Credential.External.make({
    type: "external",
    methodID: Integration.MethodID.make(DAK_FREE_METHOD),
    metadata: { consent: DAK_FREE_CONSENT },
  })
  expect(hasDakFreeConsent(accepted)).toBe(true)
  expect(hasDakFreeConsent(undefined)).toBe(false)
  expect(hasDakFreeConsent(Credential.Key.make({ type: "key", key: "not-a-consent" }))).toBe(false)
  expect(hasDakFreeConsent({ ...accepted, metadata: { consent: "outdated" } })).toBe(false)
  expect(hasDakFreeConsent({ ...accepted, methodID: Integration.MethodID.make("another-method") })).toBe(false)
})

test("DAK Free preserves the ordering of explicitly available providers", () => {
  const dak = Model.Info.default(Provider.ID.make(DAK_FREE_ID), Model.ID.make(DAK_FREE_ID))
  const own = Model.Info.default(Provider.ID.google, Model.ID.make("my-model"))
  const console = Model.Info.default(Provider.ID.opencode, Model.ID.make("account-model"))
  expect(preferFree([dak])).toEqual([dak])
  expect(preferFree([dak, own, console])).toEqual([own, console, dak])
})
