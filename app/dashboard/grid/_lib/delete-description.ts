// What deleting a zone, feeder or area does; only zones and feeders have a code
export const deleteDescription = (item: { code?: string }) =>
  `It's removed from every list and can't be used again; its ${item.code ? "code and name are" : "name is"} free for a new one.`
