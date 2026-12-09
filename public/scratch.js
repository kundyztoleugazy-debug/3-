import { characters, scenery, sceneSvg, characterSvg } from "./artwork.js";
const encoder = new TextEncoder();
const moveDistance = 44;


const md5Shifts = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const md5Constants = Array.from({length: 64}, (_, index) =>
  Math.floor(Math.abs(Math.sin(index + 1)) * 2 ** 32),
);

// Scratch references each costume and backdrop by the MD5 of its SVG bytes.
function md5(bytes) {
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
  const input = new DataView(padded.buffer);
  padded.set(bytes);
  padded[bytes.length] = 128;
  input.setUint32(padded.length - 8, bytes.length * 8, true);
  input.setUint32(padded.length - 4, Math.floor(bytes.length / 2 ** 29), true);
  const hash = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]);

  for (let offset = 0; offset < padded.length; offset += 64) {
    let [a, b, c, d] = hash;
    for (let round = 0; round < 64; round++) {
      let mix;
      let word;
      if (round < 16) {
        mix = (b & c) | (~b & d);
        word = round;
      } else if (round < 32) {
        mix = (d & b) | (~d & c);
        word = (round * 5 + 1) % 16;
      } else if (round < 48) {
        mix = b ^ c ^ d;
        word = (round * 3 + 5) % 16;
      } else {
        mix = c ^ (b | ~d);
        word = (round * 7) % 16;
      }
      const sum = (a + mix + md5Constants[round] + input.getUint32(offset + word * 4, true)) >>> 0;
      const shift = md5Shifts[round];
      const rotated = (sum << shift) | (sum >>> (32 - shift));
      [a, b, c, d] = [d, (b + rotated) >>> 0, b, c];
    }
    hash[0] += a;
    hash[1] += b;
    hash[2] += c;
    hash[3] += d;
  }

  const result = new DataView(new ArrayBuffer(16));
  hash.forEach((word, index) => result.setUint32(index * 4, word, true));
  return Array.from(new Uint8Array(result.buffer), (value) => value.toString(16).padStart(2, "0")).join("");
}

function addAsset(files, source, name, centerX, centerY) {
  const bytes = encoder.encode(source);
  const assetId = md5(bytes);
  const md5ext = `${assetId}.svg`;
  files.set(md5ext, bytes);
  return {
    name, assetId, md5ext, dataFormat: "svg", bitmapResolution: 1,
    rotationCenterX: centerX, rotationCenterY: centerY,
  };
}

const numberInput = (number, type = 4) => [1, [type, number]];
const textInput = (value) => [1, [10, value]];

function buildBlocks(prefix) {
  let sequence = 0;
  const blocks = {};

  function add(opcode, inputs = {}, fields = {}, shadow = false) {
    const id = `${prefix}-${++sequence}`;
    blocks[id] = {opcode, next: null, parent: null, inputs, fields, shadow, topLevel: false};
    return id;
  }

  function attach(owner, input, child, type) {
    blocks[owner].inputs[input] = [type, child];
    blocks[child].parent = owner;
  }

  function menu(opcode, input, menuOpcode, field, name) {
    const id = add(opcode);
    attach(id, input, add(menuOpcode, {}, {[field]: [name, null]}, true), 1);
    return id;
  }

  function chain(items, parent = null) {
    const [first, ...rest] = items;
    if (!first) return null;
    blocks[first].parent = parent;
    let previous = first;
    for (const id of rest) {
      blocks[previous].next = id;
      blocks[id].parent = previous;
      previous = id;
    }
    return first;
  }

  function stack(items, x = 48, y = 48) {
    const first = chain(items);
    Object.assign(blocks[first], {topLevel: true, x, y});
    return first;
  }

  function repeat(count, items) {
    const id = add("control_repeat", {TIMES: numberInput(count, 6)});
    const first = chain(items, id);
    if (first) attach(id, "SUBSTACK", first, 2);
    return id;
  }

  return {blocks, add, attach, menu, stack, repeat};
}

function makeTarget(name, costumes, blocks) {
  return {
    name, variables: {}, lists: {}, broadcasts: {}, blocks, comments: {},
    currentCostume: 0, costumes, sounds: [], volume: 100,
  };
}

function spriteTarget(id, files, layerOrder, x, blocks) {
  const {name} = characters[id];
  const costumes = [
    addAsset(files, characterSvg(id, false), "Спокойный", 40, 44),
    addAsset(files, characterSvg(id, true), "Весёлый", 40, 44),
  ];
  return {
    ...makeTarget(name, costumes, blocks),
    isStage: false, layerOrder, visible: true, x, y: -52, size: 100,
    direction: 90, draggable: false, rotationStyle: "left-right",
  };
}

function validateProjectChoices(data) {
  if (!data || !Object.hasOwn(characters, data.hero) || !Object.hasOwn(characters, data.partner)
    || data.hero === data.partner || !Object.hasOwn(scenery, data.background1)
    || !Object.hasOwn(scenery, data.background2) || data.background1 === data.background2) {
    throw new Error("Выбери двух разных персонажей и два разных фона.");
  }
  if (!Number.isInteger(data.count) || data.count < 1 || data.count > 10
    || !Array.isArray(data.actions) || data.actions.length === 0 || data.actions.length > 12
    || data.actions.some((action) => !["step", "costume", "say"].includes(action))) {
    throw new Error("Выбери число повторов и добавь команды в цикл.");
  }
  if (data.cue !== "message" && data.cue !== "touch") {
    throw new Error("Выбери, как друг поймёт, что пора ответить.");
  }
}

export function createScratchProject(data) {
  validateProjectChoices(data);
  const files = new Map();
  const [first, second] = [data.background1, data.background2].map((id) =>
    addAsset(files, sceneSvg(id), scenery[id].name, 240, 180),
  );
  const moveCommands = data.actions.filter((action) => action === "step").length * data.count;
  const movement = moveCommands ? Math.min(moveDistance, Math.floor(216 / moveCommands)) : moveDistance;
  const heroX = -168;
  const friendX = 134;
  const friendY = -52;
  const messageId = "game-meeting";
  const messageName = "Встреча";
  const stage = buildBlocks("stage");
  const hero = buildBlocks("hero");
  const friend = buildBlocks("friend");

  function switchBackdrop(target, name) {
    return target.menu("looks_switchbackdropto", "BACKDROP", "looks_backdrops", "BACKDROP", name);
  }

  function reset(target, x) {
    return [
      target.add("event_whenflagclicked"),
      target.add("motion_gotoxy", {X: numberInput(x), Y: numberInput(friendY)}),
      target.menu("looks_switchcostumeto", "COSTUME", "looks_costume", "COSTUME", "Спокойный"),
      target.add("looks_show"),
    ];
  }

  stage.stack([stage.add("event_whenflagclicked"), switchBackdrop(stage, first.name)]);

  const body = data.actions.flatMap((action) => {
    if (action === "step") {
      if (data.format === "game") {
        return [
          hero.add("motion_changeyby", {DY: numberInput(32)}),
          hero.add("motion_changexby", {DX: numberInput(movement)}),
          hero.add("motion_changeyby", {DY: numberInput(-32)}),
        ];
      }
      if (data.format === "quest") {
        return [
          hero.add("motion_changexby", {DX: numberInput(movement)}),
          hero.add("motion_changeyby", {DY: numberInput(14)}),
        ];
      }
      return [hero.add("motion_changexby", {DX: numberInput(movement)})];
    }
    if (action === "costume") return [hero.add("looks_nextcostume")];
    return [hero.add("looks_sayforsecs", {MESSAGE: textInput("Привет!"), SECS: numberInput(0.4, 5)})];
  });
  body.push(hero.add("control_wait", {DURATION: numberInput(0.4, 5)}));
  const heroStack = [
    ...reset(hero, heroX),
    hero.add("control_wait", {DURATION: numberInput(0.25, 5)}),
    hero.repeat(data.count, body),
    switchBackdrop(hero, second.name),
  ];
  if (data.cue === "message") {
    heroStack.push(hero.add("event_broadcast", {BROADCAST_INPUT: [1, [11, messageName, messageId]]}));
  } else {
    heroStack.push(hero.add("motion_glidesecstoxy", {
      SECS: numberInput(0.5, 5), X: numberInput(friendX - 20), Y: numberInput(friendY),
    }));
  }
  const heroHat = hero.stack(heroStack);

  friend.stack(reset(friend, friendX));
  let interaction;
  if (data.cue === "message") {
    interaction = [friend.add("event_whenbroadcastreceived", {}, {BROADCAST_OPTION: [messageName, messageId]})];
  } else {
    const waitForTouch = friend.add("control_wait_until");
    const touching = friend.menu("sensing_touchingobject", "TOUCHINGOBJECTMENU",
      "sensing_touchingobjectmenu", "TOUCHINGOBJECTMENU", characters[data.hero].name);
    friend.attach(waitForTouch, "CONDITION", touching, 2);
    interaction = [friend.add("event_whenbackdropswitchesto", {}, {BACKDROP: [second.name, null]}), waitForTouch];
  }
  const dialogue = typeof data.dialogue === "string" ? data.dialogue.trim().slice(0, 160) : "";
  friend.stack([
    ...interaction,
    friend.add("motion_changeyby", {DY: numberInput(22)}),
    friend.add("looks_nextcostume"),
    friend.add("looks_sayforsecs", {MESSAGE: textInput(dialogue), SECS: numberInput(2, 5)}),
    friend.add("motion_changeyby", {DY: numberInput(-22)}),
  ], 330);

  const stageTarget = {
    ...makeTarget("Stage", [first, second], stage.blocks),
    isStage: true, layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: "on", textToSpeechLanguage: null,
  };
  if (data.cue === "message") stageTarget.broadcasts[messageId] = messageName;
  const heroTarget = spriteTarget(data.hero, files, 1, heroX, hero.blocks);
  const words = typeof data.words === "string" ? data.words.trim().slice(0, 500) : "";
  if (words) {
    heroTarget.comments["plan-words"] = {
      blockId: heroHat, x: 320, y: 64, width: 220, height: 112, minimized: false, text: words,
    };
    heroTarget.blocks[heroHat].comment = "plan-words";
  }

  const project = {
    targets: [stageTarget, heroTarget, spriteTarget(data.partner, files, 2, friendX, friend.blocks)],
    monitors: [], extensions: [],
    meta: {semver: "3.0.0", vm: "0.2.0", agent: "Моя игра"},
  };
  return {project, files};
}

const crcTable = Array.from({length: 256}, (_, index) => {
  let remainder = index;
  for (let bit = 0; bit < 8; bit++) {
    remainder = (remainder >>> 1) ^ (remainder & 1 ? 0xedb88320 : 0);
  }
  return remainder;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(files) {
  const entries = Array.from(files, ([name, bytes]) => ({
    name: encoder.encode(name), bytes, crc: crc32(bytes),
  }));
  const dataSize = entries.reduce((length, entry) => length + 30 + entry.name.length + entry.bytes.length, 0);
  const directorySize = entries.reduce((length, entry) => length + 46 + entry.name.length, 0);
  const bytes = new Uint8Array(dataSize + directorySize + 22);
  const view = new DataView(bytes.buffer);
  let local = 0;
  let directory = dataSize;

  for (const entry of entries) {
    // Stored entries are UTF-8 and have a fixed DOS date of 1980-01-01.
    view.setUint32(local, 0x04034b50, true);
    view.setUint16(local + 4, 20, true);
    view.setUint16(local + 6, 0x0800, true);
    view.setUint16(local + 12, 0x21, true);
    view.setUint32(local + 14, entry.crc, true);
    view.setUint32(local + 18, entry.bytes.length, true);
    view.setUint32(local + 22, entry.bytes.length, true);
    view.setUint16(local + 26, entry.name.length, true);
    bytes.set(entry.name, local + 30);
    bytes.set(entry.bytes, local + 30 + entry.name.length);

    view.setUint32(directory, 0x02014b50, true);
    view.setUint16(directory + 4, 20, true);
    view.setUint16(directory + 6, 20, true);
    view.setUint16(directory + 8, 0x0800, true);
    view.setUint16(directory + 14, 0x21, true);
    view.setUint32(directory + 16, entry.crc, true);
    view.setUint32(directory + 20, entry.bytes.length, true);
    view.setUint32(directory + 24, entry.bytes.length, true);
    view.setUint16(directory + 28, entry.name.length, true);
    view.setUint32(directory + 42, local, true);
    bytes.set(entry.name, directory + 46);
    local += 30 + entry.name.length + entry.bytes.length;
    directory += 46 + entry.name.length;
  }

  view.setUint32(directory, 0x06054b50, true);
  view.setUint16(directory + 8, entries.length, true);
  view.setUint16(directory + 10, entries.length, true);
  view.setUint32(directory + 12, directorySize, true);
  view.setUint32(directory + 16, dataSize, true);
  return bytes;
}

export function createScratchArchive(data) {
  const {project, files} = createScratchProject(data);
  return zip(new Map([["project.json", encoder.encode(JSON.stringify(project))], ...files]));
}

export function downloadScratch(data) {
  const name = (typeof data.title === "string" ? data.title : "")
    .replace(/[<>:"/\\|?*]/g, "").trim().slice(0, 90) || "Моя игра";
  const blob = new Blob([createScratchArchive(data)], {type: "application/x.scratch.sb3"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.sb3`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
