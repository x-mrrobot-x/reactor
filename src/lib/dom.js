function qs(selector, scope) {
  return (scope || document).querySelector(selector);
}

function qsa(selector, scope) {
  return Array.from((scope || document).querySelectorAll(selector));
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function rem(px) {
  return `${px / 10}rem`;
}

function populateSelectOptions(select, options) {
  select.replaceChildren(
    ...options.map(([value, text]) => {
      const option = el("option", null, text);
      option.value = value;
      return option;
    })
  );
}

function sync(container, nodes) {
  let cursor = container.firstElementChild;
  nodes.forEach(node => {
    if (node === cursor) cursor = cursor.nextElementSibling;
    else container.insertBefore(node, cursor);
  });
  while (cursor) {
    const next = cursor.nextElementSibling;
    cursor.remove();
    cursor = next;
  }
}

function switchInput(checked) {
  const input = el("input", "switch");
  input.type = "checkbox";
  input.checked = checked;
  return input;
}

export default { qs, qsa, el, setText, rem, populateSelectOptions, sync, switchInput };
