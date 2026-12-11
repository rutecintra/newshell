import assert from "node:assert/strict";
import test from "node:test";
import { explanationWordCount, loadStories, parseExplanation, splitLead, toIndexEntry } from "./content.js";

test("published stories explain the fact in portuguese", () => {
  const stories = loadStories();
  assert.equal(stories.some((story) => story.status === "sample"), false);
  const story = stories.find((item) => item.status === "published");
  assert.ok(story);
  assert.equal(story.locales.en, undefined);
  assert.ok(explanationWordCount(story.locales["pt-br"].blocks) >= 80);
});

test("index entries use short when the story has one", () => {
  const story = loadStories()[0];
  const copy = story.locales["pt-br"];
  assert.equal(toIndexEntry({ ...story, locales: { "pt-br": { ...copy, short: "Curto." } } }, "pt-br").short, "Curto.");
});

test("without short, the post is the opening of the thread and leaves it", () => {
  const blocks = parseExplanation(
    "A Câmara aprovou o Projeto de Lei 2.525/23 sobre o Semiárido. O texto vai ao Senado.\n\nSegundo parágrafo.\n",
  );
  const lead = splitLead({ description: "Projeto será enviado ao Senado.", blocks });
  assert.equal(lead.short, "A Câmara aprovou o Projeto de Lei 2.525/23 sobre o Semiárido. O texto vai ao Senado.");
  assert.deepEqual(lead.blocks.thread.map((p) => p.map((s) => s.text).join("")), ["Segundo parágrafo."]);

  const long = parseExplanation(`${"Primeira frase longa ".repeat(10)}acaba aqui. ${"Segunda frase ".repeat(15)}fim.\n`);
  const split = splitLead({ description: "x", blocks: long });
  assert.ok(split.short.endsWith("acaba aqui."));
  assert.ok(split.blocks.thread[0].map((s) => s.text).join("").startsWith("Segunda frase"));

  const kept = { short: "Já tem.", description: "x", blocks };
  assert.deepEqual(splitLead(kept), { short: "Já tem.", blocks });
});

test("plain paragraphs with no headings form the thread", () => {
  const blocks = parseExplanation("Primeiro fato.\n\nSegundo fato.\n");
  assert.deepEqual(Object.keys(blocks), ["thread"]);
  assert.equal(blocks.thread.length, 2);
  assert.deepEqual(Object.keys(parseExplanation("## what-happened\n\nFato.\n")), ["what-happened"]);
});
