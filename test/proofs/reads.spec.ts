import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execute, rows, write } from '../parity/harness/database.mjs';
import { mailsAfter } from '../parity/harness/mail.mjs';
import { type Answer, type Exchange, type Fake, startFake } from '../support/legacy.js';

// The database and mail reads run through the services call, on a fake of it. Each test sets the
// environment it needs, and the new target is refused before any command is sent.
const MAILPIT = 'http://127.0.0.1:8025/api/v1';

interface Message {
  ID: string;
  From: { Address: string };
  To: { Address: string }[];
  Cc?: { Address: string }[] | null;
  Bcc?: { Address: string }[] | null;
  Subject: string;
  Text: string;
  HTML: string;
  Attachments: { FileName: string; ContentType: string; Size: number }[];
}

let fakes: Fake[] = [];

function clearEnv(): void {
  delete process.env.PARITY_TARGET;
  delete process.env.PARITY_URL;
  delete process.env.SWARMLOOP_SERVICES_URL;
}

async function serve(handler: (exchange: Exchange) => Answer): Promise<Fake> {
  const fake = await startFake(handler);
  fakes.push(fake);
  return fake;
}

function argsOf(exchange: Exchange): string[] {
  return (exchange.body as { args: string[] }).args;
}

function reply(stdout: string, exitCode = 0, stderr = ''): Answer {
  return { body: { stdout, stderr, exitCode, timedOut: false } };
}

// A message as Mailpit holds it: the list gives its ID, addresses and subject, the message in full.
function message(id: string, address: string): Message {
  return {
    ID: id,
    From: { Address: 'noreply@test.pl' },
    To: [{ Address: address }],
    Subject: `Subject ${id}`,
    Text: 'plain text',
    HTML: '<p>html</p>',
    Attachments: [{ FileName: 'report.pdf', ContentType: 'application/pdf', Size: 12 }],
  };
}

// The Mailpit answers of the fake: the list when asked for it, else the message the URL names.
function mailpitAnswer(mailbox: Message[]) {
  return ({ body }: Exchange): Answer => {
    const { args } = body as { args: string[] };
    const url = args.at(-1) ?? '';
    const read = /\/api\/v1\/message\/([^/]+)$/.exec(url);
    if (read !== null) {
      return reply(JSON.stringify(mailbox.find((found) => found.ID === read[1])));
    }
    const listed = mailbox.map(({ ID, To, Subject }) => ({ ID, To, Subject }));
    return reply(JSON.stringify({ messages: listed }));
  };
}

beforeEach(() => {
  clearEnv();
});

afterEach(async () => {
  await Promise.all(fakes.map((fake) => fake.close()));
  fakes = [];
  clearEnv();
});

describe('rows', () => {
  it('returns the rows of one query as objects', async () => {
    const services = await serve(() => reply('[{"name":"2026-01-15","cnt":3}]\n'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    const result = await rows('select name, cnt from days;');

    expect(result).toStrictEqual([{ name: '2026-01-15', cnt: 3 }]);
    expect(services.exchanges).toHaveLength(1);
    const query = argsOf(services.exchanges[0]).at(-1) ?? '';
    expect(query).toContain('json_agg');
    expect(query).toContain('select name, cnt from days\n) q');
  });

  it('returns an empty list when the query has no rows', async () => {
    const services = await serve(() => reply('[]\n'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    expect(await rows('select 1 where false')).toStrictEqual([]);
  });

  it('throws with the error output of a failed query', async () => {
    const services = await serve(() => reply('', 3, 'relation "days" does not exist'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await expect(rows('select * from days')).rejects.toThrow('relation "days" does not exist');
  });

  it('refuses the new target before any command, naming the missing database', async () => {
    const services = await serve(() => reply('[]'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_TARGET = 'new';

    await expect(rows('select 1')).rejects.toThrow('no database yet');
    expect(services.exchanges).toHaveLength(0);
  });

  it('asks psql for bare tuples, so the answer parses as the JSON alone', async () => {
    const services = await serve(() => reply('[]\n'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await rows('select 1');

    expect(argsOf(services.exchanges[0])).toContain('-tA');
  });
});

describe('execute', () => {
  it('sends the write to legacy-db as one psql call', async () => {
    const services = await serve(() => reply(''));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await execute("update days set cnt = 0 where name = '2026-01-15'");

    expect(services.exchanges).toHaveLength(1);
    expect(services.exchanges[0]?.body).toMatchObject({ service: 'legacy-db' });
    const args = argsOf(services.exchanges[0]);
    expect(args[0]).toBe('psql');
    expect(args).toContain('ON_ERROR_STOP=1');
    expect(args.at(-1)).toBe("update days set cnt = 0 where name = '2026-01-15'");
  });

  it('throws with the error output of a failed write', async () => {
    const services = await serve(() => reply('', 3, 'permission denied for table days'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await expect(execute('update days set cnt = 0')).rejects.toThrow(
      'permission denied for table days',
    );
  });

  it('refuses the new target before any command, naming the missing database', async () => {
    const services = await serve(() => reply(''));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_TARGET = 'new';

    await expect(execute('update days set cnt = 0')).rejects.toThrow('no database yet');
    expect(services.exchanges).toHaveLength(0);
  });
});

describe('write', () => {
  it('sends the statement to legacy-db and returns what it prints', async () => {
    const services = await serve(() => reply('12\n13\n'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    const statement = "insert into label (name) values ('a'), ('b') returning id";

    expect(await write(statement)).toBe('12\n13');
    expect(services.exchanges).toHaveLength(1);
    expect(argsOf(services.exchanges[0]).at(-1)).toBe(statement);
  });

  it('throws with the error output of a failed statement', async () => {
    const services = await serve(() => reply('', 3, 'duplicate key value'));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    await expect(write('insert into label (id) values (1)')).rejects.toThrow('duplicate key value');
  });

  it('refuses the new target before any command, naming the missing database', async () => {
    const services = await serve(() => reply(''));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_TARGET = 'new';

    await expect(write('insert into label (id) values (1)')).rejects.toThrow('no database yet');
    expect(services.exchanges).toHaveLength(0);
  });
});

describe('mailsAfter', () => {
  it('returns only the messages that arrive during the action, each read in full', async () => {
    const mailbox = [message('old-1', 'before@example.test')];
    const services = await serve(mailpitAnswer(mailbox));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    const mails = await mailsAfter(() => {
      mailbox.push(message('new-1', 'after@example.test'));
    });

    expect(mails).toStrictEqual([
      {
        from: 'noreply@test.pl',
        recipients: ['after@example.test'],
        cc: [],
        bcc: [],
        subject: 'Subject new-1',
        text: 'plain text',
        html: '<p>html</p>',
        attachments: [{ fileName: 'report.pdf', contentType: 'application/pdf', size: 12 }],
      },
    ]);
    const reads = services.exchanges
      .map((exchange) => argsOf(exchange).at(-1))
      .filter((url) => url?.includes('/message/'));
    expect(reads).toStrictEqual([`${MAILPIT}/message/new-1`]);
  });

  it('returns the To, Cc and Bcc addresses of a message, each in its own list', async () => {
    const mailbox: Message[] = [];
    const services = await serve(mailpitAnswer(mailbox));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    const mails = await mailsAfter(() => {
      mailbox.push({
        ...message('new-1', 'to-1@example.test'),
        To: [{ Address: 'to-1@example.test' }, { Address: 'to-2@example.test' }],
        Cc: [{ Address: 'cc@example.test' }],
        Bcc: [{ Address: 'bcc-1@example.test' }, { Address: 'bcc-2@example.test' }],
      });
    });

    expect(mails[0]).toMatchObject({
      recipients: ['to-1@example.test', 'to-2@example.test'],
      cc: ['cc@example.test'],
      bcc: ['bcc-1@example.test', 'bcc-2@example.test'],
    });
  });

  it('reads a missing or null Cc and Bcc as empty lists', async () => {
    const mailbox: Message[] = [];
    const services = await serve(mailpitAnswer(mailbox));
    process.env.SWARMLOOP_SERVICES_URL = services.url;

    const mails = await mailsAfter(() => {
      mailbox.push({ ...message('new-1', 'to@example.test'), Cc: null, Bcc: null });
    });

    expect(mails[0]).toMatchObject({ recipients: ['to@example.test'], cc: [], bcc: [] });
  });

  it('refuses the new target before the action runs', async () => {
    const services = await serve(mailpitAnswer([]));
    process.env.SWARMLOOP_SERVICES_URL = services.url;
    process.env.PARITY_TARGET = 'new';
    let acted = false;

    await expect(
      mailsAfter(() => {
        acted = true;
      }),
    ).rejects.toThrow('no mail service yet');
    expect(acted).toBe(false);
    expect(services.exchanges).toHaveLength(0);
  });
});
