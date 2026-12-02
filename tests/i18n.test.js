/* 界面语言跟随 Obsidian：中文（含繁体）显示中文，其他语言显示英文。 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function loadApi(language) {
  class Stub {}
  const module = { exports: {} };
  const obsidian = { Plugin: Stub, Modal: Stub, Setting: Stub, PluginSettingTab: Stub, Notice: Stub };
  if (language !== undefined) obsidian.getLanguage = () => language;
  const sandbox = {
    module,
    exports: module.exports,
    console,
    window: {},
    document: { querySelectorAll: () => [] },
    require: (id) => (id === "obsidian" ? obsidian : require(id)),
  };
  const mainPath = path.join(__dirname, "..", "main.js");
  const source = `${fs.readFileSync(mainPath, "utf8")}\n` +
    "globalThis.__api = { formatRecallInterval, resolveRecallLicensePermission, parseFlashcardsFromText };";
  vm.runInNewContext(source, sandbox, { filename: mainPath });
  return sandbox.__api;
}

test("Obsidian 为英文时，界面文字显示英文", () => {
  const api = loadApi("en");
  assert.equal(api.formatRecallInterval(1), "Tomorrow");
  assert.equal(api.formatRecallInterval(5), "5 d");
  assert.equal(api.resolveRecallLicensePermission({ product: "Unknown" }).reason, "This license key does not belong to a Crisp plugin");
  const [card] = api.parseFlashcardsFromText("Q :: A", "a.md");
  assert.equal(card.typeName, "Q&A / concept card");
});

test("Obsidian 为简体或繁体中文时，保持中文", () => {
  for (const language of ["zh", "zh-TW"]) {
    const api = loadApi(language);
    assert.equal(api.formatRecallInterval(1), "明天");
    assert.equal(api.resolveRecallLicensePermission({ product: "Unknown" }).reason, "授权码不属于 Crisp 系列插件");
  }
});

test("其他语言（如日语）回落到英文，读不到语言时用中文", () => {
  assert.equal(loadApi("ja").formatRecallInterval(1), "Tomorrow");
  assert.equal(loadApi(undefined).formatRecallInterval(1), "明天");
});
