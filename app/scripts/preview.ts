// Prints the brief that would be sent, using the demo source. No AWS needed.
//   npm run preview
import { runBrief } from "../src/brief.js";
import { demoSource } from "../src/sources/demo.js";

await runBrief({
  sources: [demoSource],
  now: new Date(),
  timeZone: "Africa/Johannesburg",
  maxItems: 15,
  dryRun: false,
  send: async (message) => {
    console.log(`Subject: ${message.subject}\n\n${message.text}`);
  },
});
