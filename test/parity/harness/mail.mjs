import { targetOf } from '../settings.mjs';
import { runIn } from '../services.mjs';

// Reads the mail of the old API through legacy-mail's Mailpit API. The list holds no bodies, so
// each message is read on its own, once, for its text, HTML and attachments.
const MAILPIT = 'http://127.0.0.1:8025/api/v1';
const LIST_LIMIT = 1000;

/**
 * @typedef {{ id: string, recipients: string[] }} Listed
 * @typedef {{ fileName: string, contentType: string, size: number }} Attachment
 * @typedef {{
 *   from: string, recipients: string[], cc: string[], bcc: string[],
 *   subject: string, text: string, html: string, attachments: Attachment[]
 * }} Mail
 */

/**
 * The messages in the mailbox, each with its ID and the addresses it is sent to.
 * @returns {Promise<Listed[]>}
 */
export async function listMail() {
  refuseNewTarget();
  return readList();
}

// Runs the action, then returns the messages that arrived while it ran, each read in full. It does
// not wait for mail: a caller that expects mail polls for it.
/**
 * @param {() => unknown} action
 * @returns {Promise<Mail[]>}
 */
export async function mailsAfter(action) {
  refuseNewTarget();
  const seen = new Set((await readList()).map((message) => message.id));
  await action();
  const arrived = (await readList()).filter((message) => !seen.has(message.id));
  return Promise.all(arrived.map((message) => readMessage(message.id)));
}

function refuseNewTarget() {
  if (targetOf() === 'new') {
    throw new Error(
      'PARITY_TARGET=new has no mail service yet: a mail read needs the legacy target',
    );
  }
}

async function readList() {
  const text = await wget(`${MAILPIT}/messages?limit=${String(LIST_LIMIT)}`);
  const { messages = [] } = JSON.parse(text);
  return messages.map((message) => ({ id: message.ID, recipients: addressesOf(message.To) }));
}

async function readMessage(id) {
  const message = JSON.parse(await wget(`${MAILPIT}/message/${id}`));
  return {
    from: message.From?.Address ?? '',
    recipients: addressesOf(message.To),
    cc: addressesOf(message.Cc),
    bcc: addressesOf(message.Bcc),
    subject: message.Subject,
    text: message.Text,
    html: message.HTML,
    attachments: (message.Attachments ?? []).map((file) => ({
      fileName: file.FileName,
      contentType: file.ContentType,
      size: file.Size,
    })),
  };
}

// The addresses of one Mailpit address list (To, Cc or Bcc); a missing or null list reads as none.
function addressesOf(list) {
  return (list ?? []).map((address) => address.Address);
}

async function wget(url) {
  const result = await runIn('legacy-mail', ['wget', '-qO-', url]);
  if (result.exitCode !== 0) {
    throw new Error(`wget exited ${String(result.exitCode)}: ${result.stderr}`);
  }
  return result.stdout;
}
