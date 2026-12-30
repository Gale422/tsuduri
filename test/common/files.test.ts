import { expect, it } from "vitest";
import { fileNameOf } from "../../src/common/files";

it.each([
  { text: "名前 “二つ名”", name: "名前 “二つ名”" },
  { text: 'a\\b/c:d*e?f"g<h>i|j', name: "a_b_c_d_e_f_g_h_i_j" },
  { text: "", name: "無題" },
])("「$text」のファイルの名前は「$name」", ({ text, name }) => {
  expect(fileNameOf(text)).toBe(name);
});
