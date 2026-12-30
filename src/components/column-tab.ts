type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement;

/** field が、Tab キーで止まる欄か。1 組のラジオボタンは、focused か、選んだものか、最初のものだけで止まる */
function stopsAtTab(field: Field, fields: readonly Field[], focused: EventTarget | null): boolean {
  if (field.disabled) return false;
  if (!(field instanceof HTMLInputElement) || field.type !== "radio") return true;
  const group = fields.filter((each) => each.type === "radio" && each.name === field.name);
  const checked = group.find((each) => (each as HTMLInputElement).checked);
  return field === (group.find((each) => each === focused) ?? checked ?? group[0]);
}

/**
 * 表の keydown で、Tab キーの移動を、行ごとから、列ごとに上から下へ進む順に替える。
 * 最初と最後の欄からと、マスの中の欄でない所からは、いつものとおり進む
 */
export function moveByColumn(event: KeyboardEvent): void {
  if (event.key !== "Tab") return;
  const table = event.currentTarget as HTMLTableElement;
  const fields = [...table.querySelectorAll<Field>("td :is(input, select, textarea, button)")];
  const columnOf = (field: Field) => field.closest("td")!.cellIndex;
  const stops = fields
    .filter((field) => stopsAtTab(field, fields, event.target))
    .sort((a, b) => columnOf(a) - columnOf(b));

  const index = stops.indexOf(event.target as Field);
  const next = index < 0 ? undefined : stops[index + (event.shiftKey ? -1 : 1)];
  if (!next) return;
  event.preventDefault();
  next.focus();
  if (next instanceof HTMLInputElement) next.select();
}
