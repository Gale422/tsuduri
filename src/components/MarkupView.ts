import { h } from "vue";
import type { FunctionalComponent, VNode } from "vue";
import type { MarkupNode } from "../common/markdown";

const render = (node: MarkupNode): VNode | string =>
  typeof node === "string" ? node : h(node.tag, node.attrs, node.children.map(render));

/** 文字と要素の入れ子を画面に出す */
const MarkupView: FunctionalComponent<{ nodes: readonly MarkupNode[] }> = ({ nodes }) =>
  nodes.map(render);
MarkupView.props = ["nodes"];

export default MarkupView;
