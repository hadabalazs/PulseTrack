// Sport names are user text, and some of them ("constructor", "toString", "__proto__")
// are already properties of every plain object. Use these helpers, or a Map, whenever
// an object is keyed by a sport name.

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

/** `object[key]` only when the object has that key itself; otherwise undefined. */
export function ownValue(object, key) {
  return object && typeof object === "object" && hasOwn(object, key) ? object[key] : undefined;
}

/** Set `object[key]` as an ordinary property, even when the key is "__proto__". */
export function setOwn(object, key, value) {
  Object.defineProperty(object, key, { value, enumerable: true, writable: true, configurable: true });
  return object;
}
