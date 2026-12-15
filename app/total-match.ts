// Use the two displayed percentages so the calculation is reproducible.
export function totalMatch(resume: number, test?: number | null) {
  return test == null ? null : (resume + test) / 2;
}
