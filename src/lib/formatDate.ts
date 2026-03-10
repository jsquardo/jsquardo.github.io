const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
});

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}
