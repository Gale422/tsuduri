import { afterEach, describe, expect, it } from "vitest";
import { moveByColumn } from "../../src/components/column-tab";

/** rows の欄を並べた表を開く。欄の書き方は「名前」か「名前:種類」で、種類が checked なら選んだラジオボタン */
function open(rows: readonly (readonly string[])[]) {
  const cellOf = (field: string) => {
    const [id, type = "text"] = field.split(":");
    if (type === "select") return `<select id="${id}"></select>`;
    if (type === "disabled") return `<input id="${id}" disabled>`;
    const radio = type === "radio" || type === "checked";
    return `<input id="${id}" type="${radio ? "radio" : type}" name="group" ${type === "checked" ? "checked" : ""}>`;
  };
  const body = rows
    .map((row) => `<tr><th></th>${row.map((field) => `<td>${field && cellOf(field)}</td>`).join("")}</tr>`)
    .join("");
  document.body.innerHTML = `<table><tbody>${body}</tbody></table>`;
  document.querySelector("table")!.addEventListener("keydown", moveByColumn);
}

/** 今の欄でキーを押す。いつもの動きを止めなかったら false */
function press(init: KeyboardEventInit) {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  return !document.activeElement!.dispatchEvent(event);
}

/** from の欄から、表の外へ出るまで Tab キーを押して、通った欄 */
function walk(from: string, shiftKey = false) {
  document.getElementById(from)!.focus();
  const passed = [from];
  while (press({ key: "Tab", shiftKey })) passed.push(document.activeElement!.id);
  return passed.join(" ");
}

afterEach(() => (document.body.innerHTML = ""));

describe("Tab キーの移動", () => {
  it.each([
    {
      title: "列ごとに上から下へ",
      rows: [
        ["a1", "b1:select"],
        ["a2:number", "b2"],
      ],
      order: "a1 a2 b1 b2",
    },
    {
      title: "欄のないマスと、使えない欄は飛ばす",
      rows: [
        ["a1", "", "c1"],
        ["a2:disabled", "b2", "c2"],
      ],
      order: "a1 b2 c1 c2",
    },
    {
      title: "1 組のラジオボタンは、選んだものだけで止まる",
      rows: [
        ["a1", "b1:radio", "c1"],
        ["a2", "b2:checked", "c2"],
      ],
      order: "a1 a2 b2 c1 c2",
    },
    {
      title: "どれも選んでいないラジオボタンは、最初のものだけで止まる",
      rows: [
        ["a1", "b1:radio", "c1"],
        ["a2", "b2:radio", "c2"],
      ],
      order: "a1 a2 b1 c1 c2",
    },
  ])("$title", ({ rows, order }) => {
    open(rows);
    const names = order.split(" ");
    expect(walk(names[0]!)).toBe(order);
    expect(walk(names.at(-1)!, true)).toBe(names.toReversed().join(" "));
  });

  it("選んでいないラジオボタンにいる時は、その列の次の列へ進む", () => {
    open([
      ["a1", "b1:radio", "c1"],
      ["a2", "b2:radio", "c2"],
    ]);
    expect(walk("b2")).toBe("b2 c1 c2");
  });

  it("移った欄の文字を、すべて選ぶ", () => {
    open([["a1"], ["a2"]]);
    const next = document.querySelector<HTMLInputElement>("#a2")!;
    next.value = "123";
    walk("a1");
    expect([next.selectionStart, next.selectionEnd]).toEqual([0, 3]);
  });

  it("マスの中の欄でない所からは、いつものとおり進む", () => {
    open([["a1"], ["a2"]]);
    const button = document.querySelector("th")!.appendChild(document.createElement("button"));
    button.focus();
    expect([press({ key: "Tab" }), document.activeElement]).toEqual([false, button]);
  });

  it("ほかのキーでは動かない", () => {
    open([["a1"], ["a2"]]);
    document.getElementById("a1")!.focus();
    expect([press({ key: "Enter" }), document.activeElement!.id]).toEqual([false, "a1"]);
  });
});
