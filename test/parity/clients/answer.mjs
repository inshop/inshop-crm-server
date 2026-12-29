// Turns a send() answer into the plain data a row records: the status, the headers that matter and
// the body. A debug trace of an error body is left out, since the legacy runs in its dev mode. A
// field named in days holds a time the server set while the test ran, so only its day is kept, after
// the value is checked to be a date-time; a snapshot or seeded date stays whole. A name is a dot path,
// and `*` is every item of a list, so `addresses.*.createdAt` names the time of each address.
const HEADERS = ['content-type', 'location', 'cache-control', 'expires', 'content-disposition'];
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/**
 * @param {{ status: number, headers: Headers, body: unknown }} answer
 * @param {{ days?: string[] }} [options] the dot paths of times set at run time
 * @returns {{ status: number, headers: Record<string, string>, body: unknown }}
 */
export function answerOf({ status, headers, body }, { days = [] } = {}) {
  return {
    status,
    headers: Object.fromEntries(
      HEADERS.filter((name) => headers.has(name)).map((name) => [name, headers.get(name)]),
    ),
    body: days.reduce((node, path) => dayAt(node, path.split('.'), path), withoutTraces(body)),
  };
}

// Removes every key named trace, at any depth, so a dev-mode error keeps its message and no frames.
function withoutTraces(value) {
  if (Array.isArray(value)) {
    return value.map(withoutTraces);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'trace')
        .map(([key, item]) => [key, withoutTraces(item)]),
    );
  }
  return value;
}

// Replaces the field at one path by its day. A named field that is not a date-time fails the answer,
// so a field that changed form cannot pass as a day.
function dayAt(node, [key, ...rest], path) {
  if (node === null || typeof node !== 'object') {
    return node;
  }
  if (Array.isArray(node)) {
    return key === '*' ? node.map((item) => dayAt(item, rest, path)) : node;
  }
  if (!(key in node)) {
    return node;
  }
  const value = rest.length === 0 ? dayOf(node[key], path) : dayAt(node[key], rest, path);
  return { ...node, [key]: value };
}

function dayOf(value, path) {
  if (typeof value !== 'string' || !DATE_TIME.test(value)) {
    throw new Error(`${path} is not a date-time: ${JSON.stringify(value)}`);
  }
  return value.slice(0, 10);
}
