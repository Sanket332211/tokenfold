import app from "./server.js";
const port = Number(process.env.PORT || 3000);
export const server = app.listen(port, () =>
  console.log("Tokenfold running on http://localhost:" + port),
);
