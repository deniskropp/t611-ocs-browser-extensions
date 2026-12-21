const fs = require("fs");
const path = require("path");
const vm = require("vm");
const vscode = require("vscode");

function loadParser() {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "parser.js"), "utf8"), sandbox);
  return sandbox.ocsParser;
}

const ocsParser = loadParser();

function activate(context) {
  const command = vscode.commands.registerCommand("ocsDisplay.parseDocument", function () {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    const parsed = ocsParser.parseOcsMessage(editor.document.getText());
    const lines = parsed.sections.map(function (section, index) {
      return `${index + 1}. ${ocsParser.sectionLabel(section)}`;
    });
    vscode.window.showInformationMessage(
      lines.length ? lines.join(" · ") : "No OCS sections. A header starts with U+2AFB.",
    );
  });
  context.subscriptions.push(command);
}

function deactivate() {}

module.exports = { activate, deactivate };
