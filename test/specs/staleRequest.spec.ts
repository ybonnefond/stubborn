import { connect, Socket } from 'net';

import { Route, STATUS_CODES, WILDCARD } from '../../src';
import { toReplyWith } from '../matchers';
import { test } from '../test';

describe('Stale request', () => {
  expect.extend({ toReplyWith });
  const sb = test.getStubbornInstance();
  const httpClient = test.getHttpClient();

  describe('Given a client which hung up, then a route registered after clear', () => {
    it('should keep the route for the next request', async () => {
      const client = await makeClient();
      client.write(makeRequest());
      client.destroy();

      sb.clear();
      const route = makeOnceRoute();
      await waitForStaleRequest();

      await expectRouteStillAvailable(route);
    });
  });

  describe('Given the event loop is busy when the client hangs up', () => {
    it('should keep the route for the next request', async () => {
      const client = await makeClient();
      const busy = setInterval(() => block(5), 0);
      client.write(makeRequest());
      client.destroy();

      sb.clear();
      const route = makeOnceRoute();
      await waitForStaleRequest();
      clearInterval(busy);

      await expectRouteStillAvailable(route);
    });
  });

  describe('Given a connected client whose body is complete only after clear', () => {
    it('should not match the routes registered after clear', async () => {
      const client = await makeClient();
      const request = makeRequest();
      client.write(request.slice(0, -1));
      await waitForStaleRequest();

      sb.clear();
      const route = makeOnceRoute();
      const reply = waitForReply(client);
      client.write(request.slice(-1));

      expect(await reply).toContain(`${STATUS_CODES.NOT_IMPLEMENTED}`);
      client.destroy();
      await expectRouteStillAvailable(route);
    });
  });

  describe('Given the client hung up and clear was not called', () => {
    it('should keep the route for the next request', async () => {
      const route = makeOnceRoute();
      const client = await makeClient();
      client.write(makeRequest());
      client.destroy();
      await waitForStaleRequest();

      await expectRouteStillAvailable(route);
    });
  });

  function makeClient(): Promise<Socket> {
    return new Promise((resolve, reject) => {
      const socket = connect(Number(sb.getPort()), 'localhost');
      socket.once('error', reject);
      socket.once('connect', () => resolve(socket));
    });
  }

  function makeRequest(): string {
    const body = '{"a":1}';

    return [
      'POST / HTTP/1.1',
      'Host: localhost',
      'Content-Type: application/json',
      `Content-Length: ${body.length}`,
      '',
      body,
    ].join('\r\n');
  }

  function makeOnceRoute(): Route {
    return sb
      .post('/', WILDCARD)
      .setHeaders(WILDCARD)
      .removeRouteAfterMatching({ times: 1 });
  }

  function waitForStaleRequest(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 100));
  }

  function waitForReply(client: Socket): Promise<string> {
    return new Promise(resolve =>
      client.once('data', data => resolve(data.toString().split('\r\n')[0])),
    );
  }

  function block(durationMs: number): void {
    const end = Date.now() + durationMs;
    while (Date.now() < end) {
      // Keep the event loop busy
    }
  }

  async function expectRouteStillAvailable(route: Route): Promise<void> {
    expect(route.countCalls()).toBe(0);
    expect(
      await httpClient.request({ method: 'POST', path: '/', data: { a: 1 } }),
    ).toReplyWith({ status: STATUS_CODES.SUCCESS });
  }
});
