import Utils from "../lib/utils.js";

const STORAGE_KEY = "reactor.ui";

function read() {
  try {
    return Utils.safeParseJSON(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (error) {
    return {};
  }
}

function write(values) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...read(), ...values }));
  } catch (error) {
    return;
  }
}

export default { read, write };
