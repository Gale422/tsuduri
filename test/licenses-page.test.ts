import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import LicensesPage from "../src/LicensesPage.vue";

it("部品ごとに、名前と版とライセンス文を改行も残して出す", () => {
  const licenses = [
    { name: "部品", version: "1.2.3", text: "Copyright (c) 作者\n\n  許諾の文" },
    { name: "版のない部品", text: "<許諾>" },
  ];
  const page = mount(LicensesPage, { props: { licenses } });
  expect(page.findAll("h2").map((heading) => heading.text())).toEqual(["部品 1.2.3", "版のない部品"]);
  expect(page.findAll("pre").map(({ element }) => element.textContent)).toEqual(
    licenses.map(({ text }) => text),
  );
});
