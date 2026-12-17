// `debug paths db` with a relative `DAK_DB`, which resolves against the data directory.
import { defineCli } from "../../cli/run"

export default defineCli({
  args: ["debug", "paths", "db"],
  env: { DAK_DB: "../custom/./my.db" },
})
