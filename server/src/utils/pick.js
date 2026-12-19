// Whitelist fields from req.body so clients cannot set things like `status` or `_id` (mass assignment).
module.exports = (obj = {}, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
