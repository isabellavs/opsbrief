import { SendEmailCommand, type SESv2Client } from "@aws-sdk/client-sesv2";
import type { FormattedBrief } from "./format.js";

export type Sender = (message: FormattedBrief) => Promise<void>;

export function sesSender(client: SESv2Client, from: string, to: string): Sender {
  return async (message) => {
    await client.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: message.subject, Charset: "UTF-8" },
            Body: {
              Text: { Data: message.text, Charset: "UTF-8" },
              Html: { Data: message.html, Charset: "UTF-8" },
            },
          },
        },
      }),
    );
  };
}
