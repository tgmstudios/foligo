const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/components/PersonalAiSettings.vue'), 'utf8');

test('personal AI settings omit subscription disclaimer copy', () => {
  assert.doesNotMatch(source, /Codex \/ ChatGPT subscription/);
  assert.doesNotMatch(source, /Subscription linking requires a supported local\/open-source deployment\. Hosted services require an approved OpenAI integration\. A personal OpenAI API key works here\./);
  assert.doesNotMatch(source, /Claude subscriptions cannot be linked to third-party apps\. Use an Anthropic API key, billed separately by Anthropic\./);
});
