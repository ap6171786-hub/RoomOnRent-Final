function editDistance(left, right) {
  const a = left.toLocaleLowerCase();
  const b = right.toLocaleLowerCase();
  let previous = Array.from({ length: b.length + 1 }, (_value, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (a[row - 1] === b[column - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[b.length];
}

export function fuzzyMatches(values, input) {
  const term = input.trim();
  if (term.length < 4) return [];
  const maxDistance = term.length >= 8 ? 2 : 1;
  return [...new Set(values)]
    .map((value) => ({ value, distance: editDistance(term, value) }))
    .filter(({ value, distance }) => Math.abs(value.length - term.length) <= maxDistance && distance > 0 && distance <= maxDistance)
    .sort((left, right) => left.distance - right.distance || left.value.localeCompare(right.value))
    .map(({ value }) => value);
}
