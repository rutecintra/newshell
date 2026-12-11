import assert from "node:assert/strict";
import test from "node:test";
import { explanationWordCount, loadStories, parseExplanation, toIndexEntry } from "./content.js";

test("published stories explain the fact in portuguese", () => {
  const stories = loadStories();
  assert.equal(stories.some((story) => story.status === "sample"), false);
  const story = stories.find((item) => item.status === "published");
  assert.ok(story);
  assert.equal(story.locales.en, undefined);
  assert.ok(explanationWordCount(story.locales["pt-br"].blocks) >= 80);
});

test("index entries use short and fall back to the description", () => {
  const story = loadStories()[0];
  const copy = story.locales["pt-br"];
  assert.equal(toIndexEntry({ ...story, locales: { "pt-br": { ...copy, short: undefined } } }, "pt-br").short, copy.description);
  assert.equal(toIndexEntry({ ...story, locales: { "pt-br": { ...copy, short: "Curto." } } }, "pt-br").short, "Curto.");
});

test("plain paragraphs with no headings form the thread", () => {
  const blocks = parseExplanation("Primeiro fato.\n\nSegundo fato.\n");
  assert.deepEqual(Object.keys(blocks), ["thread"]);
  assert.equal(blocks.thread.length, 2);
  assert.deepEqual(Object.keys(parseExplanation("## what-happened\n\nFato.\n")), ["what-happened"]);
});
