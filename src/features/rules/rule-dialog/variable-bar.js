import DOM from "../../../lib/dom.js";
import I18n from "../../../core/i18n.js";

function create() {
  const bar = DOM.el("div", "variable-bar");
  const track = DOM.el("div", "variable-track");
  bar.appendChild(track);

  let activeField = null;

  function insert(key) {
    const text = `{${key}}`;
    const start = activeField.selectionStart ?? activeField.value.length;
    const end = activeField.selectionEnd ?? start;
    activeField.setRangeText(text, start, end, "end");
    activeField.dispatchEvent(new Event("input"));
  }

  function show(field, variables) {
    activeField = field;
    track.replaceChildren(
      ...variables.map(key => {
        const chip = DOM.el("button", "variable-chip");
        chip.type = "button";
        chip.dataset.key = key;
        chip.append(DOM.el("code", null, `{${key}}`), DOM.el("span", null, I18n.t(`variables.${key}`)));
        return chip;
      })
    );
    bar.scrollLeft = 0;
    bar.classList.add("open");
  }

  function hide() {
    activeField = null;
    bar.classList.remove("open");
  }

  bar.addEventListener("mousedown", event => event.preventDefault());
  bar.addEventListener("click", event => {
    const chip = event.target.closest(".variable-chip");
    if (chip && activeField) insert(chip.dataset.key);
  });

  function bind(field, variables) {
    field.addEventListener("focus", () => show(field, variables));
    field.addEventListener("blur", hide);
    return field;
  }

  return { bar, bind };
}

export default { create };
